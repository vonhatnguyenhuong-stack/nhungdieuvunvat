import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { User } from '@supabase/supabase-js';
import {
  formatSupabaseAuthErrorVi,
  isSupabaseAdminUser,
  SUPABASE_ADMIN_EMAIL,
} from '../supabase';
import {
  isoOrNumberToMillis,
  mapArtworkToRow,
  mapCharacterToRow,
  mapConfigRowToPatch,
  mapNoteToRow,
  mapRowToArtwork,
  mapRowToCharacter,
  mapRowToIdea,
  mapRowToNote,
  mapRowToScenario,
  mapScenarioToRow,
} from './supabaseSync';

test('SUPABASE_ADMIN_EMAIL defaults to vonhatnguyenhuong@gmail.com and requires confirmed email', () => {
  assert.equal(SUPABASE_ADMIN_EMAIL, 'vonhatnguyenhuong@gmail.com');

  const confirmedAdmin = {
    id: 'uid-admin',
    email: 'VoNhatNguyenHuong@gmail.com',
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
  } as unknown as User;

  const unconfirmedAdmin = {
    id: 'uid-unconfirmed',
    email: 'vonhatnguyenhuong@gmail.com',
  } as unknown as User;

  const nonAdmin = {
    id: 'uid-other',
    email: 'visitor@example.com',
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
  } as unknown as User;

  assert.equal(isSupabaseAdminUser(confirmedAdmin), true);
  assert.equal(isSupabaseAdminUser(unconfirmedAdmin), false);
  assert.equal(isSupabaseAdminUser(nonAdmin), false);
  assert.equal(isSupabaseAdminUser(null), false);
});

test('formatSupabaseAuthErrorVi returns clear Vietnamese messages for auth errors', () => {
  assert.match(
    formatSupabaseAuthErrorVi(new Error('Invalid login credentials')),
    /Email hoặc mật khẩu Supabase/i
  );
  assert.match(
    formatSupabaseAuthErrorVi(new Error('Email not confirmed')),
    /chưa được xác nhận/i
  );
  assert.match(
    formatSupabaseAuthErrorVi(new Error('Failed to fetch')),
    /Không thể kết nối tới Supabase/i
  );
});

test('isoOrNumberToMillis parses numeric timestamps, ISO strings, and fallbacks', () => {
  assert.equal(isoOrNumberToMillis('2026-06-01T00:00:00.000Z', 1700000000123), 1700000000123);
  assert.equal(isoOrNumberToMillis(1750000000456), 1750000000456);
  assert.equal(
    isoOrNumberToMillis('2026-06-01T00:00:00.000Z'),
    Date.parse('2026-06-01T00:00:00.000Z')
  );
});

