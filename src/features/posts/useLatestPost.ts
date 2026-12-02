import { useCmsQuery } from '@/core/cms/useCmsQuery';
import { getLatestPost } from '@/features/posts/postQueries';

export function useLatestPost() {
  return useCmsQuery('latest-post', getLatestPost, 'Impossibile caricare le novità.');
}
