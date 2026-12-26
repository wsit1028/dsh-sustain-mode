# Architecture

`dsh-sustain-mode` is a DSH bundle with a small root plugin, a preset-mounted
Host guard, and a browser UI.

## Files

| File | Role |
|---|---|
| `index.js` | Root bundle plugin. A no-op loader anchor. |
| `cordis.patch.yml` | Inserts `sustain-bundle` and the `sustain-solo` / `sustain-team` agent presets. Each preset mounts `dsh-sustain-mode/guard` with its defaults. |
| `sustain.js` | Host plugin. Registers the session projection, `/sustain` command, guard hooks, tools, prompt sections and runtime settings. |
| `client.js` | Browser module. Registers the three main `conversation.view` tabs and a `sidebar.right.pane.tab`; reads the `sustain` projection. |
| `search-core.js` | Self-contained multi-engine search orchestration. Imports only the vendored adapters below. |
| `vendor/dsh-free-search/` | MIT-licensed engine adapters and helpers copied from dsh-free-search 1.3.3. |
| `test/` | Offline host and release-manifest tests. |

## State

The `sustain` session projection is a pure fold over DSH events already present
in the session log:

- `agent-preset/selected` determines which preset (if either) is active.
- `command/run` for `/sustain config` / `reset` / `say` stores settings and
  user steering.
- goal, tool-call, turn and approval events feed the checkpoint, progress,
  budget and audit views.
- `sustain_checkpoint` calls are recorded through normal tool-call events, not a
  private event type.
- `tool/result.meta` for `sustain_checkpoint` carries the verified reviewer
  provenance (`kind: "sustain-checkpoint"`, `reviewerProvenance`); the
  projection merges it into the matching checkpoint's review evidence.

`viewOf(state)` produces the client-safe view. The current projection
`stateVersion` is `10`; if the state shape changes, bump it so the replay cache
is rebuilt. No process-local state is authoritative.

The projection also keeps `lastStop` (derived from guard stop messages and
goal pause/block/complete transitions) and `lastSearch` (the most recent
`enhanced_search` metadata snapshot). Neither adds a new session event type:
both are folded from existing `user/message`, `goal/change`, and `tool/result`
events.

Round outcomes store evidence fingerprints (`evidenceKeys`). A checkpoint's
effective progress is `new` only when the model declared `new` and at least one
fingerprint is absent from earlier outcomes in the same goal window; duplicate
evidence is recorded as `none`. This keeps the no-progress budget from depending
on the model's self-report alone.

## Guard flow

The Host plugin registers a tool guard and turn-stopping handler:

1. The tool guard rejects `update_goal(action="complete")` until a plan, a
   fresh all-pass round checkpoint, enough consecutive green rounds and (for
   team mode) no active tasks/workers and a passing review evidence exist. When
   `guardVerifyCommands` is enabled it also requires passing guard evidence for
   every passing criterion whose plan `check` is non-empty.
2. The turn-stopping handler checks wall-clock/round/no-progress budgets first
   (even while team workers run), requests missing plans/checkpoints, steers on
   stalled work, and pauses or blocks the goal before letting a round end.
3. Every guard action is a normal DSH steer or goal transition with its own
   source. User steering is never spoofed.
4. The approval listener is prepended to the approval chain and re-arms the
   approval policy before each step. `review` uses a strict JSON LLM review and
   fails closed on malformed output or timeout.

The loop is DSH scheduling across model requests. It is not provider-native
persistent reasoning and does not claim UAC/OS privilege boundaries.

## Optional guard-run acceptance checks

With `guardVerifyCommands: true` (default `false`), `sustain_checkpoint` calls
the session shell tool through `ctx.tools.execute` for each plan criterion that
is marked `pass` this round and has a non-empty `check`. It runs at most five
checks, each capped at 30s with a 60s total budget, and treats exit code 0 with
no timeout and no sandbox denial as a pass. The result stores the exit code,
flags, a 32-hex-character SHA-256 output digest and a short detail (not the
full stdout/stderr). Results travel in `tool/result.meta.guardEvidence` and are
folded into `checkpoint.guardEvidence`; the normal completion guard requires
them for all applicable criteria. Commands execute real workspace code under
the agent's existing DSH permission/approval/sandbox path; the plugin does not
escalate.

