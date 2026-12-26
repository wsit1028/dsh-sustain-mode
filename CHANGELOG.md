# Changelog

All notable changes to this project are recorded here. The project follows
[Semantic Versioning](https://semver.org/).

## [1.3.0] - 2026-12-26

### Added

- **Team usage panel.** The Loop view reads DSH's live `agentTeam` and
  `subagentCatalog` projections and shows task counts (pending, in progress,
  completed, unowned) plus each direct child's mode, label, creation age and
  owned task counts. It does not add a parallel task store, does not claim live
  process activity from task state, and explicitly notes that no token usage is
  estimated without a measured window statistic.
- **Engine health panel.** `enhanced_search` now records a structured
  `lastSearch` snapshot through `tool/result` presentation metadata: engine
  names, cache hits, planned vs attempted query counts, last search notes, and
  all 11 engines' process-local cooldown status/failure class/until. The
  snapshot is recorded even when every query fails. The Loop view shows the
  snapshot and clearly labels it as last-search-only, in-process and cleared
  on restart.
- **Copyable run report.** The Progress view has a "Copy run report" action
  with plugin/state version, goal phase, stop reason, budget usage, checkpoint
  counts (retained history count, truncation flag, current checkpoint and last
  retained round), latest criterion statuses, reviewer-provenance flags and
  reason codes, guard exit status and search health summary. Session ids, raw
  command checks/output digests/text, free-form reviewer errors, search
  queries/notes and the objective are omitted.
- `lastStop` tracks guard stop reasons (time/round budget, no-progress,
  no-plan, no-checkpoint) and goal pause/block/complete transitions and is
  shown in the Loop/Progress views; it survives a resume and clears for a
  newly created goal.

### Changed

- Projection `stateVersion` is now 10.
- `enhanced_search` returns a structured value internally (`text` + metadata)
  while its model-facing rendered text remains unchanged.
- Added tests for search health, structured search metadata folding, and
  failed-search metadata, plus stop-reason tracking across resume.

## [1.2.0] - 2026-12-24

### Added

- **Optional guard-verified command evidence.** With the new
  `guardVerifyCommands` setting (default off), a round checkpoint re-runs the
  executable `check` command of every criterion reported `pass` through the
  session's shell tool (`pwsh` on Windows, `bash` elsewhere). It runs at most 5
  checks, 30 seconds each and 60 seconds total, requires exit code 0 (not
  timed out or sandbox-denied), records the exit code and a SHA-256 output
  digest, and blocks `update_goal complete` until every check-backed passing
  criterion has guard evidence that passed. This is explicit code execution in
  the workspace, not a read-only check; commands follow DSH permission,
  approval and sandbox policy and never auto-escalate.
- **Task-owner reaping reminder.** Team turn-stopping now detects active tasks
  whose `ownerId` is neither a live Agent nor a reachable member of the current
  subagent tree, and nudges the Lead to reassign (`team_task_update`, action
  `reassign`, using a live session id) or release/delete obsolete tasks. It
  never mutates the task board itself.
- `guardVerifyCommands` is exposed in the Loop category's advanced parameters,
  with the guard-evidence results shown in the checkpoint and history views.

### Changed

- Projection `stateVersion` is now 9.

## [1.1.0] - 2026-12-24

### Added

- **Reviewer provenance.** `kind="review"` evidence can name a `reviewer`; the
  checkpoint tool resolves that name against the current DSH subagent tree,
  reads the child's own `subagent/descriptor`/provider to distinguish a fresh
  spawn from an inherited-context fork, rejects the Lead and write-scoped task
  owners, and persists the result through `tool/result` presentation metadata.
  The team completion gate now requires a verified passing review; the UI shows
  verified/unverified reviewer status.
- **Window-scoped search cache.** Identical final keyword/settings requests in
  the same goal window reuse in-memory engine results for up to 15 minutes
  (64-entry cap, process memory only) and skip the repeated engine call. Hits
  are reported as `Cache hits`; a new goal window searches again.
- **Trusted publishing workflow.** `.github/workflows/publish.yml` publishes a
  GitHub Release with npm OIDC trusted publishing, provenance, a tag/version
  check, checks, tests, and a pack-content check. No long-lived npm token is
  stored in the repository.
- Complete English README with full parity to the Chinese documentation.

### Changed

- Projection `stateVersion` is now 8.
- `teamRequireReview` now requires a passing review whose reviewer provenance is
  verified. A review without a `reviewer` field, an unknown reviewer, a fork, or
  a reviewer owning a write-scoped task no longer satisfies the gate. Setting
  `teamRequireReview=false` still disables the gate.
- Tests now cover reviewer provenance branches, search cache window scoping,
  and the trusted-publishing workflow.

## [1.0.1] - 2026-12-22

### Fixed

- Team turn-stopping now checks wall-clock and round budgets before letting the
  goal-round driver wait for running workers.
- A round's `progress=new` now requires at least one new evidence fingerprint
  (digest, or normalized kind/result/detail) in the goal window. The model's
  declared flag alone no longer counts; no-progress blocking uses the derived
  value. Projection state version is now 7.
- The test-only search runner hook is now a Symbol instead of an ordinary
  `ctx.searchRunner` property.

### Changed

- Removed the unused DockControl UI component.
- Added a Contributor Covenant 2.1 Code of Conduct and linked it from the
  README files and CONTRIBUTING.
- Updated GitHub Actions checkout/setup-node to their v7 runtimes.
- Added regression tests for team budgets, evidence-derived progress and
  no-progress blocking, and the solo completion gates.

## [1.0.0] - 2026-12-19

First public release.

### Added

- `持续 · 单线` (`sustain-solo`) and `持续 · 多线` (`sustain-team`) DSH agent
  presets, with `/sustain` configuration, status and user steering commands.
- A budgeted goal loop with an acceptance plan, structured checkpoints,
  progress/no-progress guards, wall-clock and round budgets, guarded
  `update_goal complete`, and persisted session projections.
- Three main views beside 对话 / 轨迹: 循环, 进度 and 持续参数, plus a sidebar tab.
  Parameters are grouped into 循环 / 权限 / 搜索 / 团队 categories with GPT-style
  local loop gear presets.
- Super Agent-style team mode using DSH Agent Teams: shared task board,
  subagent workers, worker/task caps, a review-evidence gate, and an optional
  delegation boost that makes the Lead prefer creating teammates. The gate
  checks model-reported review evidence and does not prove reviewer independence.
- Opt-in permission automation (`off` / `ask` / `readonly` / `review` /
  `all`) with a fail-closed LLM reviewer and approval audit display. `all`
  only answers DSH approval requests; it never bypasses Windows UAC.
- Opt-in, self-contained `enhanced_search` with 11 vendored engine adapters,
  language routing, fallback/cooldowns, concurrent multi-source dedupe, and
  four prompt tiers: `fast`, `auto`, `deep`, and `ask` (using DSH's native
  `ask_user_question` tool). It does not require or call `web_search`.
- Localized English and Chinese UI and plugin metadata, a MIT license,
  release documentation, and package/manifest validation tests.

### Fixed

- Active-preset detection no longer relies on the immutable session header.
- Round and checkpoint state is replayed purely from session events, including
  sessions created before the current preset was selected.
- The client now checks the command handler outcome instead of showing success
  for a rejected config, pre-validates numeric ranges, clears stale feedback on
  edits, and includes all team fields in the Reset defaults draft.
- Changing to a non-off permission mode now requires a second confirmation
  click, so editing another settings category cannot silently submit a
  permission escalation.
- Permission, review, search-fallback and team-review copy now states the
  actual boundaries: DSH approvals only, no sandbox change, review may be
  wrong, `multi` ignores `searchFallback=false` for concurrency, and review
  evidence is model-reported rather than verified independence.

### Known limits

- Checkpoint evidence is self-reported by the model and is not a cryptographic
  proof that commands were executed.
- Team workers share one working directory; `write_scopes` is advisory and
  there is no automatic worktree or merge isolation.
- The loop is DSH scheduling, not OpenAI's hosted persistent reasoning. The
  `持续 24h` gear is a 24-hour local loop window.
- UAC and other OS-level security controls remain outside the plugin's reach.
- Search covers 11 common engines, not all dsh-free-search engines or tools.
