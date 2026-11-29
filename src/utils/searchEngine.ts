/**
 * SIMPUL — Application Search Index & Advanced Filter Engine (PRD §10)
 * Basic Search: Note title, note content, notebook name, tags.
 * Advanced Filters: Notebook, Folder, Tags, Date range, Pin status, Archive status, Content type.
 */

import { Attachment, Note, Notebook, NoteLink, SearchFilters, Tag } from '../types/simpul';
import { getNoteSnippet, truncateAtWordBoundary } from './hybridCodec';

export interface SearchResultItem {
  note: Note;
  notebookName: string;
  tagNames: string[];
  matchSnippet: string;
  score: number;
}

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  query: '',
  notebookId: '',
  folderId: '',
  tagIds: [],
  dateFrom: '',
  dateTo: '',
  onlyPinned: false,
  includeArchived: false,
  contentType: 'all',
};

export function searchAndFilterNotes(params: {
  notes: Note[];
  notebooks: Notebook[];
  tags: Tag[];
  noteLinks: NoteLink[];
  attachments: Attachment[];
  filters: SearchFilters;
}): SearchResultItem[] {
  const { notes, notebooks, tags, noteLinks, attachments, filters } = params;
  const notebookMap = new Map(notebooks.map((nb) => [nb.id, nb.name]));
  const tagMap = new Map(tags.map((t) => [t.id, t.name]));

  const linkedNoteIds = new Set<string>();
  for (const l of noteLinks) {
    linkedNoteIds.add(l.sourceNoteId);
    linkedNoteIds.add(l.targetNoteId);
  }

  const notesWithAttachments = new Set<string>();
  for (const att of attachments) {
    for (const nid of att.linkedNoteIds) {
      notesWithAttachments.add(nid);
    }
  }

  const rawQuery = filters.query.trim().toLowerCase();
  const queryTerms = rawQuery ? rawQuery.split(/\s+/).filter(Boolean) : [];

  const fromMs = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`).getTime() : 0;
  const toMs = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59.999`).getTime() : 0;

  const results: SearchResultItem[] = [];

  for (const note of notes) {
    if (note.isDeleted) continue;
    if (!filters.includeArchived && note.isArchived) continue;
    if (filters.onlyPinned && !note.isPinned) continue;
    if (filters.notebookId && note.notebookId !== filters.notebookId) continue;
    if (filters.folderId && note.folderId !== filters.folderId) continue;

    if (filters.tagIds.length > 0) {
      const hasAllSelectedTags = filters.tagIds.every((tid) => note.tagIds.includes(tid));
      if (!hasAllSelectedTags) continue;
    }

    if (fromMs > 0 || toMs > 0) {
      const noteTime = new Date(note.updatedAt).getTime();
      if (fromMs > 0 && noteTime < fromMs) continue;
      if (toMs > 0 && noteTime > toMs) continue;
    }

    if (filters.contentType !== 'all') {
      if (filters.contentType === 'has-tasks' && !/-\s+\[[ xX]\]/.test(note.markdownContent)) {
        continue;
      }
      if (filters.contentType === 'has-links' && !linkedNoteIds.has(note.id)) {
        continue;
      }
      if (
        filters.contentType === 'has-attachments' &&
        !notesWithAttachments.has(note.id) &&
        !note.markdownContent.includes('![attachment:')
      ) {
        continue;
      }
      if (filters.contentType === 'daily-note' && !note.isDailyNote) {
        continue;
      }
    }

    const notebookName = notebookMap.get(note.notebookId) || 'Tanpa Notebook';
    const tagNames = note.tagIds.map((id) => tagMap.get(id)).filter((t): t is string => Boolean(t));
    const cleanSnippet = getNoteSnippet(note, 145);

    if (queryTerms.length === 0) {
      results.push({
        note,
        notebookName,
        tagNames,
        matchSnippet: cleanSnippet,
        score: (note.isPinned ? 10 : 0) + new Date(note.updatedAt).getTime() / 1e12,
      });
      continue;
    }

    const titleLower = note.title.toLowerCase();
    const bodyLower = cleanSnippet.toLowerCase();
    const fullBodyLower = note.plainText.toLowerCase();
    const nbLower = notebookName.toLowerCase();
    const tagsLower = tagNames.join(' ').toLowerCase();
    const combined = `${titleLower} ${fullBodyLower} ${nbLower} ${tagsLower}`;

    const matchesAll = queryTerms.every((term) => combined.includes(term));
    if (!matchesAll) continue;

    let score = 0;
    for (const term of queryTerms) {
      if (titleLower.includes(term)) score += 25;
      if (tagsLower.includes(term)) score += 15;
      if (nbLower.includes(term)) score += 10;
      if (fullBodyLower.includes(term)) score += 5;
    }
    if (note.isPinned) score += 4;

    // Build contextual snippet around first term match in body without mid-word cut
    let matchSnippet = cleanSnippet;
    if (!bodyLower.includes(queryTerms[0])) {
      const firstTermIdx = fullBodyLower.indexOf(queryTerms[0]);
      if (firstTermIdx > 40) {
        const rawStart = Math.max(0, firstTermIdx - 35);
        const spaceIdx = note.plainText.indexOf(' ', rawStart);
        const start = spaceIdx !== -1 && spaceIdx < firstTermIdx ? spaceIdx + 1 : rawStart;
        matchSnippet = '…' + truncateAtWordBoundary(note.plainText.slice(start), 140);
      }
    }

    results.push({
      note,
      notebookName,
      tagNames,
      matchSnippet,
      score,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
