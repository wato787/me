import type { APIRoute, GetStaticPaths } from 'astro';
import { renderOgImage } from '../../../lib/ogImage';

export const getStaticPaths = (() => [
  { params: { page: 'home' }, props: { title: 'wato787 | Portfolio' } },
  { params: { page: 'blog' }, props: { title: '記事 | wato787' } },
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(Uint8Array.from(renderOgImage(props.title)), {
    headers: { 'Content-Type': 'image/png' },
  });
