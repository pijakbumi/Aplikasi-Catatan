import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHierarchicalFolderList,
  calculateWordCount,
  detectWikilinkTriggerAtCursor,
  extractOutline,
  extractPlainTextFromTiptap,
  extractWikilinksFromMarkdown,
  formatEditorialDate,
  formatPriorityLabel,
  getNoteSnippet,
  markdownToTiptapJSON,
  tiptapJSONToMarkdown,
} from './hybridCodec';
import {
  buildKnowledgeGraph,
  cleanupLinksForDeletedNote,
  getBacklinksForNote,
  getOrphanNotes,
  getOutgoingLinksForNote,
  getUnlinkedMentionsForNote,
  propagateNoteTitleRename,
  syncNoteLinksForSource,
} from './knowledgeGraph';
import { DEFAULT_SEARCH_FILTERS, searchAndFilterNotes } from './searchEngine';
import { createBackupBundle, validateAndParseBackupJSON } from './backupCodec';
import { buildSeedWorkspaceData } from './seedData';

test('Hybrid Editor Codec: Lossless round-trip across Markdown and Tiptap JSON AST', () => {
  const sampleMd = [
    '# Judul Utama',
    '',
    'Paragraf dengan **tebal**, *miring*, <u>garis bawah</u>, ~~coret~~, `kode`, [Tautan](https://example.com), dan [[Metodologi Penelitian]].',
    '',
    '> [!INFO] Catatan Penting',
    '> Isi callout informasi.',
    '',
    '- Item satu',
    '- Item dua',
    '',
    '1. Langkah pertama',
    '2. Langkah kedua',
    '',
    '- [x] Tugas selesai',
    '- [ ] Tugas belum selesai',
    '',
    '```typescript',
    'const x = 42;',
    '```',
    '',
    '| Kolom A | Kolom B |',
    '| --- | --- |',
    '| Nilai 1 | Nilai 2 |',
    '',
    '---',
  ].join('\n');

  const titleToId = new Map([['metodologi penelitian', 'note_metodologi']]);
  const ast = markdownToTiptapJSON(sampleMd, titleToId);
  assert.equal(ast.type, 'doc');
  assert.ok(ast.content.length >= 9);

  const roundTripMd = tiptapJSONToMarkdown(ast);
  assert.equal(roundTripMd, sampleMd);

  const outline = extractOutline(ast);
  assert.equal(outline.length, 1);
  assert.equal(outline[0].text, 'Judul Utama');
  assert.equal(outline[0].blockIndex, 0);

  const plain = extractPlainTextFromTiptap(ast);
  assert.ok(calculateWordCount(plain) > 15);
  assert.ok(!plain.includes('const x = 42;'));

  const wikilinks = extractWikilinksFromMarkdown(sampleMd);
  assert.equal(wikilinks.length, 1);
  assert.equal(wikilinks[0].title, 'Metodologi Penelitian');
});

test('Snippet, Date & Priority Consistency: No code block leakage, clean heading separator, and Indonesian labels', () => {
  const seed = buildSeedWorkspaceData('user_test');
  const cloudArchNote = seed.notes.find((n) => n.id === 'note_cloud_arch')!;
  const snippet = getNoteSnippet(cloudArchNote, 110);

  // Code block must not leak into snippet
  assert.ok(!snippet.includes('interface NoteLink'));
  assert.ok(!snippet.includes('sourceNoteId'));
  // Heading and paragraph must be separated by " — "
  assert.ok(snippet.includes(' — '));

  // Standardized dates and priorities
  assert.equal(formatEditorialDate('2026-11-28'), '28 Nov 2026');
  assert.equal(formatPriorityLabel('high'), 'Tinggi');
  assert.equal(formatPriorityLabel('medium'), 'Sedang');
  assert.equal(formatPriorityLabel('low'), 'Rendah');
});

