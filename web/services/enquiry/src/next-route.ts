import { loadConfigFromEnv } from "./config";
import { createEnquiryHandler } from "./handler";
import { consoleLogger } from "./logger";

/**
 * Next.js App Router adapter. Re-export `POST`/`OPTIONS` from
 * `app/api/enquiry/route.ts` and declare the segment config there (Next.js only
 * reads `runtime`/`dynamic` from the route file itself):
 *
 *   export const runtime = "nodejs";
 *   export const dynamic = "force-dynamic";
 *   export { POST, OPTIONS } from "../../../../services/enquiry/src/next-route";
 *
 * The core handler stays framework-agnostic and Fetch API only.
 */
const handler = createEnquiryHandler({ config: loadConfigFromEnv(process.env), logger: consoleLogger });

export function POST(request: Request): Promise<Response> {
  return handler(request);
}

export function OPTIONS(): Response {
  return new Response(null, {
    status: 204,
    headers: { Allow: "POST, OPTIONS", "Cache-Control": "no-store" },
  });
}
