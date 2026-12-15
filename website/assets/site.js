'use strict';
/* Shared site script for all locales. Locale-specific copy lives in COPY below. */
(() => {
  const lang = document.documentElement.lang === 'ru' ? 'ru' : document.documentElement.lang === 'ar' ? 'ar' : 'en';

  const COPY = {
    en: {
      navBreakpoint: 1001,
      notSpecified: 'Not specified',
      titleSuffix: ' enquiry',
      subjectSuffix: ' enquiry',
      labels: {
        name: 'Name', email: 'Email', company: 'Company', country: 'Country / region',
        product: 'Product', application: 'Application', quantity: 'Quantity',
        request: 'Request', message: 'Message', page: 'Prepared from'
      },
      statusDraft: 'Draft prepared locally. No enquiry has been sent.',
      statusDownload: 'Enquiry text prepared for download. No enquiry has been sent.',
      productCount: n => n + ' product ' + (n === 1 ? 'family' : 'families'),
      blogCount: n => n + ' ' + (n === 1 ? 'article' : 'articles')
    },
    ru: {
      navBreakpoint: 1181,
      notSpecified: 'Не указано',
      titleSuffix: ' — запрос',
      subjectSuffix: ' — запрос',
      labels: {
        name: 'Имя', email: 'Эл. почта', company: 'Компания', country: 'Страна / регион',
        product: 'Продукт', application: 'Применение', quantity: 'Количество',
        request: 'Тип запроса', message: 'Сообщение', page: 'Страница'
      },
      statusDraft: 'Черновик подготовлен на устройстве. Запрос не отправлен.',
      statusDownload: 'Текст запроса подготовлен для скачивания. Запрос не отправлен.',
      productCount: n => n + ' ' + (
        n % 10 === 1 && n % 100 !== 11 ? 'группа продуктов'
          : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'группы продуктов'
            : 'групп продуктов'),
      blogCount: n => n + ' ' + (n === 1 ? 'статья' : n >= 2 && n <= 4 ? 'статьи' : 'статей')
    },
    ar: {
      navBreakpoint: 1181,
      notSpecified: 'غير محدد',
      titleSuffix: ' — استفسار',
      subjectSuffix: ' — استفسار',
      labels: {
        name: 'الاسم', email: 'البريد الإلكتروني', company: 'الشركة', country: 'البلد أو المنطقة',
        product: 'المنتج', application: 'التطبيق', quantity: 'الكمية',
        request: 'نوع الطلب', message: 'الرسالة', page: 'الصفحة'
      },
      statusDraft: 'أُعدت المسودة محلياً. لم يُرسل أي استفسار.',
      statusDownload: 'أُعد نص الاستفسار للتنزيل. لم يُرسل أي استفسار.',
      productCount: n => n + ' مجموعات منتجات',
      blogCount: n => n + ' مقالات'
    }
  };

  const t = COPY[lang];

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#main-nav');
  if (menuButton && menu) {
    menuButton.addEventListener('click', () => {
      const opened = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!opened));
      menu.classList.toggle('open', !opened);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        menu.classList.remove('open');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.focus();
      }
    });
    matchMedia('(min-width:' + t.navBreakpoint + 'px)').addEventListener('change', e => {
      if (e.matches) {
        menu.classList.remove('open');
        menuButton.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const topButton = document.querySelector('.top-button');
  if (topButton) {
    const update = () => topButton.classList.toggle('shown', scrollY > 500);
    addEventListener('scroll', update, { passive: true });
    update();
    topButton.addEventListener('click', () => window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    }));
  }

  const search = document.querySelector('#product-search');
  const appFilter = document.querySelector('#application-filter');
  const cards = [...document.querySelectorAll('[data-product]')];
  function applyFilters() {
    if (!search || !appFilter) return;
    const text = search.value.toLowerCase().trim(), app = appFilter.value;
    let count = 0;
    cards.forEach(card => {
      const shown = card.dataset.search.includes(text) && (!app || card.dataset.apps.split(' ').includes(app));
      card.hidden = !shown;
      if (shown) count++;
    });
    document.querySelector('#result-count').textContent = t.productCount(count);
    document.querySelector('#empty-results').hidden = count !== 0;
  }
  if (search && appFilter) {
    search.addEventListener('input', applyFilters);
    appFilter.addEventListener('change', applyFilters);
    document.querySelectorAll('.reset-filter').forEach(b => b.addEventListener('click', () => {
      search.value = '';
      appFilter.value = '';
      applyFilters();
      search.focus();
    }));
  }

  const form = document.querySelector('#enquiry-form');
  let enquiryText = '';
  if (form) {
    form.querySelector('button[type="submit"]').disabled = false;
    const params = new URLSearchParams(location.search);
    ['product', 'request', 'application'].forEach(name => {
      const input = form.elements.namedItem(name);
      const value = params.get(name);
      if (input && value && [...input.options].some(o => o.value === value)) input.value = value;
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const field = name => String(data.get(name) || '').trim();
      const selected = name => {
        const el = form.elements.namedItem(name);
        return el.value ? el.selectedOptions[0].textContent : t.notSpecified;
      };
      const request = field('request');
      const heading = 'FALAIYA — ' + request + t.titleSuffix;
      enquiryText = [
        heading, '',
        t.labels.name + ': ' + field('name'),
        t.labels.email + ': ' + field('email'),
        t.labels.company + ': ' + (field('company') || t.notSpecified),
        t.labels.country + ': ' + (field('country') || t.notSpecified),
        t.labels.product + ': ' + selected('product'),
        t.labels.application + ': ' + selected('application'),
        t.labels.quantity + ': ' + (field('quantity') || t.notSpecified),
        t.labels.request + ': ' + request,
        '', t.labels.message + ':', field('message'),
        '', t.labels.page + ': ' + location.pathname
      ].join('\n');
      document.querySelector('#enquiry-preview').textContent = enquiryText;
      document.querySelector('#open-email').href = 'mailto:sales@falaiya.com?subject='
        + encodeURIComponent('FALAIYA ' + request + t.subjectSuffix)
        + '&body=' + encodeURIComponent(enquiryText);
      const result = document.querySelector('#enquiry-result');
      result.hidden = false;
      document.querySelector('#enquiry-status').textContent = t.statusDraft;
      result.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'center'
      });
    });
    const downloadButton = document.querySelector('#download-enquiry');
    if (downloadButton) {
      downloadButton.addEventListener('click', () => {
        const blob = new Blob([enquiryText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'falaiya-enquiry.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        document.querySelector('#enquiry-status').textContent = t.statusDownload;
      });
    }
  }

  // Application scenes: the slot shows a placeholder until assets/application-*.jpg exists.
  const styleLink = document.querySelector('link[href$="styles.css"]');
  const assetBase = styleLink ? styleLink.getAttribute('href').replace(/styles\.css$/, '') : 'assets/';
  document.querySelectorAll('[data-image-slot]').forEach(slot => {
    const image = new Image();
    image.alt = slot.dataset.alt;
    image.onload = () => {
      slot.replaceChildren(image);
      slot.style.padding = '0';
      slot.style.background = 'transparent';
      slot.style.border = '0';
    };
    image.src = assetBase + slot.dataset.imageSlot;
  });

  // Static article-category filtering.
  const articles = [...document.querySelectorAll('[data-blog-article]')];
  if (articles.length) {
    const buttons = [...document.querySelectorAll('[data-blog-category]')];
    buttons.forEach(button => button.addEventListener('click', () => {
      const selected = button.dataset.blogCategory;
      let count = 0;
      articles.forEach(article => {
        const visible = selected === 'all' || article.dataset.category === selected;
        article.hidden = !visible;
        if (visible) count++;
      });
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.blogCategory === selected)));
      document.querySelector('#blog-count').textContent = t.blogCount(count);
      document.querySelector('#blog-empty').hidden = count !== 0;
    }));
  }
})();
