/**
 * Public wire contract for POST /api/enquiry.
 * Version: 1.0 — change CONTRACT_VERSION together with CONTRACT.md.
 */

export const CONTRACT_VERSION = "1.0" as const;

export const PRODUCTS = [
  "gms",
  "pgms",
  "gml",
  "pgpr",
  "pge",
  "ssl",
  "csl",
  "datem",
  "citrem",
  "lecithin",
  "sugar-esters",
] as const;
export type Product = (typeof PRODUCTS)[number];

export const REQUEST_TYPES = ["quotation", "documents", "sample", "guidance"] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const APPLICATIONS = [
  "bakery",
  "dairy",
  "chocolate",
  "beverages",
  "fats",
  "noodles",
] as const;
export type Application = (typeof APPLICATIONS)[number];

/** Accepted JSON body (top-level keys are strict: unknown keys are rejected). */
export interface EnquiryRequest {
  name: string;
  email: string;
  message: string;
  consent: true;
  company?: string;
  country?: string;
  product?: Product;
  request?: RequestType;
  application?: Application;
  quantity?: string;
  /** Honeypot: humans leave this empty; bots tend to fill it in. */
  website?: string;
}

export const ENQUIRY_ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_JSON: "INVALID_JSON",
  UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
  ORIGIN_NOT_ALLOWED: "ORIGIN_NOT_ALLOWED",
  RATE_LIMITED: "RATE_LIMITED",
  MAIL_DELIVERY_FAILED: "MAIL_DELIVERY_FAILED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type EnquiryErrorCode = (typeof ENQUIRY_ERROR_CODES)[keyof typeof ENQUIRY_ERROR_CODES];

export type EnquiryFieldErrorCode =
  | "required"
  | "invalid"
  | "too_short"
  | "too_long"
  | "unsupported_value"
  | "must_accept";

export interface EnquiryFieldError {
  field: string;
  code: EnquiryFieldErrorCode;
  message: string;
}

export interface EnquirySuccessResponse {
  ok: true;
  data: {
    /** Server-generated reference, also printed in the notification email. */
    id: string;
    status: "sent" | "accepted";
    receivedAt: string;
  };
}

export interface EnquiryErrorResponse {
  ok: false;
  error: {
    code: EnquiryErrorCode;
    message: string;
    /** Correlates the response with server logs. */
    requestId: string;
    retryAfterSeconds?: number;
    /** Enquiry reference to quote when writing to support (mail failures). */
    reference?: string;
    fields?: EnquiryFieldError[];
  };
}

export type EnquiryResponse = EnquirySuccessResponse | EnquiryErrorResponse;

export const ENQUIRY_ROUTE = "/api/enquiry" as const;
