/**
 * Local acceptance: enquiry API state matrix (no real email; mock provider only).
 */
import fs from 'node:fs';
import path from 'node:path';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.mkdirSync(outDir, {recursive: true});

const devBase = 'http://127.0.0.1:3102';
const prodMockBase = 'http://127.0.0.1:3100';
const failBase = 'http://127.0.0.1:3101';

const basePayload = {
  name: 'Maria Rossi',
  email: 'maria.rossi@example.com',
  message: 'Please quote one tonne of GMS per month, CIF Genoa.',
  consent: true,
  company: 'Rossi Foods S.p.A.',
  country: 'Italy',
  product: 'gms',
  request: 'quotation',
  application: 'bakery',
  quantity: '1 tonne / month',
  website: '',
};

const results = [];
const failures = [];
function record(name, expected, actual, extra = {}) {
  const pass = actual === expected;
  results.push({name, expected, actual, pass, ...extra});
  if (!pass) failures.push({name, expected, actual});
}

async function post(url, {payload = basePayload, headers = {}, body} = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', ...headers},
    body: body ?? JSON.stringify(payload),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore
  }
  return {status: response.status, json, headers: response.headers};
}

const ip = (address) => ({'x-forwarded-for': address});

// dev mock: success
const success = await post(`${devBase}/api/enquiry`, {headers: ip('10.1.0.1')});
record('dev success status', 200, success.status);
record('dev success ok flag', true, success.json?.ok);
record('dev success delivery status', 'sent', success.json?.data?.status);
record('dev success reference prefix', true, String(success.json?.data?.id ?? '').startsWith('enq_'));

// honeypot
const honeypot = await post(`${devBase}/api/enquiry`, {
  payload: {...basePayload, website: 'https://spam.example'},
  headers: ip('10.1.0.2'),
});
record('honeypot status', 200, honeypot.status);
record('honeypot accepted (not sent)', 'accepted', honeypot.json?.data?.status);
record('honeypot returns reference', true, String(honeypot.json?.data?.id ?? '').startsWith('enq_'));

// validation: bad email
const badEmail = await post(`${devBase}/api/enquiry`, {
  payload: {...basePayload, email: 'not-an-email'},
  headers: ip('10.1.0.3'),
});
record('invalid email status', 400, badEmail.status);
record(
  'invalid email field error',
  true,
  Boolean(badEmail.json?.error?.fields?.some((field) => field.field === 'email')),
);
record('invalid email code', 'VALIDATION_ERROR', badEmail.json?.error?.code);

// validation: missing consent
const noConsent = await post(`${devBase}/api/enquiry`, {
  payload: {...basePayload, consent: false},
  headers: ip('10.1.0.4'),
});
record('missing consent status', 400, noConsent.status);
record(
  'missing consent field error',
  true,
  Boolean(noConsent.json?.error?.fields?.some((field) => field.field === 'consent')),
);

// origin / media / payload guards
const origin = await post(`${devBase}/api/enquiry`, {
  headers: {...ip('10.1.0.5'), Origin: 'https://evil.example'},
});
record('blocked origin status', 403, origin.status);
const media = await post(`${devBase}/api/enquiry`, {
  headers: {...ip('10.1.0.6'), 'Content-Type': 'text/plain'},
});
record('unsupported media status', 415, media.status);
const large = await post(`${devBase}/api/enquiry`, {
  body: JSON.stringify({...basePayload, message: 'x'.repeat(40000)}),
  headers: ip('10.1.0.7'),
});
record('payload too large status', 413, large.status);

// rate limit: documented default is 10 per window.
let limited = null;
let attempts = 0;
for (let index = 0; index < 12; index += 1) {
  attempts += 1;
  limited = await post(`${devBase}/api/enquiry`, {headers: ip('10.1.0.8')});
  if (limited.status === 429) break;
}
record('rate limited status', 429, limited?.status, {attempts});
record('rate limited code', 'RATE_LIMITED', limited?.json?.error?.code);
record('rate limited retry-after header', true, Number(limited?.headers.get('retry-after')) > 0);

// production + mock guard
const guarded = await post(`${prodMockBase}/api/enquiry`, {headers: ip('10.1.0.9')});
record('production mock guard status', 503, guarded.status);
record('production mock guard code', 'SERVICE_UNAVAILABLE', guarded?.json?.error?.code);
record('production mock guard has no reference', undefined, guarded?.json?.data?.id);

// mail delivery failure
const failed = await post(`${failBase}/api/enquiry`, {headers: ip('10.1.0.10')});
record('mail failure status', 502, failed.status);
record('mail failure code', 'MAIL_DELIVERY_FAILED', failed?.json?.error?.code);
record('mail failure fallback reference', true, String(failed?.json?.error?.reference ?? '').startsWith('enq_'));

// OPTIONS
const options = await fetch(`${devBase}/api/enquiry`, {method: 'OPTIONS'});
record('OPTIONS status', 204, options.status);

fs.writeFileSync(
  path.join(outDir, 'enquiry-api.json'),
  JSON.stringify({generatedAt: new Date().toISOString(), results, failures}, null, 2),
);
const md = [
  '# Enquiry API state matrix',
  '',
  '| check | expected | actual | result |',
  '| --- | --- | --- | --- |',
  ...results.map((row) => `| ${row.name} | ${JSON.stringify(row.expected)} | ${JSON.stringify(row.actual)} | ${row.pass ? 'Pass' : 'Fail'} |`),
  '',
  `Failures: ${failures.length}`,
].join('\n');
fs.writeFileSync(path.join(outDir, 'enquiry-api.md'), `${md}\n`);

console.log(`checks=${results.length} failures=${failures.length}`);
for (const item of failures) console.log(`- ${item.name}: expected ${JSON.stringify(item.expected)}, got ${JSON.stringify(item.actual)}`);
process.exit(failures.length ? 1 : 0);
