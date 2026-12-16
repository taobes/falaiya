'use client';

import {useEffect} from 'react';
import {useTranslations} from 'next-intl';

type FieldError = {field: string; message: string};

type ApiError = {
  code?: string;
  message?: string;
  retryAfterSeconds?: number;
  reference?: string;
  fields?: FieldError[];
};

type ApiResult = {
  ok?: boolean;
  data?: {id?: string; status?: string};
  error?: ApiError;
};

export function ContactForm() {
  const t = useTranslations('enquiry');

  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>('#enquiry-form');
    if (!form) return;

    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = form.querySelector<HTMLElement>('#enquiry-status');
    const defaultLabel = submit?.innerHTML ?? '';
    const email = 'sales@flaiafood.com';

    if (submit) submit.disabled = false;

    const params = new URLSearchParams(window.location.search);
    ['product', 'request', 'application'].forEach((name) => {
      const field = form.elements.namedItem(name) as HTMLSelectElement | null;
      const value = params.get(name);
      if (field && value && [...field.options].some((option) => option.value === value)) {
        field.value = value;
      }
    });

    let countdownTimer: ReturnType<typeof setInterval> | undefined;
    const clearCountdown = () => {
      if (countdownTimer) clearInterval(countdownTimer);
      countdownTimer = undefined;
    };

    const setBusy = (busy: boolean, label?: string) => {
      form.setAttribute('aria-busy', String(busy));
      if (!submit) return;
      submit.disabled = busy;
      submit.innerHTML = busy && label ? label : defaultLabel;
    };

    const showStatus = (
      state: 'success' | 'error',
      title: string,
      body: string,
      options: {reference?: string; fields?: FieldError[]; scroll?: boolean} = {},
    ) => {
      if (!status) return;
      status.hidden = false;
      status.dataset.state = state;
      status.style.borderColor = state === 'error' ? '#d8b4a6' : '';
      status.style.background = state === 'error' ? '#fdf1ec' : '';
      status.setAttribute('role', state === 'error' ? 'alert' : 'status');
      status.setAttribute('aria-live', state === 'error' ? 'assertive' : 'polite');
      status.replaceChildren();

      const heading = document.createElement('h2');
      heading.textContent = title;
      status.append(heading);

      const text = document.createElement('p');
      text.textContent = body;
      status.append(text);

      if (options.reference) {
        const reference = document.createElement('p');
        reference.textContent = `${t('reference')}: ${options.reference}`;
        status.append(reference);
      }

      if (options.fields?.length) {
        const list = document.createElement('ul');
        for (const field of options.fields) {
          const item = document.createElement('li');
          item.textContent = field.message;
          list.append(item);
        }
        status.append(list);
      }

      if (options.scroll !== false) status.scrollIntoView({behavior: 'smooth', block: 'center'});
    };

    const handleSubmit = async (event: SubmitEvent) => {
      event.preventDefault();
      clearCountdown();
      form.querySelectorAll('[aria-invalid]').forEach((element) => element.removeAttribute('aria-invalid'));

      const data = new FormData(form);
      const value = (name: string) => String(data.get(name) ?? '').trim();
      const optional = (name: string) => value(name) || undefined;
      const consent = form.elements.namedItem('consent') as HTMLInputElement | null;

      const payload = {
        name: value('name'),
        email: value('email'),
        message: value('message'),
        consent: Boolean(consent?.checked),
        company: optional('company'),
        country: optional('country'),
        product: optional('product'),
        request: optional('request'),
        application: optional('application'),
        quantity: optional('quantity'),
        website: value('website'),
      };

      setBusy(true, t('submitting'));

      try {
        const response = await fetch('/api/enquiry', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(payload),
        });
        const result = (await response.json().catch(() => null)) as ApiResult | null;
        const code = result?.error?.code;
        const reference = result?.error?.reference;

        if (response.ok && result?.ok) {
          form.reset();
          showStatus('success', t('successTitle'), t('successBody'), {
            reference: result.data?.id,
          });
        } else if (response.status === 400 || code === 'VALIDATION_ERROR') {
          showStatus('error', t('validationTitle'), t('validationBody'), {
            fields: result?.error?.fields,
          });
          for (const field of result?.error?.fields ?? []) {
            const element = form.elements.namedItem(field.field);
            if (element instanceof HTMLElement) element.setAttribute('aria-invalid', 'true');
          }
        } else if (response.status === 403 || code === 'ORIGIN_NOT_ALLOWED') {
          showStatus('error', t('originTitle'), t('originBody'));
        } else if (response.status === 413 || code === 'PAYLOAD_TOO_LARGE') {
          showStatus('error', t('tooLargeTitle'), t('tooLargeBody'));
        } else if (response.status === 415 || code === 'UNSUPPORTED_MEDIA_TYPE') {
          showStatus('error', t('mediaTitle'), t('mediaBody'));
        } else if (response.status === 429 || code === 'RATE_LIMITED') {
          let remaining = Math.max(1, result?.error?.retryAfterSeconds ?? 60);
          showStatus('error', t('rateTitle'), t('rateBody', {seconds: remaining}));
          setBusy(true);
          countdownTimer = setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
              clearCountdown();
              setBusy(false);
              showStatus('error', t('rateTitle'), t('rateBody', {seconds: 1}), {scroll: false});
              return;
            }
            showStatus('error', t('rateTitle'), t('rateBody', {seconds: remaining}), {scroll: false});
          }, 1000);
        } else if (response.status === 502 || code === 'MAIL_DELIVERY_FAILED') {
          if (submit) submit.disabled = false;
          showStatus('error', t('mailTitle'), t('mailBody', {reference: reference || '—'}));
        } else if (response.status === 503 || code === 'SERVICE_UNAVAILABLE') {
          showStatus('error', t('unavailableTitle'), t('unavailableBody'));
        } else {
          showStatus('error', t('genericTitle'), t('genericBody'));
        }
      } catch {
        showStatus('error', t('networkTitle'), t('networkBody'));
      } finally {
        if (!countdownTimer) setBusy(false);
      }
    };

    form.addEventListener('submit', handleSubmit);

    return () => {
      form.removeEventListener('submit', handleSubmit);
      clearCountdown();
    };
  }, [t]);

  return null;
}
