/**
 * SIMPUL — Data Portability: Backup, Restore, JSON & Markdown Export/Import (PRD §15)
 * - Schema version validation ("1.0.0")
 * - Deduplication by permanent ID on non-destructive merge import
 * - Detailed import report (succeeded vs failed records)
 */

import { Note, SimpulBackupBundle } from '../types/simpul';
import {
  calculateWordCount,
  extractPlainTextFromTiptap,
  markdownToTiptapJSON,
  tiptapJSONToMarkdown,
} from './hybridCodec';
import { isValidId } from './securityValidation';

export interface ImportReport {
  validSchema: boolean;
  schemaVersion: string;
  succeededCount: number;
  failedCount: number;
  skippedDuplicateCount: number;
  errors: string[];
  bundle?: SimpulBackupBundle;
}

export function createBackupBundle(data: SimpulBackupBundle['data']): SimpulBackupBundle {
  return {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    app: 'SIMPUL',
    data,
  };
}

export function validateAndParseBackupJSON(
  rawJson: string,
  existingNoteIds: Set<string>,
  mode: 'merge' | 'overwrite' = 'merge'
): ImportReport {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      validSchema: false,
      schemaVersion: 'unknown',
      succeededCount: 0,
      failedCount: 1,
      skippedDuplicateCount: 0,
      errors: ['File bukan JSON yang valid.'],
    };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return {
      validSchema: false,
      schemaVersion: 'unknown',
      succeededCount: 0,
      failedCount: 1,
      skippedDuplicateCount: 0,
      errors: ['Struktur root JSON tidak valid.'],
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'SIMPUL' || obj.schemaVersion !== '1.0.0' || typeof obj.data !== 'object' || obj.data === null) {
    return {
      validSchema: false,
      schemaVersion: String(obj.schemaVersion || 'unknown'),
      succeededCount: 0,
      failedCount: 1,
      skippedDuplicateCount: 0,
      errors: ['Format backup bukan schema SIMPUL v1.0.0 yang didukung.'],
    };
  }

  const rawData = obj.data as Partial<SimpulBackupBundle['data']>;
  const validNotes: Note[] = [];
  let failedCount = 0;
  let skippedDuplicateCount = 0;
  const seenNoteIds = new Set<string>(mode === 'merge' ? existingNoteIds : []);

  for (const n of rawData.notes || []) {
    if (!n || typeof n !== 'object' || !isValidId(n.id) || typeof n.title !== 'string' || !n.title.trim()) {
      failedCount++;
      errors.push(`Catatan tidak valid dilewati (ID: ${String((n as { id?: unknown })?.id || 'tanpa-id')}).`);
      continue;
    }
    if (seenNoteIds.has(n.id)) {
      skippedDuplicateCount++;
      continue;
    }
    seenNoteIds.add(n.id);
    validNotes.push(n);
  }

  const cleanBundle: SimpulBackupBundle = {
    schemaVersion: '1.0.0',
    exportedAt: String(obj.exportedAt || new Date().toISOString()),
    app: 'SIMPUL',
    data: {
      notes: validNotes,
      notebooks: Array.isArray(rawData.notebooks) ? rawData.notebooks.filter((x) => isValidId(x?.id)) : [],
      folders: Array.isArray(rawData.folders) ? rawData.folders.filter((x) => isValidId(x?.id)) : [],
      tags: Array.isArray(rawData.tags) ? rawData.tags.filter((x) => isValidId(x?.id)) : [],
      noteLinks: Array.isArray(rawData.noteLinks) ? rawData.noteLinks.filter((x) => isValidId(x?.id)) : [],
      attachments: Array.isArray(rawData.attachments) ? rawData.attachments.filter((x) => isValidId(x?.id)) : [],
      tasks: Array.isArray(rawData.tasks) ? rawData.tasks.filter((x) => isValidId(x?.id)) : [],
      projects: Array.isArray(rawData.projects) ? rawData.projects.filter((x) => isValidId(x?.id)) : [],
      templates: Array.isArray(rawData.templates) ? rawData.templates.filter((x) => isValidId(x?.id)) : [],
      reminders: Array.isArray(rawData.reminders) ? rawData.reminders.filter((x) => isValidId(x?.id)) : [],
    },
  };

  const succeededCount =
    cleanBundle.data.notes.length +
    cleanBundle.data.notebooks.length +
    cleanBundle.data.folders.length +
    cleanBundle.data.tags.length +
    cleanBundle.data.tasks.length +
    cleanBundle.data.projects.length +
    cleanBundle.data.templates.length +
    cleanBundle.data.reminders.length;

  return {
    validSchema: true,
    schemaVersion: '1.0.0',
    succeededCount,
    failedCount,
    skippedDuplicateCount,
    errors,
    bundle: cleanBundle,
  };
}

/**
 * Exports a single note or collection of notes to Markdown with frontmatter
 */
export function exportNoteToMarkdownFile(note: Note, idToTitleMap?: Map<string, string>): string {
  const mdBody = tiptapJSONToMarkdown(note.content, idToTitleMap) || note.markdownContent;
  return [
    '---',
    `id: ${note.id}`,
    `title: "${note.title.replace(/"/g, '\\"')}"`,
    `notebookId: ${note.notebookId}`,
    `tags: [${note.tagIds.join(', ')}]`,
    `updatedAt: ${note.updatedAt}`,
    '---',
    '',
    mdBody,
  ].join('\n');
}

/**
 * Imports a Markdown file string into a new SIMPUL Note object
 */
export function importMarkdownToNote(params: {
  rawMarkdown: string;
  fallbackTitle: string;
  ownerId: string;
  defaultNotebookId: string;
  noteTitleToIdMap?: Map<string, string>;
}): Note {
  const { rawMarkdown, fallbackTitle, ownerId, defaultNotebookId, noteTitleToIdMap } = params;
  let body = rawMarkdown.replace(/\r\n/g, '\n');
  let extractedTitle = fallbackTitle.replace(/\.md$/i, '').trim() || 'Catatan Impor';

  // Parse optional YAML frontmatter
  if (body.startsWith('---\n')) {
    const endIdx = body.indexOf('\n---\n', 4);
    if (endIdx !== -1) {
      const fm = body.slice(4, endIdx);
      const titleMatch = fm.match(/^title:\s*"?([^"\n]+)"?$/m);
      if (titleMatch && titleMatch[1].trim()) {
        extractedTitle = titleMatch[1].trim();
      }
      body = body.slice(endIdx + 5).trim();
    }
  }

  // Or extract first # Heading if no frontmatter title
  const firstHeading = body.match(/^#\s+(.+)$/m);
  if (firstHeading && extractedTitle === 'Catatan Impor') {
    extractedTitle = firstHeading[1].trim();
  }

  const ast = markdownToTiptapJSON(body, noteTitleToIdMap);
  const plainText = extractPlainTextFromTiptap(ast);
  const now = new Date().toISOString();
  const id = `note_imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    ownerId,
    title: extractedTitle.slice(0, 300),
    content: ast,
    markdownContent: body,
    plainText,
    contentFormat: 'tiptap-json',
    notebookId: defaultNotebookId,
    folderId: '',
    projectId: '',
    tagIds: [],
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    isDeleted: false,
    isDailyNote: false,
    dailyDateKey: '',
    revision: 1,
    wordCount: calculateWordCount(plainText),
    createdAt: now,
    updatedAt: now,
  };
}
