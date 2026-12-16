import {createClient} from 'next-sanity';

export const projectId =
  process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'placeholder';
export const dataset =
  process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
export const apiVersion = process.env.SANITY_API_VERSION || '2026-12-17';

export const isSanityConfigured = Boolean(
  process.env.SANITY_PROJECT_ID && process.env.SANITY_PROJECT_ID !== 'placeholder',
);

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  perspective: 'published',
  timeout: 5000,
  token: process.env.SANITY_READ_TOKEN || undefined,
});

export const previewClient = sanityClient.withConfig({
  token: process.env.SANITY_READ_TOKEN || undefined,
  useCdn: false,
  perspective: 'previewDrafts',
});
