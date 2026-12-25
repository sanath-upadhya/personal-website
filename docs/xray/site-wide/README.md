# Site-wide X-ray captures

Each page has normal and X-ray full-page captures at 1440 × 900 and
390 × 844. The capture script uses the fixed clock, timezone, scroll pass,
seven-second settling period and default motion setting from the visual
baseline process. The local server cannot supply production-only data.

The previews are viewport-sized crops of the corresponding X-ray captures.
`comparison.json` compares normal captures with the saved visual baselines.
Those baselines predate this change and include dynamic content and browser
rendering differences. `normal-comparison.json` compares against the
`origin/main` using its complete public tree in the same browser with fresh
visits and reduced motion. The reference preview serves that revision's own
scripts, styles, images and data.
It records layout geometry and pixel differences. Dynamic images and
antialiasing can vary between captures.

Reproduce with the optional Playwright setup in `visual-baseline/README.md`:

```sh
XRAY_SHOTS=/tmp/xray-captures node design/capture-xray-site.mjs
XRAY_REPORT=/tmp/xray-normal.json node design/check-xray-normal.mjs
node design/check-xray-site.mjs
node design/check-xray-stories.mjs
```

On touch devices, quiet visits include an X-ray action in the footer. Its
intentional footer height change appears in the mobile Highlights comparison.
The `fixes/` captures show the toolbar above the About illustrations.
