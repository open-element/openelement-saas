import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { chromium, expect } from '@playwright/test';

const root = new URL('../dist-preview/', import.meta.url);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url!, 'http://localhost');
  const file = new URL('.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''), root);
  try {
    if (!file.href.startsWith(root.href)) throw new Error();
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file.pathname)] ?? 'application/octet-stream' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

const browser = await chromium.launch();
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  for (const width of [1440, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 812 }, isMobile: width < 600 });
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    async function checkLayout() {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const actual = await page.evaluate(() => document.documentElement.scrollWidth);
      assert(actual <= width, page.url() + ': ' + actual + 'px exceeds ' + width + 'px');
    }

    await page.goto('http://127.0.0.1:' + address.port);
    await checkLayout();
    await page.locator('a[href="/demo/"]:visible').first().click();
    await expect(page).toHaveURL(/\/demo\/$/);
    for (const title of ['Overview', 'Files', 'Team']) {
      if (title !== 'Overview') await page.locator('nav a[href="#' + title.toLowerCase() + '"]').click();
      await expect(page.locator('#dashboard h1')).toHaveText(title);
      await checkLayout();
    }
    await page.locator('nav a[href="#review"]').click();
    await expect(page).toHaveURL(/#review\//);
    await checkLayout();
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#pick').click();
    await (await chooser).setFiles({
      name: 'proof.png', mimeType: 'image/png', buffer: await page.screenshot(),
    });
    const status = page.locator('#status');
    await expect(status).toHaveText('Draft');
    await page.locator('#send').click();
    await expect(status).toHaveText('In review');
    await page.locator('#approve').click();
    await expect(status).toHaveText('Approved');
    await expect(page.locator("#saved")).toHaveText("Saved in this browser.");
    await page.reload();
    await expect(page.locator('#name')).toHaveText('proof.png');
    await expect(status).toHaveText('Approved');
    await checkLayout();
    await page.locator('nav a[href="./notes.html"]').click();
    await expect(page).toHaveURL(/\/demo\/notes\.html$/);
    await expect(page.locator('h1')).toHaveText('Notes');
    await checkLayout();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Workspace preview passed at ' + width + 'px');
  }
} finally {
  await browser.close();
  server.close();
}
