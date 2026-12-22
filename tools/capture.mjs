// Captures screenshots and a short scroll-through video for projects that have a `url`.
// Usage:
//   npm run capture                 every project with a url and no screenshot yet
//   npm run capture -- <slug> ...   only these projects
//   npm run capture -- --force      re-capture even if media exists
// Optional: set ANTHROPIC_API_KEY to get an AI-drafted description (saved as aiDraft,
// and used as the summary only when the summary is empty). Always review it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { chromium, devices } from 'playwright';

const DIR = 'src/content/projects';
const OUT = 'public/projects';
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));

const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.md'));
const jobs = files
  .map((f) => ({ slug: f.replace(/\.md$/, ''), file: path.join(DIR, f), doc: matter.read(path.join(DIR, f)) }))
  .filter(({ slug, doc }) => doc.data.url && (only.length ? only.includes(slug) : true))
  .filter(({ doc }) => force || only.length || !doc.data.shots?.desktop);

if (!jobs.length) { console.log('Nothing to capture.'); process.exit(0); }

async function load(page, url) {
  try { await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); }
  catch { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); }
  await page.waitForTimeout(1500); // let fonts, sliders and lazy images settle
}

async function aiDraft(text, url) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !text.trim()) return null;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'claude-haiku-5-5',
      max_tokens: 200,
      messages: [{ role: 'user', content:
        `Write two plain, factual sentences describing what this website is and who it serves, for a developer's portfolio card. ` +
        `Describe only the site, not who built it. No marketing language.\n\nURL: ${url}\n\nPage text:\n${text.slice(0, 6000)}` }],
    }),
  });
  if (!res.ok) { console.warn(`  AI draft skipped: HTTP ${res.status}`); return null; }
  const json = await res.json();
  return json.content?.map((c) => c.text || '').join('').trim() || null;
}

const browser = await chromium.launch();
let ok = 0;
for (const { slug, file, doc } of jobs) {
  const url = doc.data.url;
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cap-'));
  console.log(`→ ${slug}: ${url}`);
  try {
    // Desktop screenshot + scroll video in one session.
    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: tmp, size: { width: 1280, height: 800 } } });
    const page = await desk.newPage();
    await load(page, url);
    await page.screenshot({ path: path.join(dir, 'desktop.jpg'), type: 'jpeg', quality: 80 });
    const text = await page.evaluate(() => document.body?.innerText || '');
    const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const steps = 60; // about 9 s of smooth scrolling, then pause on the footer
    for (let i = 1; i <= steps; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round((height * i) / steps));
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(800);
    const raw = await page.video().path();
    await desk.close();

    // Squeeze the whole scroll into a ~12 s silent clip. Without ffmpeg, skip the video
    // rather than publish a raw recording that can be tens of MB.
    const video = path.join(dir, 'preview.webm');
    let hasVideo = false;
    if (hasFfmpeg) {
      const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw]).toString()) || 12;
      const speed = Math.max(1, dur / 12);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-an',
        '-vf', `setpts=PTS/${speed.toFixed(3)},scale=960:-2,fps=24`, '-t', '12',
        '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-deadline', 'good', '-cpu-used', '4', video]);
      hasVideo = true;
    } else console.warn('  ffmpeg not found: skipping video');

    // Mobile screenshot.
    const mob = await browser.newContext({ ...devices['iPhone 13'] });
    const mpage = await mob.newPage();
    await load(mpage, url);
    await mpage.screenshot({ path: path.join(dir, 'mobile.jpg'), type: 'jpeg', quality: 80 });
    await mob.close();

    const draft = await aiDraft(text, url);
    const base = `/projects/${slug}`;
    doc.data.shots = { desktop: `${base}/desktop.jpg`, mobile: `${base}/mobile.jpg`, ...(hasVideo && { video: `${base}/preview.webm` }) };
    if (draft) { doc.data.aiDraft = draft; if (!doc.data.summary) doc.data.summary = draft; }
    fs.writeFileSync(file, matter.stringify(doc.content, doc.data));
    const kb = (f) => Math.round(fs.statSync(path.join(dir, f)).size / 1024);
    console.log(`  ✓ desktop ${kb('desktop.jpg')} KB · mobile ${kb('mobile.jpg')} KB${hasVideo ? ` · video ${kb('preview.webm')} KB` : ''}${draft ? ' · AI draft saved' : ''}`);
    ok++;
  } catch (e) {
    console.warn(`  ✗ ${slug} failed: ${e.message.split('\n')[0]} (bot protection or the site is down? Add a screenshot by hand.)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
await browser.close();
console.log(`Done: ${ok}/${jobs.length} captured.`);
process.exitCode = ok === jobs.length ? 0 : 1;
