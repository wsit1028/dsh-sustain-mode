# Changelog

All notable changes to this project are recorded here. The project follows
[Semantic Versioning](https://semver.org/).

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
