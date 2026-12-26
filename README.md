# 持续模式（DSH Sustain mode）

[English](README.en.md) · [更新记录](CHANGELOG.md) · [发布指南](docs/PUBLISHING.md) · [路线图](docs/ROADMAP.md) · [GitHub 仓库](https://github.com/wsit1028/dsh-sustain-mode) · 版本 1.3.0

给 DSH 当前会话加一个**有预算、有验收门禁的 goal 循环**：每一轮都会重新请求模型并审阅上一轮结果，直到验收真正通过。提供两个 preset：**持续 · 单线（Solo）**用于顺序任务，**持续 · 多线（Team）**用 DSH Agent Teams 和 Super Agent 式协调做并行分工。还可选开启**危险权限自动放行**和**增强搜索**；这两个功能默认都是关闭的。

## 安装

需要 DSH `0.3.0-rc.1` 或兼容的 `0.3.x`；运行测试需要 Node 20+。插件运行本身没有 npm 依赖（搜索适配器已按 MIT 许可内嵌在 `vendor/`）。

发布到 npm 后可以这样安装：

```powershell
dsh plugin add dsh-sustain-mode@1.3.0
```

发布前也可以从 [GitHub 源码](https://github.com/wsit1028/dsh-sustain-mode) 安装，或在 **插件 → 添加插件** 中选择本地目录，参见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。安装后若遇到旧会话缓存，完全重启一次 DSH。

## 开始

1. 新建会话，在模式选择器里选 **持续 · 单线（Solo）**（`sustain-solo`）或 **持续 · 多线（Team）**（`sustain-team`）。
2. 在输入框输入：`/goal 修复 …，直到 npm test 全部通过`。`/goal` 仍然由 DSH 的 goal 栈提供。
3. 插件在会话顶部的 **对话 / 轨迹** 旁边注册三个页签：**循环**（状态与控制）、**进度**（检查点时间线）、**持续参数**（全部可调项）。它们都在主视图里直接打开；普通会话里打开会提示先选择 Sustain preset。
4. 在 **持续参数** 里修改并点「应用」。设置通过 `/sustain config {...}` 的 `command/run` 事件保存到本会话，随会话恢复和 fork。界面由 `sustain` session projection 实时推送。
5. `简约高效` 默认开启：守卫提示与 checkpoint 回执更短，参数页把次要选项收到「高级参数」；关掉后恢复完整提示和展开状态。顶部页签与危险权限分类始终可见。

## 全部设置

| 设置 | 可选值 / 默认值 | 实际作用与生效时机 |
|---|---|---|
| 时限（分钟） | 1–1440，默认 60 | 从 goal 窗口开始计墙钟；到下一个 `agent/turn-stopping` 边界时守卫暂停 goal。已在进行的工具调用可能越界后才停。 |
| 持续深度 | 0–4，默认 2 | 验收全部通过后，还需连续多少个全通过 round checkpoint 才允许 `update_goal complete`。0 关闭额外自检，1–4 逐级加严。在每次 complete guard 和 checkpoint 回执里立即体现。 |
| 每窗口自动轮数 | 1–100，默认 12 | 限制 `goal-round-driver` 的自动 round 数；到达后守卫暂停。下一轮边界生效。 |
| 连续无进展上限 | 1–10，默认 3 | 连续多少轮没有**新的证据指纹**后阻塞 goal。模型声明 `progress=new` 只有在至少有一条新的 evidence digest（或 kind/result/detail）时才计入；守卫不采信单独的自报值。下一次 turn-stopping 判定生效。 |
| 每回合纠偏上限 | 0–4，默认 2 | 守卫在同一回合内最多插入多少次 `sustain-guard` steer（补计划、补 checkpoint、换方法、继续自检）。下一回合生效。 |
| 简约高效 | `true`（默认）/ `false` | 开启后守卫提示与 checkpoint 回执更短；「循环」页隐藏“最近轮次/纠偏”次要统计；参数页把次要项收进「高级参数」。下一回合/下一次提示词组装生效。 |
| 权限模式 `permissionMode` | `off`（默认）/ `ask` / `readonly` / `review` / `all` | 见下一节。应用时立即将本会话审批策略切到 `ask`（`off` 则恢复记录的权限预设）；实际放行发生在之后的每个权限请求上。 |
| 安全审查超时（秒） | 5–120，默认 20 | `review` 模式调用安全审查员的超时；超时、无模型路由或回答不是合法 JSON 时**拒绝**（fail closed）。下一次自动审查生效。 |
| 增强搜索 `enhancedSearch` | `false`（默认）/ `true` | 打开后模型得到 `enhanced_search` 工具；关闭时调用它会报错。下一模型步骤的 runtime settings 与工具受控检查生效。 |
| 关键词数量 `searchQueries` | 1–5，默认 3 | 每次改写最多生成的精确关键词查询数；提示词会要求不超过该值。下一次 `enhanced_search` 调用生效。 |
| 参考当前目标与检查点 `searchUseGoal` | `true`（默认）/ `false` | 改写时是否把 goal objective 与最新 checkpoint 摘要加入上下文。下一次改写生效。 |
| 改写风格 `searchStyle` | `precise`（默认）/ `explore` | `precise` 偏向高区分度关键词；`explore` 覆盖同义词/替代说法。下一次改写生效。 |
| 搜索提示词档位 `searchPromptMode` | `fast` / `auto`（默认）/ `deep` / `ask` | `fast` 只做不调用 LLM 的清理；`auto` 单次 LLM 关键词改写；`deep` 改写后再由 critic 复核；`ask` 先判断是否需要澄清，必要时用 DSH 原生 `ask_user_question` 提问，拿到回答后再改写。下一次 `enhanced_search` 生效。 |
| 搜索引擎 `searchEngine` | `auto`（默认）/ `multi` / `bing` / `ddg` / `ddg-lite` / `searxng` / `anysearch` / `exa` / `tavily` / `keenable` / `firecrawl` / `parallel` / `you` | `auto` 按语言选择顺序并回退；`multi` 并发多源后去重合并；也可指定首选引擎。可由工具的 `engine` 参数按次覆盖。 |
| 失败自动回退 `searchFallback` | `true`（默认）/ `false` | 引擎异常或返回 0 条时是否继续串行回退；关闭时 `auto`/指定引擎只用链首。`multi` 的并发多源请求不受此项影响。 |
| 安全搜索 `searchSafe` | `off`（默认）/ `moderate` / `strict` | 传给支持该参数的 Bing / DuckDuckGo 适配器；其他引擎忽略。 |
| 搜索语言 `searchLang` | `zh`（默认）/ `en` | 决定 Bing 的 Accept-Language、auto 路由顺序和抓取请求语言。 |
| 搜索总超时 `searchTimeoutSec` | 5–120 秒，默认 30 | 一次 `enhanced_search` 的所有引擎阶段的共享时间预算；到时返回已拿到的结果。 |
| 并发队友上限 `teamMaxWorkers` | 1–8，默认 3 | `sustain-team` 中同时运行的 subagent 槽位；达到上限后守卫拒绝新的 `subagent` / `subagent_fork`。 |
| 任务板上限 `teamMaxTasks` | 1–100，默认 24 | 未删除的团队任务总数；达到上限后守卫拒绝 `team_task_create`。 |
| 完成前要求审查通过证据 `teamRequireReview` | `true`（默认）/ `false` | 开启时，团队完成 `update_goal complete` 的最近 checkpoint 必须含 `kind="review"`、`result="pass"` 且通过来源核验的证据（带 `reviewer`）。守卫会核对 reviewer 是当前子智能体树里的新鲜 spawn 子会话、不是 Lead、且没有带 `write_scopes` 的团队任务；不验证审查内容或证据真实性。 |
| 增强创建子智能体趋向 `teamDelegationBoost` | `true`（默认）/ `false` | 多线 Lead 更积极用任务板与 subagent 分工：强化运行时提示；开始团队工作但尚无任务/队友时守卫提醒一次；不强制每个小任务都创建子智能体。 |
| 守卫重跑验收命令 `guardVerifyCommands` | `false`（默认）/ `true` | 显式开启后，本轮标为 `pass` 且 plan 中 `check` 非空的验收项，由守卫通过当前会话的 shell 工具真实重跑：最多 5 条，单条 30 秒，总计 60 秒；退出码 0 且未超时/未被沙箱拒绝才算通过，并记录退出码与输出 SHA-256 摘要。`update_goal complete` 要求这些重跑也通过。仅对可信工作区开启。 |

默认配置：

```json
{"minutes":60,"depth":2,"rounds":12,"noProgress":3,"steerPerTurn":2,"concise":true,
 "permissionMode":"off","reviewTimeoutSec":20,
 "enhancedSearch":false,"searchQueries":3,"searchUseGoal":true,"searchStyle":"precise",
 "searchEngine":"auto","searchFallback":true,"searchSafe":"off","searchLang":"zh",
 "searchPromptMode":"auto","searchTimeoutSec":30,
 "teamMaxWorkers":3,"teamMaxTasks":24,"teamRequireReview":true,"teamDelegationBoost":true,
 "guardVerifyCommands":false}
```

`/sustain config {...}` 支持同名字段；`/sustain reset` 恢复默认；`/sustain status` 返回投影 JSON。

## 危险权限自动放行

> 这是显式选择才启用的危险功能。默认 `off`。开启前请确认目标、工作区和所用模型都是你愿意信任的。

权限页固定显示系统级权限提示：**UAC / 管理员权限不受「全通过」影响；需要这类权限时，请以管理员身份运行 DSH。**

参数页在权限模式发生变更且新值不是 `off` 时会要求再点一次「确认应用」，避免在其他分类改完搜索或团队设置后顺手提交权限升级。确认只影响本会话的 DSH 审批，不改变 sandbox。`review` 每个请求额外调用一次当前模型，可能误判；没有替代路线时会把该 goal 阻塞并等你处理。

DSH 的普通权限流程由 `approval` 策略控制。`never` 会在到达任何应答者之前直接拒绝，因此只是注册一个“代答器”并不够。本插件在非 `off` 模式下：

1. 把当前会话审批策略切到 `ask`（以便权限请求能进入应答链），并在每个 `agent/pre-step` 再次确保该策略生效；
2. 以 `{ prepend: true }` 注册 `approval/request` 应答者，按所选模式决定 `allowed-once` / `rejected` / 交回 `next()`；
3. 关闭时把权限模式设回 `off`，并通过 `permissionPresets.set(session, 记录的 permission/preset)` 恢复开启前的权限预设（审批策略回到该预设的值，如完全权限对应 `never`）。

本插件不改变 sandbox 模式，也不会绕过操作系统 UAC。**“全通过”只自动回答 DSH 的 `approval/request` 权限请求**；若你实际使用的是 UAC、Windows 系统级提权或其它独立安全控制，仍由 Windows 弹窗/系统决定，AI 无法越过。若要连文件沙箱也放开，请另行选择 DSH 的完全权限（`danger-full-access`）预设。

### 五种权限模式

| 值 | 界面名 | 行为 |
|---|---|---|
| `off` | 关闭 | 不拦截审批；恢复记录的原权限预设。默认。 |
| `ask` | 人工确认 | 把审批策略切到 `ask`，但不自动通过任何请求；请求交回普通权限 UI 由你确认。 |
| `readonly` | 只读白名单 | 只自动放行内置观察/查询工具：`read`、`read_image`、`glob`、`grep`、`list_agents`、`job_list`、`job_output`、`weather`、`web_search`、`web_fetch`、`advanced_search`、`platform_search`、`domain_search`、`scholar_fulltext`、`scholar_citations`、`cache_search`。其他请求交回你确认。 |
| `review` | 自动审查 | 使用“安全审查员”（当前会话的模型路由，经 `ctx.llm.stream` 单独调用）先审查再决定；不会把请求当作已批准。 |
| `all` | 全通过 | 对本会话所有 `approval/request` 请求直接 `allowed-once`，不逐次确认。 |

这些模式借鉴了逐级权限控制（人工确认 → 只读/工作区内 → 自动审查 → 全通过）的常见设计；DSH 自带的实验性 Auto review 也体现了低/中/高风险与 fail-closed 的原则。这里的 `review` 是**本插件自己的**审批审查器，不复用 DSH 的 Auto 权限预设。

### 自动审查怎样判断

自动审查员的 system prompt 要求只返回一个 JSON 对象（不是工具、不执行操作）：

```json
{"risk":"low|medium|high","decision":"allow|redirect",
 "consequence":"...","outcome":"...","efficiency":"...","alternative":"..."}
```

它会结合当前目标、待审工具名、请求理由、对应 `tool/call` 的原始参数、工作目录、轮次和最新 checkpoint 摘要，评估：

- **后果**：会改变/删除/暴露什么、是否可逆、影响范围、是否需要系统或管理员级权限；
- **成果**：对当前目标实际推进什么；
- **效率**：收益与时间、成本、额外风险是否相称，是否有更小权限的路线。

规则：`allow` 只用于低风险，或中等但范围可控、当前目标明确需要且没有明显更安全路线的情况。高风险只能 `redirect`。回答中的 `high + allow` 被视为非法，按审查失败 fail closed 处理。

`redirect` 时：

- 若 `alternative` 给出可行方法/平替：本次请求返回 `rejected`（不会执行），随后通过 `[sustain guard]` 消息把后果/成果/效率及替代路线发给主模型，让它改用该方法；goal 不被阻塞。
- 若无平替，让 `alternative` 以 `NONE` 开头：请求仍被拒绝，guard 要求模型停止这条路径并向用户说明；同时把这个 goal 以 `sustain-permission-dead-end` 阻塞，等待 `/goal resume` 或用户指示。
- 审查模型超时、无路由、返回非法 JSON、重复/矛盾字段等：**fail closed**，拒绝并通过 steer 告知模型改用更窄或更安全的方法；不因为一次基础设施失败就阻塞 goal。
- 被拒后不允许原样重试；模型每次再次调用都会重新经过审查（除非改用了 `all`/`off` 等设置）。

### 可追溯记录

- 每次 DSH approval 请求和决定都由官方 `approval/asked` / `approval/decided` 事件持久化（带 `toolName`、`callId`、请求理由和 outcome），这是权威审计记录。
- `持续参数` 下方的 **权限审批记录** 读取 `sustain` 投影的最近 30 条；显示工具名、时间、当时的模式、结果，以及是否**自动放行**。`自动放行` 是根据“请求发生时的模式 + outcome + 只读名单”推导的标记。
- 官方日志仍保留全部历史；本插件只保留投影里的最近 30 条。关闭自动模式后再展开权限请求，也会出现在记录里（标记为当时模式），但不会算作自动放行。

### 重要限制

- 不能自动点击或绕过 **Windows UAC 安全桌面**，也不能绕过 DSH 之外的提权校验。可以自动放行的是 DSH 层发出的 `approval/request`。需要管理员权限时，可预先把 DSH/终端以管理员方式运行，或由你自己确认 UAC；这不是本插件能替代的。
- `all` 风险极高；`review` 仍可能误判或误放行，且额外调用一次模型消耗 token。`review` 只拿到工具名、原始 JSON 参数和摘要，不一定看到完整文件内容/真实运行环境；它是辅助门禁，不是可信证明。
- 切换权限模式会改写会话审批策略；若在自动模式下手动切换 `/permission`，下一次模型步骤会重新确保 `ask`。关闭时会恢复到最近记录的 `permission/preset`（若日志缺少该记录，则无法自动恢复，请手动 `/permission`）。
- 这是单进程、post-hoc 的 guard 架构：同一回合正在执行的动作不能事后撤回；一个已经越界的工具调用不会因后续拒绝而消失。

## 增强搜索

### 入口与关系

`增强搜索` 打开后，当前 sustain preset 的模型工具表新增 **`enhanced_search({query, context?, engine?, timeRange?, maxResults?})`**。

- **不是前置依赖**：它不调用、也不要求安装 `dsh-free-search` 或任何 `web_search` 工具。`search-core.js` 使用从 dsh-free-search 1.3.3（MIT；许可文件随附）取用的引擎适配器，再实现本插件自己的路由、回退、冷却、去重与合并。
- 内置的适配器有 11 个：`bing`、`ddg`、`ddg-lite`、`searxng`、`anysearch`、`exa`、`tavily`、`keenable`、`firecrawl`、`parallel`、`you`。`exa`/`keenable`/`parallel` 无 key 时走适配器的 keyless/MCP 路径；`firecrawl`/`you`/Bing/DDG 等也支持各自的免 key 路径。API key 为可选，从宿主进程的 `EXA_API_KEY`、`TAVILY_API_KEY`、`KEENABLE_API_KEY`、`FIRECRAWL_API_KEY`、`PARALLEL_API_KEY`、`YOUCOM_API_KEY`（或 `YDC_API_KEY`）、`ANYSEARCH_API_KEY` 读取。
- `auto` 按查询语言（CJK 或英文）选择引擎链并**顺序回退**：中文优先 `bing → anysearch → exa → tavily → firecrawl → parallel → ddg → searxng → keenable → you → ddg-lite`；英文优先 `bing → exa → tavily → firecrawl → parallel → anysearch → ddg → searxng → keenable → you → ddg-lite`。
- `multi` 并发所有适用引擎，按规范化 URL 去重；多引擎都命中的来源排在前面并带 `seenIn` 列表。显式 `engine` 参数会覆盖本次会话设置（先从该引擎回退）；`searchFallback=false` 只阻止失败后的串行回退，`multi` 仍会并发所有适用引擎。
- 失败分类与冷却：`quota`/`auth` 冷却 30 分钟，`bot-wall` 60 秒，`transient` 20 秒，`invalid-response`/`unknown` 5 秒；成功的引擎立即解冻。冷却仅在当前进程内，重启清空。返回会附 `Search notes` 说明哪台引擎因何失败。
- **窗口内查询缓存**：同一次 `enhanced_search` 调用里的多查询仍会合并去重；跨调用时，如果同一 goal 窗口内的最终关键词、引擎设置、fallback、语言、安全搜索、timeRange 和 maxResults 完全相同，就复用内存中的引擎结果并跳过重复引擎调用。缓存最多 64 条、15 分钟过期，仅在当前 DSH 进程内存在，重启清空；新 goal 窗口会重新搜索。关键词改写仍会按配置执行（`fast` 不会调用 LLM），缓存不保存页面正文。返回会显示 `Cache hits`。
- 该工具不自动改写模型对其它搜索工具的直接调用。关闭 `enhancedSearch` 时它返回明确错误；普通搜索工具不受影响。
- 结果包含“实际搜索的关键词、使用的引擎、失败说明、去重后的来源链接”，整个结果包在 `<untrusted-web-content>` 中。它不替换 dsh-free-search 的界面和学术/平台/抓取工具；此版本内嵌的是其**多引擎搜索核心**，不是完整的 36 引擎与插件设置页。

### 搜索提示词档位

设置 `searchPromptMode` 控制一次 `enhanced_search` 中关键词优化的深度：

| 档位 | 行为 |
|---|---|
| `fast` | 不调用 LLM。仅用确定性规则清理“please search for / 请搜索”等前缀和句末标点，直接把清理后的查询用于引擎。 |
| `auto`（默认） | 一次 LLM 改写：使用当前会话模型，把 query/context/goal/checkpoint 变成 1–5 条精准关键词；用 `searchStyle=precise|explore`、`searchQueries` 控制方向与数量。 |
| `deep` | 先做 `auto` 的关键词改写，再把候选列表交给独立的 critic 提示词复核、删除低信噪比查询并补足关键词；critic 失败则保留首轮结果。多一次模型调用。 |
| `ask` | 先让 clarifier 只判断“是否有必要问一个澄清问题”。若有必要，通过 `ctx.tools.execute` 调用 DSH 原生 **`ask_user_question`** 显示正常问题卡片（含可选选项）；拿到回答后再做关键词改写。若 clarifier 判断无需提问，则直接改写；用户跳过则不再追问。`ask_user_question` 不可用时退回 `auto` 改写并在结果里注明。 |

所有会调用 LLM 的档位都会用固定提示词：只输出 `{"queries":["..."]}`，**不回答原问题、不反问、不编造事实**；保留专有名词、版本、错误码；去掉“请帮我搜索”等口语。`searchUseGoal=true` 时，goal objective 与最新 checkpoint 摘要只用于消歧。

解析阶段会去空、去重、限长（单条 ≤500 字符）并限制数量。模型失败、超时或返回无效 JSON 时，不中断搜索：回退到确定性清理后的原查询，结果中标注 `→ fallback`。`searchQueries` 越大并不保证越准，默认 3。

`ask` 档位只用一次原生提问，不把用户回答写入持久日志之外的地方；问题与回答会作为本次工具结果的一部分呈现。`fast`/`auto` 的设计参考 [dsh-prompt-rewriter](https://github.com/huaguoxingkong/dsh-prompt-rewriter) 的“只改写、不执行、不反问、保留回退”原则。

## 持续 · 多线（Super Agent 团队版）

`sustain-team` 是第二个可显式选择的 preset（`持续 · 多线`，order 21）。它不自动从单线升级；如果任务只有顺序依赖、同文件反复改或一个小 bug，继续用 `持续 · 单线`。设计来自 Super Agent 的“持久协调层 + 隔离执行层 + 独立验收 + 结构化任务板”，并结合 DSH 原生 Agent Teams：

- Lead 持有唯一 goal、验收表、预算、checkpoint 和最终回答。
- Explorer / Implementer / Verifier 用普通 `subagent`（fresh context）或 `subagent_fork` 创建。Verifier 应优先用 `subagent` 新上下文重跑验收。
- 共享任务板由 DSH 原生 `team_task_create / team_task_list / team_task_get / team_task_update` 提供；每个任务有 owner、status、依赖和 `write_scopes`，成员通过 `send_message` / `list_agents` / `wait_agent` 协作。
- 进入 `sustain-team` 后，Host 插件在第一个 `agent/pre-step` 调用 `ctx.agentTeams.setEnabled(agent, true)`，所以不需要用户再手动打开 DSH 的 Team 开关。
- 守卫复用全部单线预算与检查点门禁，并额外限制：`teamMaxWorkers`（默认 3）阻止超过并发上限的 `subagent`/`subagent_fork`；`teamMaxTasks`（默认 24）阻止过量 `team_task_create`；`update_goal complete` 前要求无 `pending`/`in_progress` 任务、无运行中 worker，且（默认）最近 checkpoint 有一条通过来源核验的 `kind="review"`、`result="pass"` 取证。`teamRequireReview=false` 可关闭这条证据门禁。
- **增强创建子智能体趋向 `teamDelegationBoost` 默认开启**：运行时提示明确要求 Lead 在有至少两条独立工作线时，主动建共享任务并启动 Explorer / Implementer / Verifier 子智能体，把拆解、集成、验收和最终回答留给自己；如果团队开始后还没有任何 team task、也没有运行中的 worker，turn-stopping 守卫会提醒一次 Lead 去分工（首次计划纠偏也会带上这句话）。这只是提高倾向，不是硬性门槛：单线也能做的小任务仍可 Lead 直接完成；关闭后恢复普通团队引导，不添加这段强化提示和 nudge。

团队版仍受 DSH Agent Teams 的真实限制：所有成员共享同一工作区；`write_scopes` 只是重叠提示，不是文件锁；Lead 必须自己协调“一个文件同一时刻只有一个 writer”；没有自动 worktree 隔离/合并，也不会自动释放失联成员的任务 owner（1.2 只增加了不可达 owner 的提醒）。`wait_agent` 只等收件箱，任务变更不会唤醒空闲队友，需要 `send_message`。这些是流程护栏，不是可靠性证明。实现结构见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

### 审查者溯源（1.1）

`evidence` 中 `kind="review"` 的条目可以带 `reviewer` 字段；值填 `subagent` 工具返回的完整子智能体名（例如 `reviewer` 或 `reviewer/checker`），也可以填该子会话的 Session id。写入 `sustain_checkpoint` 时，插件会：

1. 通过 DSH `subagents.rootOf` / `subagents.listDescendants` 在当前子智能体树里解析 reviewer；找不到的名字不通过。
2. 通过 `sessionQuery.readSession(reviewer)` 读取该子会话自己的 `subagent/descriptor`（忽略 fork 继承的父日志），取其 `provider`，再用 `subagents.getProvider(provider).inheritsParentContext` 判断是否为全新上下文；`fork` 等继承父上下文的 provider 不通过。
3. 拒绝 Lead 自己，并拒绝当前任务板上仍拥有带非空 `write_scopes` 任务的 reviewer。

核验结果通过 `sustain_checkpoint` 的展示元数据写入 `tool/result` 事件（`meta.kind="sustain-checkpoint"`），再由 `sustain` 投影合并进对应 evidence 的 `provenance` 字段：`sessionId`、`name`、`provider`、`fresh`、`independent`、`verified` 或失败原因 `reason`。因此它是可重放、可审计的检查点数据，不依赖进程内临时状态。团队完成门禁只接受 `result="pass"` 且 `provenance.verified=true` 的证据；`进度` 页的当前检查点与历史摘要会显示「审查者已验证 / 未验证」。

这仍是一个元数据层面的独立性检查：它不能证明 reviewer 真的执行过测试、没有在其他地方写过文件，或证据内容为真；如果实现者没有使用带 `write_scopes` 的任务，或相关任务已被删除，也可能漏判。要更强的证据，留给 1.2 的可选「守卫可验证证据」。

### 任务 owner 回收提醒（1.2）

多线会话在 `agent/turn-stopping` 时会检查仍为 `pending` / `in_progress` 且已有 `owner` 的任务：如果该 owner 不在当前 DSH 的存活 Agent 列表里，也不在当前子智能体树的可达成员里，并且本轮还有纠偏额度，守卫会提醒 Lead 用 `team_task_update(action="reassign", owner=<live agent session id>)` 改派，或 release / delete 已失效的任务。它只提醒、不自动改任务，也不会把读取不到任务板或子智能体树当作 owner 失联。

### 守卫重跑验收命令（可选，1.2）

`guardVerifyCommands` 默认关闭。显式开启后，`check` 必须写成可执行的 shell 命令；每轮 `sustain_checkpoint(kind="round")` 会把 plan 里 `check` 非空、且本轮标为 `pass` 的标准交给当前会话的 shell 工具（Windows 为 `pwsh`，其他平台为 `bash`）真实重跑。最多执行 5 条，单条上限 30 秒，总计 60 秒；超时、被沙箱拒绝或启动失败都算失败。命令退出码为 0 才算通过，守卫只保存退出码、超时/沙箱标记、输出摘要（stdout/stderr 一起做 SHA-256 后取前 32 个十六进制字符）和简短说明，不保存完整 stdout/stderr 文本。

重跑结果记为独立于模型证据的 `guardEvidence`，经 `tool/result` 元数据合并进 checkpoint 投影。`update_goal complete` 会逐条核对所有「本轮 pass、plan `check` 非空」的标准：缺少守卫证据或任一条未通过都会被拒绝。没有 `check` 或本轮未标 pass 的标准不会触发重跑。命令通过 `ctx.tools.execute` 走当前会话的 DSH 权限/审批与沙箱策略，不会自动提升权限；但它会真实执行工作区代码，可能修改文件或产生其他副作用，**不是只读检查**——仅在你信任的目标工作区显式开启。

该功能证明的是「这条命令在本次重跑中退出 0」，并不证明它覆盖了验收标准的全部含义，也不证明模型原始证据或工作区状态没有被伪造；`check` 可能是无意义的命令。模型仍须遵守证据真实性要求。

## 可观测性（1.3）

### 团队用量面板

`循环` 页在多线模式额外读取 DSH 原生 `agentTeam` 与 `subagentCatalog` 投影（不新建平行任务状态），显示任务板的待处理 / 进行中 / 已完成 / 未分配数量，以及每个**直接子智能体**的名称、模式、标签、创建于多少分钟前和名下任务计数。它不会仅凭任务状态推断“某个 worker 正在运行”，也不估算 token 用量：当前 DSH 窗口没有可核对的 token 统计，面板明确显示不估算。`wait_agent`、任务归属与创建信息仍然只是 DSH 投影的快照，不能替代真实进程/资源用量。若 `agentTeam.failure` 存在，面板会提示任务板投影有错误，并说明以上数字可能只是最后一份有效快照。

### 引擎健康面板

每次 `enhanced_search` 返回后（包括所有查询都失败的路径），插件把最近一次搜索摘要通过 `tool/result` 的展示元数据写入 `sustain` 投影，模型可见的搜索文本本身不变。`循环` 页的引擎健康面板显示计划关键词数 / 实际尝试数、使用引擎、缓存命中、各引擎状态（可用 / 冷却中、失败类别、冷却截止时间）和搜索备注，共 11 个具体引擎。

该快照只反映**最近一次搜索时**的进程内冷却表：最多 64 条结果缓存与冷却状态都不落盘，DSH 重启清空；面板不是实时倒计时，也不会主动刷新冷却表。没有搜索记录时显示空状态。

### 复制运行摘要

`进度` 页提供「复制运行摘要」按钮，生成一段 JSON 诊断信息，包含插件/状态版本、目标阶段、最近停止原因、预算用量、保留的历史检查点数量（最多 24 条，带截断标记）、当前检查点与最近保留的 round、最新验收标准状态、审查者来源核验布尔结果/原因类别、守卫命令退出状态和搜索引擎冷却摘要。它不包含目标正文、会话 id、原始命令文本、`check` 文本、完整 stdout/stderr、审查者自由文本错误、搜索关键词或搜索备注/错误原文；适合粘贴到 issue 或反馈中。`lastStop` 由守卫的停止消息以及 goal 的 pause/block/complete 变更推导，恢复 goal 时保留上次停止原因，新建 goal 时清零；显示在循环和进度页。

## 档位预设（参考 GPT 的档位思路）

「循环」分类顶部提供一键填充档位的按钮，点击后修改草稿，仍需按「应用」才会写入会话参数：

| 档位 | 时限 | 持续深度 | 轮数 | 无进展 | 纠偏 |
|---|---:|---:|---:|---:|---:|
| 轻量 | 30 分钟 | 1 | 6 | 2 | 1 |
| 标准 | 60 分钟 | 2 | 12 | 3 | 2 |
| 深入 | 120 分钟 | 3 | 20 | 3 | 2 |
| 超深 | 240 分钟 | 4 | 28 | 4 | 2 |
| 极限 | 480 分钟 | 4 | 40 | 4 | 3 |
| 持续 24h | 1440 分钟 | 4 | 60 | 5 | 3 |

这些是 **DSH 侧的循环预算档位**，不是模型 provider 的 reasoning effort，也不能开启 OpenAI 的 native persistent API。参考了 GPT/Codex 把低→高→max 的推理强度与以时间预算计的 Long-running/Persistent 模式分开的设计；这里的「持续 24h」只是本插件的 24 小时循环窗口（多条新模型请求），不是原生 hosted persistent reasoning。参考：[ChatGPT Learn — Long-running work](https://learn.chatgpt.com/docs/long-running-work)、[Classmethod — Persistent reasoning](https://dev.classmethod.jp/articles/gpt-6-3-persistent-reasoning-api-codex/)。

## 参数分类与 UI

「持续参数」顶部有分类标签，每次只显示一个分类，减少长表单噪音：

- **循环**：档位预设、时限/深度/简约高效，以及「高级参数」（轮数、无进展、纠偏、权限超时、引擎/搜索微调）。
- **权限**：危险权限自动放行模式、审查超时和权限审批记录。
- **搜索**：增强搜索开关、提示词档位、搜索高级参数。
- **团队**：只在 `持续 · 多线（Team）` 会话出现，显示并发队友上限、任务板上限、完成前审查证据开关和「增强创建子智能体趋向」。

这些分类只是 UI 分组：修改都会进入同一个草稿，最后点一次「应用」。`简约高效` 为真时，次要的「高级参数」折叠，守卫与回执也更短。

## 模型侧协议

- 先调用 `sustain_checkpoint(kind="plan")`：1–5 条验收标准（`id` / `text` / `check`）。
- 每个回合结束前调用 `sustain_checkpoint(kind="round")`：给出验收状态、`evidenceRefs`、`evidence`、`progress`（`new` 或 `none`）、`next`。守卫会把 `progress=new` 重算为「模型声明 new 且本窗口出现新的 evidence 指纹」，重复的旧证据记为 `none`。审查类证据在 `kind="review"`、`result="pass"` 之外还要给 `reviewer="<subagent 全名>"` 才会被团队完成门禁认可。
- 若 `guardVerifyCommands` 开启，`sustain_checkpoint` 会用会话 shell 工具重跑 plan 中 `check` 非空且本轮 `pass` 的标准；命令退出码 0 才能满足完成门禁。不要在 `check` 里写说明性文字，也不要依赖守卫自动提权或绕过审批。
- `pass` 必须有指向非空 evidence 的引用；`allPass` 要求所有标准 pass 且都有 evidence。
- 验收通过后，还需满足“连续全通过 round 数 ≥ 持续深度”，才能 `update_goal(action="complete")`。守卫用 `ctx.tools.guard` 拦截不合规的 complete。
- 预算/计划/检查点耗尽时，守卫先 `pause` 或 `block` goal，再让模型写一份未完成报告。取消/暂停之后不会自动重启；用户需要 `/goal resume`。
- 会话恢复/fork 后 goal 会 disarm；用户显式 `/goal resume` 后开新预算窗口。先核对工作区与产物，再按最后 checkpoint 继续。

## 用户指挥

- 主输入框随时输入就是正常的用户 steering；也可在「循环」页签或右侧栏的「给循环留言（用户指正）」里输入，经 `/sustain say` 进入循环（作为 `user` 来源消息）。
- `/goal pause` / `/goal resume` / `/goal edit` 仍然有效；「循环」页签也提供暂停/恢复按钮。
- 守卫的 steer 来源是 `sustain-guard`，不会冒充用户。守卫不需要用户确认即可暂停/阻塞 goal，但会留下可见的停止消息与检查点。

## 验证

在插件目录运行：

```powershell
npm run check
npm test
```

测试完全离线、不需要 API key。Host 测试覆盖：参数默认/校验；标准 header + 后置 `agent-preset/selected` 的重放；`approval/request` listener 的 `prepend`；ask/off/readonly 分流；自动审查的 allow / redirect / NONE 平替缺失 / 高风险 allow fail-closed；权限启用与关闭恢复；增强搜索的 prompt→关键词→**插件自带引擎 runner** 调用（断言没有 `web_search` 工具调用），LLM 失败 fallback 与关闭报错；`fast`/`deep`/`ask` 档位；原生 `ask_user_question` 答案注入改写；搜索核心的 quota 回退/冷却跳过、多引擎去重与 `seenIn`；11 引擎健康快照（冷却类别、剩余时长、就绪状态）；窗口内搜索缓存命中与新窗口重查；搜索 lastSearch 元数据折叠；lastStop 停止原因（恢复后保留，新建 goal 清零）；多线 preset 的 Team 自动开启、worker/task 上限与审查证据门禁；reviewer 缺失、未知、fork、实现者任务归属与有效新鲜子会话的溯源分支；证据驱动的 progress/无进展阻塞；时限/轮数预算在团队 worker 仍在运行时的优先级；单线 complete 的计划/新鲜检查点/全通过/深度门禁；不可达任务 owner 的提醒与可达 owner 不提醒；`guardVerifyCommands` 的 shell 重跑、失败阻断与通过放行；`teamDelegationBoost` 的运行时提示与一次性 Lead nudge。当前共 31 项离线测试。

打包/发布检查覆盖版本与 license、`engines.dsh`、`exports`/`files`、两个 preset 的 guard 默认值、中英文 locale 键与描述、图标和 release 文档。`npm pack --dry-run` 应列出所有运行文件。

发布前已在 DSH `0.3.0-rc.1`、Node 24 上通过离线测试、语法检查与安装检查；视觉验收仍需在刷新后的 DSH 窗口中人工确认。自动化测试不能替代浏览器验收；实际使用中若页面未刷新出插件改动，请刷新或重启 DSH（host 改动必须重启）。

手工验收建议：新建单线或 `持续 · 多线` 会话 → `/goal`；在持续参数里切一遍「循环 / 权限 / 搜索 / 团队」分类并应用设置；开启增强搜索，把档位分别切到 `fast`/`auto`/`deep`/`ask`，让模型调用 `enhanced_search` 看关键词、引擎、回退说明与真实来源；用 `readonly` 试一个普通请求和一个非白名单请求；在受控临时目录用 `review` 观察允许、redirect、NONE 三条分支；最后切回 `off` 并确认权限预设恢复。团队版在一次性工作区验证任务板 owner/依赖、worker/task 上限、review 证据和 `teamDelegationBoost`；不要用真实凭据测试 `all`。另可实际运行 `searchUsingEngines` 对真实引擎做一次联网检查（需网络）。

## 参考与设计依据

- [DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search#readme)：本插件内嵌其 MIT 许可的引擎适配器/共享助手（`vendor/dsh-free-search`，v1.3.3），并借鉴其语言路由、失败分类、冷却、并发多源、去重与不可信内容边界。安装与运行不依赖该包。
- [huaguoxingkong/dsh-prompt-rewriter](https://github.com/huaguoxingkong/dsh-prompt-rewriter)：只输出改写、带上下文开关、模型超时/失败时保留原稿的思路。
- DSH 内置 `@deepseek-ai/dsh-experimental-auto-review` 与 `approval` / `permission-presets` 文档：逐调用 LLM review、低/中/高分险、fail-closed、`approval/request` 应答者、权限预设归属。
- DSH docs：`ctx.tools.execute`（不经模型日志调用已注册工具）、`ctx.systemPrompt.context` 动态设置说明、`appendPluginRecord`/`Session.append` 的可重放性约束。本插件没有引入新的 session event type；权限审计完全复用官方 `approval/*` 事件。

## 限制与诚实边界

- checkpoint/evidence 结构会校验；1.1 增加 reviewer 来源/新鲜上下文/任务归属的元数据核验，1.2 的 `guardVerifyCommands` 可让守卫实际重跑 `check` 命令（默认关闭）。但模型自报证据的内容真实性、reviewer 是否真的独立完成工作、以及 `check` 命令是否覆盖了验收标准，仍不能被完全证明。深度自检只能降低“草率完成”的概率，不是可信证明。
- 时限在 turn 边界检查（软 deadline）；一个正在执行的长工具调用可能越界后才停。
- 权限自动放行不修改系统安全边界；OS 级 UAC、DPAPI、内核保护等由操作系统决定。
- 默认 preset 是单线；多线必须显式选择。多线成员共享工作区，`write_scopes` 仅是提示，没有自动 worktree、文件锁或合并隔离。
- 本插件没有实现 OpenAI 的 hosted persistent reasoning；`持续 24h` 档位只是 24 小时的 DSH 轮次循环窗口。
- 参数变更依赖会话日志：若手动删改 `command/run` 记录，配置也会随之改变（投影是纯函数）；`stateVersion=10` 的投影缓存可由插件重建。
- 团队用量面板依赖 DSH 的 `agentTeam` / `subagentCatalog` 投影，只覆盖直接子智能体的任务归属与创建时间，不推断进程实时活动，不估算 token；引擎健康面板是上次搜索时的进程内冷却快照，重启清空，不是实时状态。
- 搜索核心只内嵌 11 个常用引擎，不是 dsh-free-search 的全部 36 个引擎/扩展安装/设置页/学术与平台工具。无 API key 时部分引擎不可用或被限流，会自动回退；可用环境变量提供可选 key。内容爬取和网页提取不在此工具内，仍由现有 `web_fetch` 等工具负责。

## 许可与第三方

本插件以 MIT 许可发布，见 [LICENSE](LICENSE)。`vendor/dsh-free-search/` 下的搜索适配器来自 dsh-free-search 1.3.3，继续适用其随附的 MIT 许可；来源和范围见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。安全问题请按 [SECURITY.md](SECURITY.md) 私下报告；参与贡献请遵循 [行为准则](CODE_OF_CONDUCT.md)。
