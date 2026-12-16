'use client';

import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {bodyExtraForPath} from '@/lib/body-class';

export function BodyClassSync() {
  const pathname = usePathname();

  useEffect(() => {
    document.body.classList.remove('product-presentation', 'product-sidebar-grouped');
    const extra = bodyExtraForPath(pathname);
    if (extra) document.body.classList.add(...extra.split(' '));
  }, [pathname]);

  return null;
}
