export {
  APPLICATIONS,
  CONTRACT_VERSION,
  ENQUIRY_ERROR_CODES,
  ENQUIRY_ROUTE,
  PRODUCTS,
  REQUEST_TYPES,
} from "./contract";
export type {
  Application,
  EnquiryErrorCode,
  EnquiryErrorResponse,
  EnquiryFieldError,
  EnquiryFieldErrorCode,
  EnquiryRequest,
  EnquiryResponse,
  EnquirySuccessResponse,
  Product,
  RequestType,
} from "./contract";

export { loadConfigFromEnv, type EnquiryConfig, type EnvSource } from "./config";
export { createEnquiryHandler, createEnquiryId, type EnquiryHandler, type EnquiryHandlerOptions } from "./handler";
export { consoleLogger, type Logger } from "./logger";
export {
  clientKeyFromRequest,
  MemoryRateLimitStore,
  RateLimiter,
  type RateLimitOptions,
  type RateLimitResult,
  type RateLimitStore,
} from "./rate-limit";
export { enquirySchema, isSpamSubmission, normalizeEnquiryInput, parseEnquiry, toFieldErrors, type EnquiryInput } from "./schema";
export {
  buildHtml,
  buildNotification,
  buildSubject,
  buildText,
  ConsoleLeadSink,
  createMailer,
  MailDeliveryError,
  MockMailer,
  ResendMailer,
  UnconfiguredMailer,
} from "./mail/index";
export type { EnquiryMailPayload, EnquiryMeta, LeadRecord, LeadSink, Mailer, MailMessage } from "./mail/types";
