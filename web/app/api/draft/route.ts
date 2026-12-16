import {draftMode} from 'next/headers';
import {redirect} from 'next/navigation';
import {validatePreviewUrl} from '@sanity/preview-url-secret';
import {isSanityConfigured, previewClient} from '@/lib/sanity/client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function safeRedirect(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const manualSecret = process.env.SANITY_PREVIEW_SECRET;
  const suppliedSecret = url.searchParams.get('secret');
  let redirectTo = safeRedirect(url.searchParams.get('redirect'));

  if (manualSecret && suppliedSecret === manualSecret) {
    // Manual preview link with the shared preview secret.
  } else if (isSanityConfigured && process.env.SANITY_READ_TOKEN) {
    const result = await validatePreviewUrl(previewClient, request.url);
    if (!result.isValid) {
      return new Response('Invalid preview secret', {status: 401});
    }
    redirectTo = safeRedirect(result.redirectTo ?? redirectTo);
  } else {
    return new Response('Preview is not configured', {status: 503});
  }

  const draft = await draftMode();
  draft.enable();
  redirect(redirectTo);
}