## Team mode

`sustain-team` is an explicit preset. On `agent/pre-step` the Host plugin calls
`ctx.agentTeams.setEnabled(agent, true)`. DSH Agent Teams supplies the shared
task board and subagent tools; this plugin adds:

- a `teamMaxWorkers` guard for `subagent`/`subagent_fork`,
- a `teamMaxTasks` guard for `team_task_create`,
- completion gates for active tasks, running workers and failed review evidence,
- reviewer provenance verification on `kind="review"` evidence: the named
  reviewer must be a descendant in the current subagent tree, its own
  `subagent/descriptor` must name a provider with `inheritsParentContext: false`
  (not `fork`), it must not be the Lead, and it must own no non-deleted
  write-scoped team task. The result is persisted through the checkpoint's tool
  result metadata; the completion gate accepts only verified passing reviews.
- optional `teamDelegationBoost` runtime guidance and a one-time turn-stopping
  nudge when no task or worker exists yet.
- a turn-stopping owner reaping reminder: active tasks whose owner is neither
  a live Agent nor a reachable member of the current subagent tree get a Lead
  nudge to reassign, release or delete them. The plugin never changes the task
  board automatically.

`write_scopes` is advisory and the working directory is shared; the Lead must
serialize writers. There is no automatic worktree or merge isolation.

## Search

`enhanced_search` never calls another search plugin or `web_search`. Search
core builds a language-aware engine chain, applies failure classes/cooldowns,
supports sequential fallback and concurrent `multi` merging, and deduplicates
by normalized URL with a `seenIn` list. `timeRange` is restricted to engines
that support it. Results are returned inside an untrusted-web-content block.

Engine results are cached in process memory per session and goal window for
15 minutes, keyed by normalized final keyword, engine, fallback, language,
safe-search, timeRange and maxResults; a hit skips the engine call and reports
`Cache hits`. The cache is capped at 64 entries, is cleared on restart, and is
not consulted after the goal window changes. Query rewriting and clarification
still run before a cache lookup.

`searchPromptMode` chooses `fast` (rules only), `auto` (one rewrite), `deep`
(rewrite + critic), or `ask` (clarifier + native `ask_user_question` via
`ctx.tools.execute` before rewriting). All LLM rewriting is optional and
fail-opens to the cleaned query while the search itself still runs.

`enhanced_search` returns an internal `{ text, lastSearch }` value. The model
still sees only `text` through `output.render`; `presentationMeta` persists
`lastSearch` on `tool/result.meta` (`kind: "sustain-search"`). `lastSearch`
contains the engine names actually used, cache hits, planned and attempted
query counts, clipped search notes, and `searchHealthSnapshot()` from
search-core: all 11 concrete engines with `ready`/`cooling`, failure class,
absolute `until` and the process-local cooldown count. The snapshot is also
returned when every query fails (the tool result reports failure text without
throwing away the health metadata). Cooldowns stay process-local and clear on
restart; the panel is a last-search snapshot, not a live countdown.

## Observability and diagnostics

The Loop view's team usage panel reads DSH's built-in `agentTeam` and
`subagentCatalog` projections; it adds no parallel task/usage store and covers
direct children only. Per-task statuses and per-worker owned counts are
derived client-side; no token usage is estimated.

The Progress view can copy a JSON run report built from the sustain view and
goal projection. It includes budgets, stop reason, retained
history counts (with the 24-entry limit flag), the current checkpoint and last
retained round, criterion statuses, reviewer/guard verification flags and
enumerated reason codes, and a search health summary. It deliberately excludes
session ids, the objective, raw command checks/outputs/digests and excerpts,
free-form reviewer failures, and search query/notes text.

## Verification

`npm test` runs offline. `npm run check` runs syntax checks. The manifest tests
verify package metadata, the two preset blocks and their guard defaults,
locale parity, exported resources and release files. No browser screenshot can
substitute for manual DSH verification; use the instructions in README.md.
