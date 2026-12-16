import {POST as enquiryHandler, OPTIONS} from '../../../services/enquiry/src/next-route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export {OPTIONS};

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production' && process.env.ENQUIRY_MAIL_PROVIDER === 'mock') {
    return Response.json(
      {
        ok: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Enquiry delivery is not configured for this environment.',
        },
      },
      {status: 503, headers: {'Cache-Control': 'no-store'}},
    );
  }

  return enquiryHandler(request);
}
