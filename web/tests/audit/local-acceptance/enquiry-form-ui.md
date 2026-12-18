# Enquiry form UI states

Base: http://localhost:3102 (dev server, ENQUIRY_MAIL_PROVIDER=mock)

| check | result | detail |
| --- | --- | --- |
| hydration enables submit button | Pass |  |
| empty required fields blocked by native validation | Pass |  |
| consent is required before submit | Pass |  |
| 400 validation UI | Pass | role=alert, aria-invalid=true, field message shown |
| submitting disables button | Pass | label="Sending…" |
| success shows reference | Pass | role=status |
| form resets after success | Pass |  |
| button re-enabled after success | Pass |  |
| 429 shows countdown and disables submit | Pass |  |
| 429 countdown re-enables submit | Pass |  |
| 502 shows fallback reference and keeps input | Pass |  |
| 503 shows unavailable message | Pass |  |
| dev mock success returns enq_ reference | Pass |  |
| honeypot submission answered with success shape | Pass |  |
| AR contact form renders RTL with same fields | Pass |  |

Failures: 0
Console errors: 4
- console: Failed to load resource: the server responded with a status of 400 (Bad Request)
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- console: Failed to load resource: the server responded with a status of 502 (Bad Gateway)
- console: Failed to load resource: the server responded with a status of 503 (Service Unavailable)
