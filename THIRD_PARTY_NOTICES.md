# Third-party notices

## dsh-free-search 1.3.3

The files under `vendor/dsh-free-search/` are copied from
[DDDMUC/dsh-free-search](https://github.com/DDDMUC/dsh-free-search) version
1.3.3 and remain under its MIT license. The original license text is retained
at [`vendor/dsh-free-search/LICENSE`](vendor/dsh-free-search/LICENSE).

They provide the low-level engine adapters and small shared helpers. The
Sustain-specific orchestration (routing, fallback, cooldowns, dedupe and
keyword-prompt tiers) is implemented by this package in `search-core.js` and
`sustain.js`. The dependency on dsh-free-search is compile-time vendoring only:
the installed dsh-free-search package is not imported or called at runtime.

See [`vendor/dsh-free-search/VENDOR.md`](vendor/dsh-free-search/VENDOR.md) for
the vendoring scope.

## Other references

Design ideas were informed by
[huaguoxingkong/dsh-prompt-rewriter](https://github.com/huaguoxingkong/dsh-prompt-rewriter)
and DSH's built-in auto-review and approval packages. No code from those
projects is copied into this package.
