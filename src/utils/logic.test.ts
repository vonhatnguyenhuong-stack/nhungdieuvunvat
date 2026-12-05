import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAdminPassword,
  toggleFavoriteId,
  incrementCharacterLikes,
  validateCharacterInput,
  validateArtworkInput,
  validateRoleplayScenarioInput,
  normalizeTagsList,
  validateIdeaInput,
  calculateNextSongIndex,
  getSpotifyEmbedUrl,
  isSpotifyUrl,
  canDeleteArtwork,
} from './logic';

test('checkAdminPassword verifies default password 527', () => {
  assert.equal(checkAdminPassword('527'), true);
  assert.equal(checkAdminPassword(' 527 '), true);
  assert.equal(checkAdminPassword('wrong'), false);
  assert.equal(checkAdminPassword(''), false);
});

test('toggleFavoriteId adds and removes IDs properly', () => {
  const initial: string[] = ['char-1', 'char-2'];
  const added = toggleFavoriteId(initial, 'char-3');
  assert.deepEqual(added, ['char-1', 'char-2', 'char-3']);

  const removed = toggleFavoriteId(added, 'char-2');
  assert.deepEqual(removed, ['char-1', 'char-3']);
});

test('incrementCharacterLikes increases likes by 1', () => {
  const char = {
    id: '1',
    name: 'Sirius',
    tags: ['mysterious'],
    story: 'Story content',
    likes: 0,
    comments: [],
    createdAt: Date.now(),
  };
  const updated = incrementCharacterLikes(char);
  assert.equal(updated.likes, 1);
});

test('validateCharacterInput validates name and optional GG AI / story links', () => {
  assert.equal(validateCharacterInput('').valid, false);
  assert.equal(validateCharacterInput('   ').valid, false);
  assert.equal(validateCharacterInput('Seally').valid, true);
  assert.equal(
    validateCharacterInput('Seally', 'https://docs.google.com/story', 'https://aistudio.google.com/bot').valid,
    true
  );
  assert.equal(
    validateCharacterInput('Seally', 'https://docs.google.com/story', 'not-a-url').valid,
    false
  );
  assert.equal(
    validateCharacterInput('Seally', 'www.example.com').valid,
    false
  );
});

test('validateArtworkInput requires uploaded image file/local path and rejects external image URLs', () => {
  assert.equal(validateArtworkInput('', 'Artist', 'data:image/png;base64,...').valid, false);
  assert.equal(validateArtworkInput('Char', '', 'data:image/png;base64,...').valid, false);
  assert.equal(validateArtworkInput('Char', 'Artist', 'not-a-data-url').valid, false);
  assert.equal(validateArtworkInput('Char', 'Artist', 'data:image/jpeg;base64,abc').valid, true);
  assert.equal(validateArtworkInput('Char', 'Artist', 'https://example.com/art.png', 'pin1').valid, false);
  assert.equal(validateArtworkInput('Char', 'Artist', 'http://example.com/art.jpg', 'pin2').valid, false);
  assert.equal(validateArtworkInput('Char', 'Artist', 'data:image/jpeg;base64,abc', '').valid, false);
  assert.equal(validateArtworkInput('Char', 'Artist', 'data:image/jpeg;base64,abc', 'pass123').valid, true);
});

test('validateRoleplayScenarioInput requires title and prompt', () => {
  assert.equal(validateRoleplayScenarioInput('', 'Prompt text').valid, false);
  assert.equal(validateRoleplayScenarioInput('Title', '   ').valid, false);
  assert.equal(validateRoleplayScenarioInput('Night Rain', 'Meeting under an awning').valid, true);
});

test('normalizeTagsList deduplicates case-insensitively and strips leading #', () => {
  assert.deepEqual(
    normalizeTagsList([' #fantasy ', 'Fantasy', 'GL', ' hiện đại ', '#gl', '']),
    ['fantasy', 'GL', 'hiện đại']
  );
});

test('canDeleteArtwork enforces artist name and passcode matching or admin authorization', () => {
  const art = { artistName: 'VanGogh', deletePasscode: 'starry123' };
  
  // Non-matching artist
  assert.equal(canDeleteArtwork(art, 'Monet', 'starry123', false), false);
  
  // Non-matching passcode
  assert.equal(canDeleteArtwork(art, 'VanGogh', 'wrongpass', false), false);
  
  // Case-insensitive artist match + exact passcode match
  assert.equal(canDeleteArtwork(art, 'vangogh', 'starry123', false), true);
  assert.equal(canDeleteArtwork(art, ' VANGOGH ', 'starry123', false), true);
  
  // Admin bypass
  assert.equal(canDeleteArtwork(art, '', '', true), true);
  assert.equal(canDeleteArtwork(art, 'random', 'wrong', true), true);
});

test('validateIdeaInput validates presence of title and content', () => {
  assert.equal(validateIdeaInput('', 'Content').valid, false);
  assert.equal(validateIdeaInput('Title', '  ').valid, false);
  assert.equal(validateIdeaInput('Title', 'Content').valid, true);
});

test('calculateNextSongIndex loops or stops as configured', () => {
  assert.equal(calculateNextSongIndex(0, 3, true), 1);
  assert.equal(calculateNextSongIndex(2, 3, true), 0);
  assert.equal(calculateNextSongIndex(2, 3, false), 2);
  assert.equal(calculateNextSongIndex(0, 0, true), 0);
});

test('getSpotifyEmbedUrl and isSpotifyUrl identify spotify links correctly', () => {
  const trackUrl = 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT';
  assert.equal(isSpotifyUrl(trackUrl), true);
  assert.equal(
    getSpotifyEmbedUrl(trackUrl),
    'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0'
  );

  const intlUrl = 'https://open.spotify.com/intl-vi/track/7iN1Perform?si=123';
  assert.equal(isSpotifyUrl(intlUrl), true);
  assert.equal(
    getSpotifyEmbedUrl(intlUrl),
    'https://open.spotify.com/embed/track/7iN1Perform?utm_source=generator&theme=0'
  );

  const normalUrl = 'https://upload.wikimedia.org/music.mp3';
  assert.equal(isSpotifyUrl(normalUrl), false);
  assert.equal(getSpotifyEmbedUrl(normalUrl), null);
});

