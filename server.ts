import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '527').trim();
const DATA_DIR = path.resolve(process.cwd(), 'data');
const SYNC_FILE = path.join(DATA_DIR, 'aquarium-sync.json');
const IDEAS_FILE = path.join(DATA_DIR, 'ideas.json');
const LIKES_LEDGER_FILE = path.join(DATA_DIR, 'likes-ledger.json');

interface StoredSyncSnapshot {
  version: number;
  updatedAt: number;
  updatedBy?: string;
  data: Record<string, unknown>;
}

interface StoredCommentItem {
  id: string;
  author: string;
  content: string;
  createdAt: number;
}

interface StoredIdeaRecord {
  id: string;
  title: string;
  content: string;
  author?: string;
  likes: number;
  adminComments: StoredCommentItem[];
  createdAt: number;
}

interface LikesLedger {
  characters: Record<string, string[]>;
  ideas: Record<string, string[]>;
}

let inMemorySnapshot: StoredSyncSnapshot | null = null;
let inMemoryIdeas: StoredIdeaRecord[] | null = null;
let inMemoryLikesLedger: LikesLedger | null = null;
let snapshotWriteQueue: Promise<void> = Promise.resolve();
let ideasWriteQueue: Promise<void> = Promise.resolve();
let likesLedgerWriteQueue: Promise<void> = Promise.resolve();
const sseClients = new Set<Response>();

