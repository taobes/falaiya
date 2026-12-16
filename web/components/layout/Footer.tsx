import {Fragment} from 'react';
import {useTranslations} from 'next-intl';
import {FOOTER_PRODUCTS, NAV_KEYS, localeHref, navHref} from '@/lib/nav';

const MARKS: Record<string, string> = {
  linkedin: 'in',
  facebook: 'f',
  youtube: '▶',
  whatsapp: 'WA',
  telegram: '➤',
};

const NETWORKS = [
  {name: 'LinkedIn', key: 'linkedin'},
  {name: 'Facebook', key: 'facebook'},
  {name: 'YouTube', key: 'youtube'},
  {name: 'WhatsApp', key: 'whatsapp'},
  {name: 'Telegram', key: 'telegram'},
];

export function SocialLinks({variant}: {variant: 'footer' | 'contact'}) {
  const t = useTranslations();
  const heading = variant === 'contact' ? t('social.contact') : t('social.follow');

  return (
    <>
      <p className="social-heading">{heading}</p>
      <div className="social-list">
        {NETWORKS.map((network) => (
          <span
            key={network.key}
            className="social-link is-pending"
            title={`${network.name} — ${t('social.pending')}`}
          >
            <span className={`social-mark social-mark-${network.key}`} aria-hidden="true">
              {MARKS[network.key] ?? network.name.slice(0, 1)}
            </span>
            <span>{network.name}</span>
          </span>
        ))}
      </div>
    </>
  );
}

export function ClosingBand({locale}: {locale: string}) {
  const t = useTranslations();

  return (
    <section className="closing">
      <div className="wrap closing-inner">
        <div>
          <h2>{t('closing.title')}</h2>
          <p>{t('closing.text')}</p>
        </div>
        <a className="button " href={localeHref(locale, '/contact')}>
          {t('closing.button')}
        </a>
      </div>
    </section>
  );
}

export function Footer({locale}: {locale: string}) {
  const t = useTranslations();
  const phones = t.raw('contact.phones') as {href: string; label: string}[];
  const addressLines = t.raw('contact.addressLines') as string[];
  const email = t('contact.email');

  return (
    <footer>
      <div className="wrap footer-grid">
        <div>
          <a className="brand" href={localeHref(locale)}>
            <img src="/assets/falaiya-logo.webp" alt={t('brand')} width="180" height="60" />
          </a>
          <p>{t('footer.about')}</p>
          <p>{t('footer.location')}</p>
        </div>
        <div>
          <h3>{t('footer.productsHeading')}</h3>
          {FOOTER_PRODUCTS.map(([label, slug]) => (
            <a key={slug} href={localeHref(locale, `/products/${slug}`)}>
              {label}
            </a>
          ))}
          <a href={localeHref(locale, '/products')}>{t('footer.allProducts')}</a>
        </div>
        <div>
          <h3>{t('footer.quickHeading')}</h3>
          {NAV_KEYS.slice(1).map((key) => (
            <a key={key} href={navHref(locale, key)}>
              {t(`nav.${key}`)}
            </a>
          ))}
        </div>
        <div>
          <h3>{t('footer.contactHeading')}</h3>
          <a href={`mailto:${email}`}>{email}</a>
          {phones.map((phone) => (
            <a key={phone.href} href={`tel:${phone.href}`}>
              {phone.label}
            </a>
          ))}
          <p>
            {addressLines.map((line, index) => (
              <Fragment key={line}>
                {index > 0 ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </p>
        </div>
      </div>
      <div className="wrap social-block footer-social-bar" data-social-links="footer">
        <SocialLinks variant="footer" />
        <noscript>
          <a href={`mailto:${email}`}>{t('footer.noscript')}</a>
        </noscript>
      </div>
      <div className="wrap foot-bottom">
        <span>{t('copyright')}</span>
        <a href={localeHref(locale, '/privacy')}>{t('footer.privacy')}</a>
      </div>
    </footer>
  );
}
