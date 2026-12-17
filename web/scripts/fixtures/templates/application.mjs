/** TODO(v2.5): snapshot -> Sanity document extractor for the application template. */
export async function extract({key, page, docType}) {
  return {doc: {_type: docType, key, title: page.title}, refs: {}};
}