test('getNextBannerIndex cycles smoothly across all 6 Chiikawa banners', async () => {
  const { getNextBannerIndex } = await import('./logic');
  assert.equal(getNextBannerIndex(0, 6), 1);
  assert.equal(getNextBannerIndex(4, 6), 5);
  assert.equal(getNextBannerIndex(5, 6), 0);
  assert.equal(getNextBannerIndex(0, 0), 0);
});

test('buildSthAboutCharSummaries combines characters and note-only characters with topic counts', async () => {
  const { buildSthAboutCharSummaries } = await import('./logic');
  const summaries = buildSthAboutCharSummaries(
    [
      {
        id: 'c1',
        name: 'Seally',
        tags: ['fantasy'],
        story: '',
        likes: 0,
        comments: [],
        createdAt: 1,
      },
    ],
    [
      { characterId: 'c1', characterName: 'Seally', topic: 'lore' },
      { characterId: 'c1', characterName: 'Seally', topic: 'daily' },
      { characterId: 'custom_1', characterName: 'Mochi', topic: 'funfact' },
    ]
  );

  assert.equal(summaries.length, 2);
  assert.equal(summaries[0].name, 'Seally');
  assert.equal(summaries[0].notesCount, 2);
  assert.equal(summaries[0].loreCount, 1);
  assert.equal(summaries[0].dailyCount, 1);
  assert.equal(summaries[1].name, 'Mochi');
  assert.equal(summaries[1].funfactCount, 1);
});

test('hasValidPreview accurately checks for non-empty previewUrl', async () => {
  const { hasValidPreview } = await import('./logic');
  assert.equal(hasValidPreview({ previewUrl: 'https://audio.example.com/stream.mp3' }), true);
  assert.equal(hasValidPreview({ previewUrl: null }), false);
  assert.equal(hasValidPreview({ previewUrl: undefined }), false);
  assert.equal(hasValidPreview({ previewUrl: '   ' }), false);
  assert.equal(hasValidPreview(null), false);
});

test('findNextAvailablePreviewIndex skips tracks without previews and wraps around', async () => {
  const { findNextAvailablePreviewIndex } = await import('./logic');
  const playlist = [
    { previewUrl: 'http://audio/1.mp3' },
    { previewUrl: null }, // no preview
    { previewUrl: null }, // no preview
    { previewUrl: 'http://audio/4.mp3' },
  ];

  // From 0, next should skip 1 and 2, and return index 3
  assert.equal(findNextAvailablePreviewIndex(0, playlist, 'next'), 3);
  // From 3, next wraps around to index 0
  assert.equal(findNextAvailablePreviewIndex(3, playlist, 'next'), 0);
  // From 3, prev skips 2 and 1, returning index 0
  assert.equal(findNextAvailablePreviewIndex(3, playlist, 'prev'), 0);
});

test('calculatePrevSongIndex and formatTime behave correctly', async () => {
  const { calculatePrevSongIndex, formatTime } = await import('./logic');
  assert.equal(calculatePrevSongIndex(2, 5, true), 1);
  assert.equal(calculatePrevSongIndex(0, 5, true), 4);
  assert.equal(calculatePrevSongIndex(0, 5, false), 0);

  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(9), '0:09');
  assert.equal(formatTime(30), '0:30');
  assert.equal(formatTime(75), '1:15');
});

test('validateCharacterNoteInput rejects external image URLs and accepts uploaded data URLs', async () => {
  const { validateCharacterNoteInput } = await import('./logic');
  assert.equal(validateCharacterNoteInput('', 'Lore title', 'Content').valid, false);
  assert.equal(validateCharacterNoteInput('Sirius', '  ', 'Content').valid, false);
  assert.equal(validateCharacterNoteInput('Sirius', 'Lore title', '').valid, false);
  assert.equal(validateCharacterNoteInput('Sirius', 'Lore title', 'Interesting fact').valid, true);
  assert.equal(
    validateCharacterNoteInput('Sirius', 'Lore title', 'Interesting fact', 'https://example.com/a.png').valid,
    false
  );
  assert.equal(
    validateCharacterNoteInput('Sirius', 'Lore title', 'Interesting fact', 'data:image/png;base64,abc').valid,
    true
  );
  assert.equal(
    validateCharacterNoteInput('Sirius', 'Lore title', 'Interesting fact', 'javascript:alert(1)').valid,
    false
  );
});

test('validatePartnerProfile rejects external avatar URLs and accepts uploaded data URLs plus 3 defaults', async () => {
  const { validatePartnerProfile, normalizePartnersList, DEFAULT_PARTNERS } = await import('./logic');
  assert.equal(validatePartnerProfile('').valid, false);
  assert.equal(validatePartnerProfile('Alice', 'bad-url').valid, false);
  assert.equal(
    validatePartnerProfile('Alice', 'https://example.com/avatar.png', 'https://facebook.com/alice').valid,
    false
  );
  assert.equal(validatePartnerProfile('Alice', '', 'fb.com/alice').valid, false);
  assert.equal(validatePartnerProfile('Alice', '', 'https://facebook.com/alice', 'bad-discord').valid, false);
  assert.equal(
    validatePartnerProfile(
      'Alice',
      'data:image/png;base64,abc',
      'https://facebook.com/alice',
      'https://discord.gg/alice'
    ).valid,
    true
  );

  const defaults = normalizePartnersList(undefined);
  assert.equal(defaults.length, DEFAULT_PARTNERS.length);
  assert.equal(defaults[0].name, 'Partner 1');

  const partial = normalizePartnersList([
    { id: 'partner-1', name: 'Momo', facebookUrl: 'https://fb.com/momo', discordUrl: 'https://discord.gg/momo' },
    { id: 'partner-2', name: 'Sora', facebookUrl: 'https://fb.com/sora', discordUrl: 'https://discord.gg/sora' },
    { id: 'partner-3', name: 'Lulu', facebookUrl: 'https://fb.com/lulu', discordUrl: 'https://discord.gg/lulu' },
  ]);
  assert.equal(partial.length, 3);
  assert.equal(partial[0].name, 'Momo');
  assert.equal(partial[0].facebookUrl, 'https://fb.com/momo');
  assert.equal(partial[0].discordUrl, 'https://discord.gg/momo');
  assert.equal(partial[1].name, 'Sora');
  assert.equal(partial[1].discordUrl, 'https://discord.gg/sora');
  assert.equal(partial[2].name, 'Lulu');
  assert.equal(partial[2].facebookUrl, 'https://fb.com/lulu');
  assert.equal(partial[2].discordUrl, '');
});

