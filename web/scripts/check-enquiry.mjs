const base = (process.env.BASE_URL || 'http://localhost:3102').replace(/\/$/, '');
const prodMockBase = (process.env.PROD_MOCK_BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');
const failBase = (process.env.MAIL_FAIL_BASE_URL || 'http://127.0.0.1:3101').replace(/\/$/, '');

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

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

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
    // keep null
  }
  return {response, json, text};
}

function client(ip) {
  return {'x-forwarded-for': ip};
}

const ok = await post(`${base}/api/enquiry`, {headers: client('10.0.0.1')});
check(ok.response.status === 200, `200: got ${ok.response.status}`);
check(ok.json?.ok === true, '200: expected ok=true');
check(ok.json?.data?.status === 'sent', `200: expected status sent, got ${ok.json?.data?.status}`);
check(typeof ok.json?.data?.id === 'string' && ok.json.data.id.startsWith('enq_'), '200: expected enquiry reference');
check(ok.response.headers.get('content-type')?.includes('application/json'), '200: expected JSON content type');

const invalid = await post(`${base}/api/enquiry`, {
  payload: {...basePayload, email: 'not-an-email'},
  headers: client('10.0.0.2'),
});
check(invalid.response.status === 400, `400: got ${invalid.response.status}`);
check(invalid.json?.error?.code === 'VALIDATION_ERROR', `400: got ${invalid.json?.error?.code}`);
check(
  invalid.json?.error?.fields?.some((field) => field.field === 'email'),
  '400: expected email field error',
);

const forbidden = await post(`${base}/api/enquiry`, {
  headers: {...client('10.0.0.3'), Origin: 'https://evil.example'},
});
check(forbidden.response.status === 403, `403: got ${forbidden.response.status}`);
check(forbidden.json?.error?.code === 'ORIGIN_NOT_ALLOWED', `403: got ${forbidden.json?.error?.code}`);

const media = await post(`${base}/api/enquiry`, {
  headers: {...client('10.0.0.4'), 'Content-Type': 'text/plain'},
});
check(media.response.status === 415, `415: got ${media.response.status}`);
check(media.json?.error?.code === 'UNSUPPORTED_MEDIA_TYPE', `415: got ${media.json?.error?.code}`);

const large = await post(`${base}/api/enquiry`, {
  body: JSON.stringify({...basePayload, message: 'x'.repeat(40000)}),
  headers: client('10.0.0.5'),
});
check(large.response.status === 413, `413: got ${large.response.status}`);
check(large.json?.error?.code === 'PAYLOAD_TOO_LARGE', `413: got ${large.json?.error?.code}`);

// The default window allows 10 submissions per client; the 11th must be limited.
const rateLimitMax = Number(process.env.ENQUIRY_RATE_LIMIT_MAX ?? 10);
let limited = null;
for (let index = 0; index < rateLimitMax + 1; index += 1) {
  limited = await post(`${base}/api/enquiry`, {headers: client('10.0.0.6')});
}
check(limited.response.status === 429, `429: got ${limited.response.status}`);
check(limited.json?.error?.code === 'RATE_LIMITED', `429: got ${limited.json?.error?.code}`);
check(Number(limited.response.headers.get('retry-after')) > 0, '429: expected Retry-After');

const options = await fetch(`${base}/api/enquiry`, {method: 'OPTIONS'});
check(options.status === 204, `OPTIONS: got ${options.status}`);

const guarded = await post(`${prodMockBase}/api/enquiry`, {headers: client('10.0.0.8')});
check(guarded.response.status === 503, `503 guard: got ${guarded.response.status}`);
check(guarded.json?.error?.code === 'SERVICE_UNAVAILABLE', `503 guard: got ${guarded.json?.error?.code}`);
check(!guarded.json?.data?.id, '503 guard: must not return a success reference');

const failed = await post(`${failBase}/api/enquiry`, {headers: client('10.0.0.7')});
check(failed.response.status === 502, `502: got ${failed.response.status}`);
check(failed.json?.error?.code === 'MAIL_DELIVERY_FAILED', `502: got ${failed.json?.error?.code}`);
check(typeof failed.json?.error?.reference === 'string', '502: expected fallback reference');

if (failures.length) {
  console.error(`Enquiry checks failed: ${failures.length}`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Enquiry checks passed: 200, 400, 403, 413, 415, 429, 502, 503 production-mock guard, OPTIONS.');
