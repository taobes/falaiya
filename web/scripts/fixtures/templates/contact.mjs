import {attr, cls, elements, hasClass, linesRaw, root, text} from '../dom.mjs';

function header(section) {
  const crumbsEl = section.parentNode?.querySelector('.breadcrumbs') ?? section.querySelector('.breadcrumbs');
  const crumbs = [];
  for (const node of crumbsEl.childNodes) {
    if (node.nodeType === 1 && node.tagName?.toLowerCase() === 'a') {
      crumbs.push({label: text(node), href: attr(node, 'href')});
    } else if (node.nodeType === 3) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && value !== '/') crumbs.push({label: value});
    }
  }
  return {
    _type: 'pageHeader',
    variant: 'intro',
    breadcrumbs: crumbs,
    heading: text(section.querySelector('h1')),
    subheading: text(section.querySelector('p.lead')),
  };
}

const OPTION_KEYS = {product: 'products', request: 'requests', application: 'applications'};

export async function extract({page}) {
  const doc = root(page.html);
  const nodes = elements(doc);
  const headerNode = nodes.find((node) => hasClass(node, 'page-intro'));
  const grid = nodes.find((node) => hasClass(node, 'contact-grid'));
  const aside = grid.querySelector('.contact-aside');
  const address = aside.querySelector('address');
  const anchors = elements(aside).filter((el) => el.tagName?.toLowerCase() === 'a');
  const channels = anchors.map((a) => {
    const href = attr(a, 'href') ?? '';
    const type = href.startsWith('mailto:') ? 'email' : 'phone';
    const label = text(a);
    return {
      type,
      label: type === 'email' ? label.replace('›', '').trim() : label,
      value: href.replace(/^(mailto:|tel:)/, ''),
      href,
      ...(type === 'email' ? {emailDisplay: label} : {}),
    };
  });
  const social = aside.querySelector('.social-block');
  const smallNote = aside.querySelector('.small-note');

  const form = grid.querySelector('form');
  const groups = elements(form.querySelector('.form-grid'));
  const labels = groups.filter((el) => el.tagName?.toLowerCase() === 'label');
  const fieldDefinitions = [];
  const optionLists = {products: [], requests: [], applications: []};

  for (const labelEl of labels) {
    const label = text(labelEl.querySelector('span'));
    if (hasClass(labelEl, 'consent')) continue;
    const control = labelEl.querySelector('input, select, textarea');
    const key = attr(control, 'name');
    const tag = control?.tagName?.toLowerCase();
    const definition = {
      key,
      label,
      type: tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : attr(control, 'type') || 'text',
      required: label.includes('*'),
      full: hasClass(labelEl, 'full'),
      ...(attr(control, 'autocomplete') ? {autocomplete: attr(control, 'autocomplete')} : {}),
      ...(attr(control, 'maxlength') ? {maxlength: Number(attr(control, 'maxlength'))} : {}),
      ...(attr(control, 'tabindex') ? {tabindex: Number(attr(control, 'tabindex'))} : {}),
      ...(tag === 'textarea' && attr(control, 'rows') ? {rows: Number(attr(control, 'rows'))} : {}),
    };
    const placeholder = attr(control, 'placeholder');
    if (placeholder) definition.placeholder = placeholder;
    if (tag === 'select') {
      const optionsKey = OPTION_KEYS[key] ?? key;
      definition.optionsKey = optionsKey;
      const options = elements(control).filter((option) => option.tagName?.toLowerCase() === 'option');
      const empty = options.find((option) => attr(option, 'value') === '');
      definition.emptyOption = Boolean(empty);
      optionLists[optionsKey] = options
        .filter((option) => attr(option, 'value') !== '')
        .map((option) => ({value: attr(option, 'value'), label: text(option)}));
    }
    fieldDefinitions.push(definition);
  }

  const consentEl = form.querySelector('label.consent');
  const consentSpan = consentEl?.querySelector('span');
  const consentLink = consentSpan?.querySelector('a');
  const before = consentSpan?.childNodes.find((node) => node.nodeType === 3)?.text?.replace(/\s+/g, ' ').trim() ?? '';
  let after = '';
  if (consentSpan) {
    const nodesAfter = [];
    let seen = false;
    for (const node of consentSpan.childNodes) {
      if (node === consentLink) {
        seen = true;
        continue;
      }
      if (seen && node.nodeType === 3) nodesAfter.push(node.text.replace(/\s+/g, ' ').trim());
    }
    after = nodesAfter.filter(Boolean).join(' ');
  }
  fieldDefinitions.push({key: 'consent', type: 'checkbox', full: true});

  const submit = form.querySelector('button[type="submit"]');
  const actions = form.querySelector('.form-actions');
  const status = form.querySelector('[role="status"]');
  const honeypotLabel = form.querySelector('.full > label');

  return {
    doc: {
      sections: [
        header(headerNode),
        {
          _type: 'contactGrid',
          variant: 'contactPage',
          aside: {
            heading: text(aside.querySelector('h2')),
            channels,
            addressLines: linesRaw(address),
            socialDataKey: attr(social, 'data-social-links'),
            smallNote: text(smallNote),
          },
          form: {
            fieldDefinitions,
            productOptions: optionLists.products,
            requestOptions: optionLists.requests,
            applicationOptions: optionLists.applications,
            emptyOptionLabel: text(form.querySelector('select option[value=""]')),
            submitLabel: text(submit).replace('›', '').trim(),
            submitArrow: true,
            formNote: text(actions?.querySelector('.form-note')),
            consentBefore: before,
            consentLinkLabel: text(consentLink),
            consentHref: attr(consentLink, 'href'),
            consentAfter: after,
            honeypotLabel: honeypotLabel ? text(honeypotLabel.childNodes.find((node) => node.nodeType === 3)) : '',
            statusId: attr(status, 'id'),
          },
        },
      ],
    },
    refs: {},
  };
}
