'use client';

import {useEffect} from 'react';
import {useTranslations} from 'next-intl';

const MARKS: Record<string, string> = {
  linkedin: 'in',
  facebook: 'f',
  youtube: '▶',
  whatsapp: 'WA',
  telegram: '➤',
};

const NETWORKS = [
  {name: 'LinkedIn', key: 'linkedin'},
  {name: 'Facebook', key: 'facebook'},
  {name: 'YouTube', key: 'youtube'},
  {name: 'WhatsApp', key: 'whatsapp'},
  {name: 'Telegram', key: 'telegram'},
];

export function ContactSocialLinks() {
  const t = useTranslations();

  useEffect(() => {
    const heading = t('social.contact');
    const pending = t('social.pending');

    document.querySelectorAll<HTMLElement>('[data-social-links="contact"]').forEach((slot) => {
      if (slot.querySelector('.social-list')) return;

      const title = document.createElement('p');
      title.className = 'social-heading';
      title.textContent = heading;

      const list = document.createElement('div');
      list.className = 'social-list';
      NETWORKS.forEach((network) => {
        const item = document.createElement('span');
        item.className = 'social-link is-pending';
        item.title = `${network.name} — ${pending}`;

        const mark = document.createElement('span');
        mark.className = `social-mark social-mark-${network.key}`;
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = MARKS[network.key] ?? network.name.slice(0, 1);

        const label = document.createElement('span');
        label.textContent = network.name;

        item.append(mark, label);
        list.append(item);
      });
      slot.replaceChildren(title, list);
    });
  }, [t]);

  return null;
}
