window.__ModuleLoader__.load({
  id: 'dsh-sustain-mode',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'sustainMode'
    const TAB_ID = 'dsh-sustain-mode'
    const TAB_KIND = 'sustain'
    const PLUGIN_VERSION = '1.3.0'

    const zh = {
      tabTitle: '持续循环',
      guideTitle: '持续循环',
      guideDescription: '查看预算、检查点、验收证据，并给循环留言。',
      dockTitle: '循环',
      dockAria: '持续循环控制',
      dockProgress: '进度',
      dockNoGoal: '未开始',
      dockRounds: '{used}/{budget} 轮',
      phaseActive: '运行中',
      phasePaused: '已暂停',
      phaseBlocked: '已阻塞',
      phaseComplete: '已完成',
      paramsTitle: '持续循环参数',
      paramsHint: '修改在下一个守卫判定边界生效；不改变已用轮数和时间窗口起点。',
      minutes: '时限（分钟）',
      minutesHint: '从窗口开始算的墙钟时限；到边界时暂停 goal。',
      depth: '持续深度',
      depthHint: '所有验收通过后，需要连续多少个全通过 checkpoint 才算完成。0 关闭额外自检。',
      rounds: '每窗口自动轮数',
      roundsHint: '限制 goal-round-driver 的自动轮数；到达后由守卫暂停。',
      noProgress: '连续无进展上限',
      noProgressHint: '连续多少轮 progress=none 后阻塞 goal。',
      guardVerifyCommands: '守卫重跑验收命令（可选）',
      guardVerifyCommandsHint: '开启后，plan 中 check 非空且本轮标记 pass 的标准，会由守卫通过当前会话的 shell 工具真实重跑：最多 5 条，单条 30 秒、总计 60 秒。退出码 0 才通过，并记录退出码与输出摘要；完成门禁要求这些重跑也通过。命令遵守当前 DSH 权限/审批，仍会执行工作区代码——只对可信工作区显式开启。',
      steerPerTurn: '每回合纠偏上限',
      steerPerTurnHint: '守卫在同一回合最多插入多少次“纠偏”steer。',
      apply: '应用',
      reset: '恢复默认',
      applying: '正在应用…',
      applied: '已应用。',
      failed: '操作失败：{message}',
      confirmApply: '确认应用',
      invalidSettings: '设置无效：{field} 必须是允许范围内的整数。',
      permissionConfirmApply: '权限模式将从「{from}」改为「{to}」，会影响本会话之后的 DSH 权限审批。再次点「确认应用」才会提交；不改变 sandbox，也不能替代 UAC。',
      close: '关闭',
      depth0: '关闭额外自检',
      depth1: '轻（1 轮全通过）',
      depth2: '标准（2 轮）',
      depth3: '深（3 轮）',
      depth4: '极深（4 轮）',
      sidebarNoGoal: '还没有目标。',
      sidebarNoGoalHint: '在输入框运行 /goal <目标> 开始一个可验证的持续任务。',
      objective: '目标',
      budgetRounds: '自动轮数',
      budgetTime: '已用 / 时限',
      budgetDepth: '自检深度',
      budgetNoProgress: '连续无进展',
      budgetSteers: '本轮纠偏',
      unitRounds: '{n} 轮',
      unitMinutes: '{n} 分钟',
      plan: '验收计划',
      planMissing: '尚未提交验收计划。',
      checkpoint: '最新检查点',
      checkpointMissing: '还没有本轮的 sustain_checkpoint。',
      progressNew: '有新进展',
      progressNone: '无新进展',
      criteria: '验收标准',
      evidence: '证据',
      reviewerVerified: '审查者已验证',
      reviewerUnverified: '审查者未验证',
      guardEvidence: '守卫重跑验收命令',
      teamUsage: '团队用量',
      teamUsageNote: '来自 DSH agentTeam 与 subagentCatalog 投影；仅直接子智能体，任务归属不代表实时进程活动。',
      teamUsageIncomplete: '任务板投影报告了错误；以上计数可能只是最后一份有效快照。',
      teamTasks: '任务板',
      teamWorkers: '队友',
      teamPending: '待处理',
      teamInProgress: '进行中',
      teamCompleted: '已完成',
      teamUnowned: '未分配',
      teamNoWorkers: '暂无直接子智能体记录。',
      teamNoTasks: '任务板暂无任务。',
      teamWorkerAge: '{minutes} 分钟前创建',
      teamWorkerTasks: '待处理 {pending} · 进行中 {active} · 已完成 {completed}',
      teamWorkerUnassigned: '没有任务归属',
      lastStop: '最近停止',
      noStopRecorded: '暂无停止记录',
      tokenUsageNote: 'Token 用量：当前没有可核对的窗口统计，不做估算。',
      engineHealth: '引擎健康',
      engineHealthEmpty: '尚无搜索记录。调用 enhanced_search 后，这里显示上次搜索的引擎健康快照。',
      engineHealthNoData: '暂无记录',
      engineHealthNote: '进程内冷却快照（重启清空），只在每次 enhanced_search 后更新；不是实时倒计时。',
      lastSearchLabel: '最近搜索',
      engineReady: '可用',
      engineCooling: '冷却中',
      searchCacheHits: '缓存命中',
      searchQueriesCount: '关键词数',
      searchEnginesUsed: '使用引擎',
      searchTime: '搜索时间',
      searchNotes: '搜索备注',
      copyReport: '复制运行摘要',
      reportCopied: '运行摘要已复制',
      reportCopyFailed: '复制失败：{message}',
      nextAction: '下一步',
      needsUser: '需要用户',
      recent: '最近轮次',
      recentEmpty: '暂无',
      statusPass: '通过',
      statusFail: '未通过',
      statusUnknown: '未知',
      feedbackTitle: '给循环留言（用户指正）',
      feedbackPlaceholder: '例如：先修解析器边界，不要先改界面…',
      feedbackSend: '发送',
      feedbackSending: '发送中…',
      feedbackSent: '已发送。它作为用户消息进入循环。',
      pause: '暂停',
      resume: '恢复',
      busy: '处理中…',
      basis: '目标 → 验收 → 检查点 → 迭代',
      recoveryHint: '会话恢复后，点“恢复”或运行 /goal resume 才会重新武装自动续跑。',
      roundSummary: '轮 {round}',
      allPass: '全通过',
      notAllPass: '未全通过',
      error: '错误：{message}',
      viewLoop: '循环',
      viewProgress: '进度',
      viewParams: '持续参数',
      unsupportedTitle: '这个会话还没有启用持续模式',
      unsupportedHint: '新建会话，在模式选择器里选「持续 · 单线（Solo）」或「持续 · 多线（Team）」，再在输入框运行 /goal <目标>。',
      progressIntro: '按时间列出每一轮的检查点与验收结果。',
      progressEmpty: '还没有检查点。',
      concise: '简约高效',
      conciseHint: '只保留决策相关的信息；守卫提示与检查点回执更短，参数页隐藏次要选项。',
      advanced: '高级参数',
      paramsIntro: '这些设置只影响当前会话：循环预算在守卫边界生效；权限与搜索在应用后的下一次请求/模型步骤生效。',
      resetting: '正在恢复默认…',
      conciseOn: '已开启',
      conciseOff: '已关闭',
      allGood: '全部通过',
      someFailed: '还有未通过项',
      permissionSection: '危险权限自动放行',
      permissionSectionHint: '仅影响本会话的 DSH 权限审批，默认关闭；不改变 sandbox 模式，也不能替代 UAC。',
      permissionSystemHint: '系统级权限（UAC / 管理员）不受「全通过」影响；确需这类权限时，请以管理员身份运行 DSH。自动放行本身不提升进程权限。',
      dangerBadge: '危险',
      permissionMode: '权限模式',
      permissionModeOff: '关闭',
      permissionModeAsk: '人工确认',
      permissionModeReadonly: '只读白名单',
      permissionModeReview: '自动审查',
      permissionModeAll: '全通过',
      permissionModeOffHint: '不介入审批；关闭自动权限并恢复到本会话记录的权限预设。',
      permissionModeAskHint: '启用人工确认：把审批策略切到 ask；权限请求仍由你决定。',
      permissionModeReadonlyHint: '只自动放行只读/查询工具（read、glob、grep、web_search 等）；其余请求交给你确认。',
      permissionModeReviewHint: '让安全审查员先评估后果、成果与效率；风险过大时拒绝，可能给出更安全的替代路线。每次请求额外调用当前模型，可能误判；没有替代路线时会停下等你。',
      permissionModeAllHint: '自动放行本会话的 DSH 权限确认（逐次 allowed-once），不逐次询问；不改变 sandbox 模式，也不能替代 UAC。仅在你完全信任当前任务与工作区时使用。',
      permissionWarning: '开启后审批策略会切到 ask；关闭时恢复到记录的权限预设。设置只自动回答 DSH 的 approval/request，系统级 UAC 仍由 Windows 自己确认。',
      reviewTimeoutSec: '安全审查超时（秒）',
      reviewTimeoutSecHint: '审查模型超时或返回无效结果时按拒绝处理（fail closed）。',
      permissionHistoryTitle: '权限审批记录',
      permissionHistoryEmpty: '还没有权限审批记录。',
      permissionHistoryNote: '取自本会话的 approval 日志，仅保留最近 30 条；“自动放行”标记按请求发生时的模式推导。',
      permissionHistoryAuto: '自动放行',
      permissionHistoryMode: '模式：{mode}',
      permissionHistoryOutcome: '结果：{outcome}',
      permissionHistoryPending: '待决定',
      permissionHistoryAllowed: '已放行',
      permissionHistoryRejected: '已拒绝',
      permissionHistoryCancelled: '已取消',
      permissionHistoryUnavailable: '无人应答',
      permissionHistoryReason: '请求说明',
      searchSection: '增强搜索',
      enhancedSearch: '增强搜索',
      enhancedSearchHint: '优化关键词，再多引擎检索并汇总来源。',
      searchQueries: '关键词数量',
      searchQueriesHint: '每次最多生成多少条查询（1–5）。',
      searchUseGoal: '参考当前目标与检查点',
      searchUseGoalHint: '只把目标与最新检查点摘要作为消歧上下文。',
      searchStyle: '改写风格',
      searchStylePrecise: '精准',
      searchStyleExplore: '探索',
      searchStyleHint: '精准偏重高区分度关键词；探索覆盖同义词与替代说法。',
      searchEntryNote: '关键词改写 → 多引擎检索 → 去重汇总。',
      searchPromptMode: '搜索提示词档位',
      searchPromptModeFast: '极速（规则）',
      searchPromptModeAuto: '自动（单次改写）',
      searchPromptModeDeep: '深度（改写 + 复核）',
      searchPromptModeAsk: '提问后搜（原生提问）',
      searchPromptModeHint: '极速：不调用 LLM，只清理查询。自动：单次 LLM 关键词优化。深度：改写后由独立 critic 复核。提问后搜：先判断是否需要澄清，必要时调用 DSH 原生 ask_user_question，再改写。',
      searchEngine: '搜索引擎',
      searchEngineAuto: '智能路由',
      searchEngineMulti: '多源并行',
      searchEngineHint: '指定首选引擎，或 auto（按语言排序并回退）/ multi（并发多源后去重合并）。',
      searchFallback: '失败自动回退',
      searchFallbackHint: '开启：引擎失败或 0 结果时继续串行回退；关闭：auto/指定引擎只尝试链首。multi 的并发多源检索不受此项影响。',
      searchSafe: '安全搜索',
      searchSafeOff: '关闭',
      searchSafeModerate: '适中',
      searchSafeStrict: '严格',
      searchSafeHint: '传给 Bing / DuckDuckGo 的安全过滤级别；其他引擎不支持该参数。',
      searchLang: '搜索语言',
      searchLangZh: '中文优先',
      searchLangEn: 'English',
      searchLangHint: '决定 Bing 的 Accept-Language、查询路由与结果语言。',
      searchTimeoutSec: '搜索总超时（秒）',
      searchTimeoutSecHint: '一次 enhanced_search 的引擎阶段总预算；到时会返回已得到的部分结果。',
      categoryLoop: '循环',
      categoryPermission: '权限',
      categorySearch: '搜索',
      categoryTeam: '团队',
      gearTitle: '档位预设',
      gearHint: '参考 GPT 的档位思路：一键填入循环的时间与强度组合，再点应用；这是 DSH 循环预算，不是模型推理 effort。',
      gearLow: '轻量',
      gearMedium: '标准',
      gearHigh: '深入',
      gearXhigh: '超深',
      gearMax: '极限',
      gearPersistent: '持续 24h',
      teamSection: '持续 · 多线（Super Agent）',
      teamActive: '多线团队已启用',
      teamSectionHint: 'Lead 统筹目标、验收和最终回答；Explorer / Implementer / Verifier 在隔离子上下文中工作。用共享任务板分工、标依赖和 write_scopes；一个文件同一时刻只有一个写入者；建议让 Verifier 用新上下文重跑验收。',
      teamMaxWorkers: '并发队友上限',
      teamMaxWorkersHint: '同一根会话同时运行的 subagent 槽位数；达到上限后守卫拒绝新的 subagent / subagent_fork。',
      teamMaxTasks: '任务板上限',
      teamMaxTasksHint: '未删除的团队任务总数上限；达到上限后守卫拒绝 team_task_create。',
      teamRequireReview: '完成前要求审查通过证据',
      teamRequireReviewHint: '开启时，完成目标前最近一轮 checkpoint 必须包含 kind=review、result=pass 且带 reviewer 的证据；还需没有活跃任务和运行中的队友。守卫会核对 reviewer 是当前子智能体树里的新鲜 spawn 子会话、不是 Lead，且没有带 write_scopes 的团队任务。审查内容和证据真实性仍不验证。',
      teamDelegationBoost: '增强创建子智能体趋向',
      teamDelegationBoostHint: '让 Lead 更积极把独立工作线交给 Explorer / Implementer / Verifier 等子智能体：强化运行时提示；尚无任务或队友时守卫会提醒一次（不是硬性要求）。',
    }

    const en = {
      tabTitle: 'Sustain loop',
      guideTitle: 'Sustain loop',
      guideDescription: 'Budget, checkpoints, acceptance evidence, and a feedback channel to the loop.',
      dockTitle: 'Loop',
      dockAria: 'Sustain loop controls',
      dockProgress: 'Progress',
      dockNoGoal: 'Not started',
      dockRounds: '{used}/{budget} rounds',
      phaseActive: 'Running',
      phasePaused: 'Paused',
      phaseBlocked: 'Blocked',
      phaseComplete: 'Complete',
      paramsTitle: 'Sustain loop parameters',
      paramsHint: 'Changes take effect at the next guard boundary. They do not reset rounds used or the window start.',
      minutes: 'Time limit (minutes)',
      minutesHint: 'Wall-clock limit from window start; the goal is paused at the boundary.',
      depth: 'Self-review depth',
      depthHint: 'Consecutive all-pass checkpoints required after acceptance passes. 0 disables extra self-review.',
      rounds: 'Automatic rounds per window',
      roundsHint: 'Limits goal-round-driver rounds; the guard pauses at the limit.',
      noProgress: 'Consecutive no-progress limit',
      noProgressHint: 'Number of consecutive progress=none rounds that blocks the goal.',
      guardVerifyCommands: 'Guard reruns acceptance commands (optional)',
      guardVerifyCommandsHint: 'When on, the guard re-runs each non-empty plan check for criteria reported pass this round through the session shell tool: at most 5 checks, 30s each and 60s total. Only exit code 0 passes, and the exit code plus output digest are recorded; completion requires those reruns to pass. Commands obey current DSH permissions/approval and still execute workspace code — enable only in a trusted workspace.',
      steerPerTurn: 'Guard nudges per turn',
      steerPerTurnHint: 'Maximum guard steer messages inserted in one turn.',
      apply: 'Apply',
      reset: 'Reset defaults',
      applying: 'Applying…',
      applied: 'Applied.',
      failed: 'Action failed: {message}',
      confirmApply: 'Confirm apply',
      invalidSettings: 'Invalid setting: {field} must be an integer in the allowed range.',
      permissionConfirmApply: 'Permission mode will change from “{from}” to “{to}” and affect future DSH approvals in this session. Click “Confirm apply” again to submit; this does not change the sandbox or replace UAC.',
      close: 'Close',
      depth0: 'Extra self-review off',
      depth1: 'Light (1 all-pass round)',
      depth2: 'Standard (2 rounds)',
      depth3: 'Deep (3 rounds)',
      depth4: 'Very deep (4 rounds)',
      sidebarNoGoal: 'No goal yet.',
      sidebarNoGoalHint: 'Run /goal <objective> in the composer to start a verifiable sustained task.',
      objective: 'Objective',
      budgetRounds: 'Automatic rounds',
      budgetTime: 'Elapsed / limit',
      budgetDepth: 'Self-review depth',
      budgetNoProgress: 'Consecutive no progress',
      budgetSteers: 'Nudges this turn',
      unitRounds: '{n} rounds',
      unitMinutes: '{n} min',
      plan: 'Acceptance plan',
      planMissing: 'No acceptance plan has been recorded.',
      checkpoint: 'Latest checkpoint',
      checkpointMissing: 'No sustain_checkpoint yet for this turn.',
      progressNew: 'New progress',
      progressNone: 'No new progress',
      criteria: 'Acceptance criteria',
      evidence: 'Evidence',
      reviewerVerified: 'Reviewer verified',
      reviewerUnverified: 'Reviewer not verified',
      guardEvidence: 'Guard-run acceptance checks',
      teamUsage: 'Team usage',
      teamUsageNote: 'From DSH agentTeam and subagentCatalog projections; direct children only; task ownership does not imply live process activity.',
      teamUsageIncomplete: 'The task-board projection reported an error; these counts may be only the last valid snapshot.',
      teamTasks: 'Task board',
      teamWorkers: 'Workers',
      teamPending: 'Pending',
      teamInProgress: 'In progress',
      teamCompleted: 'Completed',
      teamUnowned: 'Unowned',
      teamNoWorkers: 'No direct subagent records yet.',
      teamNoTasks: 'No tasks on the board.',
      teamWorkerAge: 'created {minutes} min ago',
      teamWorkerTasks: 'pending {pending} · in progress {active} · completed {completed}',
      teamWorkerUnassigned: 'no owned tasks',
      lastStop: 'Last stop',
      noStopRecorded: 'No stop recorded',
      tokenUsageNote: 'Token usage: no verifiable metrics for this window are available here; not estimated.',
      engineHealth: 'Engine health',
      engineHealthEmpty: 'No search yet. After enhanced_search, this shows the engine-health snapshot from the last search.',
      engineHealthNoData: 'No data yet',
      engineHealthNote: 'In-process cooldown snapshot (cleared on restart), updated only after enhanced_search; not a live countdown.',
      lastSearchLabel: 'Last search',
      engineReady: 'ready',
      engineCooling: 'cooling',
      searchCacheHits: 'Cache hits',
      searchQueriesCount: 'Keywords',
      searchEnginesUsed: 'Engines used',
      searchTime: 'Searched at',
      searchNotes: 'Search notes',
      copyReport: 'Copy run report',
      reportCopied: 'Run report copied',
      reportCopyFailed: 'Copy failed: {message}',
      nextAction: 'Next',
      needsUser: 'Needs user',
      recent: 'Recent rounds',
      recentEmpty: 'None yet',
      statusPass: 'Pass',
      statusFail: 'Fail',
      statusUnknown: 'Unknown',
      feedbackTitle: 'Message the loop (user correction)',
      feedbackPlaceholder: 'e.g. Fix the parser edge case first — do not touch the UI yet…',
      feedbackSend: 'Send',
      feedbackSending: 'Sending…',
      feedbackSent: 'Sent. It enters the loop as a user message.',
      pause: 'Pause',
      resume: 'Resume',
      busy: 'Working…',
      basis: 'Goal → acceptance → checkpoint → iterate',
      recoveryHint: 'After a session restore, press Resume or run /goal resume to re-arm automatic continuation.',
      roundSummary: 'Round {round}',
      allPass: 'All pass',
      notAllPass: 'Not all pass',
      error: 'Error: {message}',
      viewLoop: 'Loop',
      viewProgress: 'Progress',
      viewParams: 'Sustain params',
      unsupportedTitle: 'Sustain mode is not active in this session',
      unsupportedHint: 'Start a new session, choose “持续 · 单线（Solo）” or “持续 · 多线（Team）” in the mode picker, then run /goal <objective>.',
      progressIntro: 'Checkpoints and acceptance results in chronological order.',
      progressEmpty: 'No checkpoints yet.',
      concise: 'Concise efficiency',
      conciseHint: 'Keep only decision-relevant information; guard nudges and checkpoint receipts are shorter and secondary parameters are tucked away.',
      advanced: 'Advanced parameters',
      paramsIntro: 'These settings affect this session: loop budgets apply at guard boundaries; permission and search settings apply at the next request/model step after Apply.',
      resetting: 'Resetting…',
      conciseOn: 'On',
      conciseOff: 'Off',
      allGood: 'All passed',
      someFailed: 'Some criteria are still failing',
      permissionSection: 'Dangerous permission auto-approval',
      permissionSectionHint: 'Affects only this session’s DSH permission approvals; off by default. It does not change the sandbox mode or replace UAC.',
      permissionSystemHint: 'System-level permissions (UAC / administrator) are not covered by “Allow all”. When you truly need them, run DSH as administrator. Auto-approval itself does not raise process privileges.',
      dangerBadge: 'DANGER',
      permissionMode: 'Permission mode',
      permissionModeOff: 'Off',
      permissionModeAsk: 'Human confirmation',
      permissionModeReadonly: 'Read-only allowlist',
      permissionModeReview: 'Auto review',
      permissionModeAll: 'Allow all',
      permissionModeOffHint: 'Do not intercept approvals; disables automation and restores this session’s recorded permission preset.',
      permissionModeAskHint: 'Turn approvals to ask; every permission request still waits for your decision.',
      permissionModeReadonlyHint: 'Auto-allow only observation tools (read, glob, grep, web_search, …); all other requests go to you.',
      permissionModeReviewHint: 'A safety reviewer checks consequences, outcomes and efficiency; risky requests are rejected and may receive a safer route. Each request adds a model call and may be wrong; when no route is available it stops for you.',
      permissionModeAllHint: 'Auto-answers this session’s DSH permission requests (allowed-once per request) without asking. It does not change the sandbox mode or replace UAC. Use only when you fully trust the task and workspace.',
      permissionWarning: 'Enabling switches the approval policy to ask; disabling restores the recorded permission preset. The setting only answers DSH approval/request; OS-level UAC is still confirmed by Windows.',
      reviewTimeoutSec: 'Safety review timeout (seconds)',
      reviewTimeoutSecHint: 'A timeout or malformed reviewer answer fails closed (request denied).',
      permissionHistoryTitle: 'Permission decisions',
      permissionHistoryEmpty: 'No permission decisions recorded yet.',
      permissionHistoryNote: 'Derived from this session’s approval log, last 30 only; the “auto-approved” mark is inferred from the mode active for that request.',
      permissionHistoryAuto: 'Auto-approved',
      permissionHistoryMode: 'Mode: {mode}',
      permissionHistoryOutcome: 'Outcome: {outcome}',
      permissionHistoryPending: 'Pending',
      permissionHistoryAllowed: 'Allowed',
      permissionHistoryRejected: 'Rejected',
      permissionHistoryCancelled: 'Cancelled',
      permissionHistoryUnavailable: 'Unavailable',
      permissionHistoryReason: 'Request reason',
      searchSection: 'Enhanced search',
      enhancedSearch: 'Enhanced search',
      enhancedSearchHint: 'Optimizes keywords, searches multiple engines, and collects sources.',
      searchQueries: 'Keyword count',
      searchQueriesHint: 'Maximum number of rewritten queries per call (1–5).',
      searchUseGoal: 'Use objective and checkpoint',
      searchUseGoalHint: 'Adds only the objective and latest checkpoint summary as disambiguation context.',
      searchStyle: 'Rewrite style',
      searchStylePrecise: 'Precise',
      searchStyleExplore: 'Explore',
      searchStyleHint: 'Precise favours high-signal keywords; Explore covers synonyms and alternate phrasings.',
      searchEntryNote: 'Rewrite keywords → search multiple engines → deduplicate and collect sources.',
      searchPromptMode: 'Search prompt tier',
      searchPromptModeFast: 'Fast (rules)',
      searchPromptModeAuto: 'Auto (single rewrite)',
      searchPromptModeDeep: 'Deep (rewrite + critic)',
      searchPromptModeAsk: 'Ask first (native question)',
      searchPromptModeHint: 'Fast: no LLM, only deterministic cleanup. Auto: one LLM keyword rewrite. Deep: rewrite then an independent critic pass. Ask first: decide whether clarification is needed, call DSH’s native ask_user_question when it is, then rewrite with the answer.',
      searchEngine: 'Search engine',
      searchEngineAuto: 'Smart route',
      searchEngineMulti: 'Parallel multi-source',
      searchEngineHint: 'Pick a preferred engine, or auto (language-routed fallback) / multi (concurrent sources, deduped and merged).',
      searchFallback: 'Fallback on failure',
      searchFallbackHint: 'On: keep trying engines sequentially after an error or zero results. Off: auto or a named engine tries only the chain head. Concurrent multi-engine search is unaffected by this option.',
      searchSafe: 'Safe search',
      searchSafeOff: 'Off',
      searchSafeModerate: 'Moderate',
      searchSafeStrict: 'Strict',
      searchSafeHint: 'Passed to Bing / DuckDuckGo; other engines do not support it.',
      searchLang: 'Search language',
      searchLangZh: 'Chinese first',
      searchLangEn: 'English',
      searchLangHint: 'Controls Bing Accept-Language, language routing and result language.',
      searchTimeoutSec: 'Search budget (seconds)',
      searchTimeoutSecHint: 'Total engine-stage budget for one enhanced_search call; partial results are returned at the deadline.',
      categoryLoop: 'Loop',
      categoryPermission: 'Permissions',
      categorySearch: 'Search',
      categoryTeam: 'Team',
      gearTitle: 'Gear presets',
      gearHint: 'Inspired by GPT’s tier model: fill in a loop time/intensity bundle, then Apply. These are DSH scheduler budgets, not provider reasoning effort.',
      gearLow: 'Light',
      gearMedium: 'Standard',
      gearHigh: 'Deep',
      gearXhigh: 'XHigh',
      gearMax: 'Max',
      gearPersistent: 'Persistent 24h',
      teamSection: 'Sustain · Multi-line (Super Agent)',
      teamActive: 'Team mode active',
      teamSectionHint: 'The Lead owns the goal, acceptance and final answer; Explorer / Implementer / Verifier work in isolated child contexts. Use the shared task board with dependencies and write_scopes; one writer per file at a time; let the Verifier rerun acceptance in a fresh context.',
      teamMaxWorkers: 'Active worker cap',
      teamMaxWorkersHint: 'Maximum concurrently running subagent slots for this root; the guard denies new subagent / subagent_fork calls at the cap.',
      teamMaxTasks: 'Task board cap',
      teamMaxTasksHint: 'Maximum undeleted team tasks; the guard denies team_task_create at the cap.',
      teamRequireReview: 'Require passing review evidence before completion',
      teamRequireReviewHint: 'When on, the latest round checkpoint must include kind=review, result=pass evidence with a reviewer name; no active task or running worker may remain before complete. The guard checks that reviewer against a fresh spawn child in this subagent tree that is not the Lead and owns no write-scoped team task. It still does not verify the review content or whether the evidence is true.',
      teamDelegationBoost: 'Boost delegation to subagents',
      teamDelegationBoostHint: 'Makes the Lead proactively hand off independent workstreams to Explorer / Implementer / Verifier teammates: stronger runtime guidance and one guard nudge when no task or worker exists yet (a bias, not a hard requirement).',
    }

    const CSS = [
      '.sustain-dock-root { position: relative; display: inline-flex; align-items: center; gap: 6px; }',
      '.sustain-pill { display:inline-flex; align-items:center; gap:6px; padding:1px 8px; border:none; border-radius:7px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px)); font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px); white-space:nowrap; cursor:pointer; }',
      '.sustain-pill:hover, .sustain-pill[aria-expanded="true"] { background:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); color:var(--dsw-alias-label-primary); }',
      '.sustain-dot { width:7px; height:7px; border-radius:99px; background:var(--dsw-alias-state-idle-primary); display:inline-block; flex:none; }',
      '.sustain-dot.active { background:var(--dsw-alias-state-success-primary); }',
      '.sustain-dot.paused { background:var(--dsw-alias-state-warn-primary); }',
      '.sustain-dot.blocked { background:var(--dsw-alias-state-error-primary); }',
      '.sustain-popover { position:absolute; bottom:calc(100% + 12px); left:50%; transform:translateX(-50%); width:min(380px, calc(100vw - 32px)); max-height:min(72vh, 620px); overflow:auto; box-sizing:border-box; padding:14px; border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1)); box-shadow:0 10px 32px rgba(0,0,0,.22); color:var(--dsw-alias-label-primary); z-index:60; text-align:left; font-size:13px; line-height:1.5; }',
      '.sustain-popover h3 { margin:0; font-size:14px; font-weight:600; }',
      '.sustain-popover-hint { margin:4px 0 10px; color:var(--dsw-alias-label-secondary); font-size:12px; }',
      '.sustain-field { display:block; padding:7px 0; border-top:1px solid var(--dsw-alias-border-l1); }',
      '.sustain-field:first-of-type { border-top:none; }',
      '.sustain-field-label { display:flex; justify-content:space-between; gap:8px; font-weight:500; }',
      '.sustain-field input[type="number"] { width:86px; box-sizing:border-box; padding:2px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:6px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; }',
      '.sustain-field input[type="range"] { width:100%; margin:4px 0 0; accent-color:var(--dsw-alias-brand-primary); }',
      '.sustain-field-hint { display:block; margin-top:2px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.4; }',
      '.sustain-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:10px; }',
      '.sustain-btn { padding:4px 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:7px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; }',
      '.sustain-btn.primary { background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); border-color:transparent; }',
      '.sustain-btn:disabled { opacity:.45; cursor:default; }',
      '.sustain-status-line { margin:6px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; white-space:pre-wrap; }',
      '.sustain-error { color:var(--dsw-alias-state-error-primary); font-size:12px; }',
      '.sustain-sidebar { box-sizing:border-box; height:100%; overflow:auto; padding:16px 16px 28px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.55; }',
      '.sustain-sidebar h2 { margin:0 0 2px; font-size:16px; font-weight:600; }',
      '.sustain-sidebar h3 { margin:16px 0 6px; font-size:12px; font-weight:600; letter-spacing:.02em; color:var(--dsw-alias-label-secondary); }',
      '.sustain-muted { color:var(--dsw-alias-label-secondary); }',
      '.sustain-kicker { font-size:11px; color:var(--dsw-alias-label-secondary); margin-bottom:12px; }',
      '.sustain-state-row { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin:6px 0 10px; }',
      '.sustain-badge { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; background:var(--dsw-alias-bg-layer-1); font-size:11px; color:var(--dsw-alias-label-secondary); }',
      '.sustain-objective { margin:0 0 10px; padding:8px 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-1); white-space:pre-wrap; overflow-wrap:anywhere; max-height:120px; overflow:auto; }',
      '.sustain-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }',
      '.sustain-stat { border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:7px 9px; background:var(--dsw-alias-bg-layer-1); min-width:0; }',
      '.sustain-stat-label { font-size:11px; color:var(--dsw-alias-label-secondary); }',
      '.sustain-stat-value { font-size:13px; font-variant-numeric:tabular-nums; margin-top:2px; }',
      '.sustain-bar { height:4px; border-radius:4px; background:var(--dsw-alias-border-l1); overflow:hidden; margin-top:5px; }',
      '.sustain-bar > i { display:block; height:100%; border-radius:inherit; background:var(--dsw-alias-brand-primary); }',
      '.sustain-card { border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:9px 10px; background:var(--dsw-alias-bg-layer-1); }',
      '.sustain-card + .sustain-card { margin-top:8px; }',
      '.sustain-crit { display:flex; gap:7px; padding:4px 0; border-top:1px solid var(--dsw-alias-border-l1); }',
      '.sustain-crit:first-child { border-top:none; }',
      '.sustain-crit-id { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:11px; color:var(--dsw-alias-label-secondary); flex:none; }',
      '.sustain-crit-text { flex:1; min-width:0; }',
      '.sustain-status { flex:none; font-size:11px; }',
      '.sustain-status.pass { color:var(--dsw-alias-state-success-primary); }',
      '.sustain-status.fail { color:var(--dsw-alias-state-error-primary); }',
      '.sustain-status.unknown { color:var(--dsw-alias-state-warn-primary); }',
      '.sustain-detail { margin-top:6px; }',
      '.sustain-detail summary { cursor:pointer; color:var(--dsw-alias-label-secondary); font-size:12px; }',
      '.sustain-evidence { margin:6px 0 0; padding-left:16px; color:var(--dsw-alias-label-secondary); font-size:12px; }',
      '.sustain-chips { display:flex; gap:4px; flex-wrap:wrap; margin-top:4px; }',
      '.sustain-chip { padding:1px 6px; border-radius:5px; background:var(--dsw-alias-bg-layer-2); font-size:11px; }',
      '.sustain-chip.pass { color:var(--dsw-alias-state-success-primary); }',
      '.sustain-chip.none { color:var(--dsw-alias-label-secondary); }',
      '.sustain-sidebar textarea { box-sizing:border-box; width:100%; min-height:68px; resize:vertical; padding:7px 8px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }',
      '.sustain-sidebar button[type="button"] { cursor:pointer; }',
      '.sustain-rule { border:0; border-top:1px solid var(--dsw-alias-border-l1); margin:14px 0; }',
      '.sustain-view { height:100%; box-sizing:border-box; overflow:auto; padding:24px 28px 48px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.55; }',
      '.sustain-view-inner { max-width:900px; margin:0 auto; }',
      '.sustain-view .sustain-sidebar { height:auto; overflow:visible; padding:0; }',
      '.sustain-view h2 { margin:0; font-size:18px; font-weight:600; }',
      '.sustain-view h3 { margin:18px 0 7px; font-size:12px; font-weight:600; letter-spacing:.02em; color:var(--dsw-alias-label-secondary); }',
      '.sustain-view .sustain-params-form { max-width:620px; }',
      '.sustain-check { display:flex; align-items:flex-start; gap:8px; padding:8px 0; border-top:1px solid var(--dsw-alias-border-l1); }',
      '.sustain-check input { margin-top:3px; accent-color:var(--dsw-alias-brand-primary); }',
      '.sustain-check strong { display:block; font-weight:500; }',
      '.sustain-view .sustain-field + .sustain-field { border-top:1px solid var(--dsw-alias-border-l1); }',
      '.sustain-history-meta { color:var(--dsw-alias-label-secondary); font-size:11px; }',
      '.sustain-history + .sustain-history { margin-top:10px; }',
      '.sustain-section { margin-top:18px; padding-top:2px; border-top:1px solid var(--dsw-alias-border-l1); }',
      '.sustain-section-head { display:flex; align-items:center; gap:8px; }',
      '.sustain-section-head h3 { margin:18px 0 4px; }',
      '.sustain-danger { margin-top:18px; padding:10px 12px 14px; border:1px solid var(--dsw-alias-state-error-primary); border-radius:8px; }',
      '.sustain-danger .sustain-section-head h3 { margin:0; color:var(--dsw-alias-state-error-primary); }',
      '.sustain-danger-badge { font-size:10px; font-weight:600; padding:2px 6px; border-radius:999px; border:1px solid var(--dsw-alias-state-error-primary); color:var(--dsw-alias-state-error-primary); }',
      '.sustain-select { width:100%; box-sizing:border-box; padding:5px 7px; border:1px solid var(--dsw-alias-border-l2); border-radius:7px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; }',
      '.sustain-section .sustain-field:first-of-type { border-top:none; }',
      '.sustain-cat-nav { display:flex; gap:6px; flex-wrap:wrap; margin:0 0 12px; }',
      '.sustain-cat-btn { padding:4px 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; cursor:pointer; }',
      '.sustain-cat-btn.active { background:var(--dsw-alias-brand-primary); border-color:transparent; color:var(--dsw-alias-bg-base); }',
      '.sustain-gears { display:flex; gap:6px; flex-wrap:wrap; margin:5px 0 10px; }',
      '.sustain-gears .sustain-btn { font-size:12px; }',
      '.sustain-team-on { color:var(--dsw-alias-state-success-primary); font-size:12px; }',
      '.sustain-system-note { margin:6px 0 10px; padding:6px 8px; border-left:3px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.5; }',
    ].join('\n')

    function errorText(error) {
      if (error && typeof error.message === 'string') return error.message
      return String(error)
    }

    function useNow(active) {
      const [now, setNow] = useState(() => Date.now())
      useEffect(() => {
        if (!active) return undefined
        const id = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(id)
      }, [active])
      return now
    }

    return {
      inject: ['slots', 'remote', 'remote.commands', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'sustain-mode: locale')
        const t = ctx.locale.bind(NS)

        async function runCommand(sessionId, line) {
          const result = await ctx.remote.commands.execute(sessionId, line, [])
          if (!result || result.ok !== true) {
            const failure = result && result.error
            throw new Error(failure ? (failure.message || failure.code || 'command failed') : 'command failed')
          }
          const value = result.value
          const outcome = value && value.result
          if (!outcome) throw new Error('command returned no result')
          if (outcome.kind === 'error') {
            throw new Error(outcome.text || outcome.message || 'command failed')
          }
          if (outcome.kind !== 'success') {
            throw new Error(outcome.text || outcome.message || `command result: ${outcome.kind || 'unknown'}`)
          }
          return value
        }

        function phaseLabel(phase) {
          if (phase === 'active') return t('phaseActive')
          if (phase === 'paused') return t('phasePaused')
          if (phase === 'blocked') return t('phaseBlocked')
          if (phase === 'complete') return t('phaseComplete')
          return t('dockNoGoal')
        }

        function PhaseDot({ phase }) {
          return h('span', { className: `sustain-dot ${phase || ''}`, 'aria-hidden': true })
        }

        function teamUsageOf(agentTeam, subagentCatalog) {
          const tasks = Array.isArray(agentTeam && agentTeam.tasks) ? agentTeam.tasks : []
          const workers = Array.isArray(subagentCatalog) ? subagentCatalog : []
          const counts = { pending: 0, in_progress: 0, completed: 0 }
          for (const task of tasks) {
            if (task && Object.prototype.hasOwnProperty.call(counts, task.status)) counts[task.status] += 1
          }
          const workerRows = workers.map(worker => {
            const id = worker && worker.id ? String(worker.id) : ''
            const owned = tasks.filter(task => task && id && String(task.ownerId || '') === id)
            const ownedCounts = { pending: 0, in_progress: 0, completed: 0 }
            for (const task of owned) {
              if (task && Object.prototype.hasOwnProperty.call(ownedCounts, task.status)) ownedCounts[task.status] += 1
            }
            return {
              id,
              name: (worker && worker.name) || (worker && worker.label) || id || 'worker',
              label: (worker && worker.label) || '',
              mode: (worker && worker.mode) || 'unknown',
              createdAt: worker && Number.isFinite(worker.createdAt) ? worker.createdAt : null,
              counts: ownedCounts,
              ownedTotal: owned.length,
            }
          })
          return {
            counts,
            total: tasks.length,
            unowned: tasks.filter(task => task && task.status === 'pending' && !task.ownerId).length,
            workers: workerRows,
            incomplete: !!(agentTeam && agentTeam.failure),
          }
        }

        function reviewerReasonCode(reason) {
          const text = String(reason || '').toLowerCase()
          if (text === '') return 'unverified'
          if (text.includes('reviewer is missing')) return 'missing-reviewer'
          if (text.includes('not a child')) return 'reviewer-not-found'
          if (text.includes('reviewer is the lead')) return 'reviewer-is-lead'
          if (text.includes('write-scoped')) return 'write-task-owner'
          if (text.includes('inherits parent context')) return 'inherits-context'
          if (text.includes('not registered') || text.includes('does not declare')) return 'provider-unverified'
          if (text.includes('descriptor')) return 'descriptor-unavailable'
          if (text.includes('tree unavailable')) return 'tree-unavailable'
          return 'unverified'
        }

        function buildRunReport(sustain, goal) {
          const history = Array.isArray(sustain.history) ? sustain.history : []
          const latest = sustain.checkpoint || null
          const roundHistory = history.filter(item => item.kind === 'round')
          const lastRetainedRound = roundHistory.length > 0 ? roundHistory[roundHistory.length - 1] : null
          const goalInfo = goal && goal.goal ? goal.goal : null
          const windowInfo = sustain.window || null
          const roundsUsed = goal && windowInfo && Number.isFinite(goal.roundsStarted)
            ? Math.max(0, goal.roundsStarted - windowInfo.baselineRounds)
            : null
          const elapsedMinutes = windowInfo ? Math.max(0, Math.floor((Date.now() - windowInfo.startedAt) / 60000)) : null
          const reviews = latest && Array.isArray(latest.evidence)
            ? latest.evidence.filter(item => item && item.kind === 'review').map(item => ({
              evidenceId: item.id,
              verified: !!(item.provenance && item.provenance.verified === true),
              fresh: !!(item.provenance && item.provenance.fresh === true),
              independent: !!(item.provenance && item.provenance.independent === true),
              reasonCode: item.provenance && item.provenance.verified === true
                ? null
                : reviewerReasonCode(item.provenance && item.provenance.reason),
            }))
            : []
          const guards = latest && Array.isArray(latest.guardEvidence)
            ? latest.guardEvidence.map(item => ({
              criterionId: item.criterionId,
              passed: item.passed === true,
              exitCode: item.exitCode ?? null,
              timedOut: item.timedOut === true,
              sandboxDenied: item.sandboxDenied === true,
            }))
            : []
          const lastSearch = sustain.lastSearch || null
          const health = lastSearch && lastSearch.health ? lastSearch.health : null
          return JSON.stringify({
            plugin: 'dsh-sustain-mode',
            pluginVersion: PLUGIN_VERSION,
            stateVersion: sustain.v,
            generatedAt: new Date().toISOString(),
            goalPhase: goalInfo ? goalInfo.phase : 'none',
            stopReason: sustain.lastStop && sustain.lastStop.reason
              ? sustain.lastStop.reason
              : goalInfo && goalInfo.blockedReason ? goalInfo.blockedReason.code : null,
            stopAt: sustain.lastStop && sustain.lastStop.at ? sustain.lastStop.at : null,
            budgets: {
              roundsUsed,
              roundsBudget: sustain.config.rounds,
              minutesBudget: sustain.config.minutes,
              elapsedMinutes,
              greenStreak: sustain.greenStreak,
              depth: sustain.config.depth,
              noProgressStreak: sustain.noProgressStreak,
              noProgressLimit: sustain.config.noProgress,
            },
            checkpoints: {
              retainedHistory: history.length,
              retainedRounds: roundHistory.length,
              historyLimit: 24,
              possiblyTruncated: history.length >= 24,
              current: latest ? {
                kind: latest.kind,
                round: latest.round,
                allPass: latest.allPass,
                progress: latest.progress,
                criteria: (latest.criteria || []).map(criterion => ({ id: criterion.id, status: criterion.status })),
                evidenceCount: Array.isArray(latest.evidence) ? latest.evidence.length : 0,
                reviewerVerification: reviews,
                guardVerification: guards,
              } : null,
              lastRetainedRound: lastRetainedRound ? {
                seq: lastRetainedRound.seq,
                at: lastRetainedRound.at,
                round: lastRetainedRound.round,
                allPass: lastRetainedRound.allPass,
                progress: lastRetainedRound.progress,
                evidenceCount: lastRetainedRound.evidenceCount,
                reviewTotal: lastRetainedRound.reviewTotal || 0,
                reviewVerified: lastRetainedRound.reviewVerified || 0,
                guardCheckTotal: lastRetainedRound.guardCheckTotal || 0,
                guardCheckPassed: lastRetainedRound.guardCheckPassed || 0,
              } : null,
            },
            modes: {
              permissionMode: sustain.config.permissionMode,
              enhancedSearch: sustain.config.enhancedSearch === true,
              searchPromptMode: sustain.config.searchPromptMode,
              guardVerifyCommands: sustain.config.guardVerifyCommands === true,
              teamRequireReview: sustain.config.teamRequireReview !== false,
            },
            search: lastSearch ? {
              at: lastSearch.at,
              promptMode: lastSearch.promptMode,
              engineSetting: lastSearch.engineSetting,
              engineNames: lastSearch.engineNames || [],
              cacheHits: lastSearch.cacheHits || 0,
              attemptedQueries: lastSearch.attemptedQueries || 0,
              plannedQueries: lastSearch.plannedQueries || 0,
              coolingCount: health ? health.coolingCount : 0,
              cooling: health
                ? (health.engines || []).filter(engine => engine.status === 'cooling').map(engine => ({
                  engine: engine.id,
                  failureClass: engine.failureClass || null,
                  until: engine.until || null,
                }))
                : [],
            } : null,
          }, null, 2)
        }

        async function writeClipboardText(value) {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(value)
            return
          }
          if (typeof document === 'undefined') throw new Error('clipboard unavailable')
          const area = document.createElement('textarea')
          area.value = value
          area.setAttribute('readonly', '')
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          const ok = typeof document.execCommand === 'function' && document.execCommand('copy')
          area.remove()
          if (!ok) throw new Error('clipboard unavailable')
        }

        function SidebarBody(props) {
          const sustain = props.useProjection('sustain')
          const goal = props.useProjection('goal')
          const agentTeam = props.useProjection('agentTeam')
          const subagentCatalog = props.useProjection('subagentCatalog')
          const [feedback, setFeedback] = useState('')
          const [feedbackBusy, setFeedbackBusy] = useState(false)
          const [feedbackMessage, setFeedbackMessage] = useState('')
          const [actionBusy, setActionBusy] = useState(false)
          const [actionMessage, setActionMessage] = useState('')
          const live = !!(sustain && sustain.window && goal && goal.goal && goal.goal.phase === 'active')
          const teamClock = !!(sustain && sustain.supported && sustain.team && Array.isArray(subagentCatalog) && subagentCatalog.length > 0)
          const now = useNow(live || teamClock)

          if (!sustain || !sustain.supported) {
            return h('div', { className: 'sustain-sidebar' },
              h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
              h('strong', null, t('unsupportedTitle')),
              h('div', { className: 'sustain-muted', style: { marginTop: 4 } }, t('unsupportedHint')))
          }

          const cfg = sustain.config
          const concise = cfg.concise === true
          const phase = goal && goal.goal ? goal.goal.phase : 'none'
          const used = goal && sustain.window
            ? Math.max(0, goal.roundsStarted - sustain.window.baselineRounds)
            : 0
          const minutes = sustain.window
            ? Math.max(0, Math.floor((now - sustain.window.startedAt) / 60000))
            : 0
          const roundPercent = cfg.rounds > 0 ? Math.min(100, used / cfg.rounds * 100) : 0
          const timePercent = cfg.minutes > 0 ? Math.min(100, minutes / cfg.minutes * 100) : 0
          const depthPercent = cfg.depth > 0 ? Math.min(100, sustain.greenStreak / cfg.depth * 100) : 100
          const noProgressPercent = cfg.noProgress > 0 ? Math.min(100, sustain.noProgressStreak / cfg.noProgress * 100) : 0
          const steerPercent = cfg.steerPerTurn > 0 ? Math.min(100, sustain.steersThisTurn / cfg.steerPerTurn * 100) : 100
          const teamUsage = sustain.team ? teamUsageOf(agentTeam, subagentCatalog) : null

          function bar(percent) {
            return h('div', { className: 'sustain-bar' }, h('i', { style: { width: `${Math.max(0, Math.round(percent))}%` } }))
          }

          function stat(label, value, percent) {
            return h('div', { className: 'sustain-stat' },
              h('div', { className: 'sustain-stat-label' }, label),
              h('div', { className: 'sustain-stat-value' }, value),
              bar(percent),
            )
          }

          function statusText(status) {
            if (status === 'pass') return t('statusPass')
            if (status === 'fail') return t('statusFail')
            return t('statusUnknown')
          }

          async function sendFeedback() {
            const text = feedback.trim()
            if (!text || feedbackBusy) return
            setFeedbackBusy(true)
            setFeedbackMessage('')
            try {
              await runCommand(props.sessionId, `/sustain say ${JSON.stringify(text)}`)
              setFeedback('')
              setFeedbackMessage(t('feedbackSent'))
            } catch (error) {
              setFeedbackMessage(t('failed', { message: errorText(error) }))
            } finally {
              setFeedbackBusy(false)
            }
          }

          async function goalAction(action) {
            if (actionBusy) return
            setActionBusy(true)
            setActionMessage('')
            try {
              await runCommand(props.sessionId, `/goal ${action}`)
            } catch (error) {
              setActionMessage(t('failed', { message: errorText(error) }))
            } finally {
              setActionBusy(false)
            }
          }

          const checkpoint = sustain.checkpoint
          const plan = sustain.plan
          const outcomes = sustain.outcomes || []
          const lastSearch = sustain.lastSearch || null
          const healthEngines = lastSearch && lastSearch.health && Array.isArray(lastSearch.health.engines)
            ? lastSearch.health.engines
            : []
          const coolingCount = lastSearch && lastSearch.health ? lastSearch.health.coolingCount : 0
          const stopText = sustain.lastStop
            ? `${sustain.lastStop.reason}${sustain.lastStop.at ? ` · ${new Date(sustain.lastStop.at).toLocaleTimeString()}` : ''}`
            : t('noStopRecorded')

          const teamUsageCard = teamUsage
            ? h('details', { className: 'sustain-detail', style: { marginTop: 10 } },
              h('summary', null, `${t('teamUsage')} · ${teamUsage.counts.in_progress} ${t('teamInProgress')} · ${teamUsage.workers.length} ${t('teamWorkers')}`),
              h('div', { className: 'sustain-card', style: { marginTop: 6 } },
                h('div', { className: 'sustain-history-meta' }, t('teamUsageNote')),
                teamUsage.incomplete
                  ? h('div', { className: 'sustain-error', style: { marginTop: 4, fontSize: 12 } }, t('teamUsageIncomplete'))
                  : null,
                h('div', { style: { marginTop: 8, fontSize: 12 } },
                  `${t('teamTasks')}: ${t('teamPending')} ${teamUsage.counts.pending} · ${t('teamInProgress')} ${teamUsage.counts.in_progress} · ${t('teamCompleted')} ${teamUsage.counts.completed}${teamUsage.unowned > 0 ? ` · ${t('teamUnowned')} ${teamUsage.unowned}` : ''}`,
                ),
                teamUsage.total === 0
                  ? h('div', { className: 'sustain-muted', style: { marginTop: 4, fontSize: 12 } }, t('teamNoTasks'))
                  : null,
                teamUsage.workers.length === 0
                  ? h('div', { className: 'sustain-muted', style: { marginTop: 8, fontSize: 12 } }, t('teamNoWorkers'))
                  : h('div', { style: { marginTop: 8 } },
                    h('strong', { style: { fontSize: 12 } }, t('teamWorkers')),
                    h('div', { style: { display: 'grid', gap: 4, marginTop: 4 } },
                      teamUsage.workers.map(worker => {
                        const age = worker.createdAt ? Math.max(0, Math.floor((now - worker.createdAt) / 60000)) : null
                        const counts = worker.ownedTotal > 0
                          ? t('teamWorkerTasks', { pending: worker.counts.pending, active: worker.counts.in_progress, completed: worker.counts.completed })
                          : t('teamWorkerUnassigned')
                        return h('div', { key: worker.id || worker.name, style: { fontSize: 12 } },
                          h('div', null, `${worker.name}${worker.label && worker.label !== worker.name ? ` · ${worker.label}` : ''}`),
                          h('div', { className: 'sustain-history-meta' },
                            `${worker.mode}${age === null ? '' : ` · ${t('teamWorkerAge', { minutes: age })}`} · ${counts}`),
                        )
                      }),
                    ),
                  ),
                h('div', { className: 'sustain-muted', style: { marginTop: 8, fontSize: 11 } }, t('tokenUsageNote')),
              ),
            )
            : null

          const engineHealthCard = h('details', { className: 'sustain-detail', style: { marginTop: 10 } },
            h('summary', null, `${t('engineHealth')} · ${!lastSearch ? t('engineHealthNoData') : coolingCount > 0 ? `${coolingCount} ${t('engineCooling')}` : t('engineReady')}`),
            h('div', { className: 'sustain-card', style: { marginTop: 6 } },
              lastSearch
                ? h('div', null,
                  h('div', { style: { fontSize: 12 } }, `${t('lastSearchLabel')}: ${lastSearch.rawQuery}`),
                  h('div', { className: 'sustain-history-meta', style: { marginTop: 4 } },
                    `${t('searchTime')}: ${new Date(lastSearch.at).toLocaleTimeString()} · ${t('searchEnginesUsed')}: ${(lastSearch.engineNames || []).join(', ') || '—'} · ${t('searchCacheHits')}: ${lastSearch.cacheHits || 0} · ${t('searchQueriesCount')}: ${lastSearch.attemptedQueries || 0}/${lastSearch.plannedQueries || 0}`),
                  h('div', { className: 'sustain-chips', style: { marginTop: 6 } },
                    healthEngines.map(engine => h('span', {
                      key: engine.id,
                      className: `sustain-chip ${engine.status === 'cooling' ? 'none' : ''}`,
                      title: engine.status === 'cooling'
                        ? `${t('engineCooling')}${engine.failureClass ? ` (${engine.failureClass})` : ''}${engine.until ? ` · ${new Date(engine.until).toLocaleTimeString()}` : ''}`
                        : t('engineReady'),
                    }, engine.id))),
                  lastSearch.notes && lastSearch.notes.length > 0
                    ? h('details', { className: 'sustain-detail', style: { marginTop: 6 } },
                      h('summary', null, `${t('searchNotes')} (${lastSearch.notes.length})`),
                      h('ul', { className: 'sustain-evidence' },
                        lastSearch.notes.map((note, index) => h('li', { key: index }, note))),
                    )
                    : null,
                  h('div', { className: 'sustain-muted', style: { marginTop: 6, fontSize: 11 } }, t('engineHealthNote')),
                )
                : h('div', { className: 'sustain-muted', style: { fontSize: 12 } }, t('engineHealthEmpty')),
            ),
          )

          return h('div', { className: 'sustain-sidebar' },
            h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
            h('h2', null, t('tabTitle')),
            h('div', { className: 'sustain-kicker' }, t('basis')),

            !goal || !goal.goal
              ? h('div', null,
                h('div', { className: 'sustain-card' },
                  h('strong', null, t('sidebarNoGoal')),
                  h('div', { className: 'sustain-muted', style: { marginTop: 4 } }, t('sidebarNoGoalHint')),
                ),
                h('p', { className: 'sustain-muted', style: { marginTop: 12, fontSize: 12, display: concise ? 'none' : undefined } }, t('recoveryHint')),
              )
              : h('div', null,
                h('div', { className: 'sustain-state-row' },
                  h('span', { className: 'sustain-badge' }, h(PhaseDot, { phase }), phaseLabel(phase === 'none' ? 'paused' : phase)),
                  actionBusy
                    ? h('span', { className: 'sustain-muted' }, t('busy'))
                    : phase === 'active'
                      ? h('button', { type: 'button', className: 'sustain-btn', onClick: () => goalAction('pause') }, t('pause'))
                      : phase === 'paused' || phase === 'blocked'
                        ? h('button', { type: 'button', className: 'sustain-btn', onClick: () => goalAction('resume') }, t('resume'))
                        : null,
                ),
                actionMessage ? h('p', { className: 'sustain-error' }, actionMessage) : null,
                h('div', { className: 'sustain-stat-label' }, t('objective')),
                h('div', { className: 'sustain-objective' }, goal.goal.objective),

                h('div', { className: 'sustain-grid' },
                  stat(t('budgetRounds'), `${used} / ${cfg.rounds}`, roundPercent),
                  stat(t('budgetTime'), `${minutes} / ${cfg.minutes}`, timePercent),
                  stat(t('budgetDepth'), cfg.depth === 0 ? t('depth0') : `${sustain.greenStreak} / ${cfg.depth}`, depthPercent),
                  stat(t('budgetNoProgress'), `${sustain.noProgressStreak} / ${cfg.noProgress}`, noProgressPercent),
                ),
                h('div', { className: 'sustain-grid', style: { marginTop: 8, display: concise ? 'none' : undefined } },
                  stat(t('budgetSteers'), `${sustain.steersThisTurn} / ${cfg.steerPerTurn}`, steerPercent),
                  h('div', { className: 'sustain-stat' },
                    h('div', { className: 'sustain-stat-label' }, t('recent')),
                    outcomes.length > 0
                      ? h('div', { className: 'sustain-chips' },
                        outcomes.slice(-12).map((outcome) => h('span', {
                          key: outcome.round,
                          className: `sustain-chip ${outcome.allPass ? 'pass' : outcome.progress === 'none' ? 'none' : ''}`,
                          title: `${t('roundSummary', { round: outcome.round })} · ${outcome.allPass ? t('allPass') : t('notAllPass')} · ${outcome.progress === 'none' ? t('progressNone') : t('progressNew')}`,
                        }, `${outcome.round}${outcome.allPass ? '✓' : outcome.progress === 'none' ? '–' : '•'}`)))
                      : h('div', { className: 'sustain-stat-value sustain-muted' }, t('recentEmpty')),
                  ),
                ),

                teamUsageCard,
                engineHealthCard,
                h('div', { className: 'sustain-muted', style: { fontSize: 11, marginTop: 6 } },
                  `${t('lastStop')}: ${stopText}`),

                h('h3', null, t('plan')),
                plan
                  ? h('div', { className: 'sustain-card' },
                    h('div', { className: 'sustain-muted', style: { fontSize: 12 } }, plan.summary),
                    h('div', { style: { marginTop: 6 } },
                      plan.criteria.map((criterion) => h('div', { className: 'sustain-crit', key: criterion.id },
                        h('span', { className: 'sustain-crit-id' }, criterion.id),
                        h('span', { className: 'sustain-crit-text' }, criterion.text || criterion.check),
                      )),
                    ),
                    plan.criteria.some(criterion => criterion.check)
                      ? h('details', { className: 'sustain-detail' },
                        h('summary', null, 'check'),
                        h('ul', { className: 'sustain-evidence' },
                          plan.criteria.filter(criterion => criterion.check).map((criterion) => h('li', { key: criterion.id }, `${criterion.id}: ${criterion.check}`)),
                        ),
                      )
                      : null,
                  )
                  : h('div', { className: 'sustain-card sustain-muted' }, t('planMissing')),

                h('h3', null, t('checkpoint')),
                checkpoint
                  ? h('div', { className: 'sustain-card' },
                    h('div', { style: { fontSize: 12 } }, checkpoint.summary),
                    h('div', { className: 'sustain-muted', style: { fontSize: 11, marginTop: 5 } },
                      t('roundSummary', { round: checkpoint.round }) + ' · ' + (checkpoint.progress === 'none' ? t('progressNone') : t('progressNew')) + ' · ' + (checkpoint.allPass ? t('allPass') : t('notAllPass'))),
                    h('div', { style: { marginTop: 6 } },
                      checkpoint.criteria.map((criterion) => h('div', { className: 'sustain-crit', key: criterion.id },
                        h('span', { className: 'sustain-crit-id' }, criterion.id),
                        h('span', { className: 'sustain-crit-text' }, criterion.text || criterion.check),
                        h('span', { className: `sustain-status ${criterion.status}` }, statusText(criterion.status)),
                      )),
                    ),
                    checkpoint.evidence && checkpoint.evidence.length > 0
                      ? h('details', { className: 'sustain-detail' },
                        h('summary', null, `${t('evidence')} (${checkpoint.evidence.length})`),
                        h('ul', { className: 'sustain-evidence' },
                          checkpoint.evidence.map(item => {
                            const provenance = item.provenance
                            const review = item.kind === 'review'
                              ? provenance && provenance.verified === true
                                ? ` · ${t('reviewerVerified')}${provenance.name ? ` (${provenance.name})` : ''}`
                                : ` · ${t('reviewerUnverified')}${provenance && provenance.reason ? `: ${provenance.reason}` : ''}`
                              : ''
                            return h('li', { key: item.id }, `${item.id} [${item.kind}/${item.result}] ${item.detail}${review}`)
                          }),
                        ),
                      )
                      : null,
                    checkpoint.guardEvidence && checkpoint.guardEvidence.length > 0
                      ? h('details', { className: 'sustain-detail' },
                        h('summary', null, `${t('guardEvidence')} (${checkpoint.guardEvidence.filter(item => item.passed === true).length}/${checkpoint.guardEvidence.length})`),
                        h('ul', { className: 'sustain-evidence' },
                          checkpoint.guardEvidence.map(item => h('li', { key: item.criterionId }, `${item.criterionId} [${item.result}] ${item.detail}`)),
                        ),
                      )
                      : null,
                    checkpoint.next ? h('div', { className: 'sustain-muted', style: { fontSize: 12, marginTop: 6 } }, `${t('nextAction')}: ${checkpoint.next}`) : null,
                    checkpoint.needsUser ? h('div', { className: 'sustain-error', style: { fontSize: 12, marginTop: 4 } }, `${t('needsUser')}: ${checkpoint.needsUser}`) : null,
                  )
                  : h('div', { className: 'sustain-card sustain-muted' }, t('checkpointMissing')),

                h('hr', { className: 'sustain-rule' }),
                h('h3', null, t('feedbackTitle')),
                h('textarea', {
                  value: feedback,
                  placeholder: t('feedbackPlaceholder'),
                  'aria-label': t('feedbackTitle'),
                  onChange: event => setFeedback(event.target.value),
                }),
                h('div', { className: 'sustain-actions' },
                  h('button', {
                    type: 'button', className: 'sustain-btn primary',
                    disabled: feedbackBusy || feedback.trim() === '',
                    onClick: sendFeedback,
                  }, feedbackBusy ? t('feedbackSending') : t('feedbackSend')),
                ),
                feedbackMessage ? h('p', { className: feedbackMessage === t('feedbackSent') ? 'sustain-status-line' : 'sustain-error' }, feedbackMessage) : null,
                h('p', { className: 'sustain-muted', style: { fontSize: 11, marginTop: 12, display: concise ? 'none' : undefined } }, t('recoveryHint')),
              ),
          )
        }

        function UnsupportedView(props) {
          return h('div', { className: 'sustain-view' },
            h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
            h('div', { className: 'sustain-view-inner' },
              h('h2', null, props.title),
              h('div', { className: 'sustain-card', style: { marginTop: 14 } },
                h('strong', null, t('unsupportedTitle')),
                h('div', { className: 'sustain-muted', style: { marginTop: 4 } }, t('unsupportedHint')),
              ),
            ),
          )
        }

        function SustainLoopView(props) {
          return h('div', { className: 'sustain-view' },
            h('div', { className: 'sustain-view-inner' }, h(SidebarBody, props)),
          )
        }

        function SustainProgressView(props) {
          const sustain = props.useProjection('sustain')
          const goal = props.useProjection('goal')
          const [reportMessage, setReportMessage] = useState('')
          if (!sustain || !sustain.supported) return h(UnsupportedView, { title: t('viewProgress') })
          const history = Array.isArray(sustain.history) ? sustain.history.slice().reverse() : []
          const stopText = sustain.lastStop
            ? `${sustain.lastStop.reason}${sustain.lastStop.at ? ` · ${new Date(sustain.lastStop.at).toLocaleTimeString()}` : ''}`
            : t('noStopRecorded')

          async function copyReport() {
            try {
              await writeClipboardText(buildRunReport(sustain, goal))
              setReportMessage(t('reportCopied'))
            } catch (error) {
              setReportMessage(t('reportCopyFailed', { message: errorText(error) }))
            }
          }

          function statusText(status) {
            if (status === 'pass') return t('statusPass')
            if (status === 'fail') return t('statusFail')
            return t('statusUnknown')
          }

          return h('div', { className: 'sustain-view' },
            h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
            h('div', { className: 'sustain-view-inner' },
              h('h2', null, t('viewProgress')),
              h('p', { className: 'sustain-muted', style: { margin: '4px 0 16px' } }, t('progressIntro')),
              h('div', { className: 'sustain-state-row', style: { margin: '0 0 10px', flexWrap: 'wrap' } },
                h('span', { className: 'sustain-muted', style: { fontSize: 12 } }, `${t('lastStop')}: ${stopText}`),
                h('button', { type: 'button', className: 'sustain-btn', onClick: copyReport }, t('copyReport')),
              ),
              reportMessage ? h('p', {
                className: reportMessage === t('reportCopied') ? 'sustain-status-line' : 'sustain-error',
              }, reportMessage) : null,
              history.length === 0
                ? h('div', { className: 'sustain-card sustain-muted' }, t('progressEmpty'))
                : history.map(item => h('div', { className: 'sustain-card sustain-history', key: item.seq },
                  h('div', { className: 'sustain-state-row', style: { margin: '0 0 5px' } },
                    h('strong', null, item.kind === 'plan' ? t('plan') : t('roundSummary', { round: item.round })),
                    h('span', { className: 'sustain-badge' }, item.allPass ? t('allPass') : t('notAllPass')),
                    h('span', { className: 'sustain-history-meta' },
                      item.progress === 'none' ? t('progressNone') : t('progressNew')),
                    h('span', { className: 'sustain-history-meta' }, new Date(item.at).toLocaleTimeString()),
                  ),
                  h('div', { style: { fontSize: 12 } }, item.summary),
                  (item.criteria || []).length > 0
                    ? h('div', { style: { marginTop: 6 } },
                      item.criteria.map(criterion => h('div', { className: 'sustain-crit', key: criterion.id },
                        h('span', { className: 'sustain-crit-id' }, criterion.id),
                        h('span', { className: 'sustain-crit-text' }, criterion.text || criterion.id),
                        h('span', { className: `sustain-status ${criterion.status}` }, statusText(criterion.status)),
                      )),
                    )
                    : null,
                  item.next ? h('div', { className: 'sustain-history-meta', style: { marginTop: 5 } },
                    t('nextAction') + ': ' + item.next) : null,
                item.evidenceCount > 0 ? h('div', { className: 'sustain-history-meta' },
                  `${t('evidence')} × ${item.evidenceCount}${item.reviewTotal > 0 ? ` · ${t('reviewerVerified')} ${item.reviewVerified}/${item.reviewTotal}` : ''}${item.guardCheckTotal > 0 ? ` · ${t('guardEvidence')} ${item.guardCheckPassed}/${item.guardCheckTotal}` : ''}`) : null,
                )),
            ),
          )
        }

        function SustainParamsView(props) {
          const sustain = props.useProjection('sustain')
          const [draft, setDraft] = useState(() => sustain && sustain.supported ? { ...sustain.config } : null)
          const [busy, setBusy] = useState(false)
          const [message, setMessage] = useState('')
          const [category, setCategory] = useState('loop')
          const [pendingPermission, setPendingPermission] = useState(null)
          useEffect(() => {
            if (draft === null && sustain && sustain.supported) setDraft({ ...sustain.config })
          }, [sustain, draft])

          if (!sustain || !sustain.supported) return h(UnsupportedView, { title: t('viewParams') })
          if (draft === null) return null

          const isConcise = draft.concise === true
          const permissionMode = draft.permissionMode || 'off'

          const modeKey = {
            off: 'permissionModeOff',
            ask: 'permissionModeAsk',
            readonly: 'permissionModeReadonly',
            review: 'permissionModeReview',
            all: 'permissionModeAll',
          }
          const modeHintKey = {
            off: 'permissionModeOffHint',
            ask: 'permissionModeAskHint',
            readonly: 'permissionModeReadonlyHint',
            review: 'permissionModeReviewHint',
            all: 'permissionModeAllHint',
          }
          const outcomeKey = {
            pending: 'permissionHistoryPending',
            'allowed-once': 'permissionHistoryAllowed',
            rejected: 'permissionHistoryRejected',
            cancelled: 'permissionHistoryCancelled',
            unavailable: 'permissionHistoryUnavailable',
          }
          function modeLabel(mode) {
            return t(modeKey[mode] || 'permissionModeOff')
          }
          function outcomeLabel(outcome) {
            return t(outcomeKey[outcome] || 'permissionHistoryPending')
          }

          const numericRanges = {
            minutes: [1, 1440], depth: [0, 4], rounds: [1, 100], noProgress: [1, 10],
            steerPerTurn: [0, 4], reviewTimeoutSec: [5, 120], searchQueries: [1, 5],
            searchTimeoutSec: [5, 120], teamMaxWorkers: [1, 8], teamMaxTasks: [1, 100],
          }
          const numericLabels = {
            minutes: 'minutes', depth: 'depth', rounds: 'rounds', noProgress: 'noProgress',
            steerPerTurn: 'steerPerTurn', reviewTimeoutSec: 'reviewTimeoutSec',
            searchQueries: 'searchQueries', searchTimeoutSec: 'searchTimeoutSec',
            teamMaxWorkers: 'teamMaxWorkers', teamMaxTasks: 'teamMaxTasks',
          }
          function invalidDraftKey(value) {
            for (const [key, [min, max]] of Object.entries(numericRanges)) {
              const number = value[key]
              if (typeof number !== 'number' || !Number.isInteger(number) || number < min || number > max) return key
            }
            return null
          }

          function update(key, value) {
            setDraft(previous => ({ ...previous, [key]: value }))
            setMessage('')
            setPendingPermission(null)
          }

          function numberField(key, label, hint, min, max) {
            return h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, label),
                h('input', {
                  type: 'number', min, max, step: 1, value: draft[key],
                  'aria-label': label,
                  onChange: event => {
                    const value = Number(event.target.value)
                    update(key, Number.isFinite(value) ? value : 0)
                  },
                }),
              ),
              h('span', { className: 'sustain-field-hint' }, hint),
            )
          }

          async function apply() {
            if (busy) return
            const invalidKey = invalidDraftKey(draft)
            if (invalidKey) {
              setMessage(t('invalidSettings', { field: t(numericLabels[invalidKey]) }))
              return
            }
            const appliedMode = sustain.config.permissionMode || 'off'
            const needsConfirmation = draft.permissionMode !== appliedMode && draft.permissionMode !== 'off'
            if (needsConfirmation && pendingPermission !== draft.permissionMode) {
              setPendingPermission(draft.permissionMode)
              setMessage(t('permissionConfirmApply', { from: modeLabel(appliedMode), to: modeLabel(draft.permissionMode) }))
              return
            }
            setBusy(true)
            setMessage('')
            try {
              await runCommand(props.sessionId, `/sustain config ${JSON.stringify(draft)}`)
              setPendingPermission(null)
              setMessage(t('applied'))
            } catch (error) {
              setMessage(t('failed', { message: errorText(error) }))
            } finally {
              setBusy(false)
            }
          }

          async function reset() {
            if (busy) return
            setBusy(true)
            setMessage('')
            try {
              await runCommand(props.sessionId, '/sustain reset')
              setPendingPermission(null)
              setDraft({
                minutes: 60, depth: 2, rounds: 12, noProgress: 3, steerPerTurn: 2, concise: true,
                permissionMode: 'off', reviewTimeoutSec: 20,
                enhancedSearch: false, searchQueries: 3, searchUseGoal: true, searchStyle: 'precise',
                searchEngine: 'auto', searchFallback: true, searchSafe: 'off', searchLang: 'zh',
                searchPromptMode: 'auto', searchTimeoutSec: 30,
                teamMaxWorkers: 3, teamMaxTasks: 24, teamRequireReview: true, teamDelegationBoost: true,
                guardVerifyCommands: false,
              })
              setMessage(t('applied'))
            } catch (error) {
              setMessage(t('failed', { message: errorText(error) }))
            } finally {
              setBusy(false)
            }
          }

          const advanced = [
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.guardVerifyCommands === true,
                onChange: event => update('guardVerifyCommands', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('guardVerifyCommands')),
                h('span', { className: 'sustain-field-hint' }, t('guardVerifyCommandsHint')),
              ),
            ),
            numberField('rounds', t('rounds'), t('roundsHint'), 1, 100),
            numberField('noProgress', t('noProgress'), t('noProgressHint'), 1, 10),
            numberField('steerPerTurn', t('steerPerTurn'), t('steerPerTurnHint'), 0, 4),
            numberField('reviewTimeoutSec', t('reviewTimeoutSec'), t('reviewTimeoutSecHint'), 5, 120),
            numberField('searchQueries', t('searchQueries'), t('searchQueriesHint'), 1, 5),
            numberField('searchTimeoutSec', t('searchTimeoutSec'), t('searchTimeoutSecHint'), 5, 120),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('searchEngine')),
              ),
              h('select', {
                className: 'sustain-select', value: draft.searchEngine || 'auto',
                'aria-label': t('searchEngine'),
                onChange: event => update('searchEngine', event.target.value),
              },
                ['auto', 'multi', 'bing', 'ddg', 'ddg-lite', 'searxng', 'anysearch', 'exa', 'tavily', 'keenable', 'firecrawl', 'parallel', 'you'].map(id =>
                  h('option', { key: id, value: id }, id === 'auto' ? t('searchEngineAuto') : id === 'multi' ? t('searchEngineMulti') : id)),
              ),
              h('span', { className: 'sustain-field-hint' }, t('searchEngineHint')),
            ),
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.searchFallback !== false,
                onChange: event => update('searchFallback', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('searchFallback')),
                h('span', { className: 'sustain-field-hint' }, t('searchFallbackHint')),
              ),
            ),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('searchSafe')),
              ),
              h('select', {
                className: 'sustain-select', value: draft.searchSafe || 'off',
                'aria-label': t('searchSafe'),
                onChange: event => update('searchSafe', event.target.value),
              },
                h('option', { value: 'off' }, t('searchSafeOff')),
                h('option', { value: 'moderate' }, t('searchSafeModerate')),
                h('option', { value: 'strict' }, t('searchSafeStrict')),
              ),
              h('span', { className: 'sustain-field-hint' }, t('searchSafeHint')),
            ),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('searchLang')),
              ),
              h('select', {
                className: 'sustain-select', value: draft.searchLang === 'en' ? 'en' : 'zh',
                'aria-label': t('searchLang'),
                onChange: event => update('searchLang', event.target.value),
              },
                h('option', { value: 'zh' }, t('searchLangZh')),
                h('option', { value: 'en' }, t('searchLangEn')),
              ),
              h('span', { className: 'sustain-field-hint' }, t('searchLangHint')),
            ),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('searchStyle')),
              ),
              h('select', {
                className: 'sustain-select', value: draft.searchStyle || 'precise',
                'aria-label': t('searchStyle'),
                onChange: event => update('searchStyle', event.target.value),
              },
                h('option', { value: 'precise' }, t('searchStylePrecise')),
                h('option', { value: 'explore' }, t('searchStyleExplore')),
              ),
              h('span', { className: 'sustain-field-hint' }, t('searchStyleHint')),
            ),
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.searchUseGoal === true,
                onChange: event => update('searchUseGoal', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('searchUseGoal')),
                h('span', { className: 'sustain-field-hint' }, t('searchUseGoalHint')),
              ),
            ),
          ]
          const loopAdvanced = advanced.slice(0, 3)
          const permissionAdvanced = advanced.slice(3, 4)
          const searchAdvanced = advanced.slice(4)
          const advancedBlock = isConcise
            ? h('details', { className: 'sustain-detail' },
              h('summary', null, t('advanced')),
              h('div', null, loopAdvanced),
            )
            : h('div', null,
              h('h3', null, t('advanced')),
              loopAdvanced,
            )
          const searchAdvancedBlock = isConcise
            ? h('details', { className: 'sustain-detail' },
              h('summary', null, t('advanced')),
              h('div', null, searchAdvanced),
            )
            : h('div', null,
              h('h3', null, t('advanced')),
              searchAdvanced,
            )

          const recentApprovals = Array.isArray(sustain.approvals)
            ? sustain.approvals.slice().reverse().slice(0, 12)
            : []

          const permissionSection = h('section', { className: 'sustain-section sustain-danger' },
            h('div', { className: 'sustain-section-head' },
              h('h3', null, t('permissionSection')),
              h('span', { className: 'sustain-danger-badge' }, t('dangerBadge')),
            ),
            h('p', { className: 'sustain-muted', style: { fontSize: 12, margin: '4px 0 8px' } },
              t('permissionSectionHint')),
            h('p', { className: 'sustain-system-note' }, t('permissionSystemHint')),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('permissionMode')),
              ),
              h('select', {
                className: 'sustain-select',
                value: permissionMode,
                'aria-label': t('permissionMode'),
                onChange: event => update('permissionMode', event.target.value),
              },
                ['off', 'ask', 'readonly', 'review', 'all'].map(mode =>
                  h('option', { key: mode, value: mode }, modeLabel(mode))),
              ),
            ),
            h('p', {
              className: permissionMode === 'off' ? 'sustain-muted' : 'sustain-error',
              style: { fontSize: 12, margin: '5px 0 0' },
            }, t(modeHintKey[permissionMode] || 'permissionModeOffHint')),
            permissionMode !== 'off'
              ? h('p', { className: 'sustain-error', style: { fontSize: 12, margin: '5px 0 0' } }, t('permissionWarning'))
              : null,
            ...permissionAdvanced,
            h('h3', null, t('permissionHistoryTitle')),
            recentApprovals.length === 0
              ? h('div', { className: 'sustain-card sustain-muted' }, t('permissionHistoryEmpty'))
              : recentApprovals.map(entry => h('div', {
                className: 'sustain-card sustain-history', key: entry.id,
              },
                h('div', { className: 'sustain-state-row', style: { margin: '0 0 4px' } },
                  h('strong', null, entry.toolName || '—'),
                  entry.auto ? h('span', { className: 'sustain-badge' }, t('permissionHistoryAuto')) : null,
                  h('span', {
                    className: `sustain-status ${entry.outcome === 'allowed-once' ? 'pass' : entry.outcome === 'rejected' ? 'fail' : 'unknown'}`,
                  }, outcomeLabel(entry.outcome)),
                ),
                h('div', { className: 'sustain-history-meta' },
                  `${t('permissionHistoryMode', { mode: modeLabel(entry.mode) })} · ${new Date(entry.at).toLocaleTimeString()}`),
                entry.reason
                  ? h('details', { className: 'sustain-detail' },
                    h('summary', null, t('permissionHistoryReason')),
                    h('div', {
                      className: 'sustain-muted',
                      style: { fontSize: 12, marginTop: 4, whiteSpace: 'pre-wrap' },
                    }, entry.reason),
                  )
                  : null,
              )),
            h('p', { className: 'sustain-muted', style: { fontSize: 11, marginTop: 6 } },
              t('permissionHistoryNote')),
          )

          const searchSection = h('section', { className: 'sustain-section' },
            h('h3', null, t('searchSection')),
            h('p', { className: 'sustain-muted', style: { fontSize: 12, margin: '4px 0 8px' } },
              t('enhancedSearchHint')),
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.enhancedSearch === true,
                onChange: event => update('enhancedSearch', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('enhancedSearch')),
                h('span', { className: 'sustain-field-hint' }, t('searchEntryNote')),
              ),
            ),
            h('label', { className: 'sustain-field' },
              h('span', { className: 'sustain-field-label' },
                h('span', null, t('searchPromptMode')),
              ),
              h('select', {
                className: 'sustain-select', value: draft.searchPromptMode || 'auto',
                'aria-label': t('searchPromptMode'),
                onChange: event => update('searchPromptMode', event.target.value),
              },
                h('option', { value: 'fast' }, t('searchPromptModeFast')),
                h('option', { value: 'auto' }, t('searchPromptModeAuto')),
                h('option', { value: 'deep' }, t('searchPromptModeDeep')),
                h('option', { value: 'ask' }, t('searchPromptModeAsk')),
              ),
              h('span', { className: 'sustain-field-hint' }, t('searchPromptModeHint')),
            ),
            searchAdvancedBlock,
          )

          const gearChoices = [
            [t('gearLow'), { minutes: 30, depth: 1, rounds: 6, noProgress: 2, steerPerTurn: 1 }],
            [t('gearMedium'), { minutes: 60, depth: 2, rounds: 12, noProgress: 3, steerPerTurn: 2 }],
            [t('gearHigh'), { minutes: 120, depth: 3, rounds: 20, noProgress: 3, steerPerTurn: 2 }],
            [t('gearXhigh'), { minutes: 240, depth: 4, rounds: 28, noProgress: 4, steerPerTurn: 2 }],
            [t('gearMax'), { minutes: 480, depth: 4, rounds: 40, noProgress: 4, steerPerTurn: 3 }],
            [t('gearPersistent'), { minutes: 1440, depth: 4, rounds: 60, noProgress: 5, steerPerTurn: 3 }],
          ]
          const gearBlock = h('div', { className: 'sustain-field' },
            h('span', { className: 'sustain-field-label' }, h('span', null, t('gearTitle'))),
            h('div', { className: 'sustain-gears' }, gearChoices.map(([label, values]) =>
              h('button', {
                type: 'button', key: label, className: 'sustain-btn',
                onClick: () => {
                  setDraft(previous => ({ ...previous, ...values }))
                  setMessage('')
                  setPendingPermission(null)
                },
              }, label))),
            h('span', { className: 'sustain-field-hint' }, t('gearHint')),
          )

          const teamSection = sustain.team ? h('section', { className: 'sustain-section' },
            h('h3', null, t('teamSection')),
            h('div', { className: 'sustain-team-on' }, t('teamActive')),
            h('p', { className: 'sustain-muted', style: { fontSize: 12, margin: '4px 0 8px' } }, t('teamSectionHint')),
            numberField('teamMaxWorkers', t('teamMaxWorkers'), t('teamMaxWorkersHint'), 1, 8),
            numberField('teamMaxTasks', t('teamMaxTasks'), t('teamMaxTasksHint'), 1, 100),
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.teamRequireReview !== false,
                onChange: event => update('teamRequireReview', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('teamRequireReview')),
                h('span', { className: 'sustain-field-hint' }, t('teamRequireReviewHint')),
              ),
            ),
            h('label', { className: 'sustain-check' },
              h('input', {
                type: 'checkbox', checked: draft.teamDelegationBoost !== false,
                onChange: event => update('teamDelegationBoost', event.target.checked),
              }),
              h('span', null,
                h('strong', null, t('teamDelegationBoost')),
                h('span', { className: 'sustain-field-hint' }, t('teamDelegationBoostHint')),
              ),
            ),
          ) : null

          const categoryTabs = [
            { id: 'loop', label: t('categoryLoop') },
            { id: 'permission', label: t('categoryPermission') },
            { id: 'search', label: t('categorySearch') },
            ...(sustain.team ? [{ id: 'team', label: t('categoryTeam') }] : []),
          ]

          return h('div', { className: 'sustain-view' },
            h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
            h('div', { className: 'sustain-view-inner' },
              h('h2', null, t('viewParams')),
              h('p', { className: 'sustain-muted', style: { margin: '4px 0 12px' } }, t('paramsIntro')),
              h('div', { className: 'sustain-params-form' },
                h('div', { className: 'sustain-cat-nav', role: 'tablist' }, categoryTabs.map(tab => h('button', {
                  type: 'button', key: tab.id, role: 'tab', 'aria-selected': category === tab.id,
                  className: `sustain-cat-btn${category === tab.id ? ' active' : ''}`,
                  onClick: () => setCategory(tab.id),
                }, tab.label))),
                category === 'loop' ? h('section', { className: 'sustain-section' },
                gearBlock,
                numberField('minutes', t('minutes'), t('minutesHint'), 1, 1440),
                h('label', { className: 'sustain-field' },
                  h('span', { className: 'sustain-field-label' },
                    h('span', null, t('depth')),
                    h('span', null, draft.depth),
                  ),
                  h('input', {
                    type: 'range', min: 0, max: 4, step: 1, value: draft.depth,
                    'aria-label': t('depth'),
                    onChange: event => update('depth', Number(event.target.value)),
                  }),
                  h('span', { className: 'sustain-field-hint' },
                    `${t(`depth${draft.depth}`)} — ${t('depthHint')}`),
                ),
                h('label', { className: 'sustain-check' },
                  h('input', {
                    type: 'checkbox', checked: isConcise,
                    onChange: event => update('concise', event.target.checked),
                  }),
                  h('span', null,
                    h('strong', null, t('concise')),
                    h('span', { className: 'sustain-field-hint' }, t('conciseHint')),
                  ),
                ),
                advancedBlock,
                ) : null,
                category === 'permission' ? permissionSection : null,
                category === 'search' ? searchSection : null,
                category === 'team' ? teamSection : null,
                h('div', { className: 'sustain-actions' },
                  h('button', {
                    type: 'button', className: 'sustain-btn primary', disabled: busy, onClick: apply,
                  }, busy ? t('applying') : pendingPermission === draft.permissionMode ? t('confirmApply') : t('apply')),
                  h('button', {
                    type: 'button', className: 'sustain-btn', disabled: busy, onClick: reset,
                  }, busy ? t('resetting') : t('reset')),
                ),
                message
                  ? h('p', { className: message === t('applied') ? 'sustain-status-line' : 'sustain-error' }, message)
                  : null,
              ),
            ),
          )
        }

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          priority: 'extension',
          title: () => t('tabTitle'),
          guide: [{
            id: 'progress',
            order: 40,
            title: () => t('guideTitle'),
            description: () => t('guideDescription'),
          }],
        }), 'sustain-mode: sidebar tab')

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'sustain',
          order: 20,
          label: () => t('viewLoop'),
          locale: NS,
        }, SustainLoopView))

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'sustain-progress',
          order: 21,
          label: () => t('viewProgress'),
          locale: NS,
        }, SustainProgressView))

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'sustain-params',
          order: 22,
          label: () => t('viewParams'),
          locale: NS,
        }, SustainParamsView))

        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          locale: NS,
        }, SidebarBody))
      },
    }
  },
})
