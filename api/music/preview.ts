const previewCache = new Map<string, { previewUrl: string | null; expiresAt: number }>();

async function lookupAudioPreviewUrl(title: string, artist: string): Promise<string | null> {
  const cleanTitle = title.replace(/\(.*?\)/g, '').replace(/[’‘]/g, "'").trim();
  const cleanArtist = artist.split('&')[0].trim();
  const cacheKey = `${cleanTitle.toLowerCase()}__${cleanArtist.toLowerCase()}`;
  const cached = previewCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.previewUrl;
  }

  const term = encodeURIComponent(`${cleanTitle} ${cleanArtist}`.trim());
  for (const country of ['vn', 'us']) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${term}&media=music&entity=song&country=${country}&limit=5`
      );
      if (res.ok) {
        const json = (await res.json()) as { results?: Array<{ previewUrl?: string }> };
        const hit = json.results?.find((r) => Boolean(r.previewUrl));
        if (hit?.previewUrl) {
          previewCache.set(cacheKey, {
            previewUrl: hit.previewUrl,
            expiresAt: Date.now() + 12 * 60 * 60 * 1000,
          });
          return hit.previewUrl;
        }
      }
    } catch {
      // try next source
    }
  }

  try {
    const deezerRes = await fetch(`https://api.deezer.com/search?q=${term}&limit=3`);
    if (deezerRes.ok) {
      const json = (await deezerRes.json()) as { data?: Array<{ preview?: string }> };
      const hit = json.data?.find((d) => Boolean(d.preview));
      if (hit?.preview) {
        previewCache.set(cacheKey, {
          previewUrl: hit.preview,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });
        return hit.preview;
      }
    }
  } catch {
    // ignore fallback errors
  }

  previewCache.set(cacheKey, {
    previewUrl: null,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return null;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const title = (url.searchParams.get('title') || '').trim();
  const artist = (url.searchParams.get('artist') || '').trim();
  if (!title) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing track title' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const previewUrl = await lookupAudioPreviewUrl(title, artist);
  return new Response(JSON.stringify({ ok: true, previewUrl }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 's-maxage=1800, stale-while-revalidate=3600',
    },
  });
}
