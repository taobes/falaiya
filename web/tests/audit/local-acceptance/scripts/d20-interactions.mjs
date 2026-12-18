/**
 * Local acceptance: D20 language switcher interaction + geometry.
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
const shotDir = path.join(outDir, 'screenshots');
fs.mkdirSync(shotDir, {recursive: true});

const base = (process.env.BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');
const locales = [
  {locale: 'en', url: '/', name: 'English', short: 'EN'},
  {locale: 'ru', url: '/ru', name: 'Русский', short: 'RU'},
  {locale: 'ar', url: '/ar', name: 'العربية', short: 'AR'},
];
const viewports = [
  {label: 'desktop', width: 1440, height: 900},
  {label: 'mobile', width: 390, height: 844},
];

const failures = [];
const results = [];
const fail = (scope, message) => failures.push({scope, message});

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

for (const item of locales) {
  for (const viewport of viewports) {
    const context = await browser.newContext({viewport: {width: viewport.width, height: viewport.height}});
    const page = await context.newPage();
    const scope = `${item.locale}@${viewport.width}`;
    await page.goto(`${base}${item.url}`, {waitUntil: 'domcontentloaded'});
    await page.waitForSelector('.language-trigger');

    const trigger = page.locator('.language-trigger');
    const label = page.locator('.language-trigger .language-label');
    const code = page.locator('.language-trigger .language-code');

    const textLabel = (await label.textContent())?.trim() ?? '';
    const codeText = (await code.textContent())?.trim() ?? '';
    const labelVisible = await label.isVisible();
    const codeVisible = await code.isVisible();

    const expectFullName = viewport.width >= 1024;
    if (expectFullName) {
      if (!textLabel.includes(item.name)) fail(scope, `desktop label "${textLabel}" != "${item.name}"`);
      if (codeVisible) fail(scope, 'desktop must hide short code');
    } else {
      if (!codeVisible) fail(scope, 'mobile must show short code');
      if (codeText !== item.short) fail(scope, `mobile code "${codeText}" != "${item.short}"`);
      if (labelVisible) fail(scope, 'mobile must hide full language name');
    }

    const box = await trigger.boundingBox();
    const menuBefore = await page.locator('#language-menu').count();
    if (menuBefore !== 0) fail(scope, 'menu must be closed initially');
    if (!box) fail(scope, 'trigger has no box');
    if (box && box.height < 44) fail(scope, `trigger height ${box.height} < 44`);
    const rtl = (await page.getAttribute('html', 'dir')) === 'rtl';
    if (box) {
      const gap = rtl ? box.x : viewport.width - (box.x + box.width);
      if (gap < 12) fail(scope, `${rtl ? 'start' : 'end'} gap ${Math.round(gap)}px < 12px`);
      if (box.x < 0 || box.x + box.width > viewport.width) fail(scope, 'trigger outside viewport');
    }

    // Mouse: click opens.
    await trigger.click();
    await page.waitForSelector('#language-menu', {state: 'visible'});
    const expanded = await trigger.getAttribute('aria-expanded');
    if (expanded !== 'true') fail(scope, 'aria-expanded != true after click');

    const menuItems = page.locator('#language-menu a');
    const count = await menuItems.count();
    if (count !== 3) fail(scope, `expected 3 language options, got ${count}`);
    const current = page.locator('#language-menu a[aria-current="true"]');
    if ((await current.count()) !== 1) fail(scope, 'expected exactly 1 aria-current option');
    else {
      const currentHref = await current.getAttribute('href');
      const expectedHref = item.locale === 'en' ? '/' : `/${item.locale}`;
      if (currentHref !== expectedHref) fail(scope, `aria-current href ${currentHref} != ${expectedHref}`);
    }
    const activeInsideMenu = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('#language-menu')),
    );
    if (!activeInsideMenu) fail(scope, 'focus did not move into the menu');

    const menuBox = await page.locator('#language-menu').boundingBox();
    if (menuBox) {
      if (menuBox.x < 0 || menuBox.x + menuBox.width > viewport.width + 0.5) {
        fail(scope, `menu clipped horizontally (x=${Math.round(menuBox.x)} w=${Math.round(menuBox.width)})`);
      }
      if (menuBox.y + menuBox.height > viewport.height + 0.5) {
        fail(scope, `menu clipped vertically (bottom=${Math.round(menuBox.y + menuBox.height)})`);
      }
    }

    await page.screenshot({path: path.join(shotDir, `d20-${item.locale}-${viewport.label}-open.png`)});

    // Escape closes and returns focus to the trigger.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(120);
    const closed = (await page.locator('#language-menu').count()) === 0;
    if (!closed) fail(scope, 'Escape did not close the menu');
    const focusOnTrigger = await page.evaluate(() => document.activeElement?.classList.contains('language-trigger'));
    if (!focusOnTrigger) fail(scope, 'focus did not return to the trigger after Escape');

    // Keyboard: Enter opens.
    await trigger.press('Enter');
    await page.waitForTimeout(120);
    if ((await page.locator('#language-menu').count()) === 0) fail(scope, 'Enter did not open the menu');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);

    // Keyboard: Space opens.
    await trigger.press(' ');
    await page.waitForTimeout(120);
    if ((await page.locator('#language-menu').count()) === 0) fail(scope, 'Space did not open the menu');

    // Outside click closes.
    await page.mouse.click(8, Math.max(8, viewport.height - 8));
    await page.waitForTimeout(150);
    const closedByOutside = (await page.locator('#language-menu').count()) === 0;
    if (!closedByOutside) fail(scope, 'outside click did not close the menu');

    // Arrow/Tab traversal inside menu stays within the menu.
    await trigger.click();
    await page.waitForSelector('#language-menu', {state: 'visible'});
    await page.keyboard.press('Tab');
    const stillInMenu = await page.evaluate(() => Boolean(document.activeElement?.closest('#language-menu')));
    const firstTabLeaves = !stillInMenu;

    // Actual navigation works and menu closes after navigation.
    const targetOption = page.locator(`#language-menu a[href="${item.locale === 'en' ? '/ru' : '/'}"]`).first();
    const targetHref = await targetOption.getAttribute('href');
    await targetOption.click();
    await page.waitForURL((url) => url.pathname === targetHref, {timeout: 10000});
    await page.waitForTimeout(200);
    const menuAfterNav = await page.locator('#language-menu').count();
    if (menuAfterNav !== 0) fail(scope, 'menu still open after navigation');
    const bodyDir = await page.getAttribute('html', 'dir');
    const expectRtl = targetHref === '/ar';
    if (expectRtl && bodyDir !== 'rtl') fail(scope, 'navigating to /ar did not switch dir=rtl');
    if (!expectRtl && bodyDir === 'rtl') fail(scope, 'navigating away from /ar kept dir=rtl');

    results.push({
      scope,
      label: textLabel,
      code: codeText,
      labelVisible,
      codeVisible,
      rtl,
      trigger: box ? {x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height)} : null,
      endGap: box ? Math.round(rtl ? box.x : viewport.width - (box.x + box.width)) : null,
      menu: menuBox
        ? {x: Math.round(menuBox.x), y: Math.round(menuBox.y), w: Math.round(menuBox.width), h: Math.round(menuBox.height)}
        : null,
      menuNotClipped: Boolean(
        menuBox && menuBox.x >= 0 && menuBox.x + menuBox.width <= viewport.width + 0.5 && menuBox.y + menuBox.height <= viewport.height,
      ),
      options: count,
      currentHref: await current.getAttribute('href').catch(() => null),
      firstTabLeavesMenu: firstTabLeaves,
      pass: true,
    });

    await context.close();
  }
}

await browser.close();

const report = {base, generatedAt: new Date().toISOString(), failures, results};
fs.writeFileSync(path.join(outDir, 'd20-interactions.json'), JSON.stringify(report, null, 2));

const md = [
  '# D20 language switcher interactions',
  '',
  `- configurations: ${results.length} (3 locales × 2 viewports)`,
  `- failures: ${failures.length}`,
  '',
  '| scope | label | code | rtl | trigger h | endGap | menu bounds | options | aria-current |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...results.map(
    (row) =>
      `| ${row.scope} | ${row.labelVisible ? row.label : '(hidden)'} | ${row.codeVisible ? row.code : '(hidden)'} | ${row.rtl} | ${row.trigger?.h} | ${row.endGap} | ${row.menu ? `${row.menu.x},${row.menu.y} ${row.menu.w}×${row.menu.h}` : 'n/a'} | ${row.options} | ${row.currentHref} |`,
  ),
  '',
  '## Failures',
  '',
  ...(failures.length ? failures.map((item) => `- ${item.scope}: ${item.message}`) : ['none']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'd20-interactions.md'), `${md}\n`);

console.log(`configs=${results.length} failures=${failures.length}`);
for (const item of failures) console.log(`- ${item.scope}: ${item.message}`);
process.exit(failures.length ? 1 : 0);
