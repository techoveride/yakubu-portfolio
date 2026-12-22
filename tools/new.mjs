// Usage: node tools/new.mjs <url> [categories] [title]
//   categories: comma-separated from security, wordpress, mobile (default: wordpress)
// Creates src/content/projects/<slug>.md as a draft. Run `npm run capture` next,
// then fill in your role, check the summary, and set draft: false to publish.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const [url, cats = 'wordpress', title] = process.argv.slice(2);
const allowed = ['security', 'wordpress', 'mobile'];

let parsed;
try { parsed = new URL(url); } catch { console.error('Give a full URL, e.g. https://example.com'); process.exit(1); }
if (!/^https?:$/.test(parsed.protocol)) { console.error('Only http(s) URLs are allowed.'); process.exit(1); }
const categories = cats.split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
const bad = categories.filter((c) => !allowed.includes(c));
if (bad.length || !categories.length) { console.error(`Unknown category: ${bad.join(', ')}. Use ${allowed.join(', ')}.`); process.exit(1); }

const host = parsed.hostname.replace(/^www\./, '');
const slug = host.replace(/\.[a-z]+$/i, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const file = path.join('src/content/projects', `${slug}.md`);
if (fs.existsSync(file)) { console.error(`${file} already exists.`); process.exit(1); }

const data = {
  title: title || host,
  url: parsed.href,
  categories,
  role: 'Your role on this project',
  summary: '',
  stack: [],
  draft: true,
  order: 40,
};
fs.writeFileSync(file, matter.stringify('', data));
console.log(`Created ${file} (draft). Next: npm run capture -- ${slug}`);
