import type { Application, EnquiryRequest, Product, RequestType } from "../contract";
import type { EnquiryMailPayload, MailMessage } from "./types";

export const BRAND = {
  name: "Flaia",
  legalName: "Hainan Flaia Industry Co., Ltd.",
  supportEmail: "sales@flaiafood.com",
  phones: ["+86 189 6736 3608", "+86 156 6933 9678"],
  address: [
    "Room 1804, Guanhai Building",
    "Haijingwan Garden, Binhai New Village",
    "Longhua District, Haikou, Hainan, China",
  ],
} as const;

export const PRODUCT_LABELS: Record<Product, string> = {
  gms: "GMS — Mono- and Diglycerides of Fatty Acids",
  pgms: "PGMS — Propylene Glycol Esters of Fatty Acids",
  gml: "GML — Glycerol Monolaurate",
  pgpr: "PGPR — Polyglycerol Polyricinoleate",
  pge: "PGE — Polyglycerol Esters of Fatty Acids",
  ssl: "SSL — Sodium Stearoyl Lactylate",
  csl: "CSL — Calcium Stearoyl Lactylate",
  datem: "DATEM — Diacetyl Tartaric Acid Esters of Mono- and Diglycerides",
  citrem: "CITREM — Citric Acid Esters of Mono- and Diglycerides",
  lecithin: "Soya Lecithin",
  "sugar-esters": "Sugar Esters — Sucrose Esters of Fatty Acids",
};

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  quotation: "Quotation",
  documents: "Technical documents",
  sample: "Sample",
  guidance: "Application guidance",
};

export const APPLICATION_LABELS: Record<Application, string> = {
  bakery: "Bakery",
  dairy: "Dairy & Ice Cream",
  chocolate: "Chocolate & Confectionery",
  beverages: "Beverages & Creamer",
  fats: "Fats & Oils",
  noodles: "Noodles & Flour Products",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function labelFor(product?: Product): string {
  return product ? PRODUCT_LABELS[product] : "Not specified";
}

/** Defence in depth: the schema rejects CR/LF/NUL, and the subject is flattened again. */
function flattenHeader(value: string): string {
  return value
    .replace(/[\r\n\0]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSubject(payload: EnquiryMailPayload): string {
  const { id, data } = payload;
  const who = flattenHeader(data.company?.trim() || data.name);
  const topic = flattenHeader(data.product ? PRODUCT_LABELS[data.product].split(" — ")[0]! : "General");
  return flattenHeader(`[${BRAND.name} enquiry ${id}] ${topic} — ${who}`);
}

interface SummaryRow {
  label: string;
  value: string;
}

function summaryRows(payload: EnquiryMailPayload): SummaryRow[] {
  const { data, meta, id } = payload;
  return [
    { label: "Reference", value: id },
    { label: "Received (UTC)", value: meta.receivedAt },
    { label: "Name", value: data.name },
    { label: "Email", value: data.email },
    { label: "Company", value: data.company ?? "Not provided" },
    { label: "Country / region", value: data.country ?? "Not provided" },
    { label: "Product of interest", value: labelFor(data.product) },
    { label: "Request type", value: data.request ? REQUEST_TYPE_LABELS[data.request] : "Not specified" },
    { label: "Application", value: data.application ? APPLICATION_LABELS[data.application] : "Not specified" },
    { label: "Estimated quantity", value: data.quantity ?? "Not provided" },
    { label: "Privacy consent", value: "Accepted on submission" },
    { label: "Source page", value: meta.referer ?? "Not provided" },
    { label: "User agent", value: meta.userAgent ?? "Not provided" },
  ];
}

export function buildText(payload: EnquiryMailPayload): string {
  const rows = summaryRows(payload)
    .map((row) => `${row.label}: ${row.value}`)
    .join("\n");
  const footer = [
    `${BRAND.name} — ${BRAND.legalName}`,
    ...BRAND.address,
    BRAND.supportEmail,
    BRAND.phones.join(" / "),
  ].join("\n");
  return [
    `New website enquiry (${payload.id})`,
    "",
    rows,
    "",
    "Message:",
    payload.data.message,
    "",
    "--",
    footer,
  ].join("\n");
}

export function buildHtml(payload: EnquiryMailPayload): string {
  const rows = summaryRows(payload)
    .map(
      (row) =>
        `<tr><th align="left" style="padding:6px 12px 6px 0;color:#555;font-weight:600;white-space:nowrap;vertical-align:top">${escapeHtml(
          row.label,
        )}</th><td style="padding:6px 0;vertical-align:top">${escapeHtml(row.value)}</td></tr>`,
    )
    .join("");
  const message = escapeHtml(payload.data.message).replaceAll("\n", "<br>");
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f5f5f2;font-family:Arial,Helvetica,sans-serif;color:#1f1f1f">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e2dc;border-radius:8px;padding:24px">
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a80">New website enquiry</p>
      <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(payload.id)}</h1>
      <table style="border-collapse:collapse;font-size:14px;line-height:1.5;width:100%">${rows}</table>
      <h2 style="margin:24px 0 8px;font-size:15px">Message</h2>
      <div style="font-size:14px;line-height:1.6;border-left:3px solid #d8d8ce;padding-left:12px">${message}</div>
      <hr style="margin:24px 0;border:none;border-top:1px solid #e2e2dc">
      <p style="margin:0;font-size:12px;line-height:1.6;color:#6b6b63">
        ${escapeHtml(BRAND.name)} — ${escapeHtml(BRAND.legalName)}<br>
        ${BRAND.address.map(escapeHtml).join("<br>")}<br>
        <a href="mailto:${BRAND.supportEmail}" style="color:#1f1f1f">${BRAND.supportEmail}</a><br>
        ${escapeHtml(BRAND.phones.join(" / "))}
      </p>
    </div>
  </body>
</html>`;
}

export function buildNotification(payload: EnquiryMailPayload, config: { from: string; to: string }): MailMessage {
  return {
    to: config.to,
    from: config.from,
    replyTo: payload.data.email,
    subject: buildSubject(payload),
    text: buildText(payload),
    html: buildHtml(payload),
  };
}
