import snapshotData from '../data/sipno-500px-snapshot.json' with { type: 'json' };

export const FIVEHUNDREDPX_GRAPHQL_URL = 'https://api-neo.500px.com/graphql';
export const DEFAULT_500PX_USERNAME = 'sipno';

export interface SipnoProfile {
  id: string;
  username: string;
  displayName: string;
  profileUrl: string;
  about: string | null;
  city: string | null;
  country: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  totalCount: number;
}

export interface SipnoExif {
  camera: string | null;
  lens: string | null;
  focalLength: string | null;
  aperture: string | null;
  shutterSpeed: string | null;
  iso: string | null;
}

export interface SipnoPhotoItem {
  id: string;
  legacyNumericId: string | null;
  slug: string;
  uri: string;
  externalUrl: string;
  title: string;
  description: string | null;
  uploadedAt: string | null;
  takenAt: string | null;
  year: string;
  location: string | null;
  category: string | null;
  techniques: string[] | null;
  width: number;
  height: number;
  dominantColorLight: string;
  dominantColorDark: string;
  viewCount: number;
  likeCount: number;
  pulseScore: number | null;
  exif: SipnoExif;
  urls: {
    small: string;
    medium: string;
    large: string;
    xl: string;
  };
}

export interface SipnoArchive {
  fetchedAt: string;
  source: '500px-graphql' | 'snapshot';
  profile: SipnoProfile;
  photos: SipnoPhotoItem[];
}

const USER_QUERY = `
query GetSipnoProfile($username: String!) {
  getUser(username: $username) {
    id
    username
    displayName
    about
    city
    country
    avatar
    cover
  }
}
`;

const PHOTOS_PAGE_QUERY = `
query GetSipnoPhotos($userId: ID!, $after: String) {
  pageResources(userId: $userId, first: 50, after: $after, resourceTypes: [PHOTO], sort: DEFAULT_ORDER) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        __typename
        ... on Photo {
          id
          title
          description
          uploadedAt
          takenAt
          locationText
          camera
          lens
          aperture
          focalLength
          shutterSpeed
          iso
          category
          techniques
          width
          height
          dominantColorLight
          dominantColorDark
          viewCount
          likeCount
          pulseScore
          urls {
            size_600
            size_1024
            size_2048
            size_4k
          }
        }
      }
    }
  }
}
`;

function cleanText(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const t = val.trim();
  if (!t || t === '0' || t === '1/∞' || t.toLowerCase() === 'null' || t.toLowerCase() === 'undefined') {
    return null;
  }
  return t;
}

function cleanFocal(val: unknown): string | null {
  const s = cleanText(val);
  if (!s) return null;
  return s.toLowerCase().endsWith('mm') ? s : `${s}mm`;
}

function cleanAperture(val: unknown): string | null {
  const s = cleanText(val);
  if (!s) return null;
  return s.toLowerCase().startsWith('f/') ? s : `f/${s}`;
}

function cleanShutter(val: unknown): string | null {
  const s = cleanText(val);
  if (!s) return null;
  return s.endsWith('s') ? s : `${s}s`;
}

function cleanIso(val: unknown): string | null {
  const s = cleanText(val);
  if (!s) return null;
  return s.toUpperCase().startsWith('ISO') ? s : `ISO ${s}`;
}

function slugifyPhoto(title: string, id: string): string {
  const ascii = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  const shortId = id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(-5);
  return `${ascii || 'frame'}-${shortId}`;
}

