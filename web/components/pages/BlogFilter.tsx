'use client';

import {useEffect} from 'react';
import {useLocale} from 'next-intl';
import type {LocaleCode} from '@/content/pages/types';
import {COUNT_COPY} from '@/lib/ui-copy';

export function BlogFilter() {
  const locale = useLocale() as LocaleCode;

  useEffect(() => {
    const articles = [...document.querySelectorAll<HTMLElement>('[data-blog-article]')];
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-blog-category]')];
    const count = document.querySelector('#blog-count');
    const empty = document.querySelector<HTMLElement>('#blog-empty');
    if (!articles.length || !count || !empty) return;

    const selectCategory = (selected: string) => {
      let visible = 0;
      articles.forEach((article) => {
        const matches = selected === 'all' || article.dataset.category === selected;
        article.hidden = !matches;
        if (matches) visible += 1;
      });
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.blogCategory === selected));
      });
      count.textContent = COUNT_COPY[locale].blog(visible);
      empty.hidden = visible !== 0;
    };

    const handlers = buttons.map((button) => {
      const handler = () => selectCategory(button.dataset.blogCategory ?? 'all');
      button.addEventListener('click', handler);
      return () => button.removeEventListener('click', handler);
    });

    return () => handlers.forEach((remove) => remove());
  }, [locale]);

  return null;
}
