'use client';

import Link from 'next/link';
import {useTranslations} from 'next-intl';
import {LanguageSwitch} from './LanguageSwitch';
import {MobileMenu} from './MobileMenu';
import {localeHref} from '@/lib/nav';

type Props = {
  locale: string;
};

export function Header({locale}: Props) {
  const t = useTranslations();
  const email = t('contact.email');

  return (
    <>
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <div className="utility">
        <div className="wrap">
          <span>{t('utility')}</span>
          <a href={`mailto:${email}`}>{t('emailLabel')}</a>
        </div>
      </div>
      <header>
        <div className="wrap header-row">
          <Link className="brand" href={localeHref(locale)} aria-label={t('brandAria')}>
            <img src="/assets/falaiya-logo.webp" alt={t('brand')} width="180" height="60" />
          </Link>
          <MobileMenu locale={locale} />
          <Link className="header-quote" href={localeHref(locale, '/contact')}>
            {t('quote')}
          </Link>
          <LanguageSwitch locale={locale} />
        </div>
      </header>
    </>
  );
}