function extractLegacyNumericId(url?: string | null): string | null {
  if (!url) return null;
  const m = url.match(/\/photo\/(\d+)\//);
  return m ? m[1] : null;
}

/**
 * Fetches live user profile + all public photos + EXIF specs from 500px GraphQL API.
 */
export async function fetchSipnoFrom500pxGraphQL(
  username: string = DEFAULT_500PX_USERNAME,
): Promise<SipnoArchive> {
  const userRes = await fetch(FIVEHUNDREDPX_GRAPHQL_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: USER_QUERY, variables: { username } }),
  });

  if (!userRes.ok) {
    throw new Error(`500px profile lookup failed (${userRes.status})`);
  }

  const userJson = (await userRes.json()) as {
    data?: {
      getUser?: {
        id: string;
        username: string;
        displayName?: string | null;
        about?: string | null;
        city?: string | null;
        country?: string | null;
        avatar?: string | null;
        cover?: string | null;
      };
    };
  };

  const user = userJson?.data?.getUser;
  if (!user?.id) {
    throw new Error(`500px user "${username}" not found`);
  }

  const photos: SipnoPhotoItem[] = [];
  let after: string | null = null;
  let totalCount = 0;

  for (let page = 0; page < 10; page++) {
    const pageRes = await fetch(FIVEHUNDREDPX_GRAPHQL_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: PHOTOS_PAGE_QUERY,
        variables: { userId: user.id, after },
      }),
    });

    if (!pageRes.ok) {
      throw new Error(`500px pageResources failed (${pageRes.status})`);
    }

    const pageJson = (await pageRes.json()) as {
      data?: {
        pageResources?: {
          totalCount?: number;
          pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
          edges?: Array<{ node?: Record<string, unknown> | null }>;
        };
      };
    };

    const conn = pageJson?.data?.pageResources;
    if (typeof conn?.totalCount === 'number') {
      totalCount = conn.totalCount;
    }

    const edges = conn?.edges ?? [];
    for (const edge of edges) {
      const node = edge?.node;
      if (!node || node.__typename !== 'Photo' || typeof node.id !== 'string') continue;

      const rawUrls = (node.urls ?? {}) as Record<string, unknown>;
      const size600 = typeof rawUrls.size_600 === 'string' ? rawUrls.size_600 : '';
      const size1024 = typeof rawUrls.size_1024 === 'string' ? rawUrls.size_1024 : size600;
      const size2048 = typeof rawUrls.size_2048 === 'string' ? rawUrls.size_2048 : size1024;
      const size4k = typeof rawUrls.size_4k === 'string' ? rawUrls.size_4k : size2048;

      if (!size600 && !size1024) continue;

      const title = cleanText(node.title) ?? 'Untitled Frame';
      const slug = slugifyPhoto(title, node.id);
      const legacyNumericId = extractLegacyNumericId(size600 || size1024);
      const takenAt = cleanText(node.takenAt);
      const uploadedAt = cleanText(node.uploadedAt);
      const yearSource = takenAt || uploadedAt || '';
      const yearMatch = yearSource.match(/^(\d{4})/);
      const year = yearMatch ? yearMatch[1] : '2026';

      const w = typeof node.width === 'number' && node.width > 0 ? node.width : 1200;
      const h = typeof node.height === 'number' && node.height > 0 ? node.height : 900;

      photos.push({
        id: node.id,
        legacyNumericId,
        slug,
        uri: `/other-arts/photography/${slug}`,
        externalUrl: legacyNumericId
          ? `https://500px.com/photo/${legacyNumericId}`
          : `https://500px.com/p/${username}`,
        title,
        description: cleanText(node.description),
        uploadedAt,
        takenAt,
        year,
        location: cleanText(node.locationText),
        category: cleanText(node.category),
        techniques: Array.isArray(node.techniques)
          ? node.techniques.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          : null,
        width: w,
        height: h,
        dominantColorLight: cleanText(node.dominantColorLight) ?? '#e8e7e2',
        dominantColorDark: cleanText(node.dominantColorDark) ?? '#141414',
        viewCount: typeof node.viewCount === 'number' ? node.viewCount : 0,
        likeCount: typeof node.likeCount === 'number' ? node.likeCount : 0,
        pulseScore: typeof node.pulseScore === 'number' ? Number(node.pulseScore.toFixed(1)) : null,
        exif: {
          camera: cleanText(node.camera),
          lens: cleanText(node.lens),
          focalLength: cleanFocal(node.focalLength),
          aperture: cleanAperture(node.aperture),
          shutterSpeed: cleanShutter(node.shutterSpeed),
          iso: cleanIso(node.iso),
        },
        urls: {
          small: size600 || size1024,
          medium: size1024 || size600,
          large: size2048 || size1024 || size600,
          xl: size4k || size2048 || size1024 || size600,
        },
      });
    }

    if (!conn?.pageInfo?.hasNextPage || !conn.pageInfo.endCursor) {
      break;
    }
    after = conn.pageInfo.endCursor;
  }

  return {
    fetchedAt: new Date().toISOString(),
    source: '500px-graphql',
    profile: {
      id: user.id,
      username: user.username || 'Sipno',
      displayName: cleanText(user.displayName) ?? 'Fotis Π',
      profileUrl: `https://500px.com/p/${username}`,
      about: cleanText(user.about),
      city: cleanText(user.city),
      country: cleanText(user.country),
      avatarUrl: cleanText(user.avatar),
      coverUrl: cleanText(user.cover),
      totalCount: totalCount || photos.length,
    },
    photos,
  };
}

let cachedBuildArchive: SipnoArchive | null = null;

/**
 * Resolves live 500px GraphQL photos at build time with instant static snapshot fallback.
 */
export async function getSipnoArchive(): Promise<SipnoArchive> {
  if (cachedBuildArchive) return cachedBuildArchive;

  try {
    const live = await fetchSipnoFrom500pxGraphQL(DEFAULT_500PX_USERNAME);
    if (live.photos.length > 0) {
      cachedBuildArchive = live;
      return live;
    }
  } catch {
    // Fallback cleanly to local snapshot when building offline
  }

  const snap = snapshotData as SipnoArchive;
  cachedBuildArchive = snap;
  return snap;
}
