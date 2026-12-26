/**
 * Self-contained multi-engine search core for Sustain mode.
 *
 * The engine adapters and small helpers under vendor/dsh-free-search are an
 * unmodified MIT-licensed subset of DDDMUC/dsh-free-search 1.3.3
 * (https://github.com/DDDMUC/dsh-free-search, see its LICENSE beside them).
 * This file is the Sustain-specific orchestration layer: engine choice,
 * failure-aware fallback, process-local cooldowns, concurrent multi-search and
 * URL-deduped merging. It never imports or calls another installed plugin's
 * web_search tool.
 */

import { searchBing } from './vendor/dsh-free-search/lib/engines/bing.js'
import { searchDdgHtml } from './vendor/dsh-free-search/lib/engines/ddg.js'
import { searchDdgLite } from './vendor/dsh-free-search/lib/engines/ddg-lite.js'
import { searchSearxng } from './vendor/dsh-free-search/lib/engines/searxng.js'
import { searchAnysearch } from './vendor/dsh-free-search/lib/engines/anysearch.js'
import { searchExa, searchExaMCP } from './vendor/dsh-free-search/lib/engines/exa.js'
import { searchTavily } from './vendor/dsh-free-search/lib/engines/tavily.js'
import { searchKeenable } from './vendor/dsh-free-search/lib/engines/keenable.js'
import { searchFirecrawl } from './vendor/dsh-free-search/lib/engines/firecrawl.js'
import { searchParallel, searchParallelMCP } from './vendor/dsh-free-search/lib/engines/parallel.js'
import { searchYoucom } from './vendor/dsh-free-search/lib/engines/you.js'
import {
  acceptLanguageFor, cleanSnippet, parseTimeRange, setActiveAcceptLanguage,
} from './vendor/dsh-free-search/lib/engines/shared.js'

export const SEARCH_ENGINE_IDS = [
  'auto', 'multi', 'bing', 'ddg', 'ddg-lite', 'searxng', 'anysearch',
  'exa', 'tavily', 'keenable', 'firecrawl', 'parallel', 'you',
]

const ALL_ENGINE_IDS = SEARCH_ENGINE_IDS.filter(id => id !== 'auto' && id !== 'multi')
const ZH_CHAIN = [
  'bing', 'anysearch', 'exa', 'tavily', 'firecrawl', 'parallel',
  'ddg', 'searxng', 'keenable', 'you', 'ddg-lite',
]
const EN_CHAIN = [
  'bing', 'exa', 'tavily', 'firecrawl', 'parallel', 'anysearch',
  'ddg', 'searxng', 'keenable', 'you', 'ddg-lite',
]
const TIME_CAPABLE = new Set([
  'ddg', 'ddg-lite', 'searxng', 'exa', 'tavily', 'keenable', 'firecrawl', 'parallel',
])
const FAILURE_COOLDOWNS = {
  quota: 30 * 60 * 1000,
  auth: 30 * 60 * 1000,
  'bot-wall': 60 * 1000,
  transient: 20 * 1000,
  'invalid-response': 5000,
  unknown: 5000,
}

// Process-local, like dsh-free-search's own cooldowns. A restart clears them.
const cooldowns = new Map()

/** Clear process-local cooldowns (used by tests and explicit diagnostics). */
export function resetSearchCooldowns() {
  cooldowns.clear()
}

/** Snapshot the process-local engine cooldowns without exposing raw failure text. */
export function searchHealthSnapshot(now = Date.now()) {
  const engines = ALL_ENGINE_IDS.map(id => {
    const entry = cooldowns.get(id)
    if (entry && entry.until > now) {
      return {
        id,
        status: 'cooling',
        failureClass: entry.failureClass,
        until: entry.until,
        remainingMs: entry.until - now,
      }
    }
    if (entry) cooldowns.delete(id)
    return { id, status: 'ready' }
  })
  return { at: now, coolingCount: engines.filter(engine => engine.status === 'cooling').length, engines }
}

function cjk(text) {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(text)
}

