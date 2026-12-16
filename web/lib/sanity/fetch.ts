import {sanityClient, previewClient} from './client';

type FetchOptions = {
  query: string;
  params?: Record<string, unknown>;
  tags?: string[];
  draft?: boolean;
};

export async function sanityFetch<T>({query, params = {}, tags = [], draft = false}: FetchOptions): Promise<T> {
  const client = draft ? previewClient : sanityClient;

  return client.fetch<T>(query, params, {
    next: draft ? undefined : {tags},
    cache: draft ? 'no-store' : 'force-cache',
  });
}