test('mergeSiteTitles merges partial updates safely and rejects blank overrides', async () => {
  const { DEFAULT_SITE_TITLES, mergeSiteTitles } = await import('./titles');
  const merged = mergeSiteTitles({
    welcomeMainTitle: 'Tiệm Cá Biển Xanh',
    folderIdeaTitle: 'HỘP THƯ Ý TƯỞNG',
    headerBrandTitle: '   ',
  });
  assert.equal(merged.welcomeMainTitle, 'Tiệm Cá Biển Xanh');
  assert.equal(merged.folderIdeaTitle, 'HỘP THƯ Ý TƯỞNG');
  assert.equal(merged.headerBrandTitle, DEFAULT_SITE_TITLES.headerBrandTitle);
  assert.equal(merged.coverButtonText, DEFAULT_SITE_TITLES.coverButtonText);
});

test('formatCountText substitutes {count} placeholders accurately', async () => {
  const { formatCountText } = await import('./titles');
  assert.equal(formatCountText('Máy Phát Nhạc ({count} bài)', 113), 'Máy Phát Nhạc (113 bài)');
  assert.equal(formatCountText('Tiêu đề cố định không có số', 7), 'Tiêu đề cố định không có số');
});

test('sanitizeSyncPayload validates remote sync payload and repairs defaults safely including partners', async () => {
  const { sanitizeSyncPayload } = await import('./cloudSync');
  assert.equal(sanitizeSyncPayload(null), null);
  assert.equal(sanitizeSyncPayload({ characters: 'bad' }), null);

  const valid = sanitizeSyncPayload({
    characters: [],
    webMusic: [],
    defaultTags: ['GL', 123, 'Fantasy'],
    partners: [{ id: 'partner-1', name: 'Nori', avatarUrl: '', facebookUrl: 'https://fb.com/nori', discordUrl: '' }],
    siteTitles: { welcomeMainTitle: 'Tiệm Cá Cloud', footerText: '   ' },
    announcement: '',
  });

  assert.ok(valid);
  assert.equal(valid.webMusic.length, 88);
  assert.deepEqual(valid.defaultTags, ['GL', 'Fantasy']);
  assert.equal(valid.partners?.length, 3);
  assert.equal(valid.partners?.[0].name, 'Nori');
  assert.equal(valid.partners?.[1].name, 'Partner 2');
  assert.equal(valid.siteTitles.welcomeMainTitle, 'Tiệm Cá Cloud');
  assert.ok(valid.siteTitles.footerText.length > 0);
  assert.ok(valid.announcement.length > 0);
});

test('shouldAcceptRemoteSnapshot enforces monotonic timestamp conflict resolution', async () => {
  const { shouldAcceptRemoteSnapshot } = await import('./cloudSync');
  const validSnapshot = {
    version: 1,
    updatedAt: 2000,
    data: {
      characters: [],
      defaultTags: [],
      roleplayScenarios: [],
      characterNotes: [],
      connectLinks: { facebook: '', discord: '', forms: '', ngl: '' },
      webMusic: [],
      artworks: [],
      submittedIdeas: [],
      siteTitles: { welcomeMainTitle: 'Updated' } as never,
      announcement: 'Hello',
    },
  };

  assert.equal(shouldAcceptRemoteSnapshot(1000, validSnapshot), true);
  assert.equal(shouldAcceptRemoteSnapshot(2000, validSnapshot), false);
  assert.equal(shouldAcceptRemoteSnapshot(3000, validSnapshot), false);
  assert.equal(shouldAcceptRemoteSnapshot(0, null), false);
});

test('calculateScaledDimensions downscales oversized landscape and portrait dimensions without upscaling', async () => {
  const { calculateScaledDimensions } = await import('./logic');
  assert.deepEqual(calculateScaledDimensions(800, 600, 1200), { width: 800, height: 600 });
  assert.deepEqual(calculateScaledDimensions(2400, 1200, 1200), { width: 1200, height: 600 });
  assert.deepEqual(calculateScaledDimensions(1000, 2000, 1200), { width: 600, height: 1200 });
  assert.deepEqual(calculateScaledDimensions(0, -5, 1200), { width: 1, height: 1 });
});

test('cloudSync uses zero-config /api/sync default and clear Vietnamese status labels', async () => {
  const { DEFAULT_SYNC_ENDPOINT, getConfiguredSyncEndpoint, getSyncStatusLabel } = await import('./cloudSync');
  assert.equal(DEFAULT_SYNC_ENDPOINT, '/api/sync');
  assert.equal(getConfiguredSyncEndpoint(), '/api/sync');
  assert.equal(getSyncStatusLabel({ state: 'syncing', lastSyncedAt: 0, endpoint: '/api/sync' }), 'Đang đồng bộ...');
  assert.equal(getSyncStatusLabel({ state: 'synced', lastSyncedAt: 1, endpoint: '/api/sync' }), 'Đã đồng bộ Cloud');
  assert.equal(
    getSyncStatusLabel({ state: 'offline', lastSyncedAt: 0, endpoint: '/api/sync' }),
    'Ngoại tuyến · Lưu localStorage'
  );
  assert.equal(
    getSyncStatusLabel({ state: 'error', lastSyncedAt: 0, endpoint: '/api/sync' }),
    'Đã lưu cục bộ (localStorage)'
  );
});

