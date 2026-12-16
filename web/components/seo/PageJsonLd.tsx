import type {PageContent} from '@/content/pages/types';

export function PageJsonLd({blocks}: {blocks: PageContent['jsonLd']}) {
  return (
    <>
      {blocks.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(block).replace(/</g, '\\u003c'),
          }}
        />
      ))}
    </>
  );
}
