# yakubu.buba portfolio

Static Astro site. No database, no login page, strict security headers (see `public/.htaccess`).

## Add a project

**From your phone or browser (easiest):**
1. On GitHub, open **Actions → Add project / capture media → Run workflow**.
2. Paste the URL, pick the categories (`security`, `wordpress`, `mobile`), and run it.
3. The workflow creates `src/content/projects/<name>.md` as a **draft**, takes desktop and mobile
   screenshots, records a 12-second scroll video, and (if the `ANTHROPIC_API_KEY` secret is set)
   drafts a description.
4. Open the new file on GitHub, write **your role**, check the summary, add a `security:` line,
   and change `draft: true` to `draft: false`. Commit. The site rebuilds and publishes it.

**Locally:**
```bash
npm install
npx playwright install chromium     # once
node tools/new.mjs https://example.com wordpress,security "Example Ltd"
npm run capture -- example
npm run dev                          # preview at http://localhost:4321
```

Projects without a URL (mobile apps, security research) are added by copying any file in
`src/content/projects/` and editing it. Put your own screenshots in `public/projects/<name>/`
and point `shots.desktop` / `shots.mobile` at them.

### Project fields
| Field | Meaning |
|---|---|
| `categories` | one or more of `security`, `wordpress`, `mobile` (drives the filter tabs) |
| `role` | what *you* did |
| `security` | one concrete line: what protects it (Cloudflare WAF, SSL, hardening…) |
| `impact` | headline number shown on the card, e.g. `99.9% uptime` |
| `status` | `live`, `in-development` or `private` |
| `featured` + `caseStudy` | wide card, and the file's body becomes a full case-study page |
| `order` | lower numbers show first |
| `draft` | `true` hides it from the site |

## Write-ups
Add a Markdown file to `src/content/blog/` with `title`, `date`, `tags` and `summary`.

## Deploy
Connect the repo to **Cloudflare Pages** or **Netlify**: build command `npm run build`, output `dist`.
Every commit (including the capture workflow's) redeploys. On Apache hosting, upload `dist/`;
`.htaccess` carries the security headers. On Cloudflare Pages/Netlify, copy those headers into a
`public/_headers` file.

Live at https://yakubu.techoveridehub.com (set in `astro.config.mjs`).

## Keyboard
`Ctrl K`, `⌘ K` or `/` opens the command menu.