function broadcastSseEvent(eventName: string, payload: unknown): void {
  if (sseClients.size === 0) return;
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of Array.from(sseClients)) {
    try {
      client.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readLocalSnapshot(): Promise<StoredSyncSnapshot | null> {
  if (inMemorySnapshot) return inMemorySnapshot;
  try {
    const raw = await fs.readFile(SYNC_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredSyncSnapshot;
    if (parsed && typeof parsed === 'object' && parsed.data && typeof parsed.updatedAt === 'number') {
      inMemorySnapshot = parsed;
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeLocalSnapshot(snapshot: StoredSyncSnapshot): Promise<void> {
  inMemorySnapshot = snapshot;
  const runWrite = async () => {
    await ensureDataDir();
    const tmpFile = `${SYNC_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(snapshot), 'utf8');
    await fs.rename(tmpFile, SYNC_FILE);
  };
  const next = snapshotWriteQueue.then(runWrite, runWrite);
  snapshotWriteQueue = next.catch(() => {});
  await next;
  broadcastSseEvent('sync', {
    updatedAt: snapshot.updatedAt,
    updatedBy: snapshot.updatedBy || 'server',
    snapshot,
  });
}

async function readIdeasStore(): Promise<StoredIdeaRecord[]> {
  if (inMemoryIdeas) return inMemoryIdeas;
  try {
    const raw = await fs.readFile(IDEAS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      inMemoryIdeas = parsed as StoredIdeaRecord[];
      return inMemoryIdeas;
    }
    return [];
  } catch {
    return [];
  }
}

async function writeIdeasStore(ideas: StoredIdeaRecord[]): Promise<void> {
  inMemoryIdeas = ideas;
  const runWrite = async () => {
    await ensureDataDir();
    const tmpFile = `${IDEAS_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(ideas), 'utf8');
    await fs.rename(tmpFile, IDEAS_FILE);
  };
  const next = ideasWriteQueue.then(runWrite, runWrite);
  ideasWriteQueue = next.catch(() => {});
  await next;
}

async function readLikesLedger(): Promise<LikesLedger> {
  if (inMemoryLikesLedger) return inMemoryLikesLedger;
  try {
    const raw = await fs.readFile(LIKES_LEDGER_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LikesLedger>;
    inMemoryLikesLedger = {
      characters: parsed?.characters && typeof parsed.characters === 'object' ? parsed.characters : {},
      ideas: parsed?.ideas && typeof parsed.ideas === 'object' ? parsed.ideas : {},
    };
    return inMemoryLikesLedger;
  } catch {
    inMemoryLikesLedger = { characters: {}, ideas: {} };
    return inMemoryLikesLedger;
  }
}

async function writeLikesLedger(ledger: LikesLedger): Promise<void> {
  inMemoryLikesLedger = ledger;
  const runWrite = async () => {
    await ensureDataDir();
    const tmpFile = `${LIKES_LEDGER_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(ledger), 'utf8');
    await fs.rename(tmpFile, LIKES_LEDGER_FILE);
  };
  const next = likesLedgerWriteQueue.then(runWrite, runWrite);
  likesLedgerWriteQueue = next.catch(() => {});
  await next;
}

function resolveVisitorKey(rawVisitorId: unknown, req: Request): string {
  if (typeof rawVisitorId === 'string') {
    const cleaned = rawVisitorId.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    if (cleaned.length >= 4) return cleaned;
  }
  const fallbackRaw = `${req.ip || 'local'}_${req.get('user-agent') || 'ua'}`;
  let hash = 0;
  for (let i = 0; i < fallbackRaw.length; i++) {
    hash = (hash * 31 + fallbackRaw.charCodeAt(i)) | 0;
  }
  return `ip_${Math.abs(hash).toString(36)}`;
}

function applyLedgerVote(
  bucket: Record<string, string[]>,
  targetId: string,
  visitorKey: string,
  desiredLiked?: boolean
): { nextBucket: Record<string, string[]>; likedNow: boolean; delta: -1 | 0 | 1 } {
  const existingList = Array.isArray(bucket[targetId]) ? bucket[targetId] : [];
  const wasLiked = existingList.includes(visitorKey);
  const wantLiked = typeof desiredLiked === 'boolean' ? desiredLiked : true;

  if (wantLiked && !wasLiked) {
    return {
      nextBucket: { ...bucket, [targetId]: [...existingList, visitorKey] },
      likedNow: true,
      delta: 1,
    };
  }
  if (!wantLiked && wasLiked) {
    return {
      nextBucket: { ...bucket, [targetId]: existingList.filter((v) => v !== visitorKey) },
      likedNow: false,
      delta: -1,
    };
  }
  return {
    nextBucket: bucket,
    likedNow: wasLiked,
    delta: 0,
  };
}

function sanitizeStoredComments(raw: unknown): StoredCommentItem[] {
  if (!Array.isArray(raw)) return [];
  const out: StoredCommentItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const content = typeof rec.content === 'string' ? rec.content.trim().slice(0, 2000) : '';
    if (!content) continue;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 120)
        : `icmt_${out.length}_${Date.now()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      author: typeof rec.author === 'string' && rec.author.trim() ? rec.author.trim().slice(0, 100) : 'Chủ Web',
      content,
      createdAt: typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt) ? rec.createdAt : Date.now(),
    });
    if (out.length >= 100) break;
  }
  return out;
}

function mergeStoredCommentLists(a: StoredCommentItem[], b: StoredCommentItem[]): StoredCommentItem[] {
  const map = new Map<string, StoredCommentItem>();
  for (const item of [...a, ...b]) {
    if (item && item.id) map.set(item.id, item);
  }
  return Array.from(map.values()).sort((x, y) => x.createdAt - y.createdAt).slice(0, 100);
}

function normalizeStoredIdea(raw: Record<string, unknown>): StoredIdeaRecord | null {
  const id = String(raw.id || '').trim();
  const content = String(raw.content || '').trim();
  if (!id || !content) return null;
  const likesNum = typeof raw.likes === 'number' && Number.isFinite(raw.likes) ? Math.max(0, Math.floor(raw.likes)) : 0;
  return {
    id,
    title: String(raw.title || content.split(/\r?\n/)[0] || 'Idea').slice(0, 200),
    content: content.slice(0, 5000),
    author: typeof raw.author === 'string' && raw.author.trim() ? raw.author.trim().slice(0, 120) : undefined,
    likes: likesNum,
    adminComments: sanitizeStoredComments(raw.adminComments),
    createdAt: typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

function mergeStoredIdeas(
  primary: StoredIdeaRecord[],
  secondary: Array<Record<string, unknown>>
): StoredIdeaRecord[] {
  const map = new Map<string, StoredIdeaRecord>();
  const upsert = (candidate: StoredIdeaRecord) => {
    const existing = map.get(candidate.id);
    if (!existing) {
      map.set(candidate.id, candidate);
      return;
    }
    map.set(candidate.id, {
      ...existing,
      ...candidate,
      likes: Math.max(existing.likes || 0, candidate.likes || 0),
      adminComments: mergeStoredCommentLists(existing.adminComments || [], candidate.adminComments || []),
    });
  };
  for (const raw of secondary) {
    if (!raw || typeof raw !== 'object') continue;
    const normalized = normalizeStoredIdea(raw);
    if (normalized) upsert(normalized);
  }
  for (const item of primary) {
    if (!item || typeof item !== 'object') continue;
    const normalized = normalizeStoredIdea(item as unknown as Record<string, unknown>);
    if (normalized) upsert(normalized);
  }
  return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
}

const previewLookupCache = new Map<string, { previewUrl: string | null; expiresAt: number }>();

async function lookupAudioPreviewUrl(title: string, artist: string): Promise<string | null> {
  const cleanTitle = title.replace(/\(.*?\)/g, '').replace(/[’‘]/g, "'").trim();
  const cleanArtist = artist.split('&')[0].trim();
  const cacheKey = `${cleanTitle.toLowerCase()}__${cleanArtist.toLowerCase()}`;
  const cached = previewLookupCache.get(cacheKey);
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
          previewLookupCache.set(cacheKey, {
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
        previewLookupCache.set(cacheKey, {
          previewUrl: hit.preview,
          // Deezer preview URLs carry time-limited tokens, cache briefly
          expiresAt: Date.now() + 30 * 60 * 1000,
        });
        return hit.preview;
      }
    }
  } catch {
    // ignore fallback error
  }

  previewLookupCache.set(cacheKey, {
    previewUrl: null,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    const current = await readLocalSnapshot();
    res.json({
      ok: true,
      updatedAt: current?.updatedAt || 0,
    });
  });

  app.get('/api/music/preview', async (req: Request, res: Response) => {
    const title = String(req.query.title || '').trim();
    const artist = String(req.query.artist || '').trim();
    if (!title) {
      res.status(400).json({ ok: false, error: 'Missing track title' });
      return;
    }
    const previewUrl = await lookupAudioPreviewUrl(title, artist);
    res.json({ ok: true, previewUrl });
  });

  app.get('/api/sync/stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseClients.add(res);

    const current = await readLocalSnapshot();
    try {
      res.write(
        `event: connected\ndata: ${JSON.stringify({
          updatedAt: current?.updatedAt || 0,
          updatedBy: current?.updatedBy || 'server',
          snapshot: current,
        })}\n\n`
      );
    } catch {
      sseClients.delete(res);
      return;
    }

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get('/api/sync', async (_req: Request, res: Response) => {
    try {
      const local = await readLocalSnapshot();
      res.json({
        ok: true,
        snapshot: local,
        serverTime: Date.now(),
      });
    } catch (err) {
      console.error('GET /api/sync failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to read sync snapshot' });
    }
  });

  app.post('/api/sync', async (req: Request, res: Response) => {
    try {
      const adminHeader = String(req.headers['x-admin-code'] || '').trim();
      if (adminHeader !== ADMIN_PASSCODE) {
        res.status(401).json({ ok: false, error: 'Unauthorized: invalid admin passcode' });
        return;
      }

      const body = req.body as Partial<StoredSyncSnapshot> | undefined;
      if (!body || typeof body !== 'object' || !body.data || typeof body.data !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid sync payload' });
        return;
      }

      const nextSnapshot: StoredSyncSnapshot = {
        version: typeof body.version === 'number' ? body.version : 1,
        updatedAt: typeof body.updatedAt === 'number' && body.updatedAt > 0 ? body.updatedAt : Date.now(),
        updatedBy: typeof body.updatedBy === 'string' ? body.updatedBy : 'admin',
        data: body.data,
      };

      await writeLocalSnapshot(nextSnapshot);

      res.json({
        ok: true,
        snapshot: nextSnapshot,
        serverTime: Date.now(),
      });
    } catch (err) {
      console.error('POST /api/sync failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to save sync snapshot' });
    }
  });

  // Allow non-admin visitors to sync user-submitted artworks (pending), ideas, character likes & comments
  app.post('/api/sync/guest', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        type?: string;
        item?: Record<string, unknown>;
        characterId?: string;
        comment?: Record<string, unknown>;
        visitorId?: string;
        desiredLiked?: boolean;
      };
      if (!body || typeof body !== 'object' || !body.type) {
        res.status(400).json({ ok: false, error: 'Invalid guest update' });
        return;
      }

      const existing = await readLocalSnapshot();
      if (!existing) {
        res.json({ ok: true, skipped: true, reason: 'No base snapshot initialized yet' });
        return;
      }

      const nextData = { ...existing.data };
      let likeResponseMeta: { liked?: boolean; delta?: number; likes?: number } | null = null;

      if (body.type === 'artwork' && body.item) {
        const list = Array.isArray(nextData.artworks) ? [...(nextData.artworks as Array<Record<string, unknown>>)] : [];
        const artId = String(body.item.id || '');
        if (artId && !list.some((a) => String(a.id) === artId)) {
          list.unshift({ ...body.item, status: 'pending' });
          nextData.artworks = list;
        }
      } else if (body.type === 'idea' && body.item) {
        const list = Array.isArray(nextData.submittedIdeas)
          ? [...(nextData.submittedIdeas as Array<Record<string, unknown>>)]
          : [];
        const ideaId = String(body.item.id || '');
        if (ideaId && !list.some((i) => String(i.id) === ideaId)) {
          list.unshift(body.item);
          nextData.submittedIdeas = list;
        }
      } else if ((body.type === 'like' || body.type === 'toggle-character-like') && body.characterId) {
        const ledger = await readLikesLedger();
        const visitorKey = resolveVisitorKey(body.visitorId, req);
        const desired = typeof body.desiredLiked === 'boolean' ? body.desiredLiked : true;
        const { nextBucket, likedNow, delta } = applyLedgerVote(
          ledger.characters,
          body.characterId,
          visitorKey,
          desired
        );
        if (delta !== 0) {
          await writeLikesLedger({ ...ledger, characters: nextBucket });
        }

        const chars = Array.isArray(nextData.characters)
          ? [...(nextData.characters as Array<Record<string, unknown>>)]
          : [];
        let foundChar = false;
        let resolvedLikes = 0;
        nextData.characters = chars.map((c) => {
          if (String(c.id) !== body.characterId) return c;
          foundChar = true;
          const baseLikes = typeof c.likes === 'number' && Number.isFinite(c.likes) ? Math.max(0, Math.floor(c.likes)) : 0;
          const nextLikes = Math.max(0, baseLikes + delta);
          resolvedLikes = nextLikes;
          return { ...c, likes: nextLikes };
        });
        likeResponseMeta = foundChar
          ? { liked: likedNow, delta, likes: resolvedLikes }
          : { liked: likedNow, delta };
      } else if (body.type === 'comment' && body.characterId && body.comment) {
        const chars = Array.isArray(nextData.characters)
          ? [...(nextData.characters as Array<Record<string, unknown>>)]
          : [];
        nextData.characters = chars.map((c) => {
          if (String(c.id) !== body.characterId) return c;
          const comments = Array.isArray(c.comments) ? [...(c.comments as unknown[]), body.comment] : [body.comment];
          return { ...c, comments };
        });
      }

      if (likeResponseMeta && likeResponseMeta.delta === 0) {
        res.json({
          ok: true,
          updatedAt: existing.updatedAt,
          ...likeResponseMeta,
        });
        return;
      }

      const updated: StoredSyncSnapshot = {
        ...existing,
        updatedAt: Date.now(),
        updatedBy: 'visitor',
        data: nextData,
      };
      await writeLocalSnapshot(updated);
      res.json({
        ok: true,
        updatedAt: updated.updatedAt,
        ...(likeResponseMeta || {}),
      });
    } catch (err) {
      console.error('POST /api/sync/guest failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to apply guest submission' });
    }
  });

  app.get('/api/ideas', async (_req: Request, res: Response) => {
    try {
      const ideasList = await readIdeasStore();
      const snapshot = await readLocalSnapshot();
      const snapIdeas = Array.isArray(snapshot?.data?.submittedIdeas)
        ? (snapshot.data.submittedIdeas as Array<Record<string, unknown>>)
        : [];
      const merged = mergeStoredIdeas(ideasList, snapIdeas);
      res.json({ ok: true, ideas: merged });
    } catch (err) {
      console.error('GET /api/ideas failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to load ideas' });
    }
  });

  app.post('/api/ideas', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<StoredIdeaRecord> | undefined;
      const content = typeof body?.content === 'string' ? body.content.trim().slice(0, 5000) : '';
      if (!content) {
        res.status(400).json({ ok: false, error: 'Nội dung idea không được để trống' });
        return;
      }
      const id =
        typeof body?.id === 'string' && body.id.trim()
          ? body.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)
          : `idea_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const titleRaw =
        typeof body?.title === 'string' && body.title.trim()
          ? body.title.trim()
          : content.split(/\r?\n/)[0]?.trim() || 'Idea';
      const author =
        typeof body?.author === 'string' && body.author.trim()
          ? body.author.trim().slice(0, 120)
          : undefined;
      const createdAt =
        typeof body?.createdAt === 'number' && Number.isFinite(body.createdAt)
          ? body.createdAt
          : Date.now();

      const record: StoredIdeaRecord = {
        id,
        title: titleRaw.slice(0, 200),
        content,
        ...(author ? { author } : {}),
        likes: typeof body?.likes === 'number' && Number.isFinite(body.likes) ? Math.max(0, Math.floor(body.likes)) : 0,
        adminComments: sanitizeStoredComments(body?.adminComments),
        createdAt,
      };

      const currentIdeas = await readIdeasStore();
      const nextIdeas = mergeStoredIdeas([record], currentIdeas as unknown as Array<Record<string, unknown>>);
      await writeIdeasStore(nextIdeas);

      const snapshot = await readLocalSnapshot();
      if (snapshot) {
        const snapIdeas = Array.isArray(snapshot.data.submittedIdeas)
          ? (snapshot.data.submittedIdeas as Array<Record<string, unknown>>)
          : [];
        if (!snapIdeas.some((i) => String(i.id) === id)) {
          await writeLocalSnapshot({
            ...snapshot,
            updatedAt: Date.now(),
            updatedBy: 'visitor',
            data: {
              ...snapshot.data,
              submittedIdeas: [record, ...snapIdeas],
            },
          });
        }
      }

      res.json({ ok: true, idea: record });
    } catch (err) {
      console.error('POST /api/ideas failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to save idea' });
    }
  });

  app.post('/api/ideas/:id/like', async (req: Request, res: Response) => {
    try {
      const targetId = String(req.params.id || '').trim();
      if (!targetId) {
        res.status(400).json({ ok: false, error: 'Missing idea id' });
        return;
      }

      const ideasList = await readIdeasStore();
      const snapshot = await readLocalSnapshot();
      const snapIdeas = Array.isArray(snapshot?.data?.submittedIdeas)
        ? (snapshot.data.submittedIdeas as Array<Record<string, unknown>>)
        : [];
      let merged = mergeStoredIdeas(ideasList, snapIdeas);

      let target = merged.find((item) => item.id === targetId);
      if (!target && req.body && typeof req.body === 'object' && req.body.fallbackIdea) {
        const normalizedFallback = normalizeStoredIdea(req.body.fallbackIdea as Record<string, unknown>);
        if (normalizedFallback && normalizedFallback.id === targetId) {
          target = normalizedFallback;
          merged = [target, ...merged];
        }
      }

      if (!target) {
        res.status(404).json({ ok: false, error: 'Idea not found' });
        return;
      }

      const bodyObj = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const ledger = await readLikesLedger();
      const visitorKey = resolveVisitorKey(bodyObj.visitorId, req);
      const desiredLiked = typeof bodyObj.desiredLiked === 'boolean' ? bodyObj.desiredLiked : true;
      const { nextBucket, likedNow, delta } = applyLedgerVote(
        ledger.ideas,
        targetId,
        visitorKey,
        desiredLiked
      );

      if (delta !== 0) {
        await writeLikesLedger({ ...ledger, ideas: nextBucket });
      }

      const updatedIdea: StoredIdeaRecord = {
        ...target,
        likes: Math.max(0, Math.floor(Number(target.likes) || 0) + delta),
      };

      if (delta !== 0) {
        const nextIdeas = merged.map((item) => (item.id === targetId ? updatedIdea : item));
        await writeIdeasStore(nextIdeas);

        if (snapshot) {
          const hasInSnap = snapIdeas.some((item) => String(item.id) === targetId);
          const nextSnapIdeas = hasInSnap
            ? snapIdeas.map((item) => (String(item.id) === targetId ? updatedIdea : item))
            : [updatedIdea, ...snapIdeas];
          await writeLocalSnapshot({
            ...snapshot,
            updatedAt: Date.now(),
            updatedBy: 'visitor',
            data: {
              ...snapshot.data,
              submittedIdeas: nextSnapIdeas,
            },
          });
        }
      }

      res.json({ ok: true, idea: updatedIdea, liked: likedNow, delta });
    } catch (err) {
      console.error('POST /api/ideas/:id/like failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to like idea' });
    }
  });

  app.post('/api/ideas/:id/comment', async (req: Request, res: Response) => {
    try {
      const adminHeader = String(req.headers['x-admin-code'] || '').trim();
      if (adminHeader !== ADMIN_PASSCODE) {
        res.status(401).json({ ok: false, error: 'Unauthorized: chỉ chủ web / admin mới có quyền bình luận.' });
        return;
      }

      const targetId = String(req.params.id || '').trim();
      const body = req.body as { content?: unknown; author?: unknown; fallbackIdea?: unknown } | undefined;
      const content = typeof body?.content === 'string' ? body.content.trim().slice(0, 2000) : '';
      const author =
        typeof body?.author === 'string' && body.author.trim()
          ? body.author.trim().slice(0, 100)
          : 'Chủ Web';

      if (!targetId) {
        res.status(400).json({ ok: false, error: 'Missing idea id' });
        return;
      }
      if (!content) {
        res.status(400).json({ ok: false, error: 'Nội dung bình luận không được để trống' });
        return;
      }

      const ideasList = await readIdeasStore();
      const snapshot = await readLocalSnapshot();
      const snapIdeas = Array.isArray(snapshot?.data?.submittedIdeas)
        ? (snapshot.data.submittedIdeas as Array<Record<string, unknown>>)
        : [];
      let merged = mergeStoredIdeas(ideasList, snapIdeas);

      let target = merged.find((item) => item.id === targetId);
      if (!target && body?.fallbackIdea && typeof body.fallbackIdea === 'object') {
        const normalizedFallback = normalizeStoredIdea(body.fallbackIdea as Record<string, unknown>);
        if (normalizedFallback && normalizedFallback.id === targetId) {
          target = normalizedFallback;
          merged = [target, ...merged];
        }
      }

      if (!target) {
        res.status(404).json({ ok: false, error: 'Idea not found' });
        return;
      }

      const newComment: StoredCommentItem = {
        id: `icmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        author,
        content,
        createdAt: Date.now(),
      };
      const updatedIdea: StoredIdeaRecord = {
        ...target,
        adminComments: [...(target.adminComments || []), newComment].slice(-100),
      };

      const nextIdeas = merged.map((item) => (item.id === targetId ? updatedIdea : item));
      await writeIdeasStore(nextIdeas);

      if (snapshot) {
        const hasInSnap = snapIdeas.some((item) => String(item.id) === targetId);
        const nextSnapIdeas = hasInSnap
          ? snapIdeas.map((item) => (String(item.id) === targetId ? updatedIdea : item))
          : [updatedIdea, ...snapIdeas];
        await writeLocalSnapshot({
          ...snapshot,
          updatedAt: Date.now(),
          updatedBy: 'admin',
          data: {
            ...snapshot.data,
            submittedIdeas: nextSnapIdeas,
          },
        });
      }

      res.json({ ok: true, idea: updatedIdea, comment: newComment });
    } catch (err) {
      console.error('POST /api/ideas/:id/comment failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to save admin comment' });
    }
  });

  app.delete('/api/ideas/:id', async (req: Request, res: Response) => {
    try {
      const adminHeader = String(req.headers['x-admin-code'] || '').trim();
      if (adminHeader !== ADMIN_PASSCODE) {
        res.status(401).json({ ok: false, error: 'Unauthorized: invalid admin passcode' });
        return;
      }
      const targetId = String(req.params.id || '').trim();
      if (!targetId) {
        res.status(400).json({ ok: false, error: 'Missing idea id' });
        return;
      }
      const currentIdeas = await readIdeasStore();
      const filteredIdeas = currentIdeas.filter((item) => item.id !== targetId);
      await writeIdeasStore(filteredIdeas);

      const snapshot = await readLocalSnapshot();
      if (snapshot && Array.isArray(snapshot.data.submittedIdeas)) {
        const filteredSnap = (snapshot.data.submittedIdeas as Array<Record<string, unknown>>).filter(
          (item) => String(item.id) !== targetId
        );
        await writeLocalSnapshot({
          ...snapshot,
          updatedAt: Date.now(),
          updatedBy: 'admin',
          data: {
            ...snapshot.data,
            submittedIdeas: filteredSnap,
          },
        });
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/ideas/:id failed:', err);
      res.status(500).json({ ok: false, error: 'Failed to delete idea' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Seally Aquarium Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
