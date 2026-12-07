# Unique Tools

Free tools that run in your browser: PDFs, images, audio, HTML, Hebrew and Yiddish helpers, QR codes and more.
Live at https://uniquetools.app

Plain static files. No build step, no server.

- `index.html` is the home page (search and "I have a…" filter).
- `tools/` has one page per tool. Edit a tool by editing its file.
- `assets/ut.css` is the shared frame and mobile fixes for every tool page; `assets/home.css` and `assets/home.js` are the home page.
- `about.html`, `contact.html`, `signup.html`, `unsubscribe.html` are the site pages. They still use your Google Forms and published Google Sheet.

## Adding a tool

1. Copy any file in `tools/` as a starting point and keep the `<header class="ut-bar">` block and the `ut.css` link.
2. Add a `<li>` for it in `index.html` inside the right category (copy a neighbour; `data-in` lists the file types it takes).

## Hosting on GitHub Pages

1. Create a repository and push these files to the `main` branch.
2. Settings → Pages → Build and deployment → Deploy from a branch → `main` / root.
3. For uniquetools.app: Settings → Pages → Custom domain → `uniquetools.app`, then tick Enforce HTTPS.
   At your domain registrar, point the domain to GitHub Pages:
   - `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` record for `www` → `<your-github-username>.github.io`
   The `CNAME` file in this repo already contains `uniquetools.app`.
