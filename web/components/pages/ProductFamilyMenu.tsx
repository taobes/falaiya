'use client';

import {useEffect} from 'react';

export function ProductFamilyMenu() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    document.querySelectorAll<HTMLElement>('[data-product-family-menu]').forEach((menu) => {
      const groups = [...menu.querySelectorAll<HTMLDetailsElement>('details[data-product-family]')];
      groups.forEach((group) => {
        const summary = group.querySelector('summary');
        if (!summary) return;
        const handleClick = () => {
          if (group.open) return;
          groups.forEach((other) => {
            if (other !== group) other.open = false;
          });
        };
        summary.addEventListener('click', handleClick);
        cleanups.push(() => summary.removeEventListener('click', handleClick));
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return null;
}
