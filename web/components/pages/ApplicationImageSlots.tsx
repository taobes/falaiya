'use client';

import {useEffect} from 'react';

export function ApplicationImageSlots() {
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('[data-image-slot]').forEach((slot) => {
      const file = slot.dataset.imageSlot;
      if (!file) return;
      const image = new Image();
      image.alt = slot.dataset.alt ?? '';
      image.onload = () => {
        slot.replaceChildren(image);
        slot.style.padding = '0';
        slot.style.background = 'transparent';
        slot.style.border = '0';
      };
      image.src = `/assets/${file}`;
    });
  }, []);

  return null;
}
