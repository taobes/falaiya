import { z } from "zod";
import {
  APPLICATIONS,
  PRODUCTS,
  REQUEST_TYPES,
  type EnquiryFieldError,
  type EnquiryFieldErrorCode,
} from "./contract";

const OPTIONAL_TEXT_FIELDS = ["company", "country", "quantity"] as const;
const OPTIONAL_ENUM_FIELDS = ["product", "request", "application"] as const;

/**
 * HTML forms submit empty strings for untouched optional inputs/selects.
 * Treat "" and null as "not provided" so the schema stays strict for real values.
 */
export function normalizeEnquiryInput(input: unknown): unknown {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return input;
  const record = { ...(input as Record<string, unknown>) };
  for (const key of [...OPTIONAL_TEXT_FIELDS, ...OPTIONAL_ENUM_FIELDS]) {
    const value = record[key];
    if (value === "" || value === null) delete record[key];
  }
  if (typeof record.email === "string") record.email = record.email.trim().toLowerCase();
  return record;
}

const LINE_BREAKS = /[\r\n\0]/;

/** Single-line fields must never carry CR, LF or NUL: they feed mail headers. */
function isSingleLine(value: string | undefined): boolean {
  return value === undefined || !LINE_BREAKS.test(value);
}

function singleLineMessage(label: string): string {
  return `${label} must not contain line breaks or control characters.`;
}

export const enquirySchema = z
  .object({
    name: z
      .string({ error: "Please enter your name." })
      .trim()
      .min(1, "Please enter your name.")
      .max(120, "Name must be 120 characters or fewer.")
      .refine(isSingleLine, { message: singleLineMessage("Name") }),
    email: z
      .email({ error: "Please enter a valid email address." })
      .max(180, "Email must be 180 characters or fewer.")
      .refine(isSingleLine, { message: singleLineMessage("Email") }),
    message: z
      .string({ error: "Please tell us about your requirements." })
      .trim()
      .min(10, "Please provide at least 10 characters.")
      .max(5000, "Message must be 5000 characters or fewer."),
    consent: z.literal(true, { error: "Please accept the privacy notice to continue." }),
    company: z
      .string()
      .trim()
      .max(180, "Company must be 180 characters or fewer.")
      .refine(isSingleLine, { message: singleLineMessage("Company") })
      .optional(),
    country: z
      .string()
      .trim()
      .max(100, "Country must be 100 characters or fewer.")
      .refine(isSingleLine, { message: singleLineMessage("Country") })
      .optional(),
    product: z.enum(PRODUCTS, { error: "Unknown product." }).optional(),
    request: z.enum(REQUEST_TYPES, { error: "Unknown request type." }).optional(),
    application: z.enum(APPLICATIONS, { error: "Unknown application." }).optional(),
    quantity: z
      .string()
      .trim()
      .max(100, "Quantity must be 100 characters or fewer.")
      .refine(isSingleLine, { message: singleLineMessage("Quantity") })
      .optional(),
    website: z.string().max(200).refine(isSingleLine, { message: singleLineMessage("Website") }).optional(),
  })
  .strict();

export type EnquiryInput = z.infer<typeof enquirySchema>;

const CODE_BY_ISSUE: Record<string, EnquiryFieldErrorCode> = {
  invalid_type: "required",
  invalid_format: "invalid",
  too_small: "too_short",
  too_big: "too_long",
  invalid_value: "unsupported_value",
  unrecognized_keys: "invalid",
};

export function toFieldErrors(error: z.ZodError): EnquiryFieldError[] {
  return error.issues.map((issue) => {
    const field = issue.path.length > 0 ? issue.path.join(".") : "_root";
    let code: EnquiryFieldErrorCode;
    if (issue.code === "invalid_type") code = "required";
    else if (field === "consent") code = "must_accept";
    else code = CODE_BY_ISSUE[issue.code] ?? "invalid";
    return { field, code, message: issue.message } satisfies EnquiryFieldError;
  });
}

export type ParseEnquiryResult =
  | { success: true; data: EnquiryInput }
  | { success: false; fields: EnquiryFieldError[] };

export function parseEnquiry(input: unknown): ParseEnquiryResult {
  const result = enquirySchema.safeParse(normalizeEnquiryInput(input));
  if (!result.success) return { success: false, fields: toFieldErrors(result.error) };
  return { success: true, data: result.data };
}

/** Narrow helper used by the handler before any mail is sent. */
export function isSpamSubmission(data: EnquiryInput): boolean {
  return typeof data.website === "string" && data.website.trim().length > 0;
}
