/**
 * SIMPUL — Connected Knowledge Graph & Permanent ID Relationship Engine (PRD §4.4 & §11)
 * - Relationships stored by permanent note ID (sourceNoteId -> targetNoteId)
 * - Prevents duplicate source-target pairs via deterministic link ID
 * - Title renames preserve relationships and update rendered wikilinks
 * - Computes Backlinks, Outgoing Links, Unlinked Mentions, Orphan Notes, Global & Local Graph
 */

import { Note, NoteLink } from '../types/simpul';
import { extractWikilinksFromMarkdown, tiptapJSONToMarkdown } from './hybridCodec';

export interface GraphNode {
  id: string;
  title: string;
  notebookId: string;
  tagIds: string[];
  isPinned: boolean;
  isOrphan: boolean;
  degree: number;
  x: number;
  y: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface UnlinkedMention {
  sourceNoteId: string;
  sourceNoteTitle: string;
  snippet: string;
}

export function createDeterministicLinkId(sourceNoteId: string, targetNoteId: string): string {
  return `link_${sourceNoteId}__${targetNoteId}`.slice(0, 128);
}

/**
 * Synchronizes NoteLinks for a given sourceNote based on its wikilinks and current notes catalog.
 * Returns the updated full array of NoteLinks (deduplicated by sourceNoteId -> targetNoteId).
 */
export function syncNoteLinksForSource(
  sourceNote: Note,
  allNotes: Note[],
  existingLinks: NoteLink[],
  ownerId: string
): NoteLink[] {
  const activeNotes = allNotes.filter((n) => !n.isDeleted);
  const titleMap = new Map<string, Note>();
  const idMap = new Map<string, Note>();

  for (const n of activeNotes) {
    titleMap.set(n.title.trim().toLowerCase(), n);
    idMap.set(n.id, n);
  }

  // Also check any wikilink marks with targetNoteId inside sourceNote.content
  const targetIds = new Set<string>();

  if (sourceNote.content && Array.isArray(sourceNote.content.content)) {
    const walk = (nodes?: typeof sourceNote.content.content) => {
      if (!nodes) return;
      for (const node of nodes) {
        if (node.marks) {
          for (const mark of node.marks) {
            if (mark.type === 'wikilink') {
              const tid = mark.attrs?.targetNoteId;
              const tTitle = mark.attrs?.targetTitle?.trim().toLowerCase();
              if (tid && idMap.has(tid) && tid !== sourceNote.id) {
                targetIds.add(tid);
              } else if (tTitle && titleMap.has(tTitle)) {
                const target = titleMap.get(tTitle)!;
                if (target.id !== sourceNote.id) {
                  targetIds.add(target.id);
                }
              }
            }
          }
        }
        if (node.content) walk(node.content);
      }
    };
    walk(sourceNote.content.content);
  }

  // Also check markdown text wikilinks
  const extracted = extractWikilinksFromMarkdown(sourceNote.markdownContent);
  for (const item of extracted) {
    if (item.explicitId && idMap.has(item.explicitId) && item.explicitId !== sourceNote.id) {
      targetIds.add(item.explicitId);
    } else {
      const target = titleMap.get(item.title.toLowerCase());
      if (target && target.id !== sourceNote.id) {
        targetIds.add(target.id);
      }
    }
  }

  // Retain links from other source notes (excluding links pointing to deleted notes)
  const activeIds = new Set(activeNotes.map((n) => n.id));
  const otherLinks = existingLinks.filter(
    (l) => l.sourceNoteId !== sourceNote.id && activeIds.has(l.sourceNoteId) && activeIds.has(l.targetNoteId)
  );

  const nowIso = new Date().toISOString();
  const newSourceLinks: NoteLink[] = Array.from(targetIds).map((targetNoteId) => {
    const deterministicId = createDeterministicLinkId(sourceNote.id, targetNoteId);
    const existing = existingLinks.find((l) => l.id === deterministicId);
    return {
      id: deterministicId,
      ownerId,
      sourceNoteId: sourceNote.id,
      targetNoteId,
      createdAt: existing?.createdAt || nowIso,
    };
  });

  return [...otherLinks, ...newSourceLinks];
}

/**
 * When a note's title is renamed, updates any note whose canonical AST links to `renamedNote.id`
 * (or to `oldTitle`) so the Markdown mirror reflects the new title while keeping permanent ID links intact! (PRD §4.4)
 */
export function propagateNoteTitleRename(
  renamedNoteId: string,
  newTitle: string,
  allNotes: Note[],
  oldTitle?: string
): Note[] {
  const idToTitle = new Map<string, string>();
  for (const n of allNotes) {
    idToTitle.set(n.id, n.id === renamedNoteId ? newTitle : n.title);
  }
  const normalizedOldTitle = (oldTitle || '').trim().toLowerCase();

  return allNotes.map((note) => {
    if (note.id === renamedNoteId) {
      return { ...note, title: newTitle };
    }
    let hasLinkToRenamed = false;
    const updateNodes = (
      nodes?: typeof note.content.content
    ): typeof note.content.content | undefined => {
      if (!nodes) return undefined;
      return nodes.map((node) => {
        let updatedMarks = node.marks;
        let updatedText = node.text;
        if (node.marks) {
          updatedMarks = node.marks.map((mark) => {
            const markTitleLower = (mark.attrs?.targetTitle || node.text || '').trim().toLowerCase();
            if (
              mark.type === 'wikilink' &&
              (mark.attrs?.targetNoteId === renamedNoteId ||
                (normalizedOldTitle && markTitleLower === normalizedOldTitle))
            ) {
              hasLinkToRenamed = true;
              updatedText = newTitle;
              return {
                ...mark,
                attrs: {
                  ...mark.attrs,
                  targetNoteId: renamedNoteId,
                  targetTitle: newTitle,
                },
              };
            }
            return mark;
          });
        }
        return {
          ...node,
          text: updatedText,
          marks: updatedMarks,
          content: updateNodes(node.content),
        };
      });
    };

    const nextContent = {
      ...note.content,
      content: updateNodes(note.content.content) || [],
    };

    if (!hasLinkToRenamed) return note;

    const nextMarkdown = tiptapJSONToMarkdown(nextContent, idToTitle);
    return {
      ...note,
      content: nextContent,
      markdownContent: nextMarkdown,
    };
  });
}

/**
 * Removes all NoteLinks originating from or pointing to a deleted note (PRD §4.4)
 */
export function cleanupLinksForDeletedNote(deletedNoteId: string, links: NoteLink[]): NoteLink[] {
  return links.filter((l) => l.sourceNoteId !== deletedNoteId && l.targetNoteId !== deletedNoteId);
}

/**
 * Backlinks: Notes that link TO the active note
 */
export function getBacklinksForNote(noteId: string, allNotes: Note[], links: NoteLink[]): Note[] {
  const activeNotesMap = new Map(allNotes.filter((n) => !n.isDeleted).map((n) => [n.id, n]));
  const sourceIds = links.filter((l) => l.targetNoteId === noteId).map((l) => l.sourceNoteId);
  const uniqueIds = Array.from(new Set(sourceIds));
  return uniqueIds.map((id) => activeNotesMap.get(id)).filter((n): n is Note => Boolean(n));
}

/**
 * Outgoing Links: Notes that the active note links TO
 */
export function getOutgoingLinksForNote(noteId: string, allNotes: Note[], links: NoteLink[]): Note[] {
  const activeNotesMap = new Map(allNotes.filter((n) => !n.isDeleted).map((n) => [n.id, n]));
  const targetIds = links.filter((l) => l.sourceNoteId === noteId).map((l) => l.targetNoteId);
  const uniqueIds = Array.from(new Set(targetIds));
  return uniqueIds.map((id) => activeNotesMap.get(id)).filter((n): n is Note => Boolean(n));
}

/**
 * Unlinked Mentions: Other notes that mention activeNote.title in plain text without linking to it
 */
export function getUnlinkedMentionsForNote(
  activeNote: Note,
  allNotes: Note[],
  links: NoteLink[]
): UnlinkedMention[] {
  const titleClean = activeNote.title.trim();
  if (titleClean.length < 3) return [];
  const alreadyLinkedSources = new Set(
    links.filter((l) => l.targetNoteId === activeNote.id).map((l) => l.sourceNoteId)
  );

  const mentions: UnlinkedMention[] = [];
  const lowerTitle = titleClean.toLowerCase();

  for (const note of allNotes) {
    if (note.isDeleted || note.id === activeNote.id || alreadyLinkedSources.has(note.id)) {
      continue;
    }
    const idx = note.plainText.toLowerCase().indexOf(lowerTitle);
    if (idx !== -1) {
      const start = Math.max(0, idx - 36);
      const end = Math.min(note.plainText.length, idx + titleClean.length + 46);
      const snippet =
        (start > 0 ? '...' : '') + note.plainText.slice(start, end) + (end < note.plainText.length ? '...' : '');
      mentions.push({
        sourceNoteId: note.id,
        sourceNoteTitle: note.title,
        snippet,
      });
    }
  }
  return mentions;
}

/**
 * Orphan Notes: Notes with zero incoming and zero outgoing links (PRD §4.4)
 */
export function getOrphanNotes(allNotes: Note[], links: NoteLink[]): Note[] {
  const activeNotes = allNotes.filter((n) => !n.isDeleted && !n.isArchived);
  const connectedIds = new Set<string>();
  for (const l of links) {
    connectedIds.add(l.sourceNoteId);
    connectedIds.add(l.targetNoteId);
  }
  return activeNotes.filter((n) => !connectedIds.has(n.id));
}

/**
 * Builds deterministic radial + force-settled graph coordinates for Global or Local Graph (PRD §11)
 */
export function buildKnowledgeGraph(options: {
  allNotes: Note[];
  links: NoteLink[];
  mode: 'global' | 'local';
  centerNoteId?: string;
  maxDepth?: number;
  notebookFilter?: string;
  tagFilter?: string;
  searchQuery?: string;
  includeOrphans?: boolean;
  maxNodes?: number;
}): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const {
    allNotes,
    links,
    mode,
    centerNoteId,
    maxDepth = 2,
    notebookFilter = '',
    tagFilter = '',
    searchQuery = '',
    includeOrphans = true,
    maxNodes = 120,
  } = options;

