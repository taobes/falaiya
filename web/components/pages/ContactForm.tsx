'use client';

import {useEffect} from 'react';

export function ContactForm() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>('#enquiry-form');
    if (!form) return;

    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = false;

    const params = new URLSearchParams(window.location.search);
    ['product', 'request', 'application'].forEach((name) => {
      const field = form.elements.namedItem(name) as HTMLSelectElement | null;
      const value = params.get(name);
      if (field && value && [...field.options].some((option) => option.value === value)) {
        field.value = value;
      }
    });

    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      // TODO(D14): POST the validated enquiry to /api/enquiry (Resend/SMTP).
    };
    form.addEventListener('submit', handleSubmit);

    return () => form.removeEventListener('submit', handleSubmit);
  }, []);

  return null;
}
