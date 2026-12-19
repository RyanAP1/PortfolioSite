# Dependency Upgrade Log

A running record of dependency catch-up work: what changed, why, how it was verified, and what is still blocked. Newest entries first. See [MAINTENANCE.md](MAINTENANCE.md) for the standing process.

## Upgrade plan (as of 2026-12-19)

| Step | Change | Status |
|------|--------|--------|
| 1 | Clear the Dependabot/Trivy backlog | Done: #105, #113, #114 |
| 2 | Tailwind CSS 3 → 4 (drop `@astrojs/tailwind`) | Done: #115 |
| 3 | Astro 5.18.2 → 7.5.2 | This PR |
| 4 | Remove the Astro `.trivyignore` entries and the `dependabot.yml` astro ignore | This PR |
| 5 | Dependabot `groups` so updates arrive as one PR per ecosystem | Next |
| 6 | TypeScript 5.9 → 7.x | Once `@astrojs/check` supports it |

### Known blockers (waiting on upstream)

- **css-what 7.0.0** (3 medium alerts, fix in 8.1.0): comes in through `svgo@4.1.0` → `css-select@6`. No svgo release uses css-what 8 yet. This is also why the daily Dependabot security job for css-what fails. Build-time only.

---

## 2026-12-19: Astro 5.18.2 → 7.5.2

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

---

## 2026-10-04: First backlog clear (#90)

Combined 10 failing Dependabot PRs into one lockfile refresh plus the `sharp` 0.35.4 override. Added `.trivyignore` entries for GHSA-26w7-cxv4-gfx2 (Astro AVIF RCE; the site doesn't use `astro:assets`) and two advisories that had no fix at the time.