function chooseChain(engine, lang, timeRange, fallback) {
  const languageChain = lang === 'zh' ? ZH_CHAIN : EN_CHAIN
  let chain
  if (engine === 'auto' || engine === 'multi') {
    chain = languageChain.slice()
  } else {
    chain = [engine, ...ALL_ENGINE_IDS.filter(id => id !== engine)]
  }
  if (timeRange) {
    const timed = chain.filter(id => TIME_CAPABLE.has(id))
    if (timed.length > 0) chain = timed
  }
  if (!fallback && engine !== 'multi') chain = chain.slice(0, 1)
  return [...new Set(chain)]
}

function errorText(error) {
  return error instanceof Error ? error.message : String(error)
}

/** Coarse failure classes modeled on dsh-free-search's fallback behavior. */
export function classifySearchFailure(message) {
  const text = String(message || '').toLowerCase()
  if (/quota|credit|rate.?limit|too many|429|402|额度|配额|限流/.test(text)) return 'quota'
  if (/401|403|invalid.*(api key|key)|api.?key.*(invalid|required|missing)|unauthor|forbidden|not configured|unauthenticated/.test(text)) return 'auth'
  if (/captcha|bot.?wall|challenge|blocked by|anti.?bot|robot|反爬/.test(text)) return 'bot-wall'
  if (/invalid json|parse|malformed|unexpected token|no data|no results?|empty result|结构|解析/.test(text)) return 'invalid-response'
  if (/timeout|timed out|abort|fetch failed|network|econn|socket|connection error|http 5\d\d/.test(text)) return 'transient'
  return 'unknown'
}

function cooldownActive(id, now) {
  const entry = cooldowns.get(id)
  if (entry === undefined) return false
  if (entry.until > now) return true
  cooldowns.delete(id)
  return false
}

function rememberFailure(id, failureClass, now) {
  const ms = FAILURE_COOLDOWNS[failureClass] ?? 0
  if (ms > 0) cooldowns.set(id, { until: now + ms, failureClass })
}

