#!/usr/bin/env node
/*
 * Opens every app in play/ in a real browser and stops with an error if one does not start: a script error, a missing
 * file or an empty page. The automatic update runs it first, so a broken version never replaces a working one.
 *   node tools/check-play.mjs      needs Playwright; CHROME=1 uses the computer's own Chrome
 */
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_AT ?? ROOT, "x.js"))(process.env.CHROME ? "playwright-core" : "playwright");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".json": "application/json" };
const server = createServer((req, res) => {
  let file = join(ROOT, normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "localhost", ok));
const browser = await chromium.launch({ channel: process.env.CHROME ? "chrome" : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = false;
for (const app of readdirSync(join(ROOT, "play"))) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const wrong = [], base = `http://localhost:${server.address().port}/`;
  page.on("pageerror", (e) => wrong.push(e.message));
  page.on("response", (r) => { if (r.url().startsWith(base) && r.status() >= 400 && !/\/favicon\.ico$|\/api\//.test(r.url())) wrong.push(`missing: ${r.url()}`); });
  await page.goto(`${base}play/${app}/`, { timeout: 60000 });
  await page.waitForTimeout(6000);
  const seen = await page.evaluate(() => [document.body.innerText.trim().length, document.querySelectorAll("button").length]);
  if (readFileSync(join(ROOT, "play", app, "index.html"), "utf8").includes('id=\\"lola-warning') && !(await page.evaluate(() => document.getElementById("lola-warning")?.open))) wrong.push("its safety warning does not show");
  if (seen[0] < 100 || !seen[1]) wrong.push("the page is empty");
  console.log(wrong.length ? `play/${app}/ does not work:\n  ${wrong.join("\n  ")}` : `play/${app}/ works`);
  failed ||= wrong.length > 0;
  await page.close();
}
await browser.close();
server.close();
if (failed) process.exit(1);
