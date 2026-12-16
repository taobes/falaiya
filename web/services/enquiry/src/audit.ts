import type { EnquiryInput } from "./schema";

/** SHA-256 hex digest; Web Crypto keeps this runnable in Node and Edge. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface HoneypotAuditFields {
  time: string;
  reference: string;
  ipHash: string | null;
  userAgentHash: string | null;
  /** Character counts only; never the submitted values. */
  fieldLengths: Record<string, number>;
}

export interface HoneypotAuditInput {
  receivedAt: string;
  reference: string;
  clientKey: string;
  userAgent?: string;
  data: EnquiryInput;
}

const MEASURED_FIELDS = ["name", "email", "company", "country", "quantity", "message", "website"] as const;

/**
 * Builds the de-identified honeypot audit record. Values are replaced by
 * hashes or lengths so a false positive can be investigated without storing
 * the enquirer's name, email or message.
 */
export async function buildHoneypotAudit(input: HoneypotAuditInput): Promise<HoneypotAuditFields> {
  const fieldLengths: Record<string, number> = {};
  for (const field of MEASURED_FIELDS) {
    const value = input.data[field];
    fieldLengths[field] = typeof value === "string" ? value.length : 0;
  }

  return {
    time: input.receivedAt,
    reference: input.reference,
    ipHash: input.clientKey === "unknown" ? null : await sha256Hex(input.clientKey),
    userAgentHash: input.userAgent ? await sha256Hex(input.userAgent) : null,
    fieldLengths,
  };
}
