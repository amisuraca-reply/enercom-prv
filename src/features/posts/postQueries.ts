import { sanityClient } from '@/core/cms/sanityClient';

// Hand-written until TypeGen is set up: must match the projection below
export interface PostSummary {
  _id: string;
  title: string | null;
  slug: string | null;
  date: string | null;
  coverImageUrl: string | null;
  excerpt: string;
}

export const LATEST_POST_QUERY = `
  *[_type == "post"] | order(date desc)[0] {
    _id,
    title,
    "slug": slug.current,
    date,
    "coverImageUrl": coverImage.asset->url,
    "excerpt": pt::text(content)
  }
`;

export function getLatestPost(): Promise<PostSummary | null> {
  return sanityClient.fetch<PostSummary | null>(LATEST_POST_QUERY);
}
