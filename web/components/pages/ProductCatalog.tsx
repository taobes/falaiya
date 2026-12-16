'use client';

import {useEffect} from 'react';
import {useLocale} from 'next-intl';
import type {LocaleCode} from '@/content/pages/types';
import {COUNT_COPY} from '@/lib/ui-copy';

export function ProductCatalog() {
  const locale = useLocale() as LocaleCode;

  useEffect(() => {
    const search = document.querySelector<HTMLInputElement>('#product-search');
    const appFilter = document.querySelector<HTMLSelectElement>('#application-filter');
    const cards = [...document.querySelectorAll<HTMLElement>('[data-product]')];
    const count = document.querySelector('#result-count');
    const empty = document.querySelector<HTMLElement>('#empty-results');
    if (!search || !appFilter || !count || !empty) return;

    const applyFilters = () => {
      const text = search.value.toLowerCase().trim();
      const app = appFilter.value;
      let visible = 0;
      cards.forEach((card) => {
        const matches =
          (card.dataset.search ?? '').includes(text) &&
          (!app || (card.dataset.apps ?? '').split(' ').includes(app));
        card.hidden = !matches;
        if (matches) visible += 1;
      });
      count.textContent = COUNT_COPY[locale].product(visible);
      empty.hidden = visible !== 0;
    };

    const reset = () => {
      search.value = '';
      appFilter.value = '';
      applyFilters();
      search.focus();
    };

    search.addEventListener('input', applyFilters);
    appFilter.addEventListener('change', applyFilters);
    const resetButtons = [...document.querySelectorAll<HTMLElement>('.reset-filter')];
    resetButtons.forEach((button) => button.addEventListener('click', reset));

    return () => {
      search.removeEventListener('input', applyFilters);
      appFilter.removeEventListener('change', applyFilters);
      resetButtons.forEach((button) => button.removeEventListener('click', reset));
    };
  }, [locale]);

  return null;
}