test('DEFAULT_WEB_MUSIC contains full 88 songs in exact order and resolveInitialWebMusic auto-restores legacy/empty lists', async () => {
  const {
    DEFAULT_WEB_MUSIC,
    DEFAULT_PLAYLIST_VERSION,
    resolveInitialWebMusic,
    hydrateDefaultPreviews,
  } = await import('./defaultPlaylist');

  assert.equal(DEFAULT_WEB_MUSIC.length, 88);
  assert.equal(DEFAULT_WEB_MUSIC[0].title, 'Một Người Nhẹ Nhàng Hơn');
  assert.equal(DEFAULT_WEB_MUSIC[0].artist, 'Tiên & Trang');
  assert.equal(DEFAULT_WEB_MUSIC[87].title, 'Somebody Else');
  assert.equal(DEFAULT_WEB_MUSIC[87].artist, 'The 1975');

  // Null or empty localStorage restores all 88 songs
  const fromNull = resolveInitialWebMusic(null, null, null);
  assert.equal(fromNull.songs.length, 88);
  assert.equal(fromNull.shouldPersistSongs, true);

  const fromEmpty = resolveInitialWebMusic('[]', DEFAULT_PLAYLIST_VERSION, '1');
  assert.equal(fromEmpty.songs.length, 88);
  assert.equal(fromEmpty.shouldPersistSongs, true);

  // Legacy smaller list (< 88) without current version auto-reloads all 88 songs
  const legacySmall = JSON.stringify([{ id: 'old_1', title: 'Old Song', url: '' }]);
  const fromLegacy = resolveInitialWebMusic(legacySmall, null, null);
  assert.equal(fromLegacy.songs.length, 88);
  assert.equal(fromLegacy.shouldMarkVersion, true);

  // Explicit Admin deletion preserves edited list while hydrating previews
  const adminDeleted = JSON.stringify([
    { id: 'default_song_01', title: 'Một Người Nhẹ Nhàng Hơn', artist: 'Tiên & Trang', url: '' },
  ]);
  const fromAdminEdit = resolveInitialWebMusic(adminDeleted, DEFAULT_PLAYLIST_VERSION, '1');
  assert.equal(fromAdminEdit.songs.length, 1);
  assert.ok(fromAdminEdit.songs[0].previewUrl);

  const hydrated = hydrateDefaultPreviews([{ id: 'default_song_02', title: 'Dự Báo Thời Tiết Hôm Nay Mưa', url: '' }]);
  assert.ok(hydrated[0].previewUrl);
});

test('DEFAULT_WEB_MUSIC uses corrected song titles and repairDefaultSongTitleTypos fixes cached typos only', async () => {
  const {
    DEFAULT_WEB_MUSIC,
    repairDefaultSongTitleTypos,
    hydrateDefaultPreviews,
  } = await import('./defaultPlaylist');

  const song10 = DEFAULT_WEB_MUSIC.find((s) => s.id === 'default_song_10');
  const song73 = DEFAULT_WEB_MUSIC.find((s) => s.id === 'default_song_73');
  const song77 = DEFAULT_WEB_MUSIC.find((s) => s.id === 'default_song_77');
  assert.equal(song10?.title, 'Perfect');
  assert.equal(song10?.artist, 'Shiki');
  assert.equal(song73?.title, 'Fallen Angel');
  assert.equal(song73?.artist, 'Jennie');
  assert.equal(song77?.title, 'Fallen Angel');
  assert.equal(song77?.artist, 'Jennie');

  const repaired = repairDefaultSongTitleTypos([
    { id: 'default_song_10', title: 'Perfềct', artist: 'Shiki', url: 'https://example.com/10' },
    { id: 'default_song_73', title: 'Falling Angle', artist: 'Jennie', url: 'https://example.com/73' },
    { id: 'default_song_77', title: 'Falling Angel', artist: 'Jennie', url: 'https://example.com/77' },
    { id: 'default_song_10', title: 'Custom Title By Admin', artist: 'Shiki', url: 'https://example.com/custom' },
  ]);
  assert.deepEqual(
    repaired.map((s) => s.title),
    ['Perfect', 'Fallen Angel', 'Fallen Angel', 'Custom Title By Admin']
  );

  const hydratedAndRepaired = hydrateDefaultPreviews([
    { id: 'default_song_10', title: 'Perfềct', artist: 'Shiki', url: '' },
  ]);
  assert.equal(hydratedAndRepaired[0].title, 'Perfect');
  assert.ok(hydratedAndRepaired[0].previewUrl);
});

test('getDirectAudioUrl ignores Spotify links and accepts direct previews/audio URLs', async () => {
  const { getDirectAudioUrl } = await import('./logic');
  assert.equal(
    getDirectAudioUrl({
      previewUrl: 'https://audio-ssl.itunes.apple.com/sample.m4a',
      url: 'https://open.spotify.com/search/test',
    }),
    'https://audio-ssl.itunes.apple.com/sample.m4a'
  );
  assert.equal(
    getDirectAudioUrl({
      previewUrl: null,
      url: 'https://open.spotify.com/search/test',
    }),
    ''
  );
  assert.equal(
    getDirectAudioUrl({
      previewUrl: undefined,
      url: 'https://example.com/song.mp3',
    }),
    'https://example.com/song.mp3'
  );
});

test('validateIdeaLetterContent validates non-empty idea content and max length', async () => {
  const { validateIdeaLetterContent } = await import('./logic');
  assert.equal(validateIdeaLetterContent('').valid, false);
  assert.equal(validateIdeaLetterContent('   \n  ').valid, false);
  assert.equal(validateIdeaLetterContent('a'.repeat(5001)).valid, false);
  assert.equal(validateIdeaLetterContent('Thêm một chú cá mây trắng nhé!').valid, true);
});

test('deriveIdeaTitle extracts clean first-line title from letter content', async () => {
  const { deriveIdeaTitle } = await import('./logic');
  assert.equal(deriveIdeaTitle('   '), 'Idea');
  assert.equal(deriveIdeaTitle('Ý tưởng mới\nDòng hai'), 'Ý tưởng mới');
  const longLine = 'A'.repeat(70);
  const derived = deriveIdeaTitle(longLine);
  assert.equal(derived.length, 60);
  assert.ok(derived.endsWith('...'));
});

test('mergeIdeasLists deduplicates by id and sorts newest first', async () => {
  const { mergeIdeasLists } = await import('./logic');
  const merged = mergeIdeasLists(
    [
      { id: 'idea_2', createdAt: 200, title: 'New', content: 'C2' },
      { id: 'idea_1', createdAt: 100, title: 'Updated', content: 'C1b' },
    ],
    [
      { id: 'idea_1', createdAt: 100, title: 'Old', content: 'C1a' },
      { id: 'idea_3', createdAt: 300, title: 'Newest', content: 'C3' },
    ]
  );
  assert.deepEqual(
    merged.map((i) => ({ id: i.id, title: i.title })),
    [
      { id: 'idea_3', title: 'Newest' },
      { id: 'idea_2', title: 'New' },
      { id: 'idea_1', title: 'Updated' },
    ]
  );
});

