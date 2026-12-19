# Vendored search engine adapters

Files in this directory are copied from **dsh-free-search 1.3.3**
(https://github.com/DDDMUC/dsh-free-search), MIT-licensed; the original
`LICENSE` is kept here. They provide the low-level search-engine HTTP/HTML
adapters and their small shared helpers, without the plugin's UI or its DSH
integration.

The Sustain-specific orchestration (engine routing, failure classes, cooldowns,
fallback, concurrent multi-engine merge/dedup, prompt tiers) lives one level
above in `../../search-core.js` and `../../sustain.js`. Installed DSH's
`dsh-free-search` package is not imported or called at runtime.
