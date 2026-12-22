# Sustain mode for DeepSeek Harness

[中文完整说明](README.md) · [Changelog](CHANGELOG.md)

`dsh-sustain-mode` adds budgeted, goal-driven loops to DeepSeek Harness (DSH):
each round can be steered, must record verified checkpoints, and can complete
only after its acceptance criteria and guard gates pass. It ships two presets,
three main views, optional permission automation, self-contained multi-engine
search, and a Super Agent-style team version.

> This is DSH scheduling across model requests: a "loop" is not OpenAI's hosted
> persistent reasoning. Checkpoint evidence is self-reported and is not a
> cryptographic proof that commands ran.

## Install

Requirements: DSH `0.3.0-rc.1` or another compatible `0.3.x` build, and Node 20+
for development. The package has no npm dependencies; the engine adapters are
vendored with their MIT license.

Once the package is published to npm:

```powershell
dsh plugin add dsh-sustain-mode@1.0.1
```

Before publishing, install from GitHub source or add a local checkout through
**Plugins → Add plugin**. For GitHub source installs the repository must expose
the `dsh.bundle` manifest already present in `package.json`.

## Quick start

1. Create a session and choose **持续 · 单线（Solo）** (sustain-solo) for
   sequential work, or **持续 · 多线（Team）** (sustain-team) for a Lead with
   teammates.
2. Enter a goal: `/goal fix the parser until npm test passes`.
3. The plugin registers three main tabs beside 对话 / 轨迹: **循环** (state
   and controls), **进度** (checkpoint timeline) and **持续参数** (settings).
   A sidebar tab is also available. In an ordinary session these show a hint
   to choose a Sustain preset.
4. The settings page is grouped into **循环 / 权限 / 搜索 / 团队**. Edit the
   draft and press Apply; changes are stored as session `command/run` events
   and survive resume/fork.

The loop never starts just because a preset is selected: it runs only for an
active `/goal` in that preset.

## What it does

- **Solo loop** — acceptance plan, round checkpoints, evidence references,
  consecutive all-pass depth, wall-clock and round budgets, no-progress
  blocking, guard steering, and guarded `update_goal complete`. A round counts
  as new progress only when the model declares progress **and** the goal window
  contains a new evidence fingerprint (digest or normalized kind/result/detail).
- **Team loop** — uses DSH Agent Teams: a Lead keeps the goal and acceptance
  contract; subagent workers share a task board; `teamMaxWorkers` and
  `teamMaxTasks` are guarded; completion requires no pending/in-progress task,
   no running worker, and (by default) a passing review-evidence entry. The
   guard checks the model-reported `kind`/`result`, not the reviewer's actual
   independence or whether the evidence is true.
  `teamDelegationBoost` makes the Lead more likely to create teammates for
  independent workstreams.
- **Permission automation (off by default)** — `off / ask / readonly / review /
  all`. `review` uses a strict-JSON LLM reviewer and fails closed. `all` only
  grants DSH `approval/request` calls; it does not change the sandbox, can
  never replace the Windows UAC prompt, and does not warrant running DSH
  elevated. Changing to a non-off permission mode requires a second
  confirmation click. `review` adds one model call per request and may be
  wrong; it blocks and waits for you when no alternative route exists.
- **Enhanced search (off by default)** — a self-contained multi-engine tool
  with 11 adapters, language routing, fallback/cooldowns, concurrent `multi`
  merging and URL dedupe. It never calls `web_search` or requires
  dsh-free-search. Prompt tiers: `fast`, `auto`, `deep`, and `ask` (the last
  uses DSH's native `ask_user_question`).
- **Guarded settings UI** — categorised tabs, loop gear presets (Light →
  Standard → Deep → XHigh → Max → Persistent 24h), bilingual labels, and a
  dangerous-permission section that is always visibly separated.

The full Chinese README lists every setting, default and limit, plus the
permission review protocol and search engine order. Key defaults are:

| Setting | Default |
|---|---|
| `minutes` / `depth` / `rounds` | 60 / 2 / 12 |
| `concise` | true |
| `permissionMode` | off |
| `enhancedSearch` / `searchPromptMode` | false / auto |
| `teamMaxWorkers` / `teamMaxTasks` | 3 / 24 |
| `teamRequireReview` / `teamDelegationBoost` | true / true |

## Safety and honest limits

- Automatically approving permissions is dangerous; `all` and `review` are
  explicit opt-ins. Read `SECURITY.md` before enabling them.
- Checkpoint evidence comes from the model. The guards validate structure and
  block premature completion, but cannot prove that a command actually ran.
- Team members share one working directory. `write_scopes` is advisory; there
  is no automatic worktree, merge, or filesystem lock. The Lead must serialise
  writers.
- Search sends the query to third-party engines and its result text is
  untrusted. API keys are optional and come from environment variables. The
  plugin itself adds no telemetry.
- Only 11 search adapters are included. Academic/platform search and content
  fetching remain separate tools.
- UAC/administrator elevation, DSH's sandbox, and the model provider's own
  reasoning effort are outside this plugin's control.

## Development

```powershell
npm run check
npm test
```

The suite is offline. It covers the guard and permission branches, search-core
fallback/dedupe, self-contained search invocation, team gates, delegation
boost, and release-manifest/locale checks. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Publishing and catalogue submission

[docs/PUBLISHING.md](docs/PUBLISHING.md) has the GitHub/npm release checklist
and a ready template for an awesome-dsh-plugin `workflow` entry. The GitHub
repository is [wsit1028/dsh-sustain-mode](https://github.com/wsit1028/dsh-sustain-mode);
`package.json` already points its `repository`, `homepage` and `bugs` metadata there.

## License

MIT. Search engine adapters under `vendor/dsh-free-search/` are MIT-licensed
from dsh-free-search 1.3.3. See [LICENSE](LICENSE) and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Participation is covered by
the [Code of Conduct](CODE_OF_CONDUCT.md).
