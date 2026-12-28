# abdelrhman-elhbak.github.io

Personal portfolio of **Abdelrhman Elhbak** — Data & Business Analyst, Power BI & AI workflow automation.

Static site, no build step, no backend. Deployed with GitHub Pages from the `main` branch root.
Every word on the page comes from one file: `data/site.json`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Empty page shell: section containers plus the case-study and image dialogs |
| `site.js` | Renders the whole page from `data/site.json` |
| `data/site.json` | **All site content** — branding, hero, KPIs, categories, projects, experience, education, contact |
| `style.css` | Compiled Tailwind CSS (minified) |
| `assets/diagrams.js` | The dark architecture diagrams drawn on project cards |
| `assets/Abdelrhman_Elhbak_CV_Final.pdf` | The CV behind the Download CV button (`hero.cvPath`) |
| `assets/admin.js`, `assets/admin.css` | The private editor described below |
| `admin.html` | The editor page — `/admin.html` |
| `profile.jpg`, `favicon.svg` | Portrait and tab icon |

## Editing

### From the browser (normal way)

Open **https://abdelrhman-elhbak.github.io/admin.html** and connect with a GitHub fine-grained
personal access token that has *Contents: Read and write* on this repository only. The token is
kept in that browser's `localStorage` and is never written to the repository.

Six tabs cover the whole site: Header & Hero, Sections & Navbar, KPIs & Skills,
Categories & Projects, Experience & Education, Contact & Socials. Changes stay as a local draft
until you press **Publish to GitHub**, which uploads any new images, commits `data/site.json`,
and lets GitHub Pages redeploy in about a minute. Logout clears the token from the browser.

The page is `noindex, nofollow` and is not linked from the site.

### By hand

Edit `data/site.json` and commit. Keep `cvPath` pointing at a real file if you replace the CV.
`style.css` is compiled from Tailwind classes used in `index.html`, `site.js` and `admin.html`;
regenerate it instead of editing it by hand if you add new utility classes.

## Live

https://abdelrhman-elhbak.github.io/
