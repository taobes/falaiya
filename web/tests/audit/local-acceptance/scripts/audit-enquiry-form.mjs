/**
 * Local acceptance: enquiry form browser behaviour on the dev server (mock mail).
 * No real email is sent: the dev server uses ENQUIRY_MAIL_PROVIDER=mock and the
 * error states are simulated at the network layer.
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
const shotDir = path.join(outDir, 'screenshots');
fs.mkdirSync(shotDir, {recursive: true});

const base = 'http://localhost:3102';
const failures = [];
const steps = [];
const fail = (name, message) => failures.push({name, message});
const pass = (name, detail = '') => steps.push({name, detail, pass: true});

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const context = await browser.newContext({viewport: {width: 1280, height: 900}});
const page = await context.newPage();
const consoleErrors = [];
page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`);
});

let requestCount = 0;
page.on('request', (request) => {
  if (request.url().includes('/api/enquiry')) requestCount += 1;
});

await page.goto(`${base}/contact`, {waitUntil: 'load'});
const submit = page.locator('#enquiry-form button[type="submit"]');
await submit.waitFor();
await page.waitForFunction(() => {
  const button = document.querySelector('#enquiry-form button[type="submit"]');
  return button && !button.disabled;
}, {timeout: 20000});
pass('hydration enables submit button');

const fill = async (values) => {
  const form = page.locator('#enquiry-form');
  await form.locator('input[name="name"]').fill(values.name ?? 'Maria Rossi');
  await form.locator('input[name="email"]').fill(values.email ?? 'maria.rossi@example.com');
  await form.locator('textarea[name="message"]').fill(values.message ?? 'Please quote one tonne of GMS per month, CIF Genoa.');
  const consent = form.locator('input[name="consent"]');
  if (values.consent === false) await consent.uncheck();
  else await consent.check();
};

// 1. Native validation blocks missing required fields (no request leaves the page).
await submit.click();
await page.waitForTimeout(400);
const nameInvalid = await page.evaluate(() => {
  const field = document.querySelector('#enquiry-form input[name="name"]');
  return field ? !field.validity.valid : false;
});
if (requestCount === 0 && nameInvalid) pass('empty required fields blocked by native validation');
else fail('empty submit', `requests=${requestCount} nameInvalid=${nameInvalid}`);

// 2. Consent unchecked is blocked client-side.
await fill({consent: false});
await submit.click();
await page.waitForTimeout(400);
const consentBlocked = await page.evaluate(() => {
  const field = document.querySelector('#enquiry-form input[name="consent"]');
  return field ? !field.validity.valid : false;
});
if (requestCount === 0 && consentBlocked) pass('consent is required before submit');
else fail('consent gate', `requests=${requestCount} consentInvalid=${consentBlocked}`);

// 3. Server-side 400 validation state.
await fill({email: 'not-an-email'});
// `type=email` catches most cases client-side; submit through the API by filling a
// syntactically valid but server-rejected address is not possible, so drive the
// server path with a direct fetch check instead (already covered by the API matrix)
// and simulate the 400 response here to verify the UI state.
await page.route('**/api/enquiry', async (route) => {
  await route.fulfill({
    status: 400,
    contentType: 'application/json',
    body: JSON.stringify({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some fields need attention.',
        requestId: 'req_test',
        fields: [{field: 'email', message: 'Enter a valid email address.'}],
      },
    }),
  });
});
await fill({email: 'valid@example.com'});
await submit.click();
await page.waitForSelector('#enquiry-status[data-state="error"]');
const alertRole = await page.getAttribute('#enquiry-status', 'role');
const emailInvalid = await page.getAttribute('#enquiry-form input[name="email"]', 'aria-invalid');
const fieldText = await page.textContent('#enquiry-status');
if (alertRole === 'alert' && emailInvalid === 'true' && /valid email/i.test(fieldText ?? '')) {
  pass('400 validation UI', 'role=alert, aria-invalid=true, field message shown');
} else {
  fail('400 validation UI', `role=${alertRole} aria-invalid=${emailInvalid} text=${fieldText}`);
}
await page.screenshot({path: path.join(shotDir, 'form-400.png'), fullPage: false});
await page.unroute('**/api/enquiry');

// 4. Submitting state disables the button and sets aria-busy.
await page.route('**/api/enquiry', async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ok: true, data: {id: 'enq_test123', status: 'sent'}}),
  });
});
await fill({});
await submit.click();
await page.waitForFunction(() => {
  const form = document.querySelector('#enquiry-form');
  return form?.getAttribute('aria-busy') === 'true';
}, {timeout: 5000});
const busyDisabled = await submit.isDisabled();
const busyLabel = (await submit.textContent())?.trim();
if (busyDisabled) pass('submitting disables button', `label="${busyLabel}"`);
else fail('submitting state', 'button stayed enabled');
await page.screenshot({path: path.join(shotDir, 'form-submitting.png')});
await page.waitForSelector('#enquiry-status[data-state="success"]', {timeout: 10000});
const successText = await page.textContent('#enquiry-status');
const successRole = await page.getAttribute('#enquiry-status', 'role');
const nameAfter = await page.inputValue('#enquiry-form input[name="name"]');
const enabledAfter = await submit.isEnabled();
const busyAfter = await page.getAttribute('#enquiry-form', 'aria-busy');
if (/enq_test123/.test(successText ?? '') && successRole === 'status') pass('success shows reference', 'role=status');
else fail('success state', `text=${successText} role=${successRole}`);
if (nameAfter === '') pass('form resets after success');
else fail('form reset', `name="${nameAfter}"`);
if (enabledAfter && busyAfter === 'false') pass('button re-enabled after success');
else fail('post-success button', `enabled=${enabledAfter} aria-busy=${busyAfter}`);
await page.screenshot({path: path.join(shotDir, 'form-success.png')});
await page.unroute('**/api/enquiry');

