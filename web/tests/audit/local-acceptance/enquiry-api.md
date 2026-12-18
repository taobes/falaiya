# Enquiry API state matrix

| check | expected | actual | result |
| --- | --- | --- | --- |
| dev success status | 200 | 200 | Pass |
| dev success ok flag | true | true | Pass |
| dev success delivery status | "sent" | "sent" | Pass |
| dev success reference prefix | true | true | Pass |
| honeypot status | 200 | 200 | Pass |
| honeypot accepted (not sent) | "accepted" | "accepted" | Pass |
| honeypot returns reference | true | true | Pass |
| invalid email status | 400 | 400 | Pass |
| invalid email field error | true | true | Pass |
| invalid email code | "VALIDATION_ERROR" | "VALIDATION_ERROR" | Pass |
| missing consent status | 400 | 400 | Pass |
| missing consent field error | true | true | Pass |
| blocked origin status | 403 | 403 | Pass |
| unsupported media status | 415 | 415 | Pass |
| payload too large status | 413 | 413 | Pass |
| rate limited status | 429 | 429 | Pass |
| rate limited code | "RATE_LIMITED" | "RATE_LIMITED" | Pass |
| rate limited retry-after header | true | true | Pass |
| production mock guard status | 503 | 503 | Pass |
| production mock guard code | "SERVICE_UNAVAILABLE" | "SERVICE_UNAVAILABLE" | Pass |
| production mock guard has no reference | undefined | undefined | Pass |
| mail failure status | 502 | 502 | Pass |
| mail failure code | "MAIL_DELIVERY_FAILED" | "MAIL_DELIVERY_FAILED" | Pass |
| mail failure fallback reference | true | true | Pass |
| OPTIONS status | 204 | 204 | Pass |

Failures: 0
