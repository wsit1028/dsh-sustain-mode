# Security policy

## Reporting

Please report vulnerabilities privately through the repository's **Security →
Report a vulnerability** (GitHub Security Advisory) rather than a public issue.
Include the affected version, DSH version, minimal reproduction and the impact.
Please allow time for a fix and coordinated disclosure.

## Supported versions

| Version | Supported |
|---|---|
| 1.0.x | Yes |
| < 1.0 | No |

## Security model and known risks

- **The plugin is a post-hoc guard.** It can steer and block later model/tool
  actions, but it cannot retract an operation that has already executed.
- **Permission automation is dangerous when enabled.** `all` grants every DSH
  `approval/request` without asking; `review` relies on an LLM that can err.
  Both are off by default. Use only for trusted goals, workspaces and models.
- **UAC and OS controls are not in scope.** A DSH `approval/request` is not a
  Windows elevation request. `all` cannot click or bypass the UAC secure
  desktop. Run DSH as administrator yourself only when you accept that risk.
- **Search sends data out.** When the model calls `enhanced_search`, the query
  (and optional user context, goal and checkpoint excerpt) goes to the current
  model route for keyword rewriting, then the rewritten query is sent to the
  selected third-party search engines. Results may contain untrusted prompt
  injection text; the tool wraps them in an untrusted-content block but that is
  a mitigation, not a guarantee.
- **Optional API keys** for search engines are read from host environment
  variables and sent to the respective provider. Do not put secrets in
  session settings, prompts, queries or checkpoint evidence.
- **Team mode uses DSH Agent Teams.** All teammates share one working
  directory. `write_scopes` is advisory; the Lead must coordinate a single
  writer per file. There is no automatic worktree or merge isolation.
- **Local data.** The plugin does not collect telemetry. Its state is derived
  from the DSH session log and its settings are stored as session
  `command/run` events. Search cooldowns live in process memory only.
- **Dependencies.** The package has no runtime dependency on npm packages
  outside the vendored MIT engine adapters (see `THIRD_PARTY_NOTICES.md`).
  DSH itself and the user's configured model provider are trusted runtime
  dependencies.
