// shoot.mjs — render each staged moment in shots.json with headless Chrome.
// Raw PNG captures land in ../shots-work; run finish_shots.py afterwards to produce
// the final compressed screenshots/ images that shots.json names.
// Run: node shoot.mjs [baseUrl]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.argv[2] ?? 'http://127.0.0.1:8137';
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const chrome = process.env.CHROME_BIN
  ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;
const work = process.env.SHOTS_WORK ?? join(here, '..', 'shots-work');

mkdirSync(work, { recursive: true });

for (const s of shots) {
  const url = `${base}/index.html${s.query}`;
  const out = join(work, s.name.replace(/\.(png|jpe?g)$/i, '.png'));
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-sandbox',
    '--force-device-scale-factor=1',
    '--window-size=1280,720',
    '--virtual-time-budget=5000',
    `--screenshot=${out}`,
    url,
  ], { stdio: 'inherit' });
  console.log('raw', out);
}