test('Knowledge Graph: Permanent ID relationships survive title renames & clean up on delete', () => {
  const seed = buildSeedWorkspaceData('user_test');
  const metodologi = seed.notes.find((n) => n.id === 'note_metodologi')!;
  const zettelkasten = seed.notes.find((n) => n.id === 'note_zettelkasten')!;

  // Verify backlinks and outgoing links
  const backlinks = getBacklinksForNote(metodologi.id, seed.notes, seed.noteLinks);
  assert.ok(backlinks.some((n) => n.id === 'note_zettelkasten'));

  const outgoing = getOutgoingLinksForNote(metodologi.id, seed.notes, seed.noteLinks);
  assert.ok(outgoing.some((n) => n.id === 'note_zettelkasten'));

  // Verify orphan detection
  const orphans = getOrphanNotes(seed.notes, seed.noteLinks);
  assert.equal(orphans.length, 1);
  assert.equal(orphans[0].id, 'note_orphan_editorial');

  // Verify unlinked mentions detection
  const mentions = getUnlinkedMentionsForNote(metodologi, seed.notes, seed.noteLinks);
  assert.ok(mentions.some((m) => m.sourceNoteId === 'note_orphan_editorial'));

  // Rename Zettelkasten title -> verify ID link stays intact and referencing note's markdown updates!
  const renamedNotes = propagateNoteTitleRename(
    zettelkasten.id,
    'Zettelkasten Generasi Baru',
    seed.notes,
    zettelkasten.title
  );
  const updatedMetodologi = renamedNotes.find((n) => n.id === 'note_metodologi')!;
  assert.ok(updatedMetodologi.markdownContent.includes('[[Zettelkasten Generasi Baru]]'));

  // Re-sync links and verify edge still links note_metodologi -> note_zettelkasten
  const syncedLinks = syncNoteLinksForSource(
    updatedMetodologi,
    renamedNotes,
    seed.noteLinks,
    'user_test'
  );
  assert.ok(
    syncedLinks.some(
      (l) => l.sourceNoteId === 'note_metodologi' && l.targetNoteId === 'note_zettelkasten'
    )
  );

  // Verify cleanup on note delete
  const afterDeleteLinks = cleanupLinksForDeletedNote('note_zettelkasten', syncedLinks);
  assert.ok(
    !afterDeleteLinks.some(
      (l) => l.sourceNoteId === 'note_zettelkasten' || l.targetNoteId === 'note_zettelkasten'
    )
  );

  // Verify Global & Local graph builder
  const globalGraph = buildKnowledgeGraph({
    allNotes: seed.notes,
    links: seed.noteLinks,
    mode: 'global',
  });
  assert.equal(globalGraph.nodes.length, 5);
  assert.equal(globalGraph.edges.length, 6);

  const localGraph = buildKnowledgeGraph({
    allNotes: seed.notes,
    links: seed.noteLinks,
    mode: 'local',
    centerNoteId: 'note_metodologi',
    maxDepth: 1,
  });
  assert.equal(localGraph.nodes.length, 4); // excludes orphan
});

test('Search Engine & Backup Codec: Full-text search filters and schema-validated backup/restore', () => {
  const seed = buildSeedWorkspaceData('user_test');

  const results = searchAndFilterNotes({
    notes: seed.notes,
    notebooks: seed.notebooks,
    tags: seed.tags,
    noteLinks: seed.noteLinks,
    attachments: seed.attachments,
    filters: {
      ...DEFAULT_SEARCH_FILTERS,
      query: 'Zettelkasten',
      onlyPinned: true,
    },
  });
  assert.equal(results.length, 2);

  // Backup and restore validation
  const bundle = createBackupBundle(seed);
  const rawJson = JSON.stringify(bundle);
  const report = validateAndParseBackupJSON(rawJson, new Set(['note_metodologi']), 'merge');
  assert.equal(report.validSchema, true);
  assert.equal(report.skippedDuplicateCount, 1);
  assert.equal(report.bundle?.data.notes.length, 4);
});

test('Wikilink Autocomplete Trigger & Multi-Level Hierarchical Folders', () => {
  const text = 'Mari hubungkan dengan [[Metod';
  const trigger = detectWikilinkTriggerAtCursor(text, text.length);
  assert.ok(trigger);
  assert.equal(trigger.query, 'Metod');
  assert.equal(trigger.triggerStart, 22);

  const closedText = 'Sudah tertutup [[Metodologi Penelitian]] di sini';
  assert.equal(detectWikilinkTriggerAtCursor(closedText, closedText.length), null);

  const seed = buildSeedWorkspaceData('user_test');
  const tree = buildHierarchicalFolderList(seed.folders, 'nb_riset');
  assert.equal(tree.length, 2);
  assert.equal(tree[0].folder.id, 'fld_epistemologi');
  assert.equal(tree[0].depth, 0);
  assert.equal(tree[1].folder.id, 'fld_kualitatif');
  assert.equal(tree[1].depth, 1);
  assert.equal(tree[1].parentName, 'Epistemologi Pengetahuan');
  assert.ok(tree[1].indentedLabel.includes('↳ Metode Kualitatif'));
});

