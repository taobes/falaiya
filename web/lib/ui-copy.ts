import type {LocaleCode} from '@/content/pages/types';

type CountCopy = {
  product: (count: number) => string;
  blog: (count: number) => string;
};

export const COUNT_COPY: Record<LocaleCode, CountCopy> = {
  en: {
    product: (count) => `${count} product ${count === 1 ? 'family' : 'families'}`,
    blog: (count) => `${count} ${count === 1 ? 'article' : 'articles'}`,
  },
  ru: {
    product: (count) => {
      const noun =
        count % 10 === 1 && count % 100 !== 11
          ? 'группа продуктов'
          : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14)
            ? 'группы продуктов'
            : 'групп продуктов';
      return `${count} ${noun}`;
    },
    blog: (count) => {
      const noun = count === 1 ? 'статья' : count >= 2 && count <= 4 ? 'статьи' : 'статей';
      return `${count} ${noun}`;
    },
  },
  ar: {
    product: (count) => `${count} مجموعات منتجات`,
    blog: (count) => `${count} مقالات`,
  },
};
