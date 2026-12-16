import {chromium} from '@playwright/test';

const base = (process.env.BASE_URL || 'http://localhost:3102').replace(/\/$/, '');
const prodMockBase = (process.env.PROD_MOCK_BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');
const executablePath = process.env.CHROME_PATH || undefined;
const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({executablePath});

async function submit(page, {status, body, urlBase = base} = {}) {
  if (status) {
    await page.route('**/api/enquiry', (route) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      }),
    );
  }

  await page.goto(`${urlBase}/contact`, {waitUntil: 'networkidle'});
  await page.fill('input[name="name"]', 'Maria Rossi');
  await page.fill('input[name="email"]', 'maria.rossi@example.com');
  await page.fill('textarea[name="message"]', 'Please quote one tonne of GMS per month.');
  await page.check('input[name="consent"]');
  await page.click('button[type="submit"]');
  await page.waitForSelector('#enquiry-status:not([hidden])');
  return {
    status: await page.locator('#enquiry-status').innerText(),
    buttonDisabled: await page.locator('button[type="submit"]').isDisabled(),
    url: page.url(),
  };
}

const success = await (async () => {
  const page = await browser.newPage();
  const result = await submit(page);
  await page.close();
  return result;
})();
check(/enq_/.test(success.status), `success: expected reference in "${success.status}"`);
check(!success.buttonDisabled, 'success: submit should be enabled again');
check(success.url.endsWith('/contact'), `success: unexpected navigation ${success.url}`);

const validation = await (async () => {
  const page = await browser.newPage();
  const result = await submit(page, {
    status: 400,
    body: {
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        fields: [{field: 'email', code: 'invalid', message: 'Please enter a valid email address.'}],
      },
    },
  });
  const invalid = await page.locator('input[name="email"]').getAttribute('aria-invalid');
  await page.close();
  return {...result, invalid};
})();
check(/valid email address/i.test(validation.status), '400: expected field message');
check(validation.invalid === 'true', '400: expected aria-invalid on email');

for (const [label, status, body, pattern] of [
  ['403', 403, {ok: false, error: {code: 'ORIGIN_NOT_ALLOWED'}}, /not available from this address/i],
  ['413', 413, {ok: false, error: {code: 'PAYLOAD_TOO_LARGE'}}, /too long/i],
  ['415', 415, {ok: false, error: {code: 'UNSUPPORTED_MEDIA_TYPE'}}, /could not be submitted/i],
  ['502', 502, {ok: false, error: {code: 'MAIL_DELIVERY_FAILED', reference: 'enq_fallback'}}, /enq_fallback/],
]) {
  const page = await browser.newPage();
  const result = await submit(page, {status, body});
  await page.close();
  check(pattern.test(result.status), `${label}: unexpected status text "${result.status}"`);
}

const limited = await (async () => {
  const page = await browser.newPage();
  const result = await submit(page, {
    status: 429,
    body: {ok: false, error: {code: 'RATE_LIMITED', retryAfterSeconds: 2}},
  });
  const disabledDuring = result.buttonDisabled;
  await page.waitForTimeout(2600);
  const disabledAfter = await page.locator('button[type="submit"]').isDisabled();
  await page.close();
  return {...result, disabledDuring, disabledAfter};
})();
check(limited.disabledDuring, '429: submit should be disabled during countdown');
check(!limited.disabledAfter, '429: submit should re-enable after countdown');
check(/too many requests/i.test(limited.status), '429: expected rate-limit message');

const guarded = await (async () => {
  const page = await browser.newPage();
  const result = await submit(page, {urlBase: prodMockBase});
  await page.close();
  return result;
})();
check(/temporarily unavailable/i.test(guarded.status), `503 guard: unexpected text "${guarded.status}"`);
check(!/enq_/.test(guarded.status), '503 guard: must not show a success reference');
check(!/thank you/i.test(guarded.status), '503 guard: must not show success copy');
check(!guarded.buttonDisabled, '503 guard: submit should be enabled again');

await browser.close();

if (failures.length) {
  console.error(`Contact checks failed: ${failures.length}`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Contact checks passed: success, 400, 403, 413, 415, 429, 502, 503 production-mock guard.');
