export function bodyExtraForPath(pathname: string) {
  const path = pathname.replace(/^\/(en|ru|ar)(?=\/|$)/, '') || '/';
  if (path === '/products') return 'product-presentation';
  if (path.startsWith('/products/')) return 'product-presentation product-sidebar-grouped';
  return '';
}

export const BODY_CLASS_INIT = String.raw`(function(){var p=location.pathname.replace(/^\/(en|ru|ar)(?=\/|$)/,'')||'/';var c='';if(p==='/products'){c='product-presentation';}else if(p.indexOf('/products/')===0){c='product-presentation product-sidebar-grouped';}if(c){document.body.className=(document.body.className+' '+c).trim();}})();`;
