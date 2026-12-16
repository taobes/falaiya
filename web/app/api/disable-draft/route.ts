import {draftMode} from 'next/headers';
import {redirect} from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const draft = await draftMode();
  draft.disable();
  const redirectTo = new URL(request.url).searchParams.get('redirect');
  redirect(redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/');
}
