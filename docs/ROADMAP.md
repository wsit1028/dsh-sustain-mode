# Roadmap

This file records the agreed direction after the 1.0.1 audit. Items are kept
small enough to verify with offline tests; anything that needs a new DSH
capability or a live UI pass is marked as such.

## Status

- **1.0.0** — first public release (solo/team presets, budgeted goal loops,
  checkpoints, opt-in permissions, self-contained multi-engine search).
- **1.0.1** — fixed budget precedence while team workers run; derived
  progress from new evidence fingerprints; added solo/team guard regression
  tests; removed dead test/UI code.
- **1.1.0** — reviewer provenance and verified review gate; window-scoped
  search result cache; GitHub OIDC trusted-publishing workflow; full English
  README.
- **1.2.0** — optional guard-run command verification (`guardVerifyCommands`,
  default off); team task-owner reaping reminder.
- **1.3.0** — team task/worker usage panels from DSH projections, engine
  health snapshot in the Loop view, copyable operator run report, and derived
  `lastStop` reasons.

## 1.3.0 — observability and team ergonomics (shipped)

1. **Team usage view** — reads DSH `agentTeam` and `subagentCatalog`
   projections (no parallel state store) to show task counts, worker labels/
   modes/created ages and owned task counts. It does not infer live process
   activity or estimate token usage.
2. **Engine health panel** — records the last `enhanced_search` snapshot via
   tool result metadata: engine names, cache hits, last notes, and the
   process-local cooldown status/failure class/until for all 11 engines. It is
   explicitly last-search-only and is cleared on restart.
3. **Operator diagnostics** — Progress view copies a JSON run report with
   budgets, stop reason, checkpoint counts, criterion statuses, reviewer and
   guard verification flags, and search health summary. Raw commands, raw
   outputs, search queries/notes and the objective are omitted.

**Still open from the original 1.3 list:** real UI screenshots in light/dark
and narrow layouts. The desktop screenshot tool used during development
returned `WINDOW_CHANGED`; no visual acceptance was claimed and no
`screenshots.json` was added. This remains a release gate for marketplace
assets.

## 1.4 — experimental isolation (opt-in only)

- **Worktree-per-implementer** using DSH's experimental worktree service.
  Each writer gets a disjoint worktree; the Lead reviews and merges. It must
  remain explicit/opt-in, surface merge conflicts, never silently overwrite a
  shared checkout, and keep the current shared-workspace mode as the default.
- Guarantee worker cleanup/reclaim before the Lead can complete.
- Do not call `write_scopes` a lock until a real lock/merge check exists.

## Later / conditional

- Reviewer provenance for providers outside the in-process DSH subagent tree
  (external ACP/Codex/Claude Code/SDK backends) only when DSH exposes stable
  session or provider identity for them.
- Additional search engines only when a concrete source and license are
  available; keep the self-contained fallback/cooldown behavior and the
  untrusted-content boundary.
- Provider-native persistent reasoning only when the installed DSH/provider
  supports it; the current loop is DSH scheduling across model requests.

## Guardrails for every release

- Budgets and stop conditions always win over work nudges.
- Permission automation stays opt-in, default off; it never bypasses OS/UAC
  controls or changes sandbox policy.
- Guard-verified evidence is opt-in and must not silently execute commands in
  untrusted workspaces; commands follow DSH approval/sandbox policy and never
  self-escalate.
- Do not claim reviewer independence or evidence truth beyond what the guard
  actually checks.
- Update `CHANGELOG.md`, README (both languages), `docs/ARCHITECTURE.md` and
  package version together; run `scripts/check.mjs`, the offline test suite and
  a clean-profile smoke test before release.
