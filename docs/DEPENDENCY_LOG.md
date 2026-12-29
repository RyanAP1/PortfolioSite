# Dependency Upgrade Log

A running record of dependency catch-up work: what changed, why, how it was verified, and what is still blocked. Newest entries first. See [MAINTENANCE.md](MAINTENANCE.md) for the standing process.

## Upgrade plan (as of 2026-12-19)

| Step | Change | Status |
|------|--------|--------|
| 1 | Clear the Dependabot/Trivy backlog | Done: #105, #113, #114 |
| 2 | Tailwind CSS 3 → 4 (drop `@astrojs/tailwind`) | Done: #115 |
| 3 | Astro 5.18.2 → 7.5.2 | Done: #116 |
| 4 | Remove the Astro `.trivyignore` entries and the `dependabot.yml` astro ignore | Done: #116 |
| 5 | Dependabot `groups` so updates arrive as one PR per ecosystem | Done: #119 |
| 6 | TypeScript 5.9 → 7.x | Once `@astrojs/check` supports it |

### Known blockers (waiting on upstream)

- **TypeScript 7** (#120): `@astrojs/check` 0.9.12 only accepts TypeScript 5 or 6, so `npm ci` fails. No security impact.
- **svgo 4.1.0** still depends on the vulnerable `css-select@6` / `css-what@7`. Worked around with an `overrides` entry in `site/package.json`. Remove it once svgo depends on `css-select` 7 and `css-what` 8 itself.

### Pins to maintain by hand

`overrides` in `site/package.json`: `sharp`, and `svgo` → `css-select` / `css-what`.

---

## 2026-12-28: svgo overrides and Astro 7.5.3

**Why:** New `domutils` advisories (2 high, 4 medium) made Trivy fail on every PR, including the routine Astro patch #121. `domutils` and `css-what` both come in only through svgo, which has no fixed release.

**Changes**
- `overrides` for svgo: `css-select` 6 → 7 and `css-what` 7 → 8.1. This also brings `domutils` 3.2.2 → 4.1.2.
- `astro` 7.5.2 → 7.5.3 (#121).

**Verified**
- Trivy: 0 findings at any severity (was 9). `astro check`: 0 errors / warnings / hints. Build succeeds.
- Built HTML and CSS match the live dev site, apart from the Astro version tag.
- The overrides cross major versions, so svgo was run old vs new on 2,352 plugin/selector/input combinations. The only difference is that `rect:hover` in `removeAttributesBySelector` crashed before and now works.

---

## 2026-12-19: Dependabot grouping and workflow pin fix

**Why:** The Trivy deadlock happened twice (October and November–December). Grouped updates arrive as one PR per ecosystem that carries every fix at once, so that PR can pass on its own.

**Changes**
- `dependabot.yml`:
  - npm: the `npm-security` group covers all security updates, and the `npm-minor-patch` group covers minor and patch version updates. Major bumps still get their own PRs, as Tailwind 4 and Astro 7 needed.
  - GitHub Actions: all updates in one `actions` group. Terraform is left as is, since it has only one provider.
- Restored `actions/upload-artifact` 7.0.2 (`cf430e0`, verified against the release tag). See the #105 correction below.
- #117 configure-aws-credentials 6.3.3 and #118 download-artifact 8.0.2 merged separately. Both pins were checked against their release tags.

**Verified:** Workflow pins on main now match the latest releases Dependabot proposed. `dependabot.yml` parses, and the groups are confirmed.

---

## 2026-12-19: Astro 5.18.2 → 7.5.2 (#116)

**Why:** Astro 5 had a critical advisory (GHSA-26w7-cxv4-gfx2, AVIF image RCE) plus two older CVEs on `.trivyignore`, about eight lower-severity Astro alerts, and a high-severity `zod` alert. Zod 3.25 is pulled in by Astro 5, and the fix only exists in Zod 4.

**Changes**
- `astro` ^5.18.2 → ^7.5.2. This brings Vite 6 → 8 and Zod 3.25 → 4.6.7, and the dependency tree shrinks by about 80 packages.
- `astro.config.mjs`:
  - `compressHTML: true` keeps Astro 5/6 whitespace handling. Astro 7's new default, `'jsx'`, drops spaces between adjacent inline elements.
  - `vite.build.cssTarget` is set to Tailwind v4's supported browsers. Astro 7's Lightning CSS minifier defaults to `esnext`, which can strip prefixes such as `-webkit-backdrop-filter`, used by the nav's `backdrop-blur`.
- Removed `.trivyignore` entries CVE-2026-50146, CVE-2026-54299 and GHSA-26w7-cxv4-gfx2. Only the two accepted AWS IaC findings remain.
- Removed the `astro` ignore from `dependabot.yml`, so Astro updates flow normally again. This also stops the weekly failing Dependabot security jobs for astro and zod.
- Node: Astro 7 needs ≥ 22.23.4. CI's `node-version: 22` resolves to 22.24.0, so no workflow change is needed.

**Verified**
- `astro check`: 0 errors / warnings / hints. Build succeeds. Trivy HIGH/CRITICAL: 0 **with no Astro exceptions**. All severities: 16 → 3, the remaining 3 being the css-what blocker.
- Compared with the Astro 5 build: same output files; visible text identical character for character; inline-element whitespace unchanged; 0 layout and 0 color differences across all 289 elements at 1024px and 375px, light and dark.
- Theme toggle and localStorage persistence work, with no console errors. The GA snippet renders correctly with `define:vars` when `PUBLIC_GA_MEASUREMENT_ID` is set.

---

## 2026-12-19: Tailwind CSS 3.4.19 → 4.3.5 (#115)

**Why:** `@astrojs/tailwind` has not been updated past 6.0.2 and only supports `astro` ≤ 5 and `tailwindcss` 3. It was the only thing keeping the site on Astro 5, which carries a critical advisory (GHSA-26w7-cxv4-gfx2) and a high-severity `zod` alert that only Astro 7 fixes.

**Changes**
- Replaced the `@astrojs/tailwind` integration with the `@tailwindcss/vite` plugin in `astro.config.mjs`. The plugin supports Vite 5–8, so it carries forward to Astro 7.
- Moved `tailwind.config.mjs` into `src/styles/global.css` (`@theme` holds the `primary` color scale; `@custom-variant dark` keeps class-based dark mode). This file is now imported in `BaseLayout.astro`.
- Utility renames from the official `@tailwindcss/upgrade` tool: `shadow-sm` → `shadow-xs`, `rounded` → `rounded-sm`.
- Compatibility styles to match v3: the default border color (gray-200) and `cursor: pointer` on buttons.
- Added `sm:leading-5` to the two architecture `<pre>` diagrams. In v4 an explicit `leading-relaxed` is no longer overridden by `sm:text-sm`, which made the box-drawing lines 14% taller with visible gaps.
- Dependency tree: −12 packages. `braces` (the old CVE-2026-93687 exception) is gone entirely.

**Verified**
- `astro check`: 0 errors / 0 warnings. Build succeeds. Trivy HIGH/CRITICAL: 0.
- Old and new builds compared element by element (289 elements) at 1024px and 375px, light and dark. Position, size, cursor, borders, shadows and font metrics are identical. The only difference is how `rounded-full` is written internally; the pill looks the same.
- Colors are within 4/255 everywhere except the `text-green-500` checkmarks, which use v4's slightly more saturated green.

---

## 2026-12-18: Backlog cleared (#105, #113, #114)

**Why:** Trivy scans the whole lockfile, so each Dependabot PR failed on the vulnerabilities the *other* PRs fixed. None could merge on its own.

**Changes**
- #105 combined: vite 6.4.6, source-map-js 1.2.2, fast-uri 3.1.9, @astrojs/check 0.9.12; `sharp` override 0.35.4 → 0.35.5; hashicorp/aws 6.75.0; setup-node 7.2.0; configure-aws-credentials 6.3.2; upload-artifact 7.0.2; download-artifact 8.0.2.
- Removed the braces / http-cache-semantics `.trivyignore` entries (no longer reported at HIGH or above).
- #113 postcss-selector-parser 6.1.6 and #114 semver 7.8.6 then merged individually. Once main was clean, each PR could pass on its own again.
- Superseded PRs closed: #93, #94, #96, #98, #100, #102, #110, #111, #112.

**Verified:** CI, Deploy (dev) and the Infrastructure plan all passed on main after each merge.

**Correction (found 2026-12-19):** Three workflow bumps listed above did not actually land: configure-aws-credentials 6.3.2, download-artifact 8.0.2 and upload-artifact 7.0.2. While resolving a setup-node version conflict, `git checkout --theirs` was run on `ci.yml` and `deploy.yml`. That replaces the *entire* file with one side's version, not just the conflicting lines, so the other bumps already merged into those files were discarded. GitHub still closed #93, #94 and #110 as merged because their commits are in the history. CI and deploys were unaffected, since the old pins are what they had run on before. Fixed by #117, #118 and the grouping PR. Lesson: resolve conflicts hunk by hunk, then diff the result against every branch merged in.

---

## 2026-10-04: First backlog clear (#90)

Combined 10 failing Dependabot PRs into one lockfile refresh plus the `sharp` 0.35.4 override. Added `.trivyignore` entries for GHSA-26w7-cxv4-gfx2 (Astro AVIF RCE; the site doesn't use `astro:assets`) and two advisories that had no fix at the time.
