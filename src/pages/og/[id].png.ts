import type { APIRoute, GetStaticPaths } from 'astro';
import { getBlogs, type Blog } from '../../lib/microcms';
import { renderOgImage } from '../../lib/ogImage';

export const getStaticPaths = (async () => {
  const blogs = await getBlogs();
  return blogs.map(({ id, title, createdAt }) => ({
    params: { id },
    props: { title, createdAt },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { title, createdAt } = props as Pick<Blog, 'title' | 'createdAt'>;
  return new Response(Uint8Array.from(renderOgImage(title, createdAt)), {
    headers: { 'Content-Type': 'image/png' },
  });
};
