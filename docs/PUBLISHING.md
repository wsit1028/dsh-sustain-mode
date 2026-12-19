# Publishing 1.0.0

This package is prepared for GitHub and the
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
ecosystem. The repository is https://github.com/wsit1028/dsh-sustain-mode.
The package name `dsh-sustain-mode` was unclaimed on npm when this release was
prepared (quick check: `https://registry.npmjs.org/dsh-sustain-mode` returned
404). Confirm again immediately before publishing.

## 1. Create the GitHub repository

Create a public repository named `dsh-sustain-mode`, put this directory at its
root, and push it. Add the repository topic `dsh-plugin`. The awesome list
requires at least one public day of repository age before accepting a
submission.

Then fill the repository metadata in `package.json` (replace `wsit1028`):

```powershell
npm pkg set "repository.type=git" "repository.url=https://github.com/wsit1028/dsh-sustain-mode.git"
npm pkg set "homepage=https://github.com/wsit1028/dsh-sustain-mode#readme"
npm pkg set "bugs.url=https://github.com/wsit1028/dsh-sustain-mode/issues"
```

The `repository` field matters for npm-to-GitHub linking in the catalogue.

## 2. Run the offline checks

```powershell
npm run check
npm test
npm pack --dry-run
```

The test suite is offline and does not call search engines. `npm pack
--dry-run` must include the runtime modules, `cordis.patch.yml`, `vendor/**`,
locale files, `README*.md`, `LICENSE`, docs and tests.

## 3. Publish

```powershell
npm login
npm publish --access public
```

This works without a build script. After publishing, confirm the registry
shows `dist-tags.latest = 1.0.0` **and** a downloadable `dist.tarball`. New
package names can take several minutes to become installable, and pnpm may
deliberately prefer a release that is at least 24 hours old. To try this exact
version immediately, install `dsh-sustain-mode@1.0.0` explicitly.

For a GitHub Release, tag `v1.0.0` and attach the tarball from `npm pack`.
If you advertise a tarball via an awesome-list entry, use a stable asset name
such as `dsh-sustain-mode.tgz` (a `latest/download/` URL resolves the tag but
uses the asset name literally), or pin the tag and keep the version in the
asset name.

Example Release install command (choose the channel you actually published):

```powershell
dsh plugin add dsh-sustain-mode@1.0.0
# or a source install from GitHub
dsh plugin add https://github.com/wsit1028/dsh-sustain-mode
```

A local checkout can also be installed through **Plugins → Add plugin** with
its directory path.

## 4. Submit to the awesome list

Fork [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
and add exactly one file at
`data/plugins/wsit1028__dsh-sustain-mode.yml`:

```yaml
url: https://github.com/wsit1028/dsh-sustain-mode
name: wsit1028/dsh-sustain-mode
category: workflow
description:
  en: Adds budgeted solo and Super Agent-style team goal loops to DSH, with acceptance checkpoints, opt-in permission automation, and self-contained multi-engine search.
  zh: 为 DSH 添加带预算的持续单线与多线团队 goal 循环、验收检查点、可选权限自动放行与自带多引擎搜索。
```

A copy is in `docs/awesome-dsh-plugin.yml.example`. Do not add an `npm:` key.
The catalogue detects the npm package through its `repository` field. The
list maintainers also require:
- `dsh.bundle` in `package.json` (already present),
- the `dsh-plugin` GitHub topic,
- an accurate description and real working code,
- an actively maintained repository, at least one day old.

Optional storefront extras:
- `icon` needs a GitHub-hosted raster image. The package currently ships an SVG
  plugin icon only; the marketplace can use a README fallback.
- `screenshots.json` can list 1–8 GitHub-hosted/relative images. It is optional
  and should only be added with real UI screenshots.

## 5. Post-release smoke test

In a clean DSH profile (keeping your daily profile untouched), install the
published tgz/package, create **持续 · 单线** and **持续 · 多线** sessions, check
that both appear in the preset picker, configure a category, run a tiny `/goal`
and verify the completion guard. Do not test permission `all` against real
credentials. Record the DSH version and whether browser screenshots were
available.
