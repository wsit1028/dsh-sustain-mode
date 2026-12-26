import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const mod = await import(pathToFileURL(path.resolve(DIR, '..', 'sustain.js')).href)
const searchCore = await import(pathToFileURL(path.resolve(DIR, '..', 'search-core.js')).href)

/** An async iterable that mimics the text-delta + finish stream from ctx.llm.stream. */
async function* textStream(text) {
  yield { type: 'block-start', index: 0, blockType: 'text' }
  yield { type: 'text-delta', index: 0, text }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

async function* throwingStream(message) {
  throw new Error(message)
  yield { type: 'finish', reason: { kind: 'stop' } }
}

function reviewAnswer(overrides = {}) {
  return {
    risk: 'low',
    decision: 'allow',
    consequence: 'Only reads a file in the workspace.',
    outcome: 'Unblocks the diagnosis.',
    efficiency: 'Fast and local.',
    alternative: '',
    ...overrides,
  }
}

/**
 * Load the real plugin against the small service surface it touches. The state
 * handle folds the same definition used in production; only DSH's LLM, tools,
 * approval and goal services are replaced by recorded test doubles.
 */
async function harness(options = {}) {
  let state
  let seq = 0
  let llmAnswer = JSON.stringify(reviewAnswer())
  let llmQueue = []
  let llmThrows = null
  const llmCalls = []
  const steers = []
  const blocks = []
  const pauses = []
  const policySets = []
  const presetSets = []
  const approvalEvents = []
  const registrations = {}
  const handlers = {}
  const toolExecutions = []
  const searchCalls = []
  let shellQueue = []
  const contextProviders = []
  let searchError = null
  let searchSources = [{ url: 'https://example.test/result', title: 'Result', snippet: 'A real engine result', seenIn: ['bing'] }]
  let askAnswers = [{ id: 'sustain-search-clarify', selected: ['Node 24'], custom: '' }]
  let policy = 'ask'
  let permissionPresetState = 'custom'
  let teamEnabled = options.teamEnabled ?? false
  let teamTasks = []
  let teamRunning = 0
  let subagentEntries = []
  const childEvents = new Map()
  const subagentProviders = new Map([
    ['spawn', { name: 'spawn', inheritsParentContext: false }],
    ['fork', { name: 'fork', inheritsParentContext: true }],
  ])

  const goal = {
    id: 'G1', revision: 1, objective: 'Fix the alpha parser regression', phase: 'active',
    activation: 'armed', roundsStarted: 0, createdAt: Date.now(), updatedAt: Date.now(),
    maxGoalRounds: 256,
  }
  const session = {
    id: 'session-sustain-test',
    header: { agentPreset: options.preset ?? 'sustain-solo', cwd: 'C:\\work\\alpha' },
    requestHeader: () => ({ config: { provider: 'deepseek-official', model: 'deepseek-flash' } }),
  }
  const agent = {
    id: session.id,
    session,
    steer(message) { steers.push(message) },
  }

  const ctx = {
    sessionProjections: {
      register: async definition => {
        registrations.projection = definition
        return { stateOf: () => state, dispose() {} }
      },
    },
    on(name, fn, options) {
      handlers[name] = fn
      if (options) registrations[`${name}-options`] = options
      return () => {}
    },
    tools: {
      guard(fn) { registrations.guard = fn; return () => {} },
      register(tool) { registrations[tool.name] = tool; return () => {} },
      execute: async input => {
        toolExecutions.push(input)
        if (input.calls[0].name === 'ask_user_question') {
          const value = { answers: askAnswers }
          return {
            results: [{ callId: input.calls[0].id, result: { isError: false, value, content: [{ type: 'text', text: JSON.stringify(value) }] } }],
            additionalContexts: [],
            concluded: false,
          }
        }
        if (input.calls[0].name === 'pwsh' || input.calls[0].name === 'bash') {
          const next = shellQueue.shift() || { exitCode: 0, stdout: '', stderr: '' }
          if (next.isError) {
            return {
              results: [{ callId: input.calls[0].id, result: { isError: true, error: { message: next.error || 'shell tool failed' }, content: [] } }],
              additionalContexts: [],
              concluded: false,
            }
          }
          const value = {
            kind: 'foreground', cwd: 'C:\\work\\alpha', exitCode: next.exitCode ?? 0, signal: null,
            timedOut: next.timedOut === true, aborted: false, timeoutMs: next.timeoutMs ?? 30000,
            stdout: { text: next.stdout ?? '', truncated: false },
            stderr: { text: next.stderr ?? '', truncated: false },
            ...(next.sandboxDenied ? { sandbox: { mode: 'read-only', denied: true } } : {}),
          }
          return {
            results: [{ callId: input.calls[0].id, result: { isError: false, value, content: [] } }],
            additionalContexts: [],
            concluded: false,
          }
        }
        return {
          results: [{
            callId: input.calls[0].id,
            result: {
              isError: false,
              value: { content: 'A built-in search answer', sources: [{ url: 'https://example.test/a', title: 'A' }], truncated: false },
              content: [{ type: 'text', text: 'Sources:\n- [A](https://example.test/a)' }],
            },
          }],
          additionalContexts: [],
          concluded: false,
        }
      },
    },
    [mod.SEARCH_RUNNER_TEST_HOOK]: async input => {
      searchCalls.push(input)
      if (searchError !== null) throw new Error(searchError)
      return {
        provider: input.engine === 'multi' ? 'multi' : 'bing',
        engineNames: input.engine === 'multi' ? ['bing', 'exa'] : ['bing'],
        sources: searchSources.map(source => ({ ...source })),
        notes: [], attempted: [], truncated: false,
      }
    },
    systemPrompt: {
      section() { return () => {} },
      context(provider) { contextProviders.push(provider); return () => {} },
    },
    commands: { register(command) { registrations.command = command; return () => {} } },
    agentPresets: { presetForSession: () => options.preset ?? 'sustain-solo' },
    approval: {
      config: { policy: 'ask' },
      overrideOf: () => policy,
      setPolicy(_, next) { policy = next; policySets.push(next) },
    },
    permissionPresets: {
      current: () => permissionPresetState,
      set(_, name) { presetSets.push(name); permissionPresetState = name },
    },
    agentTeams: {
      isEnabled: () => teamEnabled,
      async setEnabled(_, enabled) { teamEnabled = enabled },
      listTasks: () => teamTasks,
    },
    subagents: {
      capacityOf: () => ({ running: teamRunning, limit: 16 }),
      rootOf: () => agent,
      listDescendants: async () => subagentEntries,
      getProvider: name => subagentProviders.get(name),
    },
    sessionQuery: {
      readSession: async id => ({
        inheritedEventCount: 0,
        events: childEvents.get(id) ?? [],
      }),
    },
    llm: {
      stream(options) {
        llmCalls.push(options)
        if (llmThrows !== null) return throwingStream(llmThrows)
        return textStream(llmQueue.length > 0 ? llmQueue.shift() : llmAnswer)
      },
    },
    goals: {
      get: () => goal,
      block(_, ref, reason) { blocks.push({ ref, reason }); return { ...goal, phase: 'blocked', blockedReason: reason } },
      pause(_, ref) { pauses.push(ref); return { ...goal, phase: 'paused' } },
    },
  }

  await mod.apply(ctx, {})

  const definition = registrations.projection
  state = definition.init(session.header)

  function feed(type, data, time = Date.now()) {
    state = definition.apply(state, { type, seq: seq++, time, data })
    return state
  }

  function setConfig(patch) {
    return feed('command/run', { name: 'sustain', args: `config ${JSON.stringify(patch)}` })
  }

  function request(overrides = {}) {
    return {
      agent,
      toolName: 'pwsh',
      callId: 'c1',
      reason: 'Need to inspect a protected service configuration',
      ...overrides,
    }
  }

  return {
    ctx, session, agent, definition, getState: () => state,
    feed, setConfig, request, handlers, registrations, toolExecutions,
    steers, blocks, pauses, policySets, presetSets, approvalEvents, goal,
    getPolicy: () => policy,
    getPermissionPresetState: () => permissionPresetState,
    setPolicyValue: (value) => { policy = value },
    setPermissionPresetState: (value) => { permissionPresetState = value },
    setLlmAnswer: (value) => { llmAnswer = value; llmThrows = null; llmQueue = [] },
    setLlmQueue: (values) => { llmQueue = [...values]; llmThrows = null },
    failLlm: (message) => { llmThrows = message; llmAnswer = null; llmQueue = [] },
    setSearchError: (message) => { searchError = message },
    setSearchSources: (sources) => { searchSources = sources },
    setAskAnswers: (answers) => { askAnswers = answers },
    setTeamTasks: (tasks) => { teamTasks = tasks },
    setTeamRunning: (running) => { teamRunning = running },
    setSubagentEntries: (entries) => { subagentEntries = entries },
    setChildEvents: (id, events) => { childEvents.set(id, events) },
    setShellResults: (results) => { shellQueue = [...results] },
    describeChild: (id, provider = 'spawn', overrides = {}) => {
      childEvents.set(id, [{
        type: 'subagent/descriptor', seq: 10,
        data: { version: 3, mode: 'continuable', provider, label: 'test reviewer', ...overrides },
      }])
    },
    isTeamEnabled: () => teamEnabled,
    llmCalls, searchCalls, contextProviders,
  }
}

function startGoalWindow(h, { now = Date.now(), roundsStarted = 0 } = {}) {
  h.feed('goal/change', {
    operation: 'create',
    goal: { id: 'G1', revision: 1, objective: 'Fix the alpha parser regression', phase: 'active', maxGoalRounds: 256 },
    roundsStarted, createdAt: now, updatedAt: now,
  }, now)
  h.feed('turn/start', { turn: 1 }, now)
}

function recordPlan(h, turn = 1) {
  h.feed('tool/call', {
    turn, step: 1, callId: `plan-${turn}`, name: 'sustain_checkpoint',
    arguments: JSON.stringify({
      kind: 'plan', summary: 'Plan',
      criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test' }],
    }),
  })
}

function recordRound(h, { turn, callId = `round-${turn}`, digest = 'digest-1', declaredProgress = 'new', status = 'fail' }) {
  h.feed('tool/call', {
    turn, step: 2, callId, name: 'sustain_checkpoint',
    arguments: JSON.stringify({
      kind: 'round', summary: `Attempt at turn ${turn}`,
      criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test', status, evidenceRefs: ['E1'] }],
      evidence: [{ id: 'E1', kind: 'command', detail: 'npm test', result: status === 'pass' ? 'pass' : 'fail', digest }],
      progress: declaredProgress, next: 'continue',
    }),
  })
}

function completeAction(h) {
  return h.registrations.guard({ name: 'update_goal', agent: h.agent, arguments: { action: 'complete' } })
}

async function recordRoundWithProvenance(h, round, { turn, callId, step = 2 }) {
  h.feed('tool/call', {
    turn, step, callId, name: 'sustain_checkpoint', arguments: JSON.stringify(round),
  })
  const value = await h.registrations.sustain_checkpoint.execute(round, {
    agent: h.agent, signal: new AbortController().signal, callId,
  })
  const meta = h.registrations.sustain_checkpoint.output.presentationMeta(round, value)
  h.feed('tool/result', {
    turn, step, message: { toolCallId: callId }, meta,
  })
  return value
}

test('config defaults, parsing, and concise/permission/search validation', () => {
  const defaults = mod.resolveDefaults({})
  assert.equal(defaults.permissionMode, 'off')
  assert.equal(defaults.reviewTimeoutSec, 20)
  assert.equal(defaults.enhancedSearch, false)
  assert.equal(defaults.searchQueries, 3)
  assert.equal(defaults.searchUseGoal, true)
  assert.equal(defaults.searchStyle, 'precise')
  assert.equal(defaults.searchEngine, 'auto')
  assert.equal(defaults.searchFallback, true)
  assert.equal(defaults.searchSafe, 'off')
  assert.equal(defaults.searchLang, 'zh')
  assert.equal(defaults.searchPromptMode, 'auto')
  assert.equal(defaults.searchTimeoutSec, 30)
  assert.equal(defaults.teamMaxWorkers, 3)
  assert.equal(defaults.teamMaxTasks, 24)
  assert.equal(defaults.teamRequireReview, true)
  assert.equal(defaults.teamDelegationBoost, true)
  assert.equal(defaults.concise, true)

  const parsed = mod.parseSustainInput('config {"permissionMode":"review","reviewTimeoutSec":45,"enhancedSearch":true,"searchQueries":2,"searchUseGoal":false,"searchStyle":"explore"}')
  assert.deepEqual(parsed, {
    kind: 'config',
    patch: {
      permissionMode: 'review', reviewTimeoutSec: 45, enhancedSearch: true,
      searchQueries: 2, searchUseGoal: false, searchStyle: 'explore',
    },
  })
  assert.equal(mod.parseSustainInput('config {"permissionMode":"yolo"}'), null)
  assert.equal(mod.parseSustainInput('config {"searchStyle":"wild"}'), null)
  assert.equal(mod.parseSustainInput('config {"enhancedSearch":"yes"}'), null)
  assert.equal(mod.parseSustainInput('config {"searchQueries":6}'), null)
  const tiered = mod.parseSustainInput('config {"searchPromptMode":"ask","searchEngine":"multi","searchFallback":false,"searchSafe":"strict","searchLang":"en","searchTimeoutSec":75}')
  assert.deepEqual(tiered, {
    kind: 'config',
    patch: {
      searchPromptMode: 'ask', searchEngine: 'multi', searchFallback: false,
      searchSafe: 'strict', searchLang: 'en', searchTimeoutSec: 75,
    },
  })
  assert.equal(mod.parseSustainInput('config {"searchPromptMode":"unknown"}'), null)
  assert.equal(mod.parseSustainInput('config {"searchEngine":"google"}'), null)
  assert.deepEqual(mod.parseSustainInput('config {"minutes":1440,"rounds":100,"teamMaxWorkers":5,"teamMaxTasks":40,"teamRequireReview":false}'), {
    kind: 'config',
    patch: { minutes: 1440, rounds: 100, teamMaxWorkers: 5, teamMaxTasks: 40, teamRequireReview: false },
  })
})

test('reviewer output accepts a safe allow and rejects high-risk or malformed allows', () => {
  assert.equal(mod.parseReviewerAnswer(JSON.stringify(reviewAnswer()))?.decision, 'allow')
  assert.equal(mod.parseReviewerAnswer(JSON.stringify(reviewAnswer({ risk: 'high' }))), null)
  assert.equal(mod.parseReviewerAnswer('{}'), null)
  assert.equal(mod.parseReviewerAnswer('not json'), null)

  const redirect = mod.parseReviewerAnswer(JSON.stringify(reviewAnswer({
    risk: 'high', decision: 'redirect', alternative: 'NONE — the user must raise the UAC prompt.',
  })))
  assert.equal(redirect?.decision, 'redirect')
  assert.match(redirect.alternative, /^NONE/)
})

test('selected preset fixes the old standard-header bug (uses agent-preset/selected)', async () => {
  // Mirrors the Greeting session: header says standard, selection event says sustain-solo.
  const h = await harness()
  let s = h.definition.init({ agentPreset: 'standard', cwd: 'C:\\work' })
  s = h.definition.apply(s, { type: 'permission/preset', seq: 0, time: 0, data: { preset: 'danger-full-access' } })
  assert.equal(s.supported, false)
  s = h.definition.apply(s, { type: 'agent-preset/selected', seq: 1, time: 1, data: { agentPreset: 'sustain-solo' } })
  assert.equal(s.supported, true)
  assert.equal(s.permissionPreset, 'danger-full-access')
  assert.equal(h.definition.wire.view(s).supported, true)
})

test('approval/request listener is prepended; modes ask/off fall through, readonly allows only its allowlist', async () => {
  const h = await harness()
  assert.deepEqual(h.registrations['approval/request-options'], { prepend: true })

  h.setConfig({ permissionMode: 'off' })
  let nextCalled = 0
  const next = async () => { nextCalled++; return 'NEXT' }
  assert.equal(await h.handlers['approval/request'](h.request(), next), 'NEXT')
  assert.equal(nextCalled, 1)
  assert.equal(h.llmCalls.length, 0)

  h.setConfig({ permissionMode: 'ask' })
  assert.equal(await h.handlers['approval/request'](h.request(), next), 'NEXT')
  assert.equal(nextCalled, 2)

  h.setConfig({ permissionMode: 'readonly' })
  assert.equal(await h.handlers['approval/request'](h.request({ toolName: 'read' }), next), 'allowed-once')
  assert.equal(await h.handlers['approval/request'](h.request({ toolName: 'pwsh' }), next), 'NEXT')
  assert.equal(nextCalled, 3)
})

test('auto-review allow path calls the reviewer and grants allowed-once', async () => {
  const h = await harness()
  h.setConfig({ permissionMode: 'review', reviewTimeoutSec: 20 })
  h.feed('tool/call', { turn: 1, step: 1, callId: 'c1', name: 'pwsh', arguments: '{"command":"Get-Item C:\\\\work\\\\alpha\\\\config.json"}' })
  h.setLlmAnswer(JSON.stringify(reviewAnswer()))

  const outcome = await h.handlers['approval/request'](h.request(), async () => 'NEXT')
  assert.equal(outcome, 'allowed-once')
  assert.equal(h.llmCalls.length, 1)
  const prompt = h.llmCalls[0].messages[0].content[0].text
  assert.match(prompt, /Get-Item/)
  assert.match(prompt, /Fix the alpha parser regression/)
  assert.equal(h.llmCalls[0].system.includes('permission safety reviewer'), true)

  // The official approval events are the durable audit source for the UI.
  h.feed('approval/asked', { id: 'approval-1', toolName: 'pwsh', callId: 'c1', reason: h.request().reason })
  h.feed('approval/decided', { id: 'approval-1', outcome: 'allowed-once' })
  const last = h.definition.wire.view(h.getState()).approvals.at(-1)
  assert.equal(last.outcome, 'allowed-once')
  assert.equal(last.auto, true)
  assert.equal(last.mode, 'review')
})

test('auto-review redirect branch: risk/consequence feedback uses the safer alternative and does not block', async () => {
  const h = await harness()
  h.setConfig({ permissionMode: 'review' })
  h.setLlmAnswer(JSON.stringify(reviewAnswer({
    risk: 'medium', decision: 'redirect',
    consequence: 'Would change a machine-wide service and require admin rights.',
    outcome: 'Could unblock startup, but is not necessary.',
    efficiency: 'Slow and risky compared with a read-only check.',
    alternative: 'Run a read-only status check first and patch only the workspace config.',
  })))
  const outcome = await h.handlers['approval/request'](h.request(), async () => 'NEXT')
  assert.equal(outcome, 'rejected')
  assert.equal(h.blocks.length, 0)
  const steer = h.steers.at(-1).content[0].text
  assert.match(steer, /NOT auto-approved/)
  assert.match(steer, /change a machine-wide service/)
  assert.match(steer, /read-only status check/)
})

test('auto-review dead-end branch: NONE alternative blocks the goal with a user-guidance reason', async () => {
  const h = await harness()
  h.setConfig({ permissionMode: 'review' })
  h.setLlmAnswer(JSON.stringify(reviewAnswer({
    risk: 'high', decision: 'redirect',
    consequence: 'Irreversible system-level change; no lower-privilege substitute exists.',
    outcome: 'Not necessary for the objective.',
    efficiency: 'High risk, no safe payoff.',
    alternative: 'NONE — the user must decide whether elevation is acceptable.',
  })))
  const outcome = await h.handlers['approval/request'](h.request(), async () => 'NEXT')
  assert.equal(outcome, 'rejected')
  assert.equal(h.blocks.length, 1)
  assert.equal(h.blocks[0].reason.code, 'sustain-permission-dead-end')
  assert.match(h.steers.at(-1).content[0].text, /no usable safer method or equivalent substitute/i)
})

test('auto-review malformed / high-risk-allow response fails closed without blocking', async () => {
  const h = await harness()
  h.setConfig({ permissionMode: 'review' })
  h.setLlmAnswer(JSON.stringify(reviewAnswer({ risk: 'high', decision: 'allow' })))
  const outcome = await h.handlers['approval/request'](h.request(), async () => 'NEXT')
  assert.equal(outcome, 'rejected')
  assert.equal(h.blocks.length, 0)
  assert.match(h.steers.at(-1).content[0].text, /reviewer failed/i)
})

test('permission switch: enabling from never->ask and disabling restores the recorded permission preset', async () => {
  const h = await harness()
  h.feed('permission/preset', { preset: 'danger-full-access' })
  h.setConfig({ permissionMode: 'off' })
  h.setPolicyValue('never')
  h.setPermissionPresetState('custom')

  const command = h.registrations.command
  assert.equal(command.name, 'sustain')
  // DSH commits command/run before invoking the handler; mirror that order.
  h.feed('command/run', { name: 'sustain', args: 'config {"permissionMode":"review"}' })
  const enabled = await command.handler({ agent: h.agent, rawInput: 'config {"permissionMode":"review"}' })
  assert.equal(enabled.kind, 'success')
  assert.equal(h.getPolicy(), 'ask')
  assert.deepEqual(h.policySets.at(-1), 'ask')

  h.setPolicyValue('ask')
  h.setPermissionPresetState('custom')
  h.feed('command/run', { name: 'sustain', args: 'config {"permissionMode":"off"}' })
  const disabled = await command.handler({ agent: h.agent, rawInput: 'config {"permissionMode":"off"}' })
  assert.equal(disabled.kind, 'success')
  assert.equal(h.presetSets.at(-1), 'danger-full-access')
})

test('enhanced search: prompt-rewritten keywords drive the self-contained engine runner, not web_search or another tool', async () => {
  const h = await harness()
  h.setConfig({
    enhancedSearch: true, searchQueries: 2, searchUseGoal: true, searchStyle: 'precise',
    searchEngine: 'bing', searchFallback: true, searchLang: 'en', searchSafe: 'moderate',
  })
  h.setLlmAnswer(JSON.stringify({ queries: ['alpha parser err 123', 'alpha parser workaround'] }))

  const tool = h.registrations.enhanced_search
  assert.ok(tool)
  const searchArgs = { query: 'please search for the alpha parser bug', context: 'Windows / Node 24' }
  const output = await tool.execute(
    searchArgs,
    { agent: h.agent, signal: new AbortController().signal, callId: 'outer-1' },
  )
  const result = output.text
  assert.equal(output.lastSearch.engineNames[0], 'bing')
  assert.equal(output.lastSearch.plannedQueries, 2)
  assert.equal(output.lastSearch.attemptedQueries, 2)
  assert.equal(output.lastSearch.health.engines.length, 11)
  assert.equal(output.lastSearch.health.coolingCount, 0)
  h.feed('tool/result', { meta: tool.output.presentationMeta(searchArgs, output) })
  assert.equal(h.definition.wire.view(h.getState()).lastSearch.engineSetting, 'bing')
  assert.match(result, /alpha parser err 123/)
  assert.match(result, /alpha parser workaround/)
  assert.match(result, /self-contained multi-engine core/)
  assert.match(result, /Search engines used: bing\./)
  assert.match(result, /https:\/\/example\.test\/result/)
  assert.match(result, /A real engine result/)

  assert.equal(h.llmCalls.length, 1)
  const rewrite = JSON.parse(h.llmCalls[0].messages[0].content[0].text)
  assert.equal(rewrite.query, 'please search for the alpha parser bug')
  assert.equal(rewrite.style, 'precise')
  assert.equal(rewrite.maxQueries, 2)
  assert.equal(rewrite.objective, 'Fix the alpha parser regression')
  assert.equal(rewrite.promptMode, 'auto')

  // No nested tool call at all: the query never goes through an installed
  // web_search provider or any other tool.
  assert.equal(h.toolExecutions.length, 0)
  assert.deepEqual(h.searchCalls.map(call => call.query), ['alpha parser err 123', 'alpha parser workaround'])
  for (const call of h.searchCalls) {
    assert.equal(call.engine, 'bing')
    assert.equal(call.fallback, true)
    assert.equal(call.lang, 'en')
    assert.equal(call.safeSearch, 'moderate')
  }
})

test('enhanced search: disabled errors; LLM failure falls back to the cleaned query and the engine runner still runs', async () => {
  const h = await harness()
  h.setConfig({ enhancedSearch: false })
  const tool = h.registrations.enhanced_search
  await assert.rejects(
    tool.execute({ query: 'alpha' }, { agent: h.agent, signal: new AbortController().signal, callId: 'x' }),
    /Enhanced search is OFF/,
  )

  h.setConfig({ enhancedSearch: true, searchQueries: 2, searchPromptMode: 'auto' })
  h.failLlm('no model route')
  const result = (await tool.execute(
    { query: 'please search for alpha error' },
    { agent: h.agent, signal: new AbortController().signal, callId: 'outer-2' },
  )).text
  assert.match(result, /fallback; no model route/)
  assert.match(result, /alpha error/)
  assert.equal(h.toolExecutions.length, 0)
  assert.deepEqual(h.searchCalls.map(call => call.query), ['alpha error'])
})

test('enhanced search caches identical keyword/settings results inside a goal window and re-runs in a new window', async () => {
  const h = await harness()
  h.setConfig({
    enhancedSearch: true, searchPromptMode: 'fast', searchQueries: 1,
    searchEngine: 'bing', searchFallback: true, searchLang: 'en', searchSafe: 'moderate',
  })
  startGoalWindow(h)
  const tool = h.registrations.enhanced_search
  const exec = { agent: h.agent, signal: new AbortController().signal, callId: 'cache-1' }
  const first = (await tool.execute({ query: 'alpha parser bug' }, exec)).text
  assert.match(first, /https:\/\/example\.test\/result/)
  assert.equal(h.searchCalls.length, 1)

  const secondResult = await tool.execute({ query: '  ALPHA   parser bug ' }, { ...exec, callId: 'cache-2' })
  const second = secondResult.text
  assert.equal(secondResult.lastSearch.cacheHits, 1)
  assert.match(second, /Cache hits: 1\/1/)
  assert.match(second, /https:\/\/example\.test\/result/)
  assert.equal(h.searchCalls.length, 1)

  h.feed('goal/change', {
    operation: 'resume',
    goal: { id: 'G1', revision: 2, objective: 'Fix the alpha parser regression', phase: 'active', maxGoalRounds: 256 },
    roundsStarted: 0, createdAt: Date.now(), updatedAt: Date.now(),
  })
  const third = (await tool.execute({ query: 'alpha parser bug' }, { ...exec, callId: 'cache-3' })).text
  assert.match(third, /https:\/\/example\.test\/result/)
  assert.equal(h.searchCalls.length, 2)
})

test('enhanced search records a lastSearch health snapshot even when every query fails', async () => {
  const h = await harness()
  h.setConfig({ enhancedSearch: true, searchPromptMode: 'fast', searchQueries: 1 })
  h.setSearchError('all engines unreachable')
  const tool = h.registrations.enhanced_search
  const args = { query: 'alpha failure probe' }
  const output = await tool.execute(args, { agent: h.agent, signal: new AbortController().signal, callId: 'fail-1' })
  assert.match(output.text, /Enhanced search failed/i)
  assert.equal(output.lastSearch.attemptedQueries, 1)
  assert.equal(output.lastSearch.plannedQueries, 1)
  assert.equal(output.lastSearch.health.engines.length, 11)
  const meta = tool.output.presentationMeta(args, output)
  assert.equal(meta.kind, 'sustain-search')
  h.feed('tool/result', { meta })
  assert.equal(h.getState().lastSearch.rawQuery, 'alpha failure probe')
})

test('search prompt tiers: fast uses deterministic cleanup without an LLM; deep runs rewrite plus critic', async () => {
  const fast = await harness()
  fast.setConfig({ enhancedSearch: true, searchPromptMode: 'fast', searchQueries: 4 })
  let result = (await fast.registrations.enhanced_search.execute(
    { query: 'please search for alpha parser' },
    { agent: fast.agent, signal: new AbortController().signal, callId: 'fast-1' },
  )).text
  assert.match(result, /Prompt mode: fast/)
  assert.equal(fast.llmCalls.length, 0)
  assert.equal(fast.searchCalls[0].query, 'alpha parser')

  const deep = await harness()
  deep.setConfig({ enhancedSearch: true, searchPromptMode: 'deep', searchQueries: 2 })
  deep.setLlmQueue([
    JSON.stringify({ queries: ['alpha candidate one', 'alpha candidate two'] }),
    JSON.stringify({ queries: ['alpha critic final'] }),
  ])
  result = (await deep.registrations.enhanced_search.execute(
    { query: 'alpha parser bug' },
    { agent: deep.agent, signal: new AbortController().signal, callId: 'deep-1' },
  )).text
  assert.match(result, /Prompt mode: deep/)
  assert.equal(deep.llmCalls.length, 2)
  assert.match(deep.llmCalls[1].system, /review candidate search-engine keywords/)
  const criticPayload = JSON.parse(deep.llmCalls[1].messages[0].content[0].text)
  assert.deepEqual(criticPayload.candidateQueries, ['alpha candidate one', 'alpha candidate two'])
  assert.equal(deep.searchCalls[0].query, 'alpha critic final')
})

test('ask prompt tier: calls native ask_user_question, then feeds the answer into keyword rewriting', async () => {
  const h = await harness()
  h.setConfig({ enhancedSearch: true, searchPromptMode: 'ask', searchQueries: 2 })
  h.setLlmQueue([
    JSON.stringify({
      needQuestion: true, header: 'Clarify search', question: 'Which Node version do you use?',
      options: [{ label: 'Node 20' }, { label: 'Node 24' }],
    }),
    JSON.stringify({ queries: ['alpha parser Node 24', 'alpha regression Node 24'] }),
  ])
  h.setAskAnswers([{ id: 'sustain-search-clarify', selected: ['Node 24'], custom: '' }])

  const result = (await h.registrations.enhanced_search.execute(
    { query: 'alpha parser bug' },
    { agent: h.agent, signal: new AbortController().signal, callId: 'ask-1' },
  )).text
  assert.match(result, /Clarification asked: Which Node version do you use\?\nAnswer: Node 24/)
  assert.equal(h.toolExecutions.length, 1)
  assert.equal(h.toolExecutions[0].calls[0].name, 'ask_user_question')
  const asked = JSON.parse(h.toolExecutions[0].calls[0].arguments)
  assert.equal(asked.questions.length, 1)
  assert.equal(asked.questions[0].question, 'Which Node version do you use?')
  assert.equal(h.llmCalls.length, 2)
  const rewrite = JSON.parse(h.llmCalls[1].messages[0].content[0].text)
  assert.equal(rewrite.clarification.answer, 'Node 24')
  assert.equal(h.searchCalls[0].query, 'alpha parser Node 24')
})

test('self-contained search core: quota fallback, cooldown skip, multi-engine dedupe and seenIn', async () => {
  searchCore.resetSearchCooldowns()
  const seen = []
  const run = async (id, query) => {
    seen.push(id)
    if (id === 'bing') throw new Error('HTTP 402 quota exceeded')
    if (id === 'exa') return { sources: [{ url: 'https://a.test/x', title: 'A', snippet: 'snippet' }], truncated: false }
    throw new Error(`unexpected engine ${id} for ${query}`)
  }
  const base = { query: 'alpha', engine: 'auto', fallback: true, lang: 'en', timeoutMs: 10000, now: () => 1000, engineRunner: run }
  const first = await searchCore.searchUsingEngines(base)
  assert.deepEqual(seen, ['bing', 'exa'])
  assert.equal(first.provider, 'exa')
  assert.match(first.notes.join(' '), /bing failed \(quota\)/)
  const health = searchCore.searchHealthSnapshot(1000)
  assert.equal(health.coolingCount, 1)
  assert.equal(health.engines.length, 11)
  const bingHealth = health.engines.find(engine => engine.id === 'bing')
  assert.equal(bingHealth.status, 'cooling')
  assert.equal(bingHealth.failureClass, 'quota')
  assert.equal(bingHealth.remainingMs, 30 * 60 * 1000)

  seen.length = 0
  const second = await searchCore.searchUsingEngines(base)
  assert.deepEqual(seen, ['exa'])
  assert.equal(second.provider, 'exa')

  searchCore.resetSearchCooldowns()
  assert.equal(searchCore.searchHealthSnapshot(3000).coolingCount, 0)
  const multiSeen = []
  const multi = await searchCore.searchUsingEngines({
    query: 'alpha', engine: 'multi', fallback: false, lang: 'en', timeoutMs: 5000,
    now: () => 2000, maxResults: 5,
    engineRunner: async id => {
      multiSeen.push(id)
      if (id === 'bing') return { sources: [
        { url: 'https://a.test/x?utm_source=bing', title: 'A', snippet: 'first' },
        { url: 'https://b.test/only', title: 'B', snippet: 'b' },
      ] }
      if (id === 'exa') return { sources: [
        { url: 'https://a.test/x', title: 'A', snippet: 'second' },
        { url: 'https://c.test/only', title: 'C', snippet: 'c' },
      ] }
      return { sources: [] }
    },
  })
  assert.equal(multi.provider, 'multi')
  assert.equal(multi.sources.length, 3)
  assert.deepEqual([...multi.sources[0].seenIn].sort(), ['bing', 'exa'])
  assert.ok(multi.sources.some(source => source.url === 'https://c.test/only'))
  assert.ok(multiSeen.every(id => id !== 'multi' && id !== 'auto'))
})

test('team delegation boost changes the runtime prompt and adds one Lead nudge (off removes it)', async () => {
  const on = await harness({ preset: 'sustain-team' })
  assert.match(on.contextProviders[0].text({ agent: on.agent }), /Delegation boost is ON/)
  on.setConfig({ teamDelegationBoost: false })
  assert.doesNotMatch(on.contextProviders[0].text({ agent: on.agent }), /Delegation boost is ON/)

  async function nudgeWith(boost) {
    const h = await harness({ preset: 'sustain-team' })
    h.setConfig({ teamDelegationBoost: boost })
    h.feed('goal/change', {
      operation: 'create', goal: { id: 'G1', revision: 1, objective: 'ship a parallel feature', phase: 'active', maxGoalRounds: 256 },
      roundsStarted: 0, createdAt: Date.now(), updatedAt: Date.now(),
    })
    h.feed('turn/start', { turn: 1 })
    await h.handlers['agent/turn-stopping']({ agent: h.agent, turn: 1, signal: new AbortController().signal })
    return h.steers.at(-1)?.content[0].text ?? ''
  }
  assert.match(await nudgeWith(true), /Delegation boost is ON/)
  assert.doesNotMatch(await nudgeWith(false), /Delegation boost is ON/)
})

test('multi-line preset: team state, auto-enable, worker/task caps and independent-review gate', async () => {
  const h = await harness({ preset: 'sustain-team' })
  assert.equal(h.definition.wire.view(h.getState()).team, true)
  assert.equal(h.isTeamEnabled(), false)
  await h.handlers['agent/pre-step']({ agent: h.agent, turn: 1, step: 1 }, async () => undefined)
  assert.equal(h.isTeamEnabled(), true)

  h.setConfig({ depth: 0, teamRequireReview: true, teamMaxWorkers: 3, teamMaxTasks: 2 })
  h.feed('turn/start', { turn: 1 })
  h.feed('tool/call', {
    turn: 1, step: 1, callId: 'plan-1', name: 'sustain_checkpoint',
    arguments: JSON.stringify({
      kind: 'plan', summary: 'Multi-line plan',
      criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test' }],
    }),
  })
  h.feed('turn/start', { turn: 2 })
  const round = {
    kind: 'round', summary: 'Team delivery',
    criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test', status: 'pass', evidenceRefs: ['E1'] }],
    evidence: [{ id: 'E1', kind: 'command', detail: 'npm test', result: 'pass' }],
    progress: 'new', next: 'complete',
  }
  h.feed('tool/call', { turn: 2, step: 2, callId: 'round-1', name: 'sustain_checkpoint', arguments: JSON.stringify(round) })
  const complete = () => h.registrations.guard({ name: 'update_goal', agent: h.agent, arguments: { action: 'complete' } })
  assert.match(complete(), /no verified passing review/i)

  h.setTeamRunning(1)
  assert.match(complete(), /teammate worker/i)
  h.setTeamRunning(0)
  h.setTeamTasks([{ id: 'T1', status: 'pending' }])
  assert.match(complete(), /pending or in progress/i)
  h.setTeamTasks([])

  round.evidence.push({ id: 'E2', kind: 'review', reviewer: 'reviewer', detail: 'fresh verifier reran npm test', result: 'pass' })
  h.setSubagentEntries([{
    kind: 'child', id: 'child-reviewer', parentId: 'session-sustain-test', depth: 1,
    path: 'reviewer', name: 'reviewer', mode: 'continuable', label: 'verify', activity: 'inactive', hasChildren: false,
  }])
  h.describeChild('child-reviewer', 'spawn')
  const recorded = await recordRoundWithProvenance(h, round, { turn: 2, callId: 'round-2', step: 3 })
  assert.equal(recorded.reviewerProvenance[0].verified, true)
  assert.equal(recorded.reviewerProvenance[0].sessionId, 'child-reviewer')
  assert.equal(complete(), undefined)

  h.setTeamRunning(3)
  assert.match(
    h.registrations.guard({ name: 'subagent', agent: h.agent, arguments: { description: 'new worker' } }),
    /workers are already running/i,
  )
  h.setTeamTasks([{ id: 'T1', status: 'pending' }, { id: 'T2', status: 'completed' }])
  assert.match(
    h.registrations.guard({ name: 'team_task_create', agent: h.agent, arguments: { title: 'more work' } }),
    /already has 2 tasks \(limit 2\)/i,
  )
})

test('review provenance rejects missing, unknown, forked and write-task reviewers, and accepts a fresh child', async () => {
  const h = await harness({ preset: 'sustain-team' })
  h.setConfig({ depth: 0, teamRequireReview: true })
  h.feed('turn/start', { turn: 1 })
  recordPlan(h, 1)
  h.feed('turn/start', { turn: 2 })
  const makeRound = (reviewer) => ({
    kind: 'round', summary: 'Review provenance round',
    criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test', status: 'pass', evidenceRefs: ['E1', 'E2'] }],
    evidence: [
      { id: 'E1', kind: 'command', detail: 'npm test', result: 'pass', digest: 'test-digest' },
      { id: 'E2', kind: 'review', detail: 'fresh verifier reran npm test', result: 'pass', ...(reviewer === undefined ? {} : { reviewer }) },
    ],
    progress: 'new', next: 'complete',
  })
  const reviewerEntry = (id, path) => ({
    kind: 'child', id, parentId: 'session-sustain-test', depth: 1, path, name: path.split('/').pop(),
    mode: 'continuable', label: 'verify', activity: 'inactive', hasChildren: false,
  })

  let value = await recordRoundWithProvenance(h, makeRound(), { turn: 2, callId: 'prov-missing' })
  assert.equal(value.reviewerProvenance[0].verified, false)
  assert.match(value.reviewerProvenance[0].reason, /reviewer is missing/i)
  assert.match(completeAction(h), /no verified passing review/i)

  value = await recordRoundWithProvenance(h, makeRound('ghost'), { turn: 2, callId: 'prov-unknown' })
  assert.match(value.reviewerProvenance[0].reason, /not a child/i)
  assert.match(completeAction(h), /not a child/i)

  h.setSubagentEntries([reviewerEntry('child-fork', 'forker')])
  h.describeChild('child-fork', 'fork')
  value = await recordRoundWithProvenance(h, makeRound('forker'), { turn: 2, callId: 'prov-fork' })
  assert.equal(value.reviewerProvenance[0].fresh, false)
  assert.match(value.reviewerProvenance[0].reason, /inherits parent context/i)
  assert.match(completeAction(h), /inherits parent context/i)

  h.setSubagentEntries([reviewerEntry('child-impl', 'implementer')])
  h.describeChild('child-impl', 'spawn')
  h.setTeamTasks([{ id: 'T1', status: 'completed', ownerId: 'child-impl', writeScopes: ['src/**'] }])
  value = await recordRoundWithProvenance(h, makeRound('implementer'), { turn: 2, callId: 'prov-impl' })
  assert.equal(value.reviewerProvenance[0].independent, false)
  assert.match(value.reviewerProvenance[0].reason, /write-scoped team task/i)
  assert.match(completeAction(h), /write-scoped team task/i)

  h.setTeamTasks([])
  h.setSubagentEntries([reviewerEntry('child-fresh', 'reviewer')])
  h.describeChild('child-fresh', 'spawn')
  value = await recordRoundWithProvenance(h, makeRound('reviewer'), { turn: 2, callId: 'prov-ok' })
  assert.equal(value.reviewerProvenance[0].verified, true)
  assert.equal(value.reviewerProvenance[0].sessionId, 'child-fresh')
  assert.equal(h.getState().checkpoint.evidence.find(item => item.id === 'E2').provenance.verified, true)
  assert.equal(completeAction(h), undefined)
})

test('team budgets still fire while workers are running (time and round budgets win)', async () => {
  const roundH = await harness({ preset: 'sustain-team' })
  roundH.setConfig({ rounds: 1, concise: true })
  startGoalWindow(roundH)
  roundH.goal.roundsStarted = 1
  roundH.setTeamRunning(1)
  await roundH.handlers['agent/turn-stopping']({
    agent: roundH.agent, turn: 1, signal: new AbortController().signal,
  })
  assert.equal(roundH.pauses.length, 1)
  assert.match(roundH.steers.at(-1).content[0].text, /round-budget/)

  const timeH = await harness({ preset: 'sustain-team' })
  timeH.setConfig({ minutes: 1, rounds: 100, concise: true })
  startGoalWindow(timeH, { now: Date.now() - 120000 })
  timeH.setTeamRunning(1)
  await timeH.handlers['agent/turn-stopping']({
    agent: timeH.agent, turn: 1, signal: new AbortController().signal,
  })
  assert.equal(timeH.pauses.length, 1)
  assert.match(timeH.steers.at(-1).content[0].text, /time-budget/)
})

test('team turn-stopping nudges Lead when an active task owner is no longer reachable', async () => {
  const h = await harness({ preset: 'sustain-team' })
  h.setConfig({ depth: 0, teamDelegationBoost: false })
  startGoalWindow(h)
  recordPlan(h, 1)
  h.feed('turn/start', { turn: 2 })
  recordRound(h, { turn: 2, digest: 'd1', status: 'pass' })
  h.setTeamTasks([{ id: 'T1', status: 'in_progress', ownerId: 'ghost-worker', ownerName: 'ghost' }])
  await h.handlers['agent/turn-stopping']({ agent: h.agent, turn: 2, signal: new AbortController().signal })
  assert.match(h.steers.at(-1).content[0].text, /Team task owner check.*T1\(ghost\)/s)
  assert.match(h.steers.at(-1).content[0].text, /team_task_update\(action="reassign"/i)

  const live = await harness({ preset: 'sustain-team' })
  live.setConfig({ depth: 0, teamDelegationBoost: false })
  startGoalWindow(live)
  recordPlan(live, 1)
  live.feed('turn/start', { turn: 2 })
  recordRound(live, { turn: 2, digest: 'd1', status: 'pass' })
  live.setSubagentEntries([{
    kind: 'child', id: 'child-live', parentId: 'session-sustain-test', depth: 1,
    path: 'worker', name: 'worker', mode: 'continuable', label: 'work', activity: 'inactive', hasChildren: false,
  }])
  live.setTeamTasks([{ id: 'T1', status: 'in_progress', ownerId: 'child-live', ownerName: 'worker' }])
  await live.handlers['agent/turn-stopping']({ agent: live.agent, turn: 2, signal: new AbortController().signal })
  assert.equal(live.steers.length, 0)
})

test('guard derives progress from new evidence instead of trusting the declared flag', async () => {
  const h = await harness()
  assert.equal(h.definition.stateVersion, 10)
  h.setConfig({ depth: 1, noProgress: 2, steerPerTurn: 2 })
  startGoalWindow(h)
  recordPlan(h, 1)
  h.feed('turn/start', { turn: 2 })
  recordRound(h, { turn: 2, digest: 'd1', status: 'fail', declaredProgress: 'new' })
  assert.equal(h.getState().checkpoint.progress, 'new')
  assert.equal(h.definition.wire.view(h.getState()).noProgressStreak, 0)

  h.feed('user/message', { source: { kind: 'goal', round: 1 } })
  h.feed('turn/start', { turn: 3 })
  recordRound(h, { turn: 3, digest: 'd1', status: 'fail', declaredProgress: 'new' })
  assert.equal(h.getState().checkpoint.progress, 'none')
  assert.equal(h.definition.wire.view(h.getState()).noProgressStreak, 1)

  h.feed('user/message', { source: { kind: 'goal', round: 2 } })
  h.feed('turn/start', { turn: 4 })
  recordRound(h, { turn: 4, digest: 'd2', status: 'fail', declaredProgress: 'new' })
  assert.equal(h.getState().checkpoint.progress, 'new')
  assert.equal(h.definition.wire.view(h.getState()).noProgressStreak, 0)

  h.feed('user/message', { source: { kind: 'goal', round: 3 } })
  h.feed('turn/start', { turn: 5 })
  recordRound(h, { turn: 5, digest: 'd2', status: 'fail', declaredProgress: 'new' })
  h.feed('user/message', { source: { kind: 'goal', round: 4 } })
  h.feed('turn/start', { turn: 6 })
  recordRound(h, { turn: 6, digest: 'd2', status: 'fail', declaredProgress: 'new' })
  assert.equal(h.definition.wire.view(h.getState()).noProgressStreak, 2)
  await h.handlers['agent/turn-stopping']({
    agent: h.agent, turn: 6, signal: new AbortController().signal,
  })
  assert.equal(h.blocks.at(-1).reason.code, 'sustain-no-progress')
  assert.match(h.steers.at(-1).content[0].text, /blocked by the sustain guard/)
})

test('solo completion guard requires a plan, fresh all-pass evidence and the self-review depth', async () => {
  const h = await harness()
  h.setConfig({ depth: 2 })
  assert.match(completeAction(h), /no acceptance plan/i)

  h.feed('turn/start', { turn: 1 })
  recordPlan(h, 1)
  assert.match(completeAction(h), /no fresh round checkpoint/i)

  h.feed('turn/start', { turn: 2 })
  recordRound(h, { turn: 2, digest: 'd1', status: 'fail' })
  assert.match(completeAction(h), /acceptance is not all pass/i)

  recordRound(h, { turn: 2, callId: 'round-2', digest: 'd1', status: 'pass' })
  assert.match(completeAction(h), /self-review depth is 2/i)

  h.feed('user/message', { source: { kind: 'goal', round: 2 } })
  h.feed('turn/start', { turn: 3 })
  recordRound(h, { turn: 3, digest: 'd2', status: 'pass' })
  assert.equal(completeAction(h), undefined)
})

test('optional guard command verification reruns plan checks and blocks completion on failure', async () => {
  const h = await harness()
  h.setConfig({ depth: 0, guardVerifyCommands: true })
  h.feed('turn/start', { turn: 1 })
  recordPlan(h, 1)
  h.feed('turn/start', { turn: 2 })
  const round = {
    kind: 'round', summary: 'Guard verification attempt',
    criteria: [{ id: 'A1', text: 'tests pass', check: 'npm test', status: 'pass', evidenceRefs: ['E1'] }],
    evidence: [{ id: 'E1', kind: 'command', detail: 'npm test', result: 'pass', digest: 'd1' }],
    progress: 'new', next: 'complete',
  }
  h.setShellResults([{ exitCode: 1, stdout: '', stderr: 'failed test' }])
  const failed = await recordRoundWithProvenance(h, round, { turn: 2, callId: 'guard-fail' })
  assert.equal(failed.guardEvidence.length, 1)
  assert.equal(failed.guardEvidence[0].passed, false)
  assert.equal(failed.guardEvidence[0].exitCode, 1)
  assert.match(failed.guardEvidence[0].outputDigest, /^[0-9a-f]{32}$/)
  assert.match(failed.message, /guard-run command verification did not pass/i)
  assert.match(completeAction(h), /guard-run command verification did not pass/i)
  assert.match(h.toolExecutions.at(-1).calls[0].name, /^(pwsh|bash)$/)
  assert.equal(JSON.parse(h.toolExecutions.at(-1).calls[0].arguments).command, 'npm test')

  h.feed('user/message', { source: { kind: 'goal', round: 1 } })
  h.feed('turn/start', { turn: 3 })
  h.setShellResults([{ exitCode: 0, stdout: 'all passed' }])
  const passed = await recordRoundWithProvenance(h, { ...round, summary: 'Guard verification retry' }, { turn: 3, callId: 'guard-ok' })
  assert.equal(passed.guardEvidence[0].passed, true)
  assert.equal(h.getState().checkpoint.guardEvidence[0].passed, true)
  assert.equal(completeAction(h), undefined)
})

test('records the last stop reason across resume and clears it only for a newly created goal', async () => {
  const h = await harness()
  startGoalWindow(h)
  h.feed('user/message', {
    source: { kind: 'sustain-guard' },
    content: [{ type: 'text', text: '[sustain guard] STOP ... blocked by the sustain guard (sustain-no-progress).' }],
  })
  assert.equal(h.definition.wire.view(h.getState()).lastStop.reason, 'sustain-no-progress')
  assert.equal(h.getState().steerCount, 1)

  h.feed('goal/change', {
    operation: 'resume',
    goal: { id: 'G1', revision: 2, objective: 'resume', phase: 'active', maxGoalRounds: 256 },
    roundsStarted: 0, createdAt: Date.now(), updatedAt: Date.now(),
  })
  assert.equal(h.definition.wire.view(h.getState()).lastStop.reason, 'sustain-no-progress')

  h.feed('goal/change', {
    operation: 'block',
    goal: {
      id: 'G1', revision: 3, objective: 'blocked', phase: 'blocked', maxGoalRounds: 256,
      blockedReason: { code: 'time-budget', message: 'deadline reached' },
    },
  })
  assert.equal(h.definition.wire.view(h.getState()).lastStop.reason, 'time-budget')

  h.feed('goal/change', {
    operation: 'create',
    goal: { id: 'G2', revision: 1, objective: 'new goal', phase: 'active', maxGoalRounds: 256 },
    roundsStarted: 0, createdAt: Date.now(), updatedAt: Date.now(),
  })
  assert.equal(h.definition.wire.view(h.getState()).lastStop, null)
})
