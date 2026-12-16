import { describe, expect, it } from "vitest";
import { parseEnquiry } from "../src/schema";
import { enquiryBody } from "./helpers";

describe("enquirySchema", () => {
  it("accepts a complete payload and normalises email + empty optional fields", () => {
    const result = parseEnquiry(enquiryBody({ company: "", country: "", quantity: "" }));
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.email).toBe("maria.rossi@example.com");
    expect(result.data.company).toBeUndefined();
    expect(result.data.country).toBeUndefined();
    expect(result.data.quantity).toBeUndefined();
    expect(result.data.product).toBe("gms");
  });

  it("accepts a minimal payload", () => {
    const result = parseEnquiry({
      name: "  Maria  ",
      email: "maria@example.com",
      message: "Need a technical data sheet for SSL.",
      consent: true,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("Maria");
  });

  it("requires name, email, message and consent", () => {
    const result = parseEnquiry({});
    expect(result.success).toBe(false);
    if (result.success) return;
    const fields = Object.fromEntries(result.fields.map((field) => [field.field, field.code]));
    expect(fields).toMatchObject({
      name: "required",
      email: "required",
      message: "required",
      consent: "must_accept",
    });  });

  it("rejects an invalid email", () => {
    const result = parseEnquiry(enquiryBody({ email: "not-an-email" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fields).toEqual([
      { field: "email", code: "invalid", message: "Please enter a valid email address." },
    ]);
  });

  it("flags missing consent explicitly", () => {
    const result = parseEnquiry(enquiryBody({ consent: false }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fields[0]).toMatchObject({ field: "consent", code: "must_accept" });
  });

  it("enforces maximum lengths", () => {
    const result = parseEnquiry(enquiryBody({ name: "x".repeat(121), message: "y".repeat(5001) }));
    expect(result.success).toBe(false);
    if (result.success) return;
    const codes = result.fields.map((field) => `${field.field}:${field.code}`);
    expect(codes).toContain("name:too_long");
    expect(codes).toContain("message:too_long");
  });

  it("rejects values outside the contract enums", () => {
    const result = parseEnquiry(enquiryBody({ product: "msg", application: "space-travel" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fields.map((field) => field.field)).toEqual(["product", "application"]);
    expect(result.fields.every((field) => field.code === "unsupported_value")).toBe(true);
  });

  it("rejects unknown top-level keys", () => {
    const result = parseEnquiry(enquiryBody({ budget: "1000" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fields[0]).toMatchObject({ field: "_root", code: "invalid" });
  });

  it("rejects a short message", () => {
    const result = parseEnquiry(enquiryBody({ message: "Hi" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fields[0]).toMatchObject({ field: "message", code: "too_short" });
  });

  it("rejects CRLF and NUL in single-line fields", () => {
    const result = parseEnquiry(
      enquiryBody({
        name: "Maria\r\nBcc: attacker@example.com",
        company: "Rossi\u0000Foods",
        country: "Italy\nBcc: attacker@example.com",
        quantity: "1 tonne\r\nBcc: attacker@example.com",
      }),
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    const fields = result.fields.map((field) => field.field);
    expect(fields).toEqual(expect.arrayContaining(["name", "company", "country", "quantity"]));
    expect(result.fields.every((field) => field.code === "invalid")).toBe(true);
  });

  it("still accepts multi-line messages", () => {
    const result = parseEnquiry(enquiryBody({ message: "Line one.\nLine two.\r\nLine three." }));
    expect(result.success).toBe(true);
  });
});
