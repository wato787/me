import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getBlogs } from '../lib/microcms';
import { articleDescription } from '../lib/articleDescription';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('RSS requires a site URL');
  const blogs = await getBlogs();
  return rss({
    title: 'wato787 の記事',
    description: '個人開発や技術の話、犬との日々を綴っています。',
    site,
    customData: '<language>ja</language>',
    items: blogs.map((blog) => ({
      title: blog.title,
      description: articleDescription(blog),
      link: `/blog/${encodeURIComponent(blog.id)}/`,
      pubDate: new Date(blog.publishedAt ?? blog.createdAt),
    })),
  });
};
