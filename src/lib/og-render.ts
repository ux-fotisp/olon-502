import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { LOGO_PATH, getSymbolTuple } from '../data/orbital-symbols';
import type { OgCardSpec } from './og-cards';

const TEMPLATE_VERSION = 'v2';
const CACHE_DIR = path.resolve(process.cwd(), '.astro', 'og-cache');
const FONTS_DIR = path.resolve(process.cwd(), 'src', 'assets', 'og-fonts');

function loadFontBuffer(filename: string): Buffer {
  return readFileSync(path.join(FONTS_DIR, filename));
}

const FONT_BUFFERS = {
  latin400: loadFontBuffer('gfs-neohellenic-latin-400-normal.woff'),
  greek400: loadFontBuffer('gfs-neohellenic-greek-400-normal.woff'),
  greekExt400: loadFontBuffer('gfs-neohellenic-greek-ext-400-normal.woff'),
  latin700: loadFontBuffer('gfs-neohellenic-latin-700-normal.woff'),
  greek700: loadFontBuffer('gfs-neohellenic-greek-700-normal.woff'),
  greekExt700: loadFontBuffer('gfs-neohellenic-greek-ext-700-normal.woff'),
};

const SATORI_FONTS = [
  { name: 'GFS Neohellenic Latin', data: FONT_BUFFERS.latin400, weight: 400 as const, style: 'normal' as const },
  { name: 'GFS Neohellenic Greek', data: FONT_BUFFERS.greek400, weight: 400 as const, style: 'normal' as const },
  { name: 'GFS Neohellenic Greek Ext', data: FONT_BUFFERS.greekExt400, weight: 400 as const, style: 'normal' as const },
  { name: 'GFS Neohellenic Latin', data: FONT_BUFFERS.latin700, weight: 700 as const, style: 'normal' as const },
  { name: 'GFS Neohellenic Greek', data: FONT_BUFFERS.greek700, weight: 700 as const, style: 'normal' as const },
  { name: 'GFS Neohellenic Greek Ext', data: FONT_BUFFERS.greekExt700, weight: 700 as const, style: 'normal' as const },
];

const memoryCache = new Map<string, Buffer>();

function computeCardHash(spec: OgCardSpec): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        v: TEMPLATE_VERSION,
        slug: spec.slug,
        locale: spec.locale,
        eyebrow: spec.eyebrow.normalize('NFC'),
        title: spec.title.normalize('NFC'),
        description: spec.description.normalize('NFC'),
        footer: spec.footer.normalize('NFC'),
        symbolIndex: spec.symbolIndex,
      }),
    )
    .digest('hex')
    .slice(0, 20);
}

function titleFontSize(title: string): number {
  const len = title.length;
  if (len <= 24) return 56;
  if (len <= 42) return 48;
  return 41;
}

function buildOrbitalSvgNode(symbolIndex: number | null) {
  const centerGlyph =
    symbolIndex === null
      ? {
          type: 'g',
          props: {
            transform: 'translate(220 315) scale(0.088) translate(-606 -646)',
            children: {
              type: 'path',
              props: {
                d: LOGO_PATH,
                fill: '#FAFAFA',
                fillRule: 'evenodd',
              },
            },
          },
        }
      : (() => {
          const [d, x, y, cx, cy, angle] = getSymbolTuple(symbolIndex);
          return {
            type: 'g',
            props: {
              transform: `translate(220 315) scale(1.08) translate(${-cx} ${-cy}) rotate(${-angle} ${cx} ${cy})`,
              children: {
                type: 'path',
                props: {
                  transform: `translate(${x} ${y})`,
                  d,
                  fill: '#FAFAFA',
                  fillRule: 'evenodd',
                },
              },
            },
          };
        })();

  return {
    type: 'svg',
    props: {
      width: 440,
      height: 630,
      viewBox: '0 0 440 630',
      fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg',
      children: [
        // Subtle axis hairlines
        {
          type: 'line',
          props: { x1: 220, y1: 72, x2: 220, y2: 558, stroke: '#FAFAFA', strokeWidth: 0.8, strokeOpacity: 0.16 },
        },
        {
          type: 'line',
          props: { x1: 30, y1: 315, x2: 410, y2: 315, stroke: '#FAFAFA', strokeWidth: 0.8, strokeOpacity: 0.16 },
        },
        // Concentric orbital rings
        {
          type: 'circle',
          props: { cx: 220, cy: 315, r: 176, stroke: '#FAFAFA', strokeWidth: 1, strokeOpacity: 0.24 },
        },
        {
          type: 'circle',
          props: { cx: 220, cy: 315, r: 132, stroke: '#FAFAFA', strokeWidth: 1.2, strokeOpacity: 0.42 },
        },
        {
          type: 'circle',
          props: { cx: 220, cy: 315, r: 86, stroke: '#FAFAFA', strokeWidth: 1, strokeOpacity: 0.26 },
        },
        // Cardinal dots on outer orbit
        { type: 'circle', props: { cx: 220, cy: 139, r: 3.5, fill: '#FAFAFA', fillOpacity: 0.85 } },
        { type: 'circle', props: { cx: 396, cy: 315, r: 3, fill: '#FAFAFA', fillOpacity: 0.65 } },
        { type: 'circle', props: { cx: 220, cy: 491, r: 3.5, fill: '#FAFAFA', fillOpacity: 0.85 } },
        { type: 'circle', props: { cx: 44, cy: 315, r: 3, fill: '#FAFAFA', fillOpacity: 0.65 } },
        centerGlyph,
      ],
    },
  };
}

