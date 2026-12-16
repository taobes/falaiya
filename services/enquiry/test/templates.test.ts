import { describe, expect, it } from "vitest";
import { buildHtml, buildNotification, buildSubject, buildText, escapeHtml } from "../src/mail/templates";
import type { EnquiryMailPayload } from "../src/mail/types";

const payload: EnquiryMailPayload = {
  id: "enq_abc123",
  data: {
    name: "Maria Rossi",
    email: "maria.rossi@example.com",
    message: "Need <script>alert(1)</script>\nCIF Genoa, please.",
    consent: true,
    company: "Rossi & Sons",
    country: "Italy",
    product: "sugar-esters",
    request: "quotation",
    application: "chocolate",
    quantity: "2 tonnes",
  },
  meta: {
    receivedAt: "2026-12-16T08:00:00.000Z",
    userAgent: "Mozilla/5.0",
    referer: "https://www.example.com/contact?product=sugar-esters",
    clientIp: "203.0.113.7",
  },
};

describe("notification templates", () => {
  it("uses the D04 brand and public email in every part", () => {
    const subject = buildSubject(payload);
    const text = buildText(payload);
    const html = buildHtml(payload);

    for (const part of [subject, text, html]) {
      expect(part).not.toContain("FALAIYA");
    }
    expect(subject).toContain("[Flaia enquiry enq_abc123]");
    expect(subject).toContain("Sugar Esters");
    expect(subject).toContain("Rossi & Sons");

    for (const part of [text, html]) {
      expect(part).toContain("Hainan Flaia Industry Co., Ltd.");
      expect(part).toContain("sales@flaiafood.com");
      expect(part).toContain("+86 189 6736 3608");
      expect(part).toContain("Haikou, Hainan, China");
    }
  });

  it("includes every submitted field with readable labels", () => {
    const text = buildText(payload);
    expect(text).toContain("Product of interest: Sugar Esters — Sucrose Esters of Fatty Acids");
    expect(text).toContain("Request type: Quotation");
    expect(text).toContain("Application: Chocolate & Confectionery");
    expect(text).toContain("Estimated quantity: 2 tonnes");
    expect(text).toContain("Country / region: Italy");
    expect(text).toContain("Source page: https://www.example.com/contact?product=sugar-esters");
    expect(text).toContain("Privacy consent: Accepted on submission");
  });

  it("escapes HTML and keeps line breaks", () => {
    const html = buildHtml(payload);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("CIF Genoa, please.");
    expect(html).toContain("<br>");
  });

  it("escapes the five HTML-sensitive characters", () => {
    expect(escapeHtml(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });

  it("flattens CRLF and NUL in the subject even if validation is bypassed", () => {
    const hostile: EnquiryMailPayload = {
      ...payload,
      data: {
        ...payload.data,
        company: undefined,
        name: "Maria\r\nBcc: attacker@example.com\u0000",
      },
    };
    const subject = buildSubject(hostile);
    expect(subject).not.toMatch(/[\r\n\0]/);
    expect(subject).toContain("Bcc: attacker@example.com");
  });

  it("sets reply-to to the enquirer so the team can answer directly", () => {
    const message = buildNotification(payload, {
      from: "Flaia Website <no-reply@flaiafood.com>",
      to: "sales@flaiafood.com",
    });
    expect(message.replyTo).toBe("maria.rossi@example.com");
    expect(message.to).toBe("sales@flaiafood.com");
  });

  it("falls back to 'Not specified' for optional fields", () => {
    const minimal: EnquiryMailPayload = {
      id: "enq_min",
      data: { name: "Buyer", email: "buyer@example.com", message: "Please send the product list and prices.", consent: true },
      meta: { receivedAt: "2026-12-16T08:00:00.000Z" },
    };
    const text = buildText(minimal);
    expect(text).toContain("Product of interest: Not specified");
    expect(text).toContain("Application: Not specified");
    expect(buildSubject(minimal)).toContain("General");
  });
});
