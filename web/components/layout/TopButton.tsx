'use client';

import {useEffect, useRef} from 'react';
import {useTranslations} from 'next-intl';

export function TopButton() {
  const t = useTranslations();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    const update = () => button.classList.toggle('shown', window.scrollY > 500);
    window.addEventListener('scroll', update, {passive: true});
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <button
      ref={ref}
      className="top-button"
      aria-label={t('top')}
      onClick={() => {
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }}
    >
      ↑
    </button>
  );
}