test('sortCharactersByLikes and splitLeaderboardPodium rank top 3 and rest smoothly', async () => {
  const { sortCharactersByLikes, splitLeaderboardPodium } = await import('./logic');
  const chars = [
    { id: 'c1', name: 'Mochi', tags: [], story: '', likes: 4, comments: [], createdAt: 1 },
    { id: 'c2', name: 'Seally', tags: [], story: '', likes: 19, comments: [], createdAt: 2 },
    { id: 'c3', name: 'Nori', tags: [], story: '', likes: 12, comments: [], createdAt: 3 },
    { id: 'c4', name: 'Boba', tags: [], story: '', likes: 12, comments: [], createdAt: 4 },
    { id: 'c5', name: 'Yuzu', tags: [], story: '', likes: 1, comments: [], createdAt: 5 },
  ];

  const sorted = sortCharactersByLikes(chars);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['c2', 'c4', 'c3', 'c1', 'c5']
  );

  const { top3, rest } = splitLeaderboardPodium(chars);
  assert.equal(top3.length, 3);
  assert.deepEqual(top3.map((c) => c.id), ['c2', 'c4', 'c3']);
  assert.deepEqual(rest.map((c) => c.id), ['c1', 'c5']);
});

test('incrementIdeaLikes, validateAdminIdeaComment, and appendAdminCommentToIdea handle idea interactions', async () => {
  const { incrementIdeaLikes, validateAdminIdeaComment, appendAdminCommentToIdea } = await import('./logic');
  const baseIdea = {
    id: 'idea_10',
    title: 'Thêm cá sao',
    content: 'Thêm cá sao lấp lánh đi ạ',
    author: 'Khách',
    createdAt: 1000,
  };

  const likedOnce = incrementIdeaLikes(baseIdea);
  assert.equal(likedOnce.likes, 1);
  assert.equal(incrementIdeaLikes(likedOnce).likes, 2);

  assert.equal(validateAdminIdeaComment('').valid, false);
  assert.equal(validateAdminIdeaComment('   ').valid, false);
  assert.equal(validateAdminIdeaComment('x'.repeat(2001)).valid, false);
  assert.equal(validateAdminIdeaComment('Cảm ơn bạn, mình sẽ vẽ sớm!').valid, true);

  const commented = appendAdminCommentToIdea(likedOnce, 'Chủ Web', 'Cảm ơn bạn, mình sẽ vẽ sớm!', 2000);
  assert.equal(commented.adminComments?.length, 1);
  assert.equal(commented.adminComments?.[0].author, 'Chủ Web');
  assert.equal(commented.adminComments?.[0].content, 'Cảm ơn bạn, mình sẽ vẽ sớm!');
  assert.equal(commented.adminComments?.[0].createdAt, 2000);
});

test('1-like-per-person toggle helpers prevent duplicate likes and clamp non-negative counts', async () => {
  const {
    toggleSingleLikeId,
    applyCharacterLikeDelta,
    applyIdeaLikeDelta,
    reconcileVisitorVote,
  } = await import('./logic');

  const step1 = toggleSingleLikeId([], 'char_1');
  assert.deepEqual(step1, { nextLikedIds: ['char_1'], nextLiked: true, delta: 1 });

  const step2 = toggleSingleLikeId(step1.nextLikedIds, 'char_1');
  assert.deepEqual(step2, { nextLikedIds: [], nextLiked: false, delta: -1 });

  const char = { id: 'c1', name: 'Seally', tags: [], story: '', likes: 0, comments: [], createdAt: 1 };
  assert.equal(applyCharacterLikeDelta(char, -1).likes, 0);
  assert.equal(applyCharacterLikeDelta(char, 1).likes, 1);

  const idea = { id: 'i1', title: 'Idea', content: 'Test', createdAt: 1, likes: 0 };
  assert.equal(applyIdeaLikeDelta(idea, -1).likes, 0);
  assert.equal(applyIdeaLikeDelta(idea, 1).likes, 1);

  const firstVote = reconcileVisitorVote([], 'vis_abc123', true);
  assert.equal(firstVote.delta, 1);
  assert.equal(firstVote.likedNow, true);

  const spamVote = reconcileVisitorVote(firstVote.nextVoters, 'vis_abc123', true);
  assert.equal(spamVote.delta, 0);
  assert.equal(spamVote.likedNow, true);

  const unlikeVote = reconcileVisitorVote(spamVote.nextVoters, 'vis_abc123', false);
  assert.equal(unlikeVote.delta, -1);
  assert.equal(unlikeVote.likedNow, false);

  const repeatUnlike = reconcileVisitorVote(unlikeVote.nextVoters, 'vis_abc123', false);
  assert.equal(repeatUnlike.delta, 0);
  assert.equal(repeatUnlike.likedNow, false);
});

test('splitMostLovedRows splits characters into 3 top-row, 4 bottom-row, and extra 8+', async () => {
  const { splitMostLovedRows } = await import('./logic');
  const makeChar = (id: string, name: string, likes: number) => ({
    id,
    name,
    tags: [],
    story: '',
    likes,
    comments: [],
    createdAt: 1,
  });

  const empty = splitMostLovedRows([]);
  assert.equal(empty.topRow.length, 0);
  assert.equal(empty.bottomRow.length, 0);
  assert.equal(empty.extra.length, 0);

  const four = splitMostLovedRows([
    makeChar('c1', 'A', 1),
    makeChar('c2', 'B', 10),
    makeChar('c3', 'C', 5),
    makeChar('c4', 'D', 3),
  ]);
  assert.deepEqual(four.topRow.map((c) => c.id), ['c2', 'c3', 'c4']);
  assert.deepEqual(four.bottomRow.map((c) => c.id), ['c1']);
  assert.equal(four.extra.length, 0);

  const nine = splitMostLovedRows(
    Array.from({ length: 9 }, (_, i) => makeChar(`c${i + 1}`, `Char ${i + 1}`, (i + 1) * 2))
  );
  assert.equal(nine.topRow.length, 3);
  assert.equal(nine.bottomRow.length, 4);
  assert.equal(nine.extra.length, 2);
  assert.deepEqual(nine.topRow.map((c) => c.id), ['c9', 'c8', 'c7']);
  assert.deepEqual(nine.bottomRow.map((c) => c.id), ['c6', 'c5', 'c4', 'c3']);
  assert.deepEqual(nine.extra.map((c) => c.id), ['c2', 'c1']);
});

