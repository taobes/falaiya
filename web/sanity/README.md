# Flaia Sanity foundation

## Studio

- Embedded Studio: `/studio` (`app/studio/[[...tool]]/page.tsx`).
- Config: `web/sanity.config.ts`; schemas: `web/sanity/schemas/`.
- Without a real project the Studio still builds with the placeholder project ID. It only becomes usable after a project exists.
- Set `NEXT_PUBLIC_SANITY_PROJECT_ID` / `NEXT_PUBLIC_SANITY_DATASET` for the embedded Studio. Server reads use `SANITY_PROJECT_ID` / `SANITY_DATASET`.

## Schemas

Documents: `page`, `productFamily`, `product`, `productCategory`, `blogPost`, `blogCategory`, `siteSettings`.

Objects: `seo`, `fact`, `cta`, `sectionItem`, localized string/text types and the page section blocks (hero, pageHeader, statsBar, featureGrid, splitImageText, productGrid, categoryGrid, productSpecTable, gallery, processSteps, certBadges, testimonial, logoWall, richText, faqAccordion, ctaBanner, blogTeaser, enquiryForm, contactChannels).

Document-level i18n uses `@sanity/document-internationalization`: each localized document has a `language` field and a shared `translationKey` / `categoryKey` / `postKey` / `familyKey`. `productFamily` and facts are language-neutral.

## Data layer

- `lib/sanity/client.ts`: public and preview clients.
- `lib/sanity/queries.ts`: GROQ projections.
- `lib/sanity/fetch.ts`: `sanityFetch` with Next cache tags.
- `lib/sanity/pages.ts`: page loader. With no `SANITY_PROJECT_ID` it reads the checked-in `content/pages` snapshot, so all 84 pages build and render as before.

The loader currently reads title/SEO overrides from Sanity when a project is configured. Rendering Sanity section blocks into the existing DOM is the next step; until then the snapshot supplies the body HTML.

## Draft Mode and Presentation

1. Create a read token with draft access and set `SANITY_READ_TOKEN`.
2. Set `SANITY_PREVIEW_SECRET` for manual preview links, or rely on Presentation's preview URL secret.
3. Open `/api/draft?secret=...&redirect=/products/gms` to enable Draft Mode.
4. Open `/api/disable-draft` to leave it.
5. Presentation is configured in `sanity.config.ts` with `previewMode.enable = /api/draft` and `disable = /api/disable-draft`.

Only Presentation preview and Draft Mode are implemented; there is no inline visual editing.

## Webhook

`POST /api/revalidate` with either:

- header `x-sanity-webhook-secret: <SANITY_WEBHOOK_SECRET>`, or
- query `?secret=<SANITY_WEBHOOK_SECRET>`.

Body is the Sanity document projection, for example:

```json
{"_type":"page","language":"ru","translationKey":"about"}
```

Tag mapping:

| `_type` | Tags |
| --- | --- |
| `page` | `page:{language}:{translationKey}`, `page:{language}`, `sitemap` |
| `productCategory` | `productCategory:{language}:{categoryKey}`, `productCategory:{language}`, `sitemap` |
| `blogPost` | `blogPost:{language}:{postKey}`, `blogPost:{language}`, `sitemap` |
| `blogCategory` | `blogCategory:{language}`, `blogPost:{language}`, `sitemap` |
| `siteSettings` | `siteSettings`, `sitemap` |
| `productFamily` / `product` | product tags, `sitemap` |

Configure the webhook in Sanity with the production URL, the secret header, and a projection containing those fields.

## Not done yet

- Real project ID/dataset and access control.
- Content import from `content/pages` into Sanity.
- Section-to-DOM renderer (the current fallback snapshot keeps parity).
- Presentation has not been tested against a live project.