// 5. 429 rate limit: disabled button with countdown, then re-enabled.
await page.route('**/api/enquiry', async (route) => {
  await route.fulfill({
    status: 429,
    contentType: 'application/json',
    body: JSON.stringify({
      ok: false,
      error: {code: 'RATE_LIMITED', message: 'Too many requests.', requestId: 'req_429', retryAfterSeconds: 2},
    }),
  });
});
await fill({});
await submit.click();
await page.waitForSelector('#enquiry-status[data-state="error"]');
const rateText = await page.textContent('#enquiry-status');
const rateDisabled = await submit.isDisabled();
if (/2|second/i.test(rateText ?? '') && rateDisabled) pass('429 shows countdown and disables submit');
else fail('429 state', `text=${rateText} disabled=${rateDisabled}`);
await page.screenshot({path: path.join(shotDir, 'form-429.png')});
await page.waitForTimeout(2600);
const rateReenabled = await submit.isEnabled();
if (rateReenabled) pass('429 countdown re-enables submit');
else fail('429 countdown', 'button stayed disabled after countdown');
await page.unroute('**/api/enquiry');

// 6. 502 mail failure keeps the form and shows the fallback reference.
await page.route('**/api/enquiry', async (route) => {
  await route.fulfill({
    status: 502,
    contentType: 'application/json',
    body: JSON.stringify({
      ok: false,
      error: {code: 'MAIL_DELIVERY_FAILED', message: 'Mail delivery failed.', requestId: 'req_502', reference: 'enq_502fallback'},
    }),
  });
});
await fill({});
await submit.click();
await page.waitForFunction(
  () => /enq_502fallback/.test(document.querySelector('#enquiry-status')?.textContent ?? ''),
  {timeout: 10000},
);
const mailText = await page.textContent('#enquiry-status');
const mailName = await page.inputValue('#enquiry-form input[name="name"]');
if (/enq_502fallback/.test(mailText ?? '') && mailName !== '') pass('502 shows fallback reference and keeps input');
else fail('502 state', `text=${mailText} name=${mailName}`);
await page.screenshot({path: path.join(shotDir, 'form-502.png')});
await page.unroute('**/api/enquiry');

// 7. 503 unavailable.
await page.route('**/api/enquiry', async (route) => {
  await route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({
      ok: false,
      error: {code: 'SERVICE_UNAVAILABLE', message: 'Enquiry delivery is not configured.', requestId: 'req_503'},
    }),
  });
});
await fill({});
await submit.click();
await page.waitForFunction(
  () => /unavailable|not available/i.test(document.querySelector('#enquiry-status')?.textContent ?? ''),
  {timeout: 10000},
);
const unavailableText = await page.textContent('#enquiry-status');
if (/unavailable|not available|try again/i.test(unavailableText ?? '')) pass('503 shows unavailable message');
else fail('503 state', `text=${unavailableText}`);
await page.screenshot({path: path.join(shotDir, 'form-503.png')});
await page.unroute('**/api/enquiry');

// 8. Real dev success against the mock mailer (no email sent).
await fill({});
const before = requestCount;
await submit.click();
await page.waitForSelector('#enquiry-status[data-state="success"]', {timeout: 15000});
const realSuccess = await page.textContent('#enquiry-status');
if (requestCount === before + 1 && /enq_/.test(realSuccess ?? '')) pass('dev mock success returns enq_ reference');
else fail('dev success', `requests=${requestCount - before} text=${realSuccess}`);

// 9. Honeypot: filled hidden field still returns a success-shaped response.
await page.evaluate(() => {
  const field = document.querySelector('#enquiry-form input[name="website"]');
  if (field) field.value = 'https://spam.example';
});
await fill({});
const beforeHoneypot = requestCount;
await submit.click();
await page.waitForSelector('#enquiry-status[data-state="success"]', {timeout: 15000});
if (requestCount === beforeHoneypot + 1) pass('honeypot submission answered with success shape');
else fail('honeypot', `requests=${requestCount - beforeHoneypot}`);

// 10. Arabic form renders RTL and keeps the same fields.
await page.goto(`${base}/ar/contact`, {waitUntil: 'load'});
const arDir = await page.getAttribute('html', 'dir');
const arFields = await page.locator('#enquiry-form input[name="name"]').count();
if (arDir === 'rtl' && arFields === 1) pass('AR contact form renders RTL with same fields');
else fail('AR contact form', `dir=${arDir} nameFields=${arFields}`);

await browser.close();

fs.writeFileSync(
  path.join(outDir, 'enquiry-form-ui.json'),
  JSON.stringify({base, generatedAt: new Date().toISOString(), steps, failures, consoleErrors}, null, 2),
);
const md = [
  '# Enquiry form UI states',
  '',
  `Base: ${base} (dev server, ENQUIRY_MAIL_PROVIDER=mock)`,
  '',
  '| check | result | detail |',
  '| --- | --- | --- |',
  ...steps.map((step) => `| ${step.name} | Pass | ${step.detail} |`),
  ...failures.map((item) => `| ${item.name} | Fail | ${item.message} |`),
  '',
  `Failures: ${failures.length}`,
  `Console errors: ${consoleErrors.length}`,
  ...consoleErrors.map((item) => `- ${item}`),
].join('\n');
fs.writeFileSync(path.join(outDir, 'enquiry-form-ui.md'), `${md}\n`);

console.log(`steps=${steps.length} failures=${failures.length} consoleErrors=${consoleErrors.length}`);
for (const item of failures) console.log(`- ${item.name}: ${item.message}`);
process.exit(failures.length ? 1 : 0);
