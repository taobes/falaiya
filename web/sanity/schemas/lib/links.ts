import {defineField} from 'sanity';

/**
 * Internal links on this site are clean paths (`/products/gms`, `/ru/blog`),
 * so `type: 'url'` rejects the reference copy. This field accepts the four
 * shapes the site actually renders and keeps a real validation message, so
 * editors cannot save a broken link.
 */
export function isSiteLink(value: string): boolean {
  return (
    /^\/(?!\/)/.test(value) || // clean internal path
    /^#/.test(value) || // in-page anchor
    /^https?:\/\/[^\s]+$/i.test(value) || // external
    /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value) ||
    /^tel:\+?[0-9 ()-]{6,}$/i.test(value)
  );
}

const MESSAGE = 'Use a site path (/products/gms), an anchor (#documents), https://, mailto: or tel: link.';

export function hrefField(options: {name?: string; title?: string; required?: boolean; description?: string} = {}) {
  const {name = 'href', title = 'Link', required = false, description} = options;
  return defineField({
    name,
    title,
    type: 'string',
    description: description ?? 'Site path (/products/gms), anchor (#documents), https://, mailto: or tel:.',
    validation: (rule) =>
      rule.custom((value) => {
        if (!value) return required ? 'Required' : true;
        return isSiteLink(String(value)) ? true : MESSAGE;
      }),
  });
}
