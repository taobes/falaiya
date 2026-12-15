'use strict';
(() => {
  const slots = document.querySelectorAll('[data-social-links]');
  if (!slots.length) return;
  const networks = window.FALAIYA_SOCIAL_LINKS || [];
  const marks = {linkedin: 'in', facebook: 'f', youtube: '▶', whatsapp: 'WA', telegram: '➤'};
  const lang = document.documentElement.lang;
  const copy = lang === 'ru'
    ? {contact: 'Связаться с FALAIYA', follow: 'Социальные сети', opens: 'откроется в новой вкладке', pending: 'ссылка на профиль будет добавлена'}
    : lang === 'ar'
      ? {contact: 'تواصل مع FALAIYA', follow: 'شبكات التواصل', opens: 'يفتح في علامة تبويب جديدة', pending: 'سيُضاف رابط الحساب لاحقاً'}
      : {contact: 'Connect with FALAIYA', follow: 'Follow Us', opens: 'opens in a new tab', pending: 'profile link coming soon'};
  slots.forEach(slot => {
    const heading = document.createElement('p');
    heading.className = 'social-heading';
    heading.textContent = slot.dataset.socialLinks === 'contact' ? copy.contact : copy.follow;
    const list = document.createElement('div');
    list.className = 'social-list';
    networks.forEach(network => {
      let href = '';
      try { const url = new URL(String(network.url || '').trim()); if (url.protocol === 'https:') href = url.href; } catch {}
      const item = document.createElement(href ? 'a' : 'span');
      item.className = 'social-link' + (href ? '' : ' is-pending');
      if (href) {
        item.href = href; item.target = '_blank'; item.rel = 'noopener noreferrer';
        item.setAttribute('aria-label', network.name + ' — ' + copy.opens);
        item.title = network.name + ' — ' + copy.opens;
      } else {
        item.title = network.name + ' — ' + copy.pending;
      }
      const icon = document.createElement('span');
      icon.className = 'social-mark social-mark-' + network.key;
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = marks[network.key] || network.name.slice(0, 1);
      const label = document.createElement('span');
      label.textContent = network.name;
      item.append(icon, label); list.append(item);
    });
    slot.replaceChildren(heading, list);
  });
})();
