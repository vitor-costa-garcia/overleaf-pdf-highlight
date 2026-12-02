# overleaf-pdf-highlight

A browser extension for Firefox and Chrome that highlights Overleaf review comments on the compiled PDF, not just in the code editor. Hover over highlighted text to read the comment thread.

![Overleaf comments highlighted in the editor and in the compiled PDF, with the settings popup open](docs/screenshot.png)

Hovering a highlight in the PDF shows the comment:

![A comment shown on hover over a highlighted paragraph in the PDF](docs/hover.png)

## Setup

First clone or download this repository.

### Chrome (and other Chromium browsers)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Open (or reload) your project on overleaf.com.

The extension stays installed after Chrome restarts. After pulling changes, click the reload icon on the extension's card.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `manifest.json` from this folder.
3. Open (or reload) your project on overleaf.com.

Temporary add-ons are removed when Firefox restarts, so repeat step 2 after a restart. After pulling changes, click **Reload** on the extension in the same page.

To keep it installed permanently on Firefox ESR, Developer Edition or Nightly: set `xpinstall.signatures.required` to `false` in `about:config`, zip `manifest.json`, `content.js`, `popup.html` and `popup.js` into `overleaf-pdf-highlight.xpi`, and open that file in Firefox (or install it from `about:addons` → gear icon → **Install Add-on From File…**).

## Settings

Click the extension's toolbar button to turn the highlights on or off and to pick one of six highlight colours. Changes apply immediately and sync across browsers signed in to the same account.

## How it works

The extension reads the project's comments the same way Overleaf's review panel does. It uses SyncTeX to find where each comment lands in the PDF and matches the commented words in the PDF's text. Resolved comments are hidden. Highlights refresh after each recompile.

## Limitations

- Comments in files inside collapsed folders of the file tree are skipped. Expand the folder to include them.
- Text that doesn't appear in the PDF (math, `%`-commented lines, some headings) falls back to highlighting the whole line or region.
- It relies on Overleaf's internal endpoints, so it may break if Overleaf changes them.

---

This extension was developed using [Claude Code](https://claude.com/claude-code), by Vitor da Costa Garcia.
