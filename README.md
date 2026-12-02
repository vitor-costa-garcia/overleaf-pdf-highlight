# overleaf-pdf-highlight

A Firefox extension that highlights Overleaf review comments on the compiled PDF, not just in the code editor. Hover over highlighted text to read the comment thread.

## Setup

1. Clone or download this repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select `manifest.json` from this folder.
4. Open (or reload) your project on overleaf.com. Highlights appear after the PDF is compiled.

Temporary add-ons are removed when Firefox restarts, so repeat step 3 after a restart. After pulling changes, click **Reload** on the extension in the same page.

## How it works

The extension reads the project's comments the same way Overleaf's review panel does. It uses SyncTeX to find where each comment lands in the PDF and matches the commented words in the PDF's text. Resolved comments are hidden. Highlights refresh after each recompile.

## Limitations

- Comments in files inside collapsed folders of the file tree are skipped. Expand the folder to include them.
- Text that doesn't appear in the PDF (math, `%`-commented lines, some headings) falls back to highlighting the whole line or region.
- It relies on Overleaf's internal endpoints, so it may break if Overleaf changes them.

---

This extension was developed using [Claude Code](https://claude.com/claude-code), by Vitor da Costa Garcia.