test('normalizeCharacterAdminNote and updateCharacterAdminNoteInList normalize and clear character admin notes', async () => {
  const { normalizeCharacterAdminNote, updateCharacterAdminNoteInList } = await import('./logic');

  assert.equal(normalizeCharacterAdminNote('  Nhắn   nhẹ   cho   mọi người  '), 'Nhắn   nhẹ   cho   mọi người');
  assert.equal(normalizeCharacterAdminNote('   '), '');
  assert.equal(normalizeCharacterAdminNote('a'.repeat(350)).length, 300);

  const initial = [
    { id: 'c1', name: 'A', tags: [], story: '', likes: 1, comments: [], createdAt: 1 },
    { id: 'c2', name: 'B', tags: [], story: '', likes: 2, comments: [], createdAt: 2 },
  ];
  const withNote = updateCharacterAdminNoteInList(initial, 'c1', '  Đang cập nhật lore! ');
  assert.equal(withNote[0].adminNote, 'Đang cập nhật lore!');
  assert.equal(withNote[1].adminNote, undefined);

  const cleared = updateCharacterAdminNoteInList(withNote, 'c1', '   ');
  assert.equal(cleared[0].adminNote, undefined);
});

test('normalizeCharacterDescription and updateCharacterCopyInList preserve normal spaces cleanly', async () => {
  const { normalizeCharacterDescription, updateCharacterCopyInList } = await import('./logic');

  assert.equal(normalizeCharacterDescription('  user   hoá kiếp  sóc bay '), 'user   hoá kiếp  sóc bay');
  assert.equal(normalizeCharacterDescription('   '), '');

  const initial = [
    { id: 'c1', name: 'A', tags: [], story: '', likes: 1, comments: [], createdAt: 1 },
    { id: 'c2', name: 'B', tags: [], story: '', likes: 2, comments: [], createdAt: 2 },
  ];
  const updated = updateCharacterCopyInList(initial, 'c1', '  chan t điii ', '  sâu   ciu ');
  assert.equal(updated[0].description, 'chan t điii');
  assert.equal(updated[0].adminNote, 'sâu   ciu');
  assert.equal(updated[1].description, undefined);
  assert.equal(updated[1].adminNote, undefined);

  const cleared = updateCharacterCopyInList(updated, 'c1', '', '  ');
  assert.equal(cleared[0].description, undefined);
  assert.equal(cleared[0].adminNote, undefined);
});

test('normalizeAnnouncementHistory, addSavedAnnouncement, and removeSavedAnnouncement handle admin-approved notices cleanly', async () => {
  const {
    normalizeAnnouncementHistory,
    addSavedAnnouncement,
    removeSavedAnnouncement,
  } = await import('./logic');
  const { sanitizeSyncPayload } = await import('./cloudSync');

  assert.deepEqual(normalizeAnnouncementHistory(null), []);
  const normalized = normalizeAnnouncementHistory([
    { id: 'ann 1', content: '  Thông báo   cũ 1  ', createdAt: 100 },
    { id: 'ann_2', content: '   ', createdAt: 200 },
    { id: 'ann_3', content: 'Thông báo cũ 2', createdAt: 300 },
  ]);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].id, 'ann_3');
  assert.equal(normalized[1].id, 'ann_1');
  assert.equal(normalized[1].content, 'Thông báo   cũ 1');

  const added1 = addSavedAnnouncement([], '  Mở order tuần này ', 500);
  assert.equal(added1.length, 1);
  assert.equal(added1[0].content, 'Mở order tuần này');
  assert.equal(added1[0].createdAt, 500);

  // Deduplicates exact content and bumps timestamp to top
  const addedDup = addSavedAnnouncement(added1, 'Mở order tuần này', 900);
  assert.equal(addedDup.length, 1);
  assert.equal(addedDup[0].createdAt, 900);

  const addedBlank = addSavedAnnouncement(addedDup, '   ', 1000);
  assert.equal(addedBlank.length, 1);

  const added2 = addSavedAnnouncement(addedDup, 'Lịch phát sóng mới', 1100);
  assert.equal(added2.length, 2);
  assert.equal(added2[0].content, 'Lịch phát sóng mới');

  const removed = removeSavedAnnouncement(added2, added2[0].id);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].content, 'Mở order tuần này');

  const synced = sanitizeSyncPayload({
    characters: [],
    webMusic: [],
    announcement: 'Live',
    announcementHistory: added2,
  });
  assert.equal(synced?.announcementHistory?.length, 2);
});

test('SITE_TITLE_GROUPS covers every DEFAULT_SITE_TITLES key cleanly within Firestore 300-key limit', async () => {
  const { DEFAULT_SITE_TITLES, SITE_TITLE_GROUPS, formatTemplate, mergeSiteTitles } = await import('./titles');
  const defaultKeys = Object.keys(DEFAULT_SITE_TITLES);
  const groupKeys = SITE_TITLE_GROUPS.flatMap((g) => g.fields.map((f) => f.key));

  assert.ok(defaultKeys.length <= 300, `Expected <= 300 keys, got ${defaultKeys.length}`);
  assert.equal(new Set(groupKeys).size, groupKeys.length, 'Duplicate key found in SITE_TITLE_GROUPS');
  for (const key of defaultKeys) {
    assert.ok(
      groupKeys.includes(key as keyof typeof DEFAULT_SITE_TITLES),
      `Missing DEFAULT_SITE_TITLES key in SITE_TITLE_GROUPS: ${key}`
    );
  }

  assert.equal(formatTemplate('Chào {name} ({count})', { name: 'Seally', count: 5 }), 'Chào Seally (5)');
  const merged = mergeSiteTitles({ footerText: 'Custom Footer' });
  assert.equal(merged.footerText, 'Custom Footer');
  assert.equal(merged.welcomeMainTitle, DEFAULT_SITE_TITLES.welcomeMainTitle);
});

