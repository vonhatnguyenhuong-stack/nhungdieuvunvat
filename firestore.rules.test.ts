import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);
const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8'
);

test('firebase-blueprint.json defines all required entities and Firestore collections', () => {
  const expectedEntities = [
    'UserProfile',
    'AdminUser',
    'AquariumConfig',
    'WebMusicLibrary',
    'Character',
    'RoleplayScenario',
    'CharacterNote',
    'Artwork',
    'IdeaSubmission',
    'LikeReceipt',
  ];
  for (const name of expectedEntities) {
    assert.ok(blueprint.entities[name], `Missing entity ${name}`);
  }

  const expectedPaths = [
    '/users/{userId}',
    '/admins/{adminUid}',
    '/aquariumConfig/{configId}',
    '/playlists/{playlistId}',
    '/characters/{characterId}',
    '/characters/{characterId}/likes/{userId}',
    '/roleplayScenarios/{scenarioId}',
    '/characterNotes/{noteId}',
    '/artworks/{artworkId}',
    '/submittedIdeas/{ideaId}',
    '/submittedIdeas/{ideaId}/likes/{userId}',
  ];
  for (const p of expectedPaths) {
    assert.ok(blueprint.firestore[p], `Missing firestore collection path ${p}`);
  }
});

test('firestore.rules enforces Eight Pillars security guards and avoids anti-patterns', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;\n    }'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes("vonhatnguyenhuong@gmail.com"));
  assert.ok(!rulesText.includes('allow read: if true'));
  assert.ok(!rulesText.includes('allow write: if true'));
  assert.ok(!rulesText.includes('allow read: if isSignedIn()'));
  assert.ok(!rulesText.includes('allow list: if isSignedIn()'));
  assert.ok(rulesText.includes('isValidId('));
  assert.ok(rulesText.includes('affectedKeys().hasOnly('));
  assert.ok(rulesText.includes('request.time'));
  assert.ok(rulesText.includes('incoming().comments.hasAll(existing().comments)'));
  assert.ok(rulesText.includes('isValidLikeReceipt('));
  assert.ok(rulesText.includes('existsAfter('));
  assert.ok(rulesText.includes('getAfter('));
  assert.ok(blueprint.entities.Character.properties.adminNote);
  assert.ok(rulesText.includes("isOptionalString(data, 'adminNote', 300)"));
  assert.ok(blueprint.entities.AquariumConfig.properties.announcementHistory);
  assert.ok(rulesText.includes('isValidAnnouncementHistory('));
  assert.ok(rulesText.includes('data.siteTitles.size() <= 300'));
  assert.ok(!rulesText.includes('data.siteTitles.size() <= 80'));
  assert.ok(
    rulesText.includes('allow get: if isValidId(characterId) && (isAdmin() || (resource != null && existing().isPublic == true));'),
    'characters allow get must check isAdmin() and resource != null before dereferencing existing()'
  );
  assert.ok(
    rulesText.includes('allow get: if isValidId(scenarioId) && (isAdmin() || (resource != null && existing().isPublic == true));')
  );
  assert.ok(
    rulesText.includes('allow get: if isValidId(noteId) && (isAdmin() || (resource != null && existing().isPublic == true));')
  );
});
