import type { Blog } from './microcms';

export function articleDescription(post: Pick<Blog, 'description' | 'content' | 'title'>) {
  if (post.description?.trim()) return post.description.trim();
  const text = (post.content ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return post.title;
  const chars = Array.from(text);
  return chars.length > 160 ? chars.slice(0, 160).join('') + '…' : text;
}