export async function renderOgCardPng(spec: OgCardSpec): Promise<Buffer> {
  const hash = computeCardHash(spec);
  const memHit = memoryCache.get(hash);
  if (memHit) return memHit;

  const diskPath = path.join(CACHE_DIR, `${hash}.png`);
  if (existsSync(diskPath)) {
    const cached = readFileSync(diskPath);
    memoryCache.set(hash, cached);
    return cached;
  }

  const eyebrow = spec.eyebrow.normalize('NFC');
  const title = spec.title.normalize('NFC');
  const description = spec.description.normalize('NFC');
  const footer = spec.footer.normalize('NFC');

  const tree = {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'row',
        backgroundColor: '#FAFAFA',
        fontFamily: "'GFS Neohellenic Latin', 'GFS Neohellenic Greek', 'GFS Neohellenic Greek Ext'",
      },
      children: [
        // Left editorial paper panel (760 x 630)
        {
          type: 'div',
          props: {
            style: {
              width: '760px',
              height: '630px',
              backgroundColor: '#FAFAFA',
              color: '#0E0E0E',
              padding: '52px 58px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    width: '644px',
                    height: '526px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderBottom: '1px solid #D8D7D2',
                          paddingBottom: '16px',
                          fontSize: '19px',
                          fontWeight: 400,
                          letterSpacing: '0.1em',
                          color: '#4A4A46',
                        },
                        children: eyebrow,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '22px',
                        },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                display: 'flex',
                                fontSize: `${titleFontSize(title)}px`,
                                fontWeight: 700,
                                lineHeight: 1.12,
                                letterSpacing: '-0.015em',
                                color: '#0E0E0E',
                                textWrap: 'balance',
                              },
                              children: title,
                            },
                          },
                          {
                            type: 'div',
                            props: {
                              style: {
                                display: 'flex',
                                fontSize: '24px',
                                fontWeight: 400,
                                lineHeight: 1.42,
                                color: '#383835',
                              },
                              children: description,
                            },
                          },
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid #D8D7D2',
                          paddingTop: '16px',
                          fontSize: '18px',
                          fontWeight: 400,
                          color: '#52524E',
                        },
                        children: [
                          { type: 'span', props: { children: footer } },
                          { type: 'span', props: { children: 'ΩΛΟΝ · 502' } },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        // Right monochrome orbital panel (440 x 630)
        {
          type: 'div',
          props: {
            style: {
              width: '440px',
              height: '630px',
              backgroundColor: '#0E0E0E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            },
            children: buildOrbitalSvgNode(spec.symbolIndex),
          },
        },
      ],
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svg = await satori(tree as any, {
    width: 1200,
    height: 630,
    fonts: SATORI_FONTS,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: { loadSystemFonts: false },
  });
  const pngBuffer = Buffer.from(resvg.render().asPng());

  memoryCache.set(hash, pngBuffer);
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(diskPath, pngBuffer);
  return pngBuffer;
}
