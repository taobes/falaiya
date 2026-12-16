'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {routing} from '@/i18n/routing';
import {switchLocaleHref} from '@/lib/nav';

type Props = {
  locale: string;
};

export function LanguageSwitch({locale}: Props) {
  const t = useTranslations();
  const pathname = usePathname();
  const labels = t.raw('language.labels') as Record<string, {text: string; aria: string | null}>;

  return (
    <div className="language language-switch">
      <details>
        <summary aria-label={t('language.summaryAria')}>{t('language.summary')}</summary>
        <div className="language-options">
          {routing.locales
            .filter((item) => item !== locale)
            .map((item) => {
              const target = switchLocaleHref(pathname, item);
              const label = labels[item]?.text ?? item.toUpperCase();
              const aria = labels[item]?.aria ?? undefined;
              return (
                <Link key={item} href={target} lang={item} aria-label={aria}>
                  {label}
                </Link>
              );
            })}
        </div>
      </details>
    </div>
  );
}
