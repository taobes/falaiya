/* Keep one product family expanded within each navigation menu. */
'use strict';
document.querySelectorAll('[data-product-family-menu]').forEach(menu => {
  const groups = [...menu.querySelectorAll('details[data-product-family]')];
  groups.forEach(group => {
    const summary = group.querySelector('summary');
    summary.addEventListener('click', () => {
      if (group.open) return;
      groups.forEach(other => {
        if (other !== group) other.open = false;
      });
    });
  });
});