function apiKey(cfg, ...names) {
  const env = cfg.apiKeys || {}
  for (const name of names) {
    const value = env[name]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  return undefined
}

/** Call one vendored engine adapter; no other plugin or web_search tool is involved. */
function runEngineById(id, query, maxResults, cfg, signal) {
  const options = { lang: cfg.lang, safeSearch: cfg.safeSearch, timeRange: cfg.timeRange }
  switch (id) {
    case 'bing': return searchBing(query, maxResults, options, signal)
    case 'ddg': return searchDdgHtml(query, maxResults, options, signal)
    case 'ddg-lite': return searchDdgLite(query, maxResults, options, signal)
    case 'searxng': return searchSearxng(query, maxResults, options, signal)
    case 'anysearch': return searchAnysearch(query, maxResults, signal, apiKey(cfg, 'ANYSEARCH_API_KEY'))
    case 'exa': {
      const key = apiKey(cfg, 'EXA_API_KEY')
      return key
        ? searchExa(query, maxResults, key, cfg.timeRange, signal)
        : searchExaMCP(query, maxResults, cfg.timeRange, signal)
    }
    case 'tavily': return searchTavily(query, maxResults, apiKey(cfg, 'TAVILY_API_KEY'), cfg.timeRange, signal)
    case 'keenable': return searchKeenable(query, maxResults, apiKey(cfg, 'KEENABLE_API_KEY'), cfg.timeRange, signal)
    case 'firecrawl': return searchFirecrawl(query, maxResults, apiKey(cfg, 'FIRECRAWL_API_KEY'), cfg.timeRange, signal)
    case 'parallel': {
      const key = apiKey(cfg, 'PARALLEL_API_KEY')
      return key
        ? searchParallel(query, maxResults, key, cfg.timeRange, signal)
        : searchParallelMCP(query, maxResults, cfg.timeRange, signal)
    }
    case 'you': return searchYoucom(query, maxResults, apiKey(cfg, 'YOUCOM_API_KEY', 'YDC_API_KEY'), signal)
    default: throw new Error(`unknown search engine: ${id}`)
  }
}

function withTimeout(signal, ms) {
  const timeout = AbortSignal.timeout(Math.max(1000, ms))
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

function normalizeForDedup(url) {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    const params = [...parsed.searchParams.entries()]
      .filter(([name]) => !/^(utm_|fbclid$|gclid$|msclkid$|yclid$)/i.test(name))
      .sort(([a], [b]) => a.localeCompare(b))
    parsed.search = ''
    for (const [name, value] of params) parsed.searchParams.append(name, value)
    const pathName = parsed.pathname.replace(/\/+$/, '') || '/'
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ''}${pathName}${parsed.search}`
  } catch {
    return String(url).trim().replace(/#.*$/, '').replace(/\/+$/, '')
  }
}

function mergeEngineResults(entries, maxResults) {
  const byUrl = new Map()
  let order = 0
  for (const { engine, sources } of entries) {
    for (const source of sources || []) {
      if (!source || typeof source.url !== 'string' || source.url === '') continue
      const key = normalizeForDedup(source.url)
      const existing = byUrl.get(key)
      if (existing) {
        if (!existing.seenIn.includes(engine)) existing.seenIn.push(engine)
        if (!existing.title && source.title) existing.title = source.title
        if (!existing.snippet && (source.snippet || source.summary)) existing.snippet = cleanSnippet(source.snippet || source.summary, 400)
        if (!existing.publishedAt && source.publishedAt) existing.publishedAt = source.publishedAt
      } else {
        byUrl.set(key, {
          url: source.url,
          ...(source.title ? { title: source.title } : {}),
          ...((source.snippet || source.summary) ? { snippet: cleanSnippet(source.snippet || source.summary, 400) } : {}),
          ...(source.publishedAt ? { publishedAt: source.publishedAt } : {}),
          seenIn: [engine],
          order: order++,
        })
      }
    }
  }
  return [...byUrl.values()]
    .sort((a, b) => b.seenIn.length - a.seenIn.length || a.order - b.order)
    .slice(0, Math.max(1, maxResults))
    .map(({ order: _order, ...source }) => source)
}

/**
 * Search one query with one engine or a language-routed fallback chain.
 * @param {object} input query, engine/fallback/language options and cancellation.
 * @returns {Promise<object>} deduped sources, chosen provider, attempts and notes.
 */
export async function searchUsingEngines(input) {
  const query = typeof input?.query === 'string' ? input.query.trim() : ''
  if (query === '') throw new Error('search requires a non-empty query')
  const engine = input.engine ?? 'auto'
  if (!SEARCH_ENGINE_IDS.includes(engine)) throw new Error(`unknown search engine: ${engine}`)
  const maxResults = Math.min(20, Math.max(1, Math.floor(input.maxResults ?? 8)))
  const timeoutMs = Math.min(120000, Math.max(5000, input.timeoutMs ?? 30000))
  const fallback = input.fallback !== false
  const lang = input.lang === 'en' ? 'en' : 'zh'
  const safeSearch = ['off', 'moderate', 'strict'].includes(input.safeSearch) ? input.safeSearch : 'off'
  let timeRange
  if (typeof input.timeRange === 'string' && input.timeRange.trim() !== '') {
    timeRange = parseTimeRange(input.timeRange)
    if (timeRange === undefined) throw new Error(`invalid timeRange: ${input.timeRange}`)
  } else if (input.timeRange && typeof input.timeRange === 'object') {
    timeRange = input.timeRange
  }
  const now = typeof input.now === 'function' ? input.now : () => Date.now()
  const apiKeys = input.apiKeys ?? (typeof process !== 'undefined' ? process.env : {})
  const runner = typeof input.engineRunner === 'function' ? input.engineRunner : runEngineById
  const cfg = { lang, safeSearch, timeRange, apiKeys }
  const signal = input.signal
  if (signal?.aborted) throw new Error('search cancelled')
  setActiveAcceptLanguage(acceptLanguageFor({ lang }))

  const chain = chooseChain(engine, lang, timeRange, fallback)
  const notes = []
  const entries = []
  const attempted = []

  function classifyAndNote(id, error, fromMulti = false) {
    const cls = classifySearchFailure(errorText(error))
    rememberFailure(id, cls, now())
    attempted.push({ engine: id, ok: false, failureClass: cls })
    notes.push(`${id} failed (${cls}): ${errorText(error).slice(0, 220)}${fromMulti ? ' [multi]' : ''}`)
  }

  function accept(id, result, fromMulti = false) {
    const sources = Array.isArray(result?.sources) ? result.sources : []
    if (sources.length === 0) {
      rememberFailure(id, 'invalid-response', now())
      attempted.push({ engine: id, ok: false, failureClass: 'invalid-response' })
      notes.push(`${id} returned no results (invalid-response)${fromMulti ? ' [multi]' : ''}`)
      return false
    }
    cooldowns.delete(id)
    attempted.push({ engine: id, ok: true, count: sources.length })
    entries.push({ engine: id, sources })
    return true
  }

  if (engine === 'multi') {
    let available = chain.filter(id => !cooldownActive(id, now()))
    if (available.length === 0) available = chain.slice()
    const multiSignal = withTimeout(signal, timeoutMs)
    const settled = await Promise.allSettled(available.map(async id => {
      const result = await runner(id, query, maxResults, cfg, multiSignal)
      return { id, result }
    }))
    if (signal?.aborted) throw new Error('search cancelled')
    let successfulEngines = 0
    for (let i = 0; i < settled.length; i++) {
      const item = settled[i]
      const id = available[i]
      if (item.status === 'fulfilled') {
        if (accept(id, item.value.result, true)) successfulEngines++
      } else {
        classifyAndNote(id, item.reason, true)
      }
    }
    if (successfulEngines > 0 || !fallback) {
      const merged = mergeEngineResults(entries, maxResults)
      if (merged.length > 0) {
        return {
          provider: 'multi', engineNames: entries.map(entry => entry.engine),
          sources: merged, notes, attempted, truncated: false, timeRange: input.timeRange,
        }
      }
      if (!fallback) throw new Error(`all multi-search engines failed: ${notes.join('; ').slice(0, 800)}`)
    }
    // Multi had no usable source: fall back to the regular sequential chain.
    notes.push('multi produced no usable source; falling back to the sequential engine chain')
    attempted.length = 0
    entries.length = 0
  }

  const start = now()
  let lastEmpty = false
  let anyResult = false
  let chainToTry = chain.filter(id => !cooldownActive(id, now()))
  if (chainToTry.length === 0) chainToTry = chain.slice()
  // For a specific engine with fallback off, the caller gets exactly that
  // engine. For auto, fallback off starts with the first routed engine only.
  if (!fallback) chainToTry = chainToTry.slice(0, 1)
  for (const id of chainToTry) {
    if (signal?.aborted) throw new Error('search cancelled')
    const remaining = timeoutMs - (now() - start)
    if (remaining <= 0) {
      notes.push(`search deadline reached after ${timeoutMs}ms`)
      break
    }
    try {
      const result = await runner(id, query, maxResults, cfg, withTimeout(signal, Math.min(12000, remaining)))
      if (accept(id, result, false)) {
        anyResult = true
        break
      }
      lastEmpty = true
    } catch (error) {
      if (signal?.aborted) throw error
      classifyAndNote(id, error, false)
      lastEmpty = false
    }
    if (!fallback) break
  }

  if (!anyResult) {
    if (lastEmpty && notes.every(note => note.includes('returned no results') || note.includes('deadline reached'))) {
      return {
        provider: 'none', engineNames: [], sources: [], notes, attempted,
        truncated: false, timeRange: input.timeRange,
      }
    }
    const message = notes.join('; ').slice(0, 1000) || 'search produced no results'
    throw new Error(`all search engines failed: ${message}`)
  }

  return {
    provider: entries[0].engine,
    engineNames: entries.map(entry => entry.engine),
    sources: mergeEngineResults(entries, maxResults),
    notes, attempted, truncated: false, timeRange: input.timeRange,
  }
}
