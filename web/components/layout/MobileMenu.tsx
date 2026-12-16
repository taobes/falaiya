'use client';

import Link from 'next/link';
import {useEffect, useState} from 'react';
import {usePathname} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {NAV_KEYS, navHref} from '@/lib/nav';

type Props = {
  locale: string;
};

export function MobileMenu({locale}: Props) {
  const t = useTranslations();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const breakpoint = t.raw('navBreakpoint') as number;
  const current = pathname.replace(/^\/(en|ru|ar)(?=\/|$)/, '') || '/';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [breakpoint]);

  return (
    <>
      <button
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen((value) => !value)}
      >
        {t('menu')}
        <span>☰</span>
      </button>
      <nav id="main-nav" className={open ? 'open' : undefined} aria-label={t('navAria')}>
        {NAV_KEYS.map((key) => {
          const href = navHref(locale, key);
          const active =
            key === 'home' ? current === '/' : current === `/${key}` || current.startsWith(`/${key}/`);
          return (
            <Link key={key} href={href} aria-current={active ? 'page' : undefined}>
              {t(`nav.${key}`)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