  let candidateNotes = allNotes.filter((n) => !n.isDeleted);
  if (notebookFilter) {
    candidateNotes = candidateNotes.filter((n) => n.notebookId === notebookFilter);
  }
  if (tagFilter) {
    candidateNotes = candidateNotes.filter((n) => n.tagIds.includes(tagFilter));
  }
  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    candidateNotes = candidateNotes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.plainText.toLowerCase().includes(q)
    );
  }

  const candidateIdSet = new Set(candidateNotes.map((n) => n.id));
  let validLinks = links.filter(
    (l) => candidateIdSet.has(l.sourceNoteId) && candidateIdSet.has(l.targetNoteId)
  );

  // If local graph mode, traverse BFS up to maxDepth from centerNoteId
  if (mode === 'local' && centerNoteId && candidateIdSet.has(centerNoteId)) {
    const visited = new Set<string>([centerNoteId]);
    let frontier = [centerNoteId];

    for (let d = 0; d < maxDepth; d++) {
      const nextFrontier: string[] = [];
      for (const currentId of frontier) {
        for (const l of validLinks) {
          if (l.sourceNoteId === currentId && !visited.has(l.targetNoteId)) {
            visited.add(l.targetNoteId);
            nextFrontier.push(l.targetNoteId);
          } else if (l.targetNoteId === currentId && !visited.has(l.sourceNoteId)) {
            visited.add(l.sourceNoteId);
            nextFrontier.push(l.sourceNoteId);
          }
        }
      }
      frontier = nextFrontier;
      if (frontier.length === 0) break;
    }

    candidateNotes = candidateNotes.filter((n) => visited.has(n.id));
    validLinks = validLinks.filter((l) => visited.has(l.sourceNoteId) && visited.has(l.targetNoteId));
  }

  // Degree count
  const degreeMap = new Map<string, number>();
  for (const l of validLinks) {
    degreeMap.set(l.sourceNoteId, (degreeMap.get(l.sourceNoteId) || 0) + 1);
    degreeMap.set(l.targetNoteId, (degreeMap.get(l.targetNoteId) || 0) + 1);
  }

  if (!includeOrphans && mode === 'global') {
    candidateNotes = candidateNotes.filter((n) => (degreeMap.get(n.id) || 0) > 0);
  }

  // Limit nodes to keep graph responsive (PRD §11)
  const limitedNotes = candidateNotes.slice(0, maxNodes);
  const finalIdSet = new Set(limitedNotes.map((n) => n.id));
  const finalEdges: GraphEdge[] = validLinks
    .filter((l) => finalIdSet.has(l.sourceNoteId) && finalIdSet.has(l.targetNoteId))
    .map((l) => ({
      id: l.id,
      source: l.sourceNoteId,
      target: l.targetNoteId,
    }));

  // Deterministic force-directed layout calculation (centered around 450, 300)
  const cx = 450;
  const cy = 280;
  const count = limitedNotes.length;

  const nodes: GraphNode[] = limitedNotes.map((n, idx) => {
    const degree = degreeMap.get(n.id) || 0;
    const isCenter = mode === 'local' && n.id === centerNoteId;
    const angle = (2 * Math.PI * idx) / Math.max(1, count);
    const radius = isCenter ? 0 : degree > 2 ? 120 + (idx % 3) * 35 : 195 + (idx % 2) * 35;

    return {
      id: n.id,
      title: n.title,
      notebookId: n.notebookId,
      tagIds: n.tagIds,
      isPinned: n.isPinned,
      isOrphan: degree === 0,
      degree,
      x: Math.round(cx + radius * Math.cos(angle)),
      y: Math.round(cy + radius * Math.sin(angle)),
    };
  });

  // Quick iterative relaxation so connected nodes pull closer without overlapping
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  for (let iter = 0; iter < 25; iter++) {
    // Repulsion
    for (let a = 0; a < nodes.length; a++) {
      for (let b = a + 1; b < nodes.length; b++) {
        const na = nodes[a];
        const nb = nodes[b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const distSq = dx * dx + dy * dy + 0.1;
        if (distSq < 11000) {
          const dist = Math.sqrt(distSq);
          const push = (105 - dist) * 0.18;
          const ux = dx / dist;
          const uy = dy / dist;
          if (!(mode === 'local' && na.id === centerNoteId)) {
            na.x -= ux * push;
            na.y -= uy * push;
          }
          if (!(mode === 'local' && nb.id === centerNoteId)) {
            nb.x += ux * push;
            nb.y += uy * push;
          }
        }
      }
    }
    // Spring attraction along edges
    for (const edge of finalEdges) {
      const s = nodeById.get(edge.source);
      const t = nodeById.get(edge.target);
      if (!s || !t) continue;
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetDist = 145;
      const pull = (dist - targetDist) * 0.05;
      const ux = dx / dist;
      const uy = dy / dist;
      if (!(mode === 'local' && s.id === centerNoteId)) {
        s.x += ux * pull;
        s.y += uy * pull;
      }
      if (!(mode === 'local' && t.id === centerNoteId)) {
        t.x -= ux * pull;
        t.y -= uy * pull;
      }
    }
  }

  for (const n of nodes) {
    n.x = Math.round(Math.max(70, Math.min(830, n.x)));
    n.y = Math.round(Math.max(55, Math.min(505, n.y)));
  }

  return { nodes, edges: finalEdges };
}