test('getMostLovedNameSizeClass and getMostLovedExtraNameSizeClass scale smoothly across name lengths', async () => {
  const { getMostLovedNameSizeClass, getMostLovedExtraNameSizeClass } = await import('./logic');

  assert.equal(getMostLovedNameSizeClass('Seally', true), 'text-[10.5px] sm:text-[15.5px]');
  assert.equal(getMostLovedNameSizeClass('Seally', false), 'text-[9.2px] sm:text-[14px]');

  assert.equal(getMostLovedNameSizeClass('Công Chúa Biển Xanh', true), 'text-[9.5px] sm:text-[13px]');
  assert.equal(getMostLovedNameSizeClass('Công Chúa Biển Xanh', false), 'text-[8.5px] sm:text-[11.5px]');

  assert.equal(
    getMostLovedNameSizeClass('Một Cái Tên Siêu Dài Trên Bảng Xếp Hạng', true),
    'text-[8.5px] sm:text-[11px]'
  );
  assert.equal(
    getMostLovedNameSizeClass('Một Cái Tên Siêu Dài Trên Bảng Xếp Hạng', false),
    'text-[7.8px] sm:text-[9.8px]'
  );

  assert.equal(getMostLovedNameSizeClass('A'.repeat(55), true), 'text-[7.8px] sm:text-[9.8px]');
  assert.equal(getMostLovedNameSizeClass('A'.repeat(55), false), 'text-[7.2px] sm:text-[8.8px]');

  assert.equal(getMostLovedExtraNameSizeClass('Mochi'), 'text-[11px] sm:text-xs');
  assert.equal(getMostLovedExtraNameSizeClass('Tên nhân vật dài vừa phải khoảng ba mươi ký tự'), 'text-[10px] sm:text-[11px]');
  assert.equal(getMostLovedExtraNameSizeClass('B'.repeat(60)), 'text-[9.5px] sm:text-[10.5px]');
});

test('mergeCharactersForSync and mergeAquariumPayloadWithRemote preserve Firestore items and pending local changes without overwriting', async () => {
  const {
    createEmptyPendingSyncState,
    normalizePendingSyncState,
    hasAnyPendingSync,
    mergeCommentsById,
    mergeCharactersForSync,
    mergeAquariumPayloadWithRemote,
    DEFAULT_PARTNERS,
  } = await import('./logic');
  const { DEFAULT_SITE_TITLES } = await import('./titles');

  const emptyPending = createEmptyPendingSyncState();
  assert.equal(hasAnyPendingSync(emptyPending), false);

  const normalized = normalizePendingSyncState({
    characterIds: ['c_local', 'c_local', ' '],
    deletedCharacterIds: ['c_del'],
    dirtyConfigKeys: ['announcement', 'invalid_key', 'siteTitles'],
    playlistDirty: true,
  });
  assert.deepEqual(normalized.characterIds, ['c_local']);
  assert.deepEqual(normalized.deletedCharacterIds, ['c_del']);
  assert.deepEqual(normalized.dirtyConfigKeys, ['announcement', 'siteTitles']);
  assert.equal(normalized.playlistDirty, true);
  assert.equal(hasAnyPendingSync(normalized), true);

  const mergedComments = mergeCommentsById(
    [{ id: 'cmt_1', author: 'A', content: 'Hi', createdAt: 100 }],
    [
      { id: 'cmt_1', author: 'A', content: 'Hi', createdAt: 100 },
      { id: 'cmt_2', author: 'B', content: 'Nice', createdAt: 200 },
    ]
  );
  assert.deepEqual(
    mergedComments.map((c) => c.id),
    ['cmt_1', 'cmt_2']
  );

  const makeChar = (id: string, name: string, likes: number, createdAt: number) => ({
    id,
    name,
    tags: [],
    story: '',
    likes,
    comments: [],
    createdAt,
  });

  // Remote has c_remote_new (added on another device) + c_shared (liked on server to 15) + c_del (deleted locally)
  // Local has stale c_stale_deleted (was deleted on another device), c_shared (local likes 4, pending edit), and c_local_new (pending)
  const mergedChars = mergeCharactersForSync(
    [
      {
        ...makeChar('c_shared', 'Old Server Name', 15, 200),
        comments: [{ id: 'cmt_s', author: 'Visitor', content: 'Love!', createdAt: 50 }],
      },
      makeChar('c_remote_new', 'Mới Từ Thiết Bị Khác', 7, 300),
      makeChar('c_del', 'Should Be Deleted', 2, 100),
    ],
    [
      {
        ...makeChar('c_shared', 'Updated Local Name', 4, 250),
        comments: [{ id: 'cmt_l', author: 'Admin', content: 'Thanks!', createdAt: 80 }],
      },
      makeChar('c_local_new', 'Mới Thêm Cục Bộ', 0, 400),
      makeChar('c_stale_deleted', 'Deleted Elsewhere', 1, 50),
    ],
    ['c_shared', 'c_local_new'],
    ['c_del']
  );

  assert.deepEqual(
    mergedChars.map((c) => c.id),
    ['c_local_new', 'c_remote_new', 'c_shared']
  );
  const shared = mergedChars.find((c) => c.id === 'c_shared')!;
  assert.equal(shared.name, 'Updated Local Name');
  assert.equal(shared.likes, 15);
  assert.equal(shared.comments.length, 2);

  // Dirty announcement in local does NOT overwrite remote siteTitles/partners/playlist
  const basePayload = {
    characters: [],
    defaultTags: ['remoteTag'],
    roleplayScenarios: [],
    characterNotes: [],
    partners: DEFAULT_PARTNERS,
    connectLinks: { facebook: 'https://fb.com/remote', discord: '', forms: '', ngl: '' },
    webMusic: [{ id: 's1', title: 'Remote Song', url: '' }],
    artworks: [],
    submittedIdeas: [],
    siteTitles: { ...DEFAULT_SITE_TITLES, welcomeMainTitle: 'Remote Title' },
    announcement: 'Remote Announcement',
    announcementHistory: [],
  };
  const localPayload = {
    ...basePayload,
    defaultTags: ['staleLocalTag'],
    webMusic: [{ id: 's2', title: 'Stale Local Song', url: '' }],
    siteTitles: { ...DEFAULT_SITE_TITLES, welcomeMainTitle: 'Stale Local Title' },
    announcement: 'Pending Local Announcement',
  };
  const mergedPayload = mergeAquariumPayloadWithRemote(basePayload, localPayload, {
    ...createEmptyPendingSyncState(),
    dirtyConfigKeys: ['announcement'],
  });
  assert.equal(mergedPayload.announcement, 'Pending Local Announcement');
  assert.equal(mergedPayload.siteTitles.welcomeMainTitle, 'Remote Title');
  assert.deepEqual(mergedPayload.defaultTags, ['remoteTag']);
  assert.equal(mergedPayload.webMusic[0].title, 'Remote Song');
});

