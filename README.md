# alex-severino.github.io

Portfolio of Alex Severino, AI & ML Technical Product Lead. Live at **https://alex-severino.github.io**.

A static site for GitHub Pages: no build step, no framework, no tracking.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The portfolio page |
| `assets/site.css` | All styles: the warm-paper and gradient visual system, motion, responsive layout |
| `assets/site.js` | Intro, nav, scroll reveals, lazy video playback, cursor and magnetic effects, live repository catalogue |
| `assets/film/` | Short muted project loops (H.264 MP4) and their poster frames |
| `assets/img/` | Portrait cut-out, app screens, social image, touch icon |
| `cv.html` | Web version of the CV, and the source the PDF is printed from |
| `Alex-Severino-CV.pdf` | Downloadable CV (A4, two pages) |
| `404.html` | Not-found page |

Videos load and play only when on screen. Everything respects `prefers-reduced-motion`, and the nav has a pause button for all animation.

The repository section reads public repositories live from the GitHub API and falls back to a built-in list if the API is unavailable.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Update the CV

1. Edit the text in `cv.html` (it mirrors the master Google Doc).
2. Re-print the PDF with headless Chrome while a local server is running:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf=Alex-Severino-CV.pdf http://localhost:8000/cv.html
```

3. Check it is still two A4 pages, then commit both files.

## Publish

Pushing to `main` redeploys GitHub Pages (Settings → Pages → Deploy from a branch → `main` / root).
