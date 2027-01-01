import type { APIRoute, GetStaticPaths } from 'astro';
import { getAllOgCardSpecs, type OgCardSpec } from '../../lib/og-cards';
import { renderOgCardPng } from '../../lib/og-render';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  getAllOgCardSpecs().map((spec) => ({
    params: { slug: spec.slug },
    props: { spec },
  }));

export const GET: APIRoute = async ({ props }) => {
  const spec = props.spec as OgCardSpec;
  const pngBuffer = await renderOgCardPng(spec);
  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};