test('subtractPendingSyncState removes only flushed items and preserves concurrent edits', async () => {
  const {
    createEmptyPendingSyncState,
    subtractPendingSyncState,
    countPendingSyncItems,
    bootstrapUnsyncedLocalPending,
  } = await import('./logic');

  const flushed = {
    ...createEmptyPendingSyncState(),
    characterIds: ['c1'],
    deletedCharacterIds: ['c_old'],
    dirtyConfigKeys: ['announcement' as const],
    playlistDirty: true,
  };
  const current = {
    ...createEmptyPendingSyncState(),
    characterIds: ['c1', 'c2_concurrent'],
    deletedCharacterIds: ['c_old'],
    dirtyConfigKeys: ['announcement' as const, 'siteTitles' as const],
    playlistDirty: true,
  };

  const remaining = subtractPendingSyncState(current, flushed);
  assert.deepEqual(remaining.characterIds, ['c2_concurrent']);
  assert.deepEqual(remaining.deletedCharacterIds, []);
  assert.deepEqual(remaining.dirtyConfigKeys, ['siteTitles']);
  assert.equal(remaining.playlistDirty, false);
  assert.equal(countPendingSyncItems(remaining), 2);

  // Bootstraps unsynced local items when lastSyncedAt === 0 and pending is empty
  const bootstrapped = bootstrapUnsyncedLocalPending(
    createEmptyPendingSyncState(),
    {
      characters: [{ id: 'legacy_c1', name: 'Legacy', tags: [], story: '', likes: 0, comments: [], createdAt: 1 }],
      roleplayScenarios: [{ id: 'legacy_rp1', title: 'RP', prompt: 'Hi', createdAt: 1 }],
      characterNotes: [],
      artworks: [],
    },
    0
  );
  assert.deepEqual(bootstrapped.characterIds, ['legacy_c1']);
  assert.deepEqual(bootstrapped.scenarioIds, ['legacy_rp1']);

  // Does NOT bootstrap if already synced once (lastSyncedAt > 0)
  const skipped = bootstrapUnsyncedLocalPending(
    createEmptyPendingSyncState(),
    {
      characters: [{ id: 'stale_c1', name: 'Stale', tags: [], story: '', likes: 0, comments: [], createdAt: 1 }],
      roleplayScenarios: [],
      characterNotes: [],
      artworks: [],
    },
    1700000000000
  );
  assert.deepEqual(skipped.characterIds, []);
});

test('raster image validators reject SVG and cross-device artwork delete gating behaves safely', async () => {
  const {
    isAllowedRasterImageFile,
    isValidImageSource,
    validateArtworkInput,
    canDeleteArtwork,
  } = await import('./logic');

  assert.equal(isAllowedRasterImageFile({ type: 'image/png', name: 'art.png' }), true);
  assert.equal(isAllowedRasterImageFile({ type: 'image/gif', name: 'anim.gif' }), true);
  assert.equal(isAllowedRasterImageFile({ type: 'image/svg+xml', name: 'evil.svg' }), false);
  assert.equal(isAllowedRasterImageFile({ type: '', name: 'photo.webp' }), true);
  assert.equal(isAllowedRasterImageFile({ type: '', name: 'vector.svg' }), false);

  assert.equal(isValidImageSource('data:image/png;base64,AAA'), true);
  assert.equal(isValidImageSource('data:image/svg+xml;base64,AAA'), false);
  assert.equal(validateArtworkInput('Seally', 'Mochi', 'data:image/svg+xml;base64,AAA', '1234').valid, false);
  assert.equal(validateArtworkInput('Seally', 'Mochi', 'data:image/png;base64,AAA', '1234').valid, true);

  // Artwork synced from another device has deletePasscode === undefined (hash lives on server)
  const remoteArt = {
    id: 'art_remote',
    characterName: 'Seally',
    artistName: 'Mochi',
    imageDataUrl: 'data:image/png;base64,AAA',
    status: 'approved' as const,
    createdAt: 1000,
  };
  // Blank PIN must always fail client pre-check
  assert.equal(canDeleteArtwork(remoteArt, 'Mochi', '   ', false), false);
  // Non-matching artist still fails pre-check
  assert.equal(canDeleteArtwork(remoteArt, 'OtherArtist', '1234', false), false);
  // Matching artist + non-empty PIN passes pre-check so server RPC can verify SHA-256 hash
  assert.equal(canDeleteArtwork(remoteArt, 'mochi', '1234', false), true);
  // Admin bypasses PIN
  assert.equal(canDeleteArtwork(remoteArt, '', '', true), true);
});

test('preserveResolvedSongPreviews keeps resolved audio previews without resurrecting deleted tracks and respects dirty empty playlists', async () => {
  const {
    preserveResolvedSongPreviews,
    mergeAquariumPayloadWithRemote,
    createEmptyPendingSyncState,
    DEFAULT_PARTNERS,
  } = await import('./logic');
  const { DEFAULT_SITE_TITLES } = await import('./titles');

  const preserved = preserveResolvedSongPreviews(
    [
      { id: 'song_1', title: 'S1', url: 'https://open.spotify.com/track/1', previewUrl: null },
      { id: 'song_2', title: 'S2', url: 'https://open.spotify.com/track/2', previewUrl: null },
    ],
    [
      { id: 'song_1', title: 'S1', url: 'https://open.spotify.com/track/1', previewUrl: 'https://audio.example/1.m4a' },
      { id: 'song_deleted', title: 'Deleted', url: 'https://open.spotify.com/track/del', previewUrl: 'https://audio.example/del.m4a' },
    ]
  );

  assert.equal(preserved.length, 2);
  assert.equal(preserved[0].previewUrl, 'https://audio.example/1.m4a');
  assert.equal(preserved[1].previewUrl, null);
  assert.equal(preserved.some((s) => s.id === 'song_deleted'), false);

  // Dirty empty local playlist is preserved over remote songs until flushed
  const basePayload = {
    characters: [],
    defaultTags: [],
    roleplayScenarios: [],
    characterNotes: [],
    partners: DEFAULT_PARTNERS,
    connectLinks: { facebook: '', discord: '', forms: '', ngl: '' },
    webMusic: [{ id: 'remote_1', title: 'Remote', url: '' }],
    artworks: [],
    submittedIdeas: [],
    siteTitles: DEFAULT_SITE_TITLES,
    announcement: 'Hi',
    announcementHistory: [],
  };
  const merged = mergeAquariumPayloadWithRemote(
    basePayload,
    { ...basePayload, webMusic: [] },
    { ...createEmptyPendingSyncState(), playlistDirty: true }
  );
  assert.deepEqual(merged.webMusic, []);
});


