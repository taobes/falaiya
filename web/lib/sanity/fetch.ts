import {sanityClient, previewClient} from './client';

type FetchOptions = {
  query: string;
  params?: Record<string, unknown>;
  tags?: string[];
  draft?: boolean;
};

export async function sanityFetch<T>({query, params = {}, tags = [], draft = false}: FetchOptions): Promise<T> {
  const client = draft ? previewClient : sanityClient;

  // Data revalidation mirrors the 300s page ISR window: without it a stale
  // build-time response would stay cached until a webhook clears the tag.
  return client.fetch<T>(query, params, {
    next: draft ? undefined : {tags, revalidate: 300},
    cache: draft ? 'no-store' : undefined,
  });
}
