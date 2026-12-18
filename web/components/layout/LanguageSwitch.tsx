'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {useEffect, useRef, useState, type KeyboardEvent} from 'react';
import {routing} from '@/i18n/routing';
import {switchLocaleHref} from '@/lib/nav';

type Props = {
  locale: string;
};

type Label = {name: string; short: string};

function GlobeIcon() {
  return (
    <svg className="language-globe" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="10" cy="10" rx="3.6" ry="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M1.75 10h16.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CaretIcon() {
  return (
    <svg className="language-caret" viewBox="0 0 10 6" aria-hidden="true" focusable="false">
      <path
        d="M1 1.25 5 5l4-3.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="language-current-mark" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M3 8.5 6.5 12 13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LanguageSwitch({locale}: Props) {
  const t = useTranslations();
  const pathname = usePathname();
  const labels = t.raw('language.labels') as Record<string, Label>;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const fallback = {name: locale.toUpperCase(), short: locale.toUpperCase()};
  const current = labels[locale] ?? fallback;

  // Close the menu after navigating to another locale.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  // Move focus into the menu so keyboard users land on the selected language.
  useEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const target = menu?.querySelector<HTMLAnchorElement>('[aria-current="true"]') ?? menu?.querySelector('a');
    target?.focus();
  }, [open]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div
      className="language language-switch"
      ref={rootRef}
      data-open={open}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        className="language-trigger"
        aria-expanded={open}
        aria-controls="language-menu"
        aria-label={t('language.aria')}
        onClick={() => setOpen((value) => !value)}
      >
        <GlobeIcon />
        <span className="language-label">{current.name}</span>
        <span className="language-code">{current.short}</span>
        <CaretIcon />
      </button>
      {open ? (
        <ul id="language-menu" className="language-options" aria-label={t('language.menuAria')} ref={menuRef}>
          {routing.locales.map((item) => {
            const label = labels[item] ?? {name: item.toUpperCase(), short: item.toUpperCase()};
            const isCurrent = item === locale;
            return (
              <li key={item}>
                <Link
                  href={switchLocaleHref(pathname, item)}
                  lang={item}
                  hrefLang={item}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span>{label.name}</span>
                  {isCurrent ? <CheckIcon /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
