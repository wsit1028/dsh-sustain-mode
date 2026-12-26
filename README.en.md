# Sustain Mode (DSH Sustain mode)

[中文](README.md) · [English](README.en.md) · [Changelog](CHANGELOG.md) · [Publishing guide](docs/PUBLISHING.md) · [Roadmap](docs/ROADMAP.md) · [GitHub repository](https://github.com/wsit1028/dsh-sustain-mode) · Version 1.3.0

Give the current DSH session a **budgeted goal loop with acceptance gates**: every round requests the model again and reviews the previous round's results until acceptance truly passes. It provides two presets: **持续 · 单线（Solo）** (`sustain-solo`) for sequential tasks, and **持续 · 多线（Team）** (`sustain-team`) for parallel division of labor using DSH Agent Teams and Super Agent-style coordination. You can also optionally enable **dangerous permission auto-approval** and **enhanced search**; both features are off by default.

## Install

Requires DSH `0.3.0-rc.1` or a compatible `0.3.x`; running the tests requires Node 20+. The plugin has no npm dependencies at runtime (the search adapters are embedded under the MIT license in `vendor/`).

After publication to npm, you can install it as follows:

```powershell
dsh plugin add dsh-sustain-mode@1.3.0
```

Before publication, you can also install from [GitHub source](https://github.com/wsit1028/dsh-sustain-mode), or choose a local directory under **Plugins → Add plugin**; see [docs/PUBLISHING.md](docs/PUBLISHING.md). If you encounter stale session cache after installation, restart DSH completely once.

## Getting started

1. Create a new session and choose **持续 · 单线（Solo）** (`sustain-solo`) or **持续 · 多线（Team）** (`sustain-team`) in the mode picker.
2. Enter the following in the input box: `/goal fix …, until npm test passes completely`. `/goal` is still provided by DSH's goal stack.
3. The plugin registers three tabs next to **对话 / 轨迹** (Chat / Trace) at the top of the session: **循环** (Loop — status and controls), **进度** (Progress — checkpoint timeline), and **持续参数** (Sustain params — all adjustable settings). They all open directly in the main view; opening them in an ordinary session shows a prompt to select a Sustain preset first.
4. In **持续参数**, change settings and click **Apply**. Settings are saved to this session through the `command/run` event of `/sustain config {...}`, and survive session restore and fork. The interface is pushed in real time by the `sustain` session projection.
5. **Concise efficiency** (`简约高效`) is on by default: guard nudges and checkpoint receipts are shorter, and the params page tucks secondary options under **Advanced parameters**; turn it off to restore full prompts and the expanded state. The top tabs and the dangerous-permission category are always visible.

## All settings

| Setting | Allowed values / default | Actual effect and when it takes effect |
|---|---|---|
| Time limit (minutes) | 1–1440, default 60 | Wall-clock time counted from the start of the goal window; at the next `agent/turn-stopping` boundary the guard pauses the goal. Tool calls already in progress may go over the limit before stopping. |
| Sustain depth | 0–4, default 2 | After all acceptance criteria pass, how many consecutive all-pass round checkpoints are still required before `update_goal complete` is allowed. 0 disables extra self-review; 1–4 become progressively stricter. Reflected immediately in each complete guard and checkpoint receipt. |
| Automatic rounds per window | 1–100, default 12 | Limits the number of automatic rounds of `goal-round-driver`; the guard pauses when the limit is reached. Takes effect at the next round boundary. |
| Consecutive no-progress limit | 1–10, default 3 | How many consecutive rounds without a **new evidence fingerprint** block the goal. A model declaration of `progress=new` counts only when there is at least one new evidence digest (or kind/result/detail); the guard does not trust the self-reported value alone. Takes effect at the next turn-stopping decision. |
| Guard nudges per turn | 0–4, default 2 | Maximum number of `sustain-guard` steers the guard may insert in the same turn (add a plan, add a checkpoint, change method, keep self-checking). Takes effect next turn. |
| Concise efficiency | `true` (default) / `false` | When on, guard nudges and checkpoint receipts are shorter; the Loop tab hides secondary “recent rounds / nudges” statistics; the params page tucks secondary items under **Advanced parameters**. Takes effect next turn / next prompt assembly. |
| Permission mode `permissionMode` | `off` (default) / `ask` / `readonly` / `review` / `all` | See the next section. On Apply, immediately switches this session's approval policy to `ask` (`off` restores the recorded permission preset); actual approval happens on each subsequent permission request. |
| Safety review timeout (seconds) | 5–120, default 20 | Timeout for calling the safety reviewer in `review` mode; on timeout, no model route, or an answer that is not valid JSON, **deny** (fail closed). Takes effect on the next automated review. |
| Enhanced search `enhancedSearch` | `false` (default) / `true` | When on, the model gets the `enhanced_search` tool; calling it while off returns an error. Runtime settings and guarded tool checks for the next model step take effect. |
| Keyword count `searchQueries` | 1–5, default 3 | Maximum number of precise keyword queries generated per rewrite; the prompt requires no more than this value. Takes effect on the next `enhanced_search` call. |
| Reference current goal and checkpoint `searchUseGoal` | `true` (default) / `false` | Whether to add the goal objective and the latest checkpoint summary to the context during rewriting. Takes effect on the next rewrite. |
| Rewrite style `searchStyle` | `precise` (default) / `explore` | `precise` favors high-distinctiveness keywords; `explore` covers synonyms and alternate phrasings. Takes effect on the next rewrite. |
| Search prompt tier `searchPromptMode` | `fast` / `auto` (default) / `deep` / `ask` | `fast` only performs cleanup without calling an LLM; `auto` performs one LLM keyword rewrite; `deep` rewrites and then has a critic review the result; `ask` first decides whether clarification is needed, asks through DSH's native `ask_user_question` when necessary, and rewrites after receiving the answer. Takes effect on the next `enhanced_search`. |
| Search engine `searchEngine` | `auto` (default) / `multi` / `bing` / `ddg` / `ddg-lite` / `searxng` / `anysearch` / `exa` / `tavily` / `keenable` / `firecrawl` / `parallel` / `you` | `auto` selects an order by language and falls back; `multi` queries multiple sources concurrently, then deduplicates and merges; you can also specify a preferred engine. The tool's `engine` parameter can override it per call. |
| Fallback on failure `searchFallback` | `true` (default) / `false` | Whether to continue sequential fallback when an engine errors or returns 0 results; when off, `auto` or a named engine uses only the head of the chain. The concurrent multi-source requests of `multi` are unaffected by this option. |
| Safe search `searchSafe` | `off` (default) / `moderate` / `strict` | Passed to the Bing / DuckDuckGo adapters that support this parameter; other engines ignore it. |
| Search language `searchLang` | `zh` (default) / `en` | Determines Bing's Accept-Language, the `auto` routing order, and the fetch request language. |
| Search budget `searchTimeoutSec` | 5–120 seconds, default 30 | Shared time budget for all engine stages of one `enhanced_search`; when it expires, returns the results already obtained. |
| Active worker cap `teamMaxWorkers` | 1–8, default 3 | Concurrently running subagent slots in `sustain-team`; at the cap, the guard denies new `subagent` / `subagent_fork` calls. |
| Task board cap `teamMaxTasks` | 1–100, default 24 | Total number of undeleted team tasks; at the cap, the guard denies `team_task_create`. |
| Require passing review evidence before completion `teamRequireReview` | `true` (default) / `false` | When on, the most recent checkpoint for a team completion with `update_goal complete` must contain evidence with `kind="review"`, `result="pass"`, and verified provenance (with a `reviewer`). The guard checks that the reviewer is a fresh spawn child session in the current subagent tree, is not the Lead, and has no team task with `write_scopes`; it does not verify the review content or the truth of the evidence. |
| Boost delegation to subagents `teamDelegationBoost` | `true` (default) / `false` | The multi-line Lead more actively uses the task board and subagent delegation: strengthens runtime guidance; when team work has started but no task or teammate exists yet, the guard nudges once; does not force creating a subagent for every small task. |
| Guard reruns acceptance commands `guardVerifyCommands` | `false` (default) / `true` | When explicitly enabled, acceptance criteria reported `pass` this round that have a non-empty `check` in the plan are actually re-run by the guard through the current session's shell tool: at most 5 checks, 30 seconds each, and 60 seconds total; passing requires exit code 0 with no timeout or sandbox denial, and the exit code and an output SHA-256 digest are recorded. `update_goal complete` requires these reruns to pass as well. Enable only in a trusted workspace. |

Default configuration:

```json
{"minutes":60,"depth":2,"rounds":12,"noProgress":3,"steerPerTurn":2,"concise":true,
 "permissionMode":"off","reviewTimeoutSec":20,
 "enhancedSearch":false,"searchQueries":3,"searchUseGoal":true,"searchStyle":"precise",
 "searchEngine":"auto","searchFallback":true,"searchSafe":"off","searchLang":"zh",
 "searchPromptMode":"auto","searchTimeoutSec":30,
 "teamMaxWorkers":3,"teamMaxTasks":24,"teamRequireReview":true,"teamDelegationBoost":true,
 "guardVerifyCommands":false}
```

`/sustain config {...}` supports fields with the same names; `/sustain reset` restores defaults; `/sustain status` returns the projection JSON.

## Dangerous permission auto-approval

> This is a dangerous feature that is enabled only by explicit choice. It is `off` by default. Before enabling it, make sure the task, workspace, and model in use are all something you trust.

The Permissions page always displays the system-level permission warning: **UAC / administrator permissions are not covered by “Allow all”; when you need such permissions, run DSH as administrator.**

When the permission mode changes on the parameters page and the new value is not `off`, the page asks you to click **Confirm apply** one more time, so that finishing search or team settings in another category does not accidentally submit a permission escalation. The confirmation only affects DSH approvals in this session; it does not change the sandbox. `review` adds one extra call to the current model per request and may misjudge; when no alternative route exists, it blocks that goal and waits for you to handle it.

DSH's ordinary permission flow is controlled by the `approval` policy. `never` rejects directly before reaching any responder, so merely registering a “stand-in answerer” is not enough. In non-`off` modes, this plugin:

1. Switches the current session's approval policy to `ask` (so permission requests can enter the responder chain), and ensures that policy again takes effect on every `agent/pre-step`;
2. Registers an `approval/request` responder with `{ prepend: true }`, deciding `allowed-once` / `rejected` / handing back to `next()` according to the selected mode;
3. When disabled, sets the permission mode back to `off` and restores the permission preset recorded before enabling through `permissionPresets.set(session, recorded permission/preset)` (the approval policy returns to the value of that preset, e.g. Full access corresponds to `never`).

This plugin does not change the sandbox mode and does not bypass operating-system UAC. **“Allow all” only automatically answers DSH's `approval/request` permission requests**; if you actually use UAC, Windows system-level elevation, or other independent security controls, the Windows prompt or the system still decides, and AI cannot bypass it. If you want to open up the file sandbox as well, choose DSH's Full access (`danger-full-access`) preset separately.

### Five permission modes

| Value | UI name | Behavior |
|---|---|---|
| `off` | Off | Do not intercept approvals; restore the recorded original permission preset. Default. |
| `ask` | Human confirmation | Switch the approval policy to `ask`, but automatically approve no requests; requests go back to the ordinary permission UI for you to confirm. |
| `readonly` | Read-only allowlist | Automatically allow only built-in observation/query tools: `read`, `read_image`, `glob`, `grep`, `list_agents`, `job_list`, `job_output`, `weather`, `web_search`, `web_fetch`, `advanced_search`, `platform_search`, `domain_search`, `scholar_fulltext`, `scholar_citations`, `cache_search`. Other requests go back to you for confirmation. |
| `review` | Auto review | Uses a “safety reviewer” (the current session's model route, called separately through `ctx.llm.stream`) to review first and then decide; it does not treat the request as already approved. |
| `all` | Allow all | Directly returns `allowed-once` for every `approval/request` in this session, with no per-request confirmation. |

These modes draw on common tiered permission-control designs (human confirmation → read-only/within-workspace → auto review → allow all); DSH's built-in experimental Auto review also reflects low/medium/high risk and fail-closed principles. Here, `review` is **this plugin's own** approval reviewer and does not reuse DSH's Auto permission preset.

### How automated review decides

The automated reviewer's system prompt requires it to return only one JSON object (it is not a tool and performs no actions):

```json
{"risk":"low|medium|high","decision":"allow|redirect",
 "consequence":"...","outcome":"...","efficiency":"...","alternative":"..."}
```

It uses the current goal, tool name under review, request rationale, raw parameters of the corresponding `tool/call`, working directory, round, and latest checkpoint summary to assess:

- **Consequence**: what will be changed/deleted/exposed, whether it is reversible, its scope, and whether system- or administrator-level permissions are needed;
- **Outcome**: what actual progress it makes toward the current goal;
- **Efficiency**: whether the benefit is proportionate to the time, cost, and extra risk, and whether a lower-privilege route exists.

Rules: `allow` is only for low risk, or for medium risk with bounded scope that the current goal clearly needs and for which there is no obviously safer route. High risk may only be `redirect`. A response containing `high + allow` is treated as invalid and handled as a failed review (fail closed).

On `redirect`:

- If `alternative` gives a feasible method or substitute: this request returns `rejected` (it will not execute); then a `[sustain guard]` message sends the consequence/outcome/efficiency and the alternative route to the main model so it can switch to that method; the goal is not blocked.
- If there is no substitute, have `alternative` begin with `NONE`: the request is still rejected, the guard requires the model to stop this path and explain to the user, and the goal is blocked with `sustain-permission-dead-end`, waiting for `/goal resume` or user instruction.
- Reviewer timeout, no route, invalid JSON, duplicate/contradictory fields, etc.: **fail closed** — reject and tell the model through a steer to use a narrower or safer method; one infrastructure failure does not block the goal.
- After denial, an unchanged retry is not allowed; each time the model calls again, the request is reviewed again (unless settings such as `all`/`off` are used instead).

### Traceable records

- Every DSH approval request and decision is persisted by the official `approval/asked` / `approval/decided` events (with `toolName`, `callId`, request rationale, and outcome); this is the authoritative audit record.
- **Permission decisions** below **Sustain params** reads the latest 30 entries from the `sustain` projection; it shows the tool name, time, mode at the time, outcome, and whether it was **auto-approved**. `Auto-approved` is a marker derived from “the mode at request time + outcome + the read-only allowlist.”
- Official logs still retain the full history; this plugin keeps only the latest 30 entries in the projection. Permission requests that you expand after turning off automatic mode also appear in the record (marked with the mode at the time), but are not counted as auto-approved.

### Important limitations

- It cannot automatically click or bypass the **Windows UAC secure desktop**, nor bypass elevation checks outside DSH. What can be automatically allowed is DSH-level `approval/request`. If administrator privileges are needed, you can run DSH or its terminal as administrator in advance, or confirm UAC yourself; this is not something the plugin can replace.
- `all` is extremely high risk; `review` can still misjudge or wrongly allow, and its extra model call consumes tokens. `review` receives only the tool name, raw JSON parameters, and a summary, and does not necessarily see complete file contents or the real runtime environment; it is an auxiliary gate, not a trust proof.
- Switching permission modes rewrites the session approval policy; if you manually switch `/permission` while an automatic mode is active, the next model step re-ensures `ask`. Disabling restores the most recently recorded `permission/preset` (if that record is missing from the log, it cannot be restored automatically; use `/permission` manually).
- This is a single-process, post-hoc guard architecture: an action already executing in the same turn cannot be withdrawn afterward; an already out-of-bounds tool call does not disappear because of a later denial.

## Enhanced search

### Entry point and relationships

When **Enhanced search** is on, the model tool list for the current sustain preset adds **`enhanced_search({query, context?, engine?, timeRange?, maxResults?})`**.

- **Not an upstream dependency**: it does not call or require installation of `dsh-free-search` or any `web_search` tool. `search-core.js` uses the engine adapters taken from dsh-free-search 1.3.3 (MIT; license file included), and then implements this plugin's own routing, fallback, cooldown, deduplication, and merging.
- There are 11 built-in adapters: `bing`, `ddg`, `ddg-lite`, `searxng`, `anysearch`, `exa`, `tavily`, `keenable`, `firecrawl`, `parallel`, `you`. `exa`/`keenable`/`parallel` use the adapters' keyless/MCP paths when no key is present; `firecrawl`/`you`/Bing/DDG and others also support their own keyless paths. API keys are optional, read from the host process's `EXA_API_KEY`, `TAVILY_API_KEY`, `KEENABLE_API_KEY`, `FIRECRAWL_API_KEY`, `PARALLEL_API_KEY`, `YOUCOM_API_KEY` (or `YDC_API_KEY`), `ANYSEARCH_API_KEY`.
- `auto` selects an engine chain by query language (CJK or English) and **falls back sequentially**: for Chinese, priority is `bing → anysearch → exa → tavily → firecrawl → parallel → ddg → searxng → keenable → you → ddg-lite`; for English, priority is `bing → exa → tavily → firecrawl → parallel → anysearch → ddg → searxng → keenable → you → ddg-lite`.
- `multi` queries all applicable engines concurrently and deduplicates by normalized URL; sources matched by multiple engines rank earlier and carry a `seenIn` list. An explicit `engine` parameter overrides this session's setting (fallback starts from that engine); `searchFallback=false` only prevents sequential fallback after failure, while `multi` still queries all applicable engines concurrently.
- Failure classification and cooldown: `quota`/`auth` cool down for 30 minutes, `bot-wall` 60 seconds, `transient` 20 seconds, `invalid-response`/`unknown` 5 seconds; a successful engine immediately unfreezes. Cooldown exists only in the current process and is cleared on restart. The response includes `Search notes` explaining which engine failed and why.
- **Within-window query cache**: multiple queries in the same `enhanced_search` call still merge and deduplicate; across calls, if the final keywords, engine settings, fallback, language, safe search, timeRange, and maxResults are completely identical within the same goal window, reuse in-memory engine results and skip duplicate engine calls. The cache holds at most 64 entries, expires after 15 minutes, exists only in the current DSH process, and is cleared on restart; a new goal window searches again. Keyword rewriting still runs according to configuration (`fast` does not call an LLM), and the cache does not store page bodies. The response shows `Cache hits`.
- This tool does not automatically rewrite the model's direct calls to other search tools. When `enhancedSearch` is off, it returns an explicit error; ordinary search tools are unaffected.
- Results include “the actual keywords searched, engines used, failure notes, and deduplicated source links”; the whole result is wrapped in `<untrusted-web-content>`. It does not replace dsh-free-search's interface or its academic/platform/fetch tools; this version embeds its **multi-engine search core**, not the full 36 engines and plugin settings page.

### Search prompt tiers

The `searchPromptMode` setting controls the depth of keyword optimization within one `enhanced_search`:

| Tier | Behavior |
|---|---|
| `fast` | Does not call an LLM. Uses only deterministic rules to strip prefixes such as “please search for / 请搜索” and trailing punctuation, then sends the cleaned query directly to the engines. |
| `auto` (default) | One LLM rewrite: uses the current session model to turn query/context/goal/checkpoint into 1–5 precise keywords; `searchStyle=precise|explore` and `searchQueries` control direction and count. |
| `deep` | First performs the `auto` keyword rewrite, then hands the candidate list to a separate critic prompt for review, removes low-signal-to-noise queries, and supplements keywords; if the critic fails, the first-round results are kept. One additional model call. |
| `ask` | First has a clarifier decide only “whether it is necessary to ask a clarifying question.” If so, calls DSH's native **`ask_user_question`** through `ctx.tools.execute` to show the normal question card (including optional choices); after receiving the answer, performs keyword rewriting. If the clarifier decides no question is needed, rewrites directly; if the user skips, does not ask again. If `ask_user_question` is unavailable, falls back to the `auto` rewrite and notes that in the result. |

All tiers that call an LLM use a fixed prompt: output only `{"queries":["..."]}`, **do not answer the original question, do not ask back, and do not invent facts**; preserve proper nouns, versions, and error codes; remove colloquialisms such as “please help me search.” When `searchUseGoal=true`, the goal objective and latest checkpoint summary are used only for disambiguation.

The parsing stage trims empty items, deduplicates, caps length (single item ≤500 characters), and limits the count. Model failure, timeout, or invalid JSON does not interrupt the search: it falls back to the deterministically cleaned original query and marks the result with `→ fallback`. A larger `searchQueries` does not guarantee accuracy; the default is 3.

The `ask` tier uses only one native question and does not write the user's answer anywhere outside the persistent log; the question and answer are presented as part of this tool result. The design of `fast`/`auto` follows the “rewrite only, do not execute, do not ask back, retain fallback” principles of [dsh-prompt-rewriter](https://github.com/huaguoxingkong/dsh-prompt-rewriter).

## Sustain · Multi-line (Super Agent team edition)

`sustain-team` is the second explicitly selectable preset (`持续 · 多线`, order 21). It does not automatically upgrade from Solo; if the task has only sequential dependencies, repeated edits to the same file, or a small bug, keep using **持续 · 单线（Solo）**. Its design comes from Super Agent's “persistent coordination layer + isolated execution layer + independent acceptance + structured task board,” combined with DSH's native Agent Teams:

- The Lead holds the sole goal, acceptance table, budgets, checkpoints, and final answer.
- Explorer / Implementer / Verifier are created with ordinary `subagent` (fresh context) or `subagent_fork`. The Verifier should preferentially use `subagent` with fresh context to rerun acceptance.
- The shared task board is provided by DSH's native `team_task_create / team_task_list / team_task_get / team_task_update`; each task has an owner, status, dependencies, and `write_scopes`, and members collaborate through `send_message` / `list_agents` / `wait_agent`.
- On entering `sustain-team`, the Host plugin calls `ctx.agentTeams.setEnabled(agent, true)` on the first `agent/pre-step`, so the user does not need to manually turn on DSH's Team switch.
- The guard reuses all Solo budgets and checkpoint gates, and additionally limits: `teamMaxWorkers` (default 3) blocks `subagent`/`subagent_fork` beyond the concurrency cap; `teamMaxTasks` (default 24) blocks excessive `team_task_create`; before `update_goal complete`, it requires no `pending`/`in_progress` tasks, no running workers, and (by default) a provenance-verified `kind="review"`, `result="pass"` evidence entry in the latest checkpoint. `teamRequireReview=false` can disable this evidence gate.
- **Boost delegation to subagents `teamDelegationBoost` is on by default**: the runtime prompt explicitly asks the Lead, when there are at least two independent workstreams, to proactively create shared tasks and launch Explorer / Implementer / Verifier subagents, leaving decomposition, integration, acceptance, and the final answer to itself; if the team has started but there is no team task and no running worker, the turn-stopping guard reminds the Lead once to delegate (the first plan correction also includes this sentence). This only increases the tendency, not a hard requirement: small tasks that Solo could handle may still be completed directly by the Lead; when disabled, ordinary team guidance is restored without this enhanced prompt and nudge.

The team edition is still subject to the real limitations of DSH Agent Teams: all members share one workspace; `write_scopes` is only an overlap hint, not a file lock; the Lead must coordinate “only one writer per file at a time”; there is no automatic worktree isolation/merge, and no automatic release of a disconnected member's task owner (1.2 only adds a reminder for unreachable owners). `wait_agent` only waits on the inbox; task changes do not wake idle teammates, and `send_message` is needed. These are process guardrails, not a reliability proof. For the implementation structure, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Reviewer provenance (1.1)

Entries in `evidence` with `kind="review"` may carry a `reviewer` field; the value is the full subagent name returned by the `subagent` tool (for example, `reviewer` or `reviewer/checker`), or the Session id of that child session. When `sustain_checkpoint` is written, the plugin will:

1. Resolve the reviewer in the current subagent tree through DSH `subagents.rootOf` / `subagents.listDescendants`; names that cannot be found fail.
2. Read that child session's own `subagent/descriptor` through `sessionQuery.readSession(reviewer)` (ignoring the parent log inherited by fork), take its `provider`, then use `subagents.getProvider(provider).inheritsParentContext` to determine whether the context is fresh; providers that inherit parent context, such as `fork`, fail.
3. Reject the Lead itself, and reject any reviewer that still owns a task with non-empty `write_scopes` on the current task board.

The verification result is written into the `tool/result` event through `sustain_checkpoint`'s display metadata (`meta.kind="sustain-checkpoint"`), then merged by the `sustain` projection into the corresponding evidence's `provenance` fields: `sessionId`, `name`, `provider`, `fresh`, `independent`, `verified`, or a failure reason `reason`. It is therefore replayable, auditable checkpoint data that does not depend on in-process temporary state. The team completion gate accepts only evidence with `result="pass"` and `provenance.verified=true`; the current checkpoint and history summaries on the `Progress` page show “Reviewer verified / not verified.”

This is still a metadata-level independence check: it cannot prove that the reviewer actually ran tests, did not write files elsewhere, or that the evidence content is true; if the implementer did not use tasks with `write_scopes`, or the relevant tasks have been deleted, it may also miss issues. Stronger evidence is left to the optional “guard-verifiable evidence” in 1.2.

### Task owner reaping reminder (1.2)

On `agent/turn-stopping`, a multi-line session checks tasks that are still `pending` / `in_progress` and already have an `owner`: if that owner is not in DSH's live Agent list and is not a reachable member of the current subagent tree, and the turn still has nudge budget, the guard reminds the Lead to reassign with `team_task_update(action="reassign", owner=<live agent session id>)` or to release/delete obsolete tasks. It only reminds; it never edits tasks automatically, and it does not treat an unreadable task board or subagent tree as a lost owner.

### Guard-run acceptance command verification (optional, 1.2)

`guardVerifyCommands` is off by default. When explicitly enabled, `check` must be written as an executable shell command; each round, `sustain_checkpoint(kind="round")` hands the plan criteria whose `check` is non-empty and that are marked `pass` this round to the current session's shell tool (Windows: `pwsh`; other platforms: `bash`) for an actual rerun. At most 5 commands are executed, each capped at 30 seconds, with a 60-second total limit; a timeout, sandbox denial, or launch failure all count as failure. A command passes only with exit code 0. The guard stores only the exit code, timeout/sandbox flags, an output digest (SHA-256 over stdout and stderr together, truncated to the first 32 hexadecimal characters), and a short note; it does not store the full stdout/stderr text.

The rerun results are recorded as `guardEvidence`, independent of model evidence, and merged into the checkpoint projection through `tool/result` metadata. `update_goal complete` checks every criterion that was reported `pass` this round and has a non-empty plan `check`: missing guard evidence or any check that did not pass causes rejection. Criteria without a `check`, or those not marked pass this round, do not trigger a rerun. Commands go through `ctx.tools.execute` and follow the current session's DSH permission/approval and sandbox policies; they do not automatically elevate privileges. However, they execute real workspace code and may modify files or cause other side effects; this is **not a read-only check** — enable it explicitly only in a target workspace you trust.

This feature proves only that “this command exited 0 in this rerun.” It does not prove that the command covers the full meaning of the acceptance criterion, nor that the model's original evidence or the workspace state has not been fabricated; a `check` may be a meaningless command. The model must still follow the evidence-truthfulness requirements.

## Observability (1.3)

### Team usage panel

In multi-line mode, the **Loop** page additionally reads DSH's native `agentTeam` and `subagentCatalog` projections (it does not create a parallel task state). It shows the task board's pending / in-progress / completed / unassigned counts, plus each **direct subagent's** name, mode, labels, creation age in minutes, and number of assigned tasks. It does not infer that “a worker is running” solely from task status, and it does not estimate token usage: the current DSH window has no verifiable token statistics, and the panel explicitly states that usage is not estimated. `wait_agent`, task ownership, and creation information are still only snapshots from DSH projections and cannot replace real process/resource usage. If `agentTeam.failure` is present, the panel shows a notice that the task-board projection reported an error and explains that the numbers above may be only the last valid snapshot.

### Engine health panel

After each `enhanced_search` returns (including when every query fails), the plugin writes a summary of the most recent search into the `sustain` projection through `tool/result` presentation metadata; the search text visible to the model remains unchanged. The engine health panel on the **Loop** page shows planned / attempted keyword counts, engines used, cache hits, each engine's status (ready / cooling, failure class, cooldown deadline), and search notes, covering all 11 concrete engines.

This snapshot reflects only the in-process cooldown table **at the time of the most recent search**: neither the result cache (at most 64 entries) nor cooldown state is persisted to disk, and DSH clears both on restart; the panel is not a live countdown and does not actively refresh the cooldown table. When there are no search records, it shows an empty state.

### Copy run report

The **Progress** page provides a **Copy run report** button that generates a JSON diagnostic snippet containing the plugin/state version, goal phase, last stop reason, budget usage, the number of retained history checkpoints (at most 24 entries, with a truncation flag), the current checkpoint and last retained round, latest acceptance-criterion status, reviewer-provenance verification boolean results / reason codes, guard command exit status, and a search-engine cooldown summary. It does not contain the objective text, session id, raw command text, `check` text, full stdout/stderr, free-form reviewer error text, search keywords, or original search notes/error text; it is suitable for pasting into an issue or feedback. `lastStop` is derived from the guard's stop messages and the goal's pause/block/complete changes; resuming a goal preserves the previous stop reason, while creating a new goal clears it; it is shown on the Loop and Progress pages.

## Gear presets (inspired by GPT's tier model)

At the top of the **Loop** category are one-click buttons to fill in a gear preset; clicking one modifies the draft, and you still need to click **Apply** for it to be written to the session parameters:

| Gear | Time limit | Sustain depth | Rounds | No progress | Nudges |
|---|---:|---:|---:|---:|---:|
| Light | 30 minutes | 1 | 6 | 2 | 1 |
| Standard | 60 minutes | 2 | 12 | 3 | 2 |
| Deep | 120 minutes | 3 | 20 | 3 | 2 |
| XHigh | 240 minutes | 4 | 28 | 4 | 2 |
| Max | 480 minutes | 4 | 40 | 4 | 3 |
| Persistent 24h | 1440 minutes | 4 | 60 | 5 | 3 |

These are **DSH-side loop budget gears**, not model-provider reasoning effort, and they cannot enable OpenAI's native persistent API. They draw on the GPT/Codex design that separates low→high→max reasoning intensity from time-budget-based Long-running/Persistent modes; “Persistent 24h” here is only this plugin's 24-hour loop window (multiple new model requests), not native hosted persistent reasoning. References: [ChatGPT Learn — Long-running work](https://learn.chatgpt.com/docs/long-running-work), [Classmethod — Persistent reasoning](https://dev.classmethod.jp/articles/gpt-6-3-persistent-reasoning-api-codex/).

## Parameter categories and UI

At the top of **Sustain params** are category tabs, showing only one category at a time to reduce long-form noise:

- **Loop**: gear presets, time limit/depth/Concise efficiency, and **Advanced parameters** (rounds, no progress, nudges, permission timeout, engine/search fine-tuning).
- **Permissions**: dangerous permission auto-approval mode, review timeout, and permission approval records.
- **Search**: enhanced search toggle, prompt tier, and advanced search parameters.
- **Team**: appears only in **持续 · 多线（Team）** sessions and shows the active worker cap, task board cap, pre-completion review evidence toggle, and **Boost delegation to subagents**.

These categories are only UI groupings: all changes go into the same draft, and you click **Apply** once at the end. When **Concise efficiency** is true, the secondary **Advanced parameters** are collapsed, and guards and receipts are also shorter.

## Model-side protocol

- First call `sustain_checkpoint(kind="plan")`: 1–5 acceptance criteria (`id` / `text` / `check`).
- Before each round ends, call `sustain_checkpoint(kind="round")`: provide acceptance status, `evidenceRefs`, `evidence`, `progress` (`new` or `none`), and `next`. The guard recomputes `progress=new` as “the model declares new and new evidence fingerprints appear in this window”; duplicate old evidence is recorded as `none`. Beyond `kind="review"` and `result="pass"`, review-type evidence must also provide `reviewer="<subagent full name>"` to be recognized by the team completion gate.
- If `guardVerifyCommands` is enabled, `sustain_checkpoint` uses the session shell tool to re-run the plan criteria whose `check` is non-empty and that are marked `pass` this round; only exit code 0 satisfies the completion gate. Do not put explanatory text in `check`, and do not rely on the guard to automatically elevate privileges or bypass approval.
- `pass` must have a reference to non-empty evidence; `allPass` requires every criterion to pass and all to have evidence.
- After acceptance passes, the condition “consecutive all-pass rounds ≥ sustain depth” must also be satisfied before `update_goal(action="complete")`. The guard uses `ctx.tools.guard` to intercept noncompliant complete calls.
- When the budget/plan/checkpoint is exhausted, the guard first `pause`s or `block`s the goal, then has the model write an unfinished report. Nothing restarts automatically after cancellation/pause; the user needs `/goal resume`.
- After session restore/fork, the goal is disarmed; after the user explicitly runs `/goal resume`, a new budget window opens. Check the workspace and artifacts first, then continue from the last checkpoint.

## User steering

- Typing in the main input box at any time is normal user steering; you can also type in **Message the loop (user correction)** on the **Loop** tab or in the right sidebar, which enters the loop through `/sustain say` (as a `user`-source message).
- `/goal pause` / `/goal resume` / `/goal edit` still work; the **Loop** tab also provides pause/resume buttons.
- The source of guard steers is `sustain-guard`, and they do not impersonate the user. The guard can pause/block a goal without user confirmation, but leaves a visible stop message and checkpoint.

## Verification

Run the following in the plugin directory:

```powershell
npm run check
npm test
```

The tests are fully offline and need no API key. Host tests cover: parameter defaults/validation; replay of the standard header + trailing `agent-preset/selected`; `prepend` for the `approval/request` listener; ask/off/readonly routing; allow / redirect / missing `NONE` alternative / high-risk allow fail-closed for automated review; enabling permissions and restoring on disable; enhanced search's prompt→keywords→**plugin's own engine runner** invocation (asserting no `web_search` tool call), LLM-failure fallback and disabled-mode error; the `fast`/`deep`/`ask` tiers; injection of a native `ask_user_question` answer into the rewrite; the search core's quota fallback/cooldown skipping, multi-engine dedupe, and `seenIn`; the 11-engine health snapshot (cooldown class, remaining time, readiness state); within-window search cache hits and re-query in a new window; folding of search `lastSearch` metadata, including the failed-search snapshot when all queries fail; `lastStop` stop reason (preserved across resume and cleared for a new goal); Team auto-enable for the multi-line preset, worker/task caps, and the review-evidence gate; provenance branches for missing, unknown, forked, implementer-owned-task, and valid fresh child-session reviewers; evidence-driven progress/no-progress blocking; precedence of the time/round budget when team workers are still running; Solo completion's plan/fresh checkpoint/all-pass/depth gates; reminders for unreachable task owners and no reminder for reachable owners; `guardVerifyCommands` shell reruns, blocking on failure, and allowing on pass; and the runtime prompt and one-time Lead nudge of `teamDelegationBoost`. There are currently 31 offline tests.

Packaging/publishing checks cover the version and license, `engines.dsh`, `exports`/`files`, guard defaults for both presets, Chinese and English locale keys and descriptions, the icon, and release docs. `npm pack --dry-run` should list all runtime files.

Before release, offline tests, syntax checks, and installation checks passed on DSH `0.3.0-rc.1` and Node 24; visual acceptance still requires manual confirmation in a refreshed DSH window. Automated tests cannot replace browser acceptance; if in actual use the page does not refresh to show plugin changes, refresh or restart DSH (host changes require a restart).

Suggested manual acceptance: create a new Solo or **持续 · 多线** session → `/goal`; switch through the Loop / Permissions / Search / Team categories in Sustain params and apply settings; enable enhanced search and switch the tier to `fast`/`auto`/`deep`/`ask` respectively, then have the model call `enhanced_search` and inspect the keywords, engines, fallback notes, and real sources; with `readonly`, try an ordinary request and a non-allowlisted request; in a controlled temporary directory, use `review` to observe the allow, redirect, and NONE branches; finally switch back to `off` and confirm that the permission preset is restored. For the team edition, verify the task board owner/dependencies, worker/task caps, review evidence, and `teamDelegationBoost` in a disposable workspace; do not test `all` with real credentials. You can also actually run `searchUsingEngines` for a live network check against real engines (network required).

## References and design rationale

- [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search#readme): this plugin embeds its MIT-licensed engine adapters/shared helpers (`vendor/dsh-free-search`, v1.3.3), and draws on its language routing, failure classification, cooldown, concurrent multi-source search, deduplication, and untrusted-content boundary. Installation and operation do not depend on that package.
- [huaguoxingkong/dsh-prompt-rewriter](https://github.com/huaguoxingkong/dsh-prompt-rewriter): the ideas of outputting only the rewrite, context switches, and keeping the original query when the model times out or fails.
- DSH's built-in `@deepseek-ai/dsh-experimental-auto-review` and `approval` / `permission-presets` docs: per-call LLM review, low/medium/high risk, fail-closed, `approval/request` responder, and permission-preset ownership.
- DSH docs: `ctx.tools.execute` (invoke a registered tool without going through the model log), dynamic setting notes for `ctx.systemPrompt.context`, and replayability constraints for `appendPluginRecord`/`Session.append`. This plugin introduces no new session event type; permission auditing fully reuses the official `approval/*` events.

## Limitations and honest boundaries

- The checkpoint/evidence structure is validated; 1.1 added metadata verification of reviewer source/fresh context/task ownership, and 1.2's `guardVerifyCommands` can have the guard actually re-run `check` commands (off by default). However, the truth of model-reported evidence, whether the reviewer actually did the work independently, and whether the `check` command covers the acceptance criterion still cannot be fully proven. Depth self-review can only reduce the probability of “rushed completion”; it is not a trust proof.
- The time limit is checked at turn boundaries (a soft deadline); a long tool call currently executing may go over the limit before stopping.
- Permission auto-approval does not change the operating system's security boundary; OS-level UAC, DPAPI, kernel protection, etc. are decided by the operating system.
- The default preset is Solo; Multi-line must be selected explicitly. Multi-line members share a workspace, and `write_scopes` is only a hint; there is no automatic worktree, file lock, or merge isolation.
- This plugin does not implement OpenAI's hosted persistent reasoning; the **Persistent 24h** gear is only a 24-hour DSH round-loop window.
- Parameter changes depend on the session log: if `command/run` records are manually deleted or modified, the configuration changes accordingly (the projection is a pure function); the `stateVersion=10` projection cache can be rebuilt by the plugin.
- The team usage panel depends on DSH's `agentTeam` / `subagentCatalog` projections and covers only direct subagents' task ownership and creation time; it does not infer live process activity or estimate tokens. The engine health panel is an in-process cooldown snapshot from the last search, cleared on restart, not live state.
- The search core embeds only 11 common engines, not all 36 dsh-free-search engines/extension installation/settings page/academic and platform tools. Without API keys, some engines are unavailable or rate-limited and fall back automatically; environment variables can supply optional keys. Content crawling and webpage extraction are not part of this tool; existing tools such as `web_fetch` still handle them.

## License and third parties

This plugin is released under the MIT License; see [LICENSE](LICENSE). The search adapters under `vendor/dsh-free-search/` come from dsh-free-search 1.3.3 and continue to be covered by the accompanying MIT license; source and scope are described in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Please report security issues privately according to [SECURITY.md](SECURITY.md); contributors should follow the [Code of Conduct](CODE_OF_CONDUCT.md).
