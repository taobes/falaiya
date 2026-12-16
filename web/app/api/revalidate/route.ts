import {createHash, timingSafeEqual} from 'node:crypto';
import {revalidateTag} from 'next/cache';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type SanityWebhookBody = {
  _type?: string;
  language?: string;
  translationKey?: string;
  categoryKey?: string;
  postKey?: string;
  familyKey?: string;
  slug?: {current?: string};
};

function sameSecret(expected: string, provided: string) {
  const a = createHash('sha256').update(expected).digest();
  const b = createHash('sha256').update(provided).digest();
  return timingSafeEqual(a, b);
}

function tagsFor(document: SanityWebhookBody) {
  const language = document.language || 'en';
  const common = ['sitemap'];

  switch (document._type) {
    case 'page':
      return [...common, `page:${language}:${document.translationKey ?? ''}`, `page:${language}`];
    case 'productCategory':
      return [...common, `productCategory:${language}:${document.categoryKey ?? ''}`, `productCategory:${language}`];
    case 'blogPost':
      return [...common, `blogPost:${language}:${document.postKey ?? ''}`, `blogPost:${language}`];
    case 'blogCategory':
      return [...common, `blogCategory:${language}`, `blogPost:${language}`];
    case 'siteSettings':
      return [...common, 'siteSettings'];
    case 'productFamily':
      return [...common, 'productFamily', 'product', `productFamily:${document.familyKey ?? ''}`];
    case 'product':
      return [...common, 'product', `product:${language}:${document.slug?.current ?? ''}`];
    default:
      return [...common, 'sanity'];
  }
}

export async function POST(request: Request) {
  const expected = process.env.SANITY_WEBHOOK_SECRET;
  if (!expected) {
    return Response.json({ok: false, error: 'Webhook secret is not configured.'}, {status: 503});
  }

  const url = new URL(request.url);
  const provided =
    request.headers.get('x-sanity-webhook-secret') || url.searchParams.get('secret') || '';

  if (!provided || !sameSecret(expected, provided)) {
    return Response.json({ok: false, error: 'Invalid webhook secret.'}, {status: 401});
  }

  let document: SanityWebhookBody;
  try {
    document = (await request.json()) as SanityWebhookBody;
  } catch {
    return Response.json({ok: false, error: 'Invalid JSON body.'}, {status: 400});
  }

  const tags = [...new Set(tagsFor(document))];
  for (const tag of tags) revalidateTag(tag, 'max');

  return Response.json({ok: true, revalidated: tags});
}
