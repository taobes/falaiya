import type {PageContent} from '@/content/pages/types';
import {ContactForm} from '@/components/pages/ContactForm';
import {ContactSocialLinks} from '@/components/pages/ContactSocialLinks';
import {PageTemplate} from './PageTemplate';

export function ContactTemplate({locale, page}: {locale: string; page: PageContent}) {
  return (
    <PageTemplate
      locale={locale}
      page={page}
      after={
        <>
          <ContactSocialLinks />
          <ContactForm />
        </>
      }
    />
  );
}