test('mapCharacterToRow and mapRowToCharacter round-trip character fields including playlist safely', () => {
  const row = mapCharacterToRow(
    {
      id: 'char_01',
      name: 'Seally Moon',
      tags: ['GL', 'fantasy'],
      description: 'Mềm mại',
      adminNote: 'Note riêng',
      imageUrl: 'data:image/png;base64,abc',
      googleAiUrl: 'https://aistudio.google.com/bot',
      storyUrl: 'https://docs.google.com/story',
      story: 'Ngày xửa ngày xưa...',
      playlist: [
        { id: 'trk_1', title: 'Ocean Lullaby', artist: 'Seally', url: 'https://example.com/ocean.mp3' },
      ],
      likes: 12,
      comments: [{ id: 'c1', author: 'Khách', content: 'Xinh quá', createdAt: 1700000000000 }],
      createdAt: 1710000000000,
    },
    'admin-uuid-1'
  );

  assert.equal(row.id, 'char_01');
  assert.equal(row.author_id, 'admin-uuid-1');
  assert.equal(row.is_public, true);
  assert.equal(row.likes, 12);
  assert.equal(Array.isArray(row.playlist), true);
  assert.equal((row.playlist as Array<{ id: string }>)[0]?.id, 'trk_1');

  const mapped = mapRowToCharacter({
    ...row,
    created_at: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(mapped.id, 'char_01');
  assert.equal(mapped.name, 'Seally Moon');
  assert.deepEqual(mapped.tags, ['GL', 'fantasy']);
  assert.equal(mapped.description, 'Mềm mại');
  assert.equal(mapped.adminNote, 'Note riêng');
  assert.equal(mapped.playlist?.length, 1);
  assert.equal(mapped.playlist?.[0]?.title, 'Ocean Lullaby');
  assert.equal(mapped.likes, 12);
  assert.equal(mapped.comments.length, 1);
  assert.equal(mapped.createdAt, 1710000000000);
});

test('image mappers reject SVG and oversized data URLs explicitly instead of silently truncating', () => {
  assert.throws(
    () =>
      mapCharacterToRow({
        id: 'char_svg',
        name: 'Bad SVG',
        tags: [],
        story: '',
        imageUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        likes: 0,
        comments: [],
        createdAt: 1,
      }),
    /không hợp lệ/i
  );

  assert.throws(
    () =>
      mapArtworkToRow({
        id: 'art_huge',
        characterName: 'Seally',
        artistName: 'Tester',
        imageDataUrl: `data:image/jpeg;base64,${'A'.repeat(910000)}`,
        status: 'pending',
        createdAt: 1,
      }),
    /vượt quá dung lượng/i
  );

  assert.throws(
    () =>
      mapNoteToRow({
        id: 'note_huge',
        characterId: 'char_1',
        characterName: 'Seally',
        title: 'Note',
        content: 'Text',
        imageUrl: `data:image/png;base64,${'B'.repeat(610000)}`,
        createdAt: 1,
      }),
    /vượt quá dung lượng/i
  );
});

test('mapScenarioToRow, mapNoteToRow, mapArtworkToRow, and mapRowToIdea preserve fields cleanly', () => {
  const rpRow = mapScenarioToRow(
    { id: 'rp_1', title: 'Đêm mưa', prompt: 'Gặp dưới mái hiên', mood: 'Trầm lắng', createdAt: 5000 },
    'admin-1'
  );
  const rp = mapRowToScenario(rpRow);
  assert.equal(rp.id, 'rp_1');
  assert.equal(rp.title, 'Đêm mưa');
  assert.equal(rp.mood, 'Trầm lắng');
  assert.equal(rp.createdAt, 5000);

  const noteRow = mapNoteToRow({
    id: 'note_1',
    characterId: 'char_01',
    characterName: 'Seally Moon',
    topic: 'lore',
    title: 'Bí mật đại dương',
    content: 'Thích sưu tầm vỏ sò',
    createdAt: 6000,
    updatedAt: 6500,
  });
  const note = mapRowToNote(noteRow);
  assert.equal(note.topic, 'lore');
  assert.equal(note.characterId, 'char_01');
  assert.equal(note.createdAt, 6000);

  const artRow = mapArtworkToRow({
    id: 'art_1',
    characterName: 'Seally Moon',
    artistName: 'Mochi',
    imageDataUrl: 'data:image/webp;base64,xyz',
    note: 'Tặng tiệm',
    tags: ['pastel'],
    status: 'pending',
    createdAt: 7000,
  });
  assert.equal(artRow.status, 'pending');
  const art = mapRowToArtwork(artRow);
  assert.equal(art.status, 'pending');
  assert.equal(art.artistName, 'Mochi');
  assert.deepEqual(art.tags, ['pastel']);

  const idea = mapRowToIdea({
    id: 'idea_1',
    title: 'Cá sao',
    content: 'Thêm cá sao nhé!',
    author: 'Bạn nhỏ',
    postcard_style: 'starlight',
    likes: 4,
    admin_comments: [{ id: 'ac1', author: 'Admin', content: 'Okela!', createdAt: 8000 }],
    client_created_at: 7500,
    created_at: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(idea.postcardStyle, 'starlight');
  assert.equal(idea.likes, 4);
  assert.equal(idea.adminComments?.length, 1);
  assert.equal(idea.createdAt, 7500);
});

test('mapConfigRowToPatch repairs missing keys and keeps partner #3 discordUrl clear', () => {
  const { patch, updatedAt } = mapConfigRowToPatch({
    announcement: 'Thông báo mới từ Supabase',
    announcement_history: [{ id: 'a1', content: 'Cũ', createdAt: 100 }],
    default_tags: ['fantasy', 'GL'],
    connect_links: { facebook: 'https://fb.com/test', discord: '', forms: '', ngl: '' },
    partners: [
      { id: 'partner-1', name: 'P1', avatarUrl: '', facebookUrl: '', discordUrl: 'https://discord.gg/1' },
      { id: 'partner-2', name: 'P2', avatarUrl: '', facebookUrl: '', discordUrl: 'https://discord.gg/2' },
      { id: 'partner-3', name: 'P3', avatarUrl: '', facebookUrl: '', discordUrl: 'https://discord.gg/3' },
    ],
    site_titles: { welcomeMainTitle: 'Tiệm Cá Supabase' },
    updated_at: '2026-06-15T12:00:00.000Z',
  });

  assert.equal(patch.announcement, 'Thông báo mới từ Supabase');
  assert.equal(patch.announcementHistory?.length, 1);
  assert.deepEqual(patch.defaultTags, ['fantasy', 'GL']);
  assert.equal(patch.partners?.[2]?.discordUrl, '');
  assert.equal(patch.siteTitles?.welcomeMainTitle, 'Tiệm Cá Supabase');
  assert.equal(updatedAt, Date.parse('2026-06-15T12:00:00.000Z'));
});

test('001_initial_schema.sql enforces RLS, email confirmation admin checks, search_path, and realtime', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/001_initial_schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const expectedTables = [
    'admins',
    'aquarium_config',
    'site_stats',
    'playlists',
    'characters',
    'roleplay_scenarios',
    'character_notes',
    'artworks',
    'artwork_delete_secrets',
    'submitted_ideas',
    'character_like_receipts',
    'idea_like_receipts',
  ];

  for (const tbl of expectedTables) {
    assert.match(
      sql,
      new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY;`),
      `RLS not enabled for ${tbl}`
    );
  }

  assert.match(sql, /u\.email_confirmed_at IS NOT NULL/);
  assert.match(sql, /vonhatnguyenhuong@gmail\.com/);

  const realtimeTables = [
    'aquarium_config',
    'site_stats',
    'playlists',
    'characters',
    'roleplay_scenarios',
    'character_notes',
    'artworks',
    'submitted_ideas',
  ];
  for (const tbl of realtimeTables) {
    assert.match(sql, new RegExp(`'${tbl}'`), `Realtime list missing ${tbl}`);
  }

  const secDefCount = (sql.match(/SECURITY DEFINER/g) || []).length;
  const searchPathCount = (sql.match(/SET search_path\s*=/g) || []).length;
  assert.ok(secDefCount >= 11);
  assert.equal(
    searchPathCount,
    secDefCount,
    'Every SECURITY DEFINER function must explicitly set search_path'
  );
});

test('002_complete_persistence_fixes.sql adds character playlist, site_stats, hashed artwork PIN RPCs, and search_path hygiene', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/002_complete_persistence_fixes.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  assert.match(sql, /ADD COLUMN IF NOT EXISTS playlist jsonb NOT NULL DEFAULT '\[\]'::jsonb/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.site_stats/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.artwork_delete_secrets/);
  assert.match(sql, /ALTER TABLE public\.artwork_delete_secrets ENABLE ROW LEVEL SECURITY;/);
  assert.match(sql, /REVOKE ALL ON TABLE public\.artwork_delete_secrets FROM PUBLIC, anon, authenticated;/);
  assert.match(sql, /DROP FUNCTION IF EXISTS public\.submit_pending_artwork\(text, text, text, text, text, jsonb, bigint\);/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.increment_visitor_count\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.set_artwork_delete_pin\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.delete_own_artwork\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.get_voter_liked_idea_ids\(/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.add_idea_admin_comment\(/);
  assert.match(sql, /pg_catalog\.sha256/);

  const secDefCount = (sql.match(/SECURITY DEFINER/g) || []).length;
  const searchPathCount = (sql.match(/SET search_path\s*=/g) || []).length;
  assert.ok(secDefCount >= 6);
  assert.equal(
    searchPathCount,
    secDefCount,
    'Every SECURITY DEFINER function in 002 must explicitly set search_path'
  );
});
