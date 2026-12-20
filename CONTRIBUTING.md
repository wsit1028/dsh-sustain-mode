# Contributing

Thanks for helping improve `dsh-sustain-mode`.

By participating in this project, you agree to follow the
[Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md).

## Development requirements

- Node.js 20 or newer (the tests use `node:test` only; no install step needed).
- DeepSeek Harness `0.3.0-rc.1` or a compatible `0.3.x` build for manual testing.
- No package-manager dependencies are needed to run the test suite.

## Checks

Run from the repository root:

```powershell
npm run check    # node --check on every JavaScript entry point
npm test         # host tests + package/manifest tests (no network)
```

The tests must remain offline. Do not add tests that call live search engines.
For an optional live smoke test, call `searchUsingEngines` directly in a
throwaway script and clean it up afterwards.

## Manual testing in DSH

Install the bundle locally through **Plugins → Add plugin → local directory**,
or use the DSH `plugin_manager` tool from a profile session. Changes to a host
module require the DSH profile's plugin runner to recompose/restart; a client
only change reaches open pages through Client HMR or a page refresh.

Create a new session with `持续 · 单线` or `持续 · 多线`, then run
`/goal <objective>`. Use a disposable workspace when trying permission
automation or team mode. Do not test `all` or `review` on a real credential
store.

## Change guidelines

- Keep the loop guard fail-closed: if a safety check cannot be completed,
  block or reject rather than silently granting.
- Add a regression test for every guard, parsing or approval behavior change.
- Keep session state replayable from existing DSH events. Do not add new
  session event types without an explicit migration and compatibility design.
- Update both `README.md` and `README.en.md` for user-visible changes, and
  update `CHANGELOG.md`.
- `vendor/dsh-free-search/**` is third-party MIT code. Do not change it without
  updating `THIRD_PARTY_NOTICES.md` and the upstream version note.
- Keep `locale/zh.json` and `locale/en.json` descriptions accurate: do not
  claim capabilities that are not implemented, and never imply that the
  plugin bypasses UAC or is OpenAI native persistent reasoning.

## Reporting

For security issues use the repository's GitHub Security Advisory form, not a
public issue (see `SECURITY.md`). For normal bugs include DSH version, steps to
reproduce, expected/actual behavior and the relevant session/checkpoint excerpt
with secrets removed.
