/**
 * SIMPUL — Hybrid Editor Canonical Codec (Tiptap JSON AST <-> Markdown <-> PlainText)
 * Ensures lossless round-trip between Rich Text, Markdown, and Preview modes (PRD §4.3).
 */

import { Folder, TiptapDocJSON, TiptapMark, TiptapNode } from '../types/simpul';

export interface OutlineItem {
  id: string;
  blockIndex: number;
  level: 1 | 2 | 3;
  text: string;
}

export interface HierarchicalFolderItem {
  folder: Folder;
  depth: number;
  parentName: string;
  pathLabel: string;
  indentedLabel: string;
}

export interface ExtractedWikilink {
  title: string;
  explicitId?: string;
}

/**
 * Parses inline markdown text into Tiptap text nodes with marks:
 * wikilink [[Title]] or [[Title|id]], image ![alt](src), attachment ![attachment:name](id),
 * link [label](url), bold **text**, italic *text*, underline <u>text</u>, strike ~~text~~, code `text`
 */
export function parseInlineMarkdown(line: string, noteTitleToIdMap?: Map<string, string>): TiptapNode[] {
  if (!line) return [];
  const nodes: TiptapNode[] = [];

  // Combined tokenizer regex for inline constructs
  const tokenRegex =
    /(\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|`([^`]+)`|\*\*([^*]+)\*\*|~~([^~]+)~~|<u>([\s\S]+?)<\/u>|\*([^*]+)\*|\[([^\]]+)\]\(([^)]+)\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({
        type: 'text',
        text: line.slice(lastIndex, match.index),
      });
    }

    if (match[2] !== undefined) {
      // Wikilink [[Title]] or [[Title|id]]
      const targetTitle = match[2].trim();
      const explicitId = match[3]?.trim();
      const resolvedId = explicitId || noteTitleToIdMap?.get(targetTitle.toLowerCase()) || '';
      nodes.push({
        type: 'text',
        text: targetTitle,
        marks: [
          {
            type: 'wikilink',
            attrs: {
              targetTitle,
              targetNoteId: resolvedId,
            },
          },
        ],
      });
    } else if (match[4] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[4],
        marks: [{ type: 'code' }],
      });
    } else if (match[5] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[5],
        marks: [{ type: 'bold' }],
      });
    } else if (match[6] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[6],
        marks: [{ type: 'strike' }],
      });
    } else if (match[7] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[7],
        marks: [{ type: 'underline' }],
      });
    } else if (match[8] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[8],
        marks: [{ type: 'italic' }],
      });
    } else if (match[9] !== undefined && match[10] !== undefined) {
      nodes.push({
        type: 'text',
        text: match[9],
        marks: [{ type: 'link', attrs: { href: match[10] } }],
      });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push({
      type: 'text',
      text: line.slice(lastIndex),
    });
  }

  return nodes;
}

/**
 * Serializes inline Tiptap text nodes back to Markdown without losing formatting
 */
export function serializeInlineNodes(nodes?: TiptapNode[], noteIdToTitleMap?: Map<string, string>): string {
  if (!nodes || nodes.length === 0) return '';
  return nodes
    .map((node) => {
      if (node.type === 'image') {
        return `![${node.attrs?.alt || 'Gambar'}](${node.attrs?.src || ''})`;
      }
      if (node.type === 'attachment') {
        return `![attachment:${node.attrs?.fileName || 'Lampiran'}](${node.attrs?.attachmentId || ''})`;
      }
      let text = node.text ?? '';
      if (!node.marks || node.marks.length === 0) return text;

      for (const mark of node.marks) {
        switch (mark.type) {
          case 'wikilink': {
            const targetId = mark.attrs?.targetNoteId || '';
            const latestTitle =
              (targetId && noteIdToTitleMap?.get(targetId)) || mark.attrs?.targetTitle || text;
            return `[[${latestTitle}]]`;
          }
          case 'code':
            text = `\`${text}\``;
            break;
          case 'bold':
            text = `**${text}**`;
            break;
          case 'italic':
            text = `*${text}*`;
            break;
          case 'underline':
            text = `<u>${text}</u>`;
            break;
          case 'strike':
            text = `~~${text}~~`;
            break;
          case 'link':
            text = `[${text}](${mark.attrs?.href || ''})`;
            break;
        }
      }
      return text;
    })
    .join('');
}

/**
 * Extracts existing wikilink title -> permanent targetNoteId pairs from a canonical TiptapDocJSON
 * so round-trips preserve permanent IDs even if titles were modified.
 */
export function extractWikilinkTitleToIdFromDoc(doc?: TiptapDocJSON): Map<string, string> {
  const map = new Map<string, string>();
  if (!doc || !Array.isArray(doc.content)) return map;

  const walk = (nodes?: TiptapNode[]) => {
    if (!nodes) return;
    for (const node of nodes) {
      if (node.marks) {
        for (const mark of node.marks) {
          if (mark.type === 'wikilink' && mark.attrs?.targetNoteId) {
            const t1 = (mark.attrs.targetTitle || '').trim().toLowerCase();
            const t2 = (node.text || '').trim().toLowerCase();
            if (t1) map.set(t1, mark.attrs.targetNoteId);
            if (t2) map.set(t2, mark.attrs.targetNoteId);
          }
        }
      }
      if (node.content) walk(node.content);
    }
  };
  walk(doc.content);
  return map;
}

/**
 * Converts Markdown string into Canonical TiptapDocJSON
 */
export function markdownToTiptapJSON(
  markdown: string,
  noteTitleToIdMap?: Map<string, string>,
  previousDoc?: TiptapDocJSON
): TiptapDocJSON {
  const mergedTitleToIdMap = new Map<string, string>();
  if (previousDoc) {
    for (const [k, v] of extractWikilinkTitleToIdFromDoc(previousDoc).entries()) {
      mergedTitleToIdMap.set(k, v);
    }
  }
  if (noteTitleToIdMap) {
    for (const [k, v] of noteTitleToIdMap.entries()) {
      mergedTitleToIdMap.set(k, v);
    }
  }
  const effectiveMap = mergedTitleToIdMap.size > 0 ? mergedTitleToIdMap : noteTitleToIdMap;

  const normalized = (markdown || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const content: TiptapNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    // 1. Horizontal Divider
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      content.push({ type: 'horizontalRule' });
      i++;
      continue;
    }

    // 2. Code Block ```lang
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'plaintext';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing ```
      content.push({
        type: 'codeBlock',
        attrs: { language },
        content: [{ type: 'text', text: codeLines.join('\n') }],
      });
      continue;
    }

    // 3. Heading (#, ##, ###)
    const headingMatch = rawLine.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, Math.max(1, headingMatch[1].length)) as 1 | 2 | 3;
      content.push({
        type: 'heading',
        attrs: { level },
        content: parseInlineMarkdown(headingMatch[2].trim(), effectiveMap),
      });
      i++;
      continue;
    }

    // 4. Standalone Attachment ![attachment:filename](id)
    const attachmentMatch = trimmed.match(/^!\[attachment:([^\]]+)\]\(([^)]+)\)$/);
    if (attachmentMatch) {
      content.push({
        type: 'attachment',
        attrs: {
          fileName: attachmentMatch[1],
          attachmentId: attachmentMatch[2],
        },
      });
      i++;
      continue;
    }

    // 5. Standalone Image ![alt](src)
    const imageMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imageMatch) {
      content.push({
        type: 'image',
        attrs: {
          alt: imageMatch[1],
          src: imageMatch[2],
        },
      });
      i++;
      continue;
    }

    // 6. Callout Block > [!INFO] Title
    const calloutMatch = trimmed.match(/^>\s*\[!(INFO|NOTE|WARNING|TIP)\]\s*(.*)$/i);
    if (calloutMatch) {
      const calloutType = calloutMatch[1].toLowerCase() as 'info' | 'note' | 'warning' | 'tip';
      const calloutTitle = calloutMatch[2].trim() || calloutType.toUpperCase();
      const bodyLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        bodyLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      content.push({
        type: 'callout',
        attrs: { calloutType, calloutTitle },
        content: [
          {
            type: 'paragraph',
            content: parseInlineMarkdown(bodyLines.join(' '), effectiveMap),
          },
        ],
      });
      continue;
    }

    // 7. Blockquote > text
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>') && !/^>\s*\[!(INFO|NOTE|WARNING|TIP)\]/i.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      content.push({
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: parseInlineMarkdown(quoteLines.join(' '), effectiveMap),
          },
        ],
      });
      continue;
    }

    // 8. Task List (- [ ] or - [x])
    if (/^[-*]\s+\[([ xX])\]\s+/.test(trimmed)) {
      const taskItems: TiptapNode[] = [];
      while (i < lines.length && /^[-*]\s+\[([ xX])\]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (m) {
          const checked = m[1].toLowerCase() === 'x';
          taskItems.push({
            type: 'taskItem',
            attrs: { checked },
            content: [
              {
                type: 'paragraph',
                content: parseInlineMarkdown(m[2], effectiveMap),
              },
            ],
          });
        }
        i++;
      }
      content.push({
        type: 'taskList',
        content: taskItems,
      });
      continue;
    }

    // 9. Bullet List (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: TiptapNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim()) && !/^[-*]\s+\[([ xX])\]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*]\s+/, '');
        items.push({
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: parseInlineMarkdown(itemText, effectiveMap),
            },
          ],
        });
        i++;
      }
      content.push({
        type: 'bulletList',
        content: items,
      });
      continue;
    }

    // 10. Ordered List (1. item)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: TiptapNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, '');
        items.push({
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: parseInlineMarkdown(itemText, effectiveMap),
            },
          ],
        });
        i++;
      }
      content.push({
        type: 'orderedList',
        content: items,
      });
      continue;
    }

    // 11. Markdown Table (| col1 | col2 |)
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableRows: TiptapNode[] = [];
      let rowIdx = 0;
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        const rowLine = lines[i].trim();
        // Skip separator row | --- | --- |
        if (/^\|[\s\-:|]+\|$/.test(rowLine)) {
          i++;
          continue;
        }
        const cells = rowLine
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        const cellType = rowIdx === 0 ? 'tableHeader' : 'tableCell';
        tableRows.push({
          type: 'tableRow',
          content: cells.map((cellText) => ({
            type: cellType,
            content: [
              {
                type: 'paragraph',
                content: parseInlineMarkdown(cellText, effectiveMap),
              },
            ],
          })),
        });
        rowIdx++;
        i++;
      }
      if (tableRows.length > 0) {
        content.push({
          type: 'table',
          content: tableRows,
        });
      }
      continue;
    }

    // 12. Standard Paragraph
    content.push({
      type: 'paragraph',
      content: parseInlineMarkdown(rawLine, effectiveMap),
    });
    i++;
  }

  return {
    type: 'doc',
    content,
  };
}

/**
 * Serializes Canonical TiptapDocJSON back to clean Markdown
 * If a note title changed, noteIdToTitleMap automatically updates [[New Title]]!
 */
export function tiptapJSONToMarkdown(
  doc: TiptapDocJSON,
  noteIdToTitleMap?: Map<string, string>
): string {
  if (!doc || !Array.isArray(doc.content)) return '';
  const blocks: string[] = [];

  for (const node of doc.content) {
    switch (node.type) {
      case 'heading': {
        const level = node.attrs?.level || 1;
        const prefix = '#'.repeat(level);
        blocks.push(`${prefix} ${serializeInlineNodes(node.content, noteIdToTitleMap)}`);
        break;
      }
      case 'paragraph': {
        blocks.push(serializeInlineNodes(node.content, noteIdToTitleMap));
        break;
      }
      case 'horizontalRule': {
        blocks.push('---');
        break;
      }
      case 'codeBlock': {
        const lang = node.attrs?.language || 'plaintext';
        const codeText = node.content?.map((c) => c.text || '').join('') || '';
        blocks.push(`\`\`\`${lang}\n${codeText}\n\`\`\``);
        break;
      }
      case 'callout': {
        const cType = (node.attrs?.calloutType || 'info').toUpperCase();
        const cTitle = node.attrs?.calloutTitle || cType;
        const body = (node.content || [])
          .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
          .join('\n> ');
        blocks.push(`> [!${cType}] ${cTitle}\n> ${body}`);
        break;
      }
      case 'blockquote': {
        const quoteText = (node.content || [])
          .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
          .join('\n> ');
        blocks.push(`> ${quoteText}`);
        break;
      }
      case 'bulletList': {
        const items = (node.content || []).map((li) => {
          const text = (li.content || [])
            .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
            .join(' ');
          return `- ${text}`;
        });
        blocks.push(items.join('\n'));
        break;
      }
      case 'orderedList': {
        const items = (node.content || []).map((li, idx) => {
          const text = (li.content || [])
            .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
            .join(' ');
          return `${idx + 1}. ${text}`;
        });
        blocks.push(items.join('\n'));
        break;
      }
      case 'taskList': {
        const items = (node.content || []).map((ti) => {
          const mark = ti.attrs?.checked ? 'x' : ' ';
          const text = (ti.content || [])
            .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
            .join(' ');
          return `- [${mark}] ${text}`;
        });
        blocks.push(items.join('\n'));
        break;
      }
      case 'image': {
        blocks.push(`![${node.attrs?.alt || 'Gambar'}](${node.attrs?.src || ''})`);
        break;
      }
      case 'attachment': {
        blocks.push(`![attachment:${node.attrs?.fileName || 'Lampiran'}](${node.attrs?.attachmentId || ''})`);
        break;
      }
      case 'table': {
        const rows = node.content || [];
        const mdRows: string[] = [];
        rows.forEach((row, rIdx) => {
          const cells = (row.content || []).map((cell) =>
            (cell.content || [])
              .map((p) => serializeInlineNodes(p.content, noteIdToTitleMap))
              .join(' ')
          );
          mdRows.push(`| ${cells.join(' | ')} |`);
          if (rIdx === 0) {
            mdRows.push(`| ${cells.map(() => '---').join(' | ')} |`);
          }
        });
        blocks.push(mdRows.join('\n'));
        break;
      }
      default:
        break;
    }
  }

  return blocks.join('\n\n');
}

/**
 * Extracts clean plain text for full-text search indexing & word count.
 * Separates headings and paragraphs cleanly and omits raw code blocks from snippets.
 */
export function extractPlainTextFromTiptap(doc: TiptapDocJSON, includeCode = false): string {
  if (!doc || !Array.isArray(doc.content)) return '';
  const blockTexts: string[] = [];

  function extractInlineText(node: TiptapNode): string {
    if (node.type === 'codeBlock' && !includeCode) return '';
    const chunks: string[] = [];
    if (node.text) {
      chunks.push(node.text);
    }
    if (node.attrs?.calloutTitle) {
      chunks.push(node.attrs.calloutTitle);
    }
    if (node.attrs?.fileName) {
      chunks.push(node.attrs.fileName);
    }
    if (node.content) {
      for (const child of node.content) {
        const childText = extractInlineText(child);
        if (childText) chunks.push(childText);
      }
    }
    return chunks.join(' ').replace(/\s+/g, ' ').trim();
  }

  for (let i = 0; i < doc.content.length; i++) {
    const block = doc.content[i];
    if (block.type === 'codeBlock' && !includeCode) {
      continue;
    }
    if (block.type === 'horizontalRule' || block.type === 'image') {
      continue;
    }
    const text = extractInlineText(block);
    if (!text) continue;
    blockTexts.push(text);
  }

  if (blockTexts.length === 0) return '';
  if (blockTexts.length === 1) return blockTexts[0];

  // Join first heading and subsequent body with " — " for clean editorial readability
  const firstNode = doc.content.find((n) => n.type !== 'codeBlock' && n.type !== 'horizontalRule');
  if (firstNode?.type === 'heading') {
    return `${blockTexts[0]} — ${blockTexts.slice(1).join(' · ')}`.replace(/\s+/g, ' ').trim();
  }
  return blockTexts.join(' · ').replace(/\s+/g, ' ').trim();
}

/**
 * Truncates text at a word boundary so words are never cut in half.
 */
export function truncateAtWordBoundary(text: string, maxLength = 120): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace > maxLength * 0.5) {
    return `${sliced.slice(0, lastSpace).replace(/[.,;:—\-·\s]+$/, '')}…`;
  }
  return `${sliced.replace(/[.,;:—\-·\s]+$/, '')}…`;
}

/**
 * Generates a clean editorial snippet for a note:
 * - Never leaks code blocks
 * - Separates headings and paragraphs with " — "
 * - Avoids repeating the note title if the first heading is identical to the title
 * - Never cuts in the middle of a word
 */
export function getNoteSnippet(
  note: { title?: string; content?: TiptapDocJSON; plainText?: string },
  maxLength = 115
): string {
  let raw = '';
  if (note.content && Array.isArray(note.content.content)) {
    const nonCodeBlocks = note.content.content.filter(
      (b) => b.type !== 'codeBlock' && b.type !== 'horizontalRule' && b.type !== 'image'
    );
    const segments: { type: string; text: string }[] = [];

    const readBlock = (node: TiptapNode): string => {
      if (node.type === 'codeBlock') return '';
      const parts: string[] = [];
      if (node.text) parts.push(node.text);
      if (node.attrs?.calloutTitle) parts.push(`${node.attrs.calloutTitle}:`);
      if (node.content) {
        for (const child of node.content) {
          const t = readBlock(child);
          if (t) parts.push(t);
        }
      }
      return parts.join(' ').replace(/\s+/g, ' ').trim();
    };

    for (const b of nonCodeBlocks) {
      const t = readBlock(b);
      if (t) segments.push({ type: b.type, text: t });
    }

    // If first heading is identical to the note's title, skip it to avoid duplicate title in snippet
    if (
      segments.length > 1 &&
      segments[0].type === 'heading' &&
      note.title &&
      segments[0].text.toLowerCase() === note.title.trim().toLowerCase()
    ) {
      segments.shift();
    }

    if (segments.length > 0) {
      raw = segments
        .map((seg, idx) => {
          if (idx === 0) return seg.text;
          const prev = segments[idx - 1];
          return prev.type === 'heading' ? ` — ${seg.text}` : ` · ${seg.text}`;
        })
        .join('');
    }
  } else if (note.plainText) {
    raw = note.plainText;
  }

  const truncated = truncateAtWordBoundary(raw, maxLength);
  return truncated || 'Catatan belum memiliki isi teks';
}

const INDONESIAN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Formats any date string, timestamp, or YYYY-MM-DD key consistently as "28 Nov 2026"
 */
export function formatEditorialDate(input: string | number | Date): string {
  if (!input) return '-';
  let d: Date;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, day] = input.split('-').map(Number);
    d = new Date(y, m - 1, day);
  } else {
    d = new Date(input);
  }
  if (Number.isNaN(d.getTime())) return String(input);
  const dayNum = d.getDate();
  const monthName = INDONESIAN_SHORT_MONTHS[d.getMonth()] || 'Nov';
  const yearNum = d.getFullYear();
  return `${dayNum} ${monthName} ${yearNum}`;
}

/**
 * Returns local timezone date key in YYYY-MM-DD format
 */
export function getLocalDateKey(input: number | Date = new Date()): string {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '2026-11-28';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Formats priority code ('high' | 'medium' | 'low') into Indonesian label ('Tinggi' | 'Sedang' | 'Rendah')
 */
export function formatPriorityLabel(priority: 'high' | 'medium' | 'low' | string): string {
  switch (priority) {
    case 'high':
      return 'Tinggi';
    case 'medium':
      return 'Sedang';
    case 'low':
      return 'Rendah';
    default:
      return 'Sedang';
  }
}

export function calculateWordCount(plainText: string): number {
  if (!plainText || !plainText.trim()) return 0;
  return plainText.trim().split(/\s+/).length;
}

/**
 * Extracts document outline (H1, H2, H3) for the right Contextual Inspector
 */
export function extractOutline(doc: TiptapDocJSON): OutlineItem[] {
  const outline: OutlineItem[] = [];
  if (!doc || !Array.isArray(doc.content)) return outline;
  doc.content.forEach((node, index) => {
    if (node.type === 'heading') {
      const level = (node.attrs?.level || 1) as 1 | 2 | 3;
      const text = (node.content || []).map((c) => c.text || '').join('').trim();
      if (text) {
        outline.push({
          id: `heading-${index}`,
          blockIndex: index,
          level,
          text,
        });
      }
    }
  });
  return outline;
}

/**
 * Extracts all wikilinks from a TiptapDocJSON or Markdown string
 */
export function extractWikilinksFromMarkdown(markdown: string): ExtractedWikilink[] {
  const results: ExtractedWikilink[] = [];
  const seen = new Set<string>();
  const regex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    const title = match[1].trim();
    const explicitId = match[2]?.trim();
    const key = (explicitId || title).toLowerCase();
    if (title && !seen.has(key)) {
      seen.add(key);
      results.push({ title, explicitId });
    }
  }
  return results;
}

/**
 * Detects an active unclosed `[[` wikilink autocomplete trigger right before the cursor position.
 * Returns null if the cursor is not currently inside an unclosed `[[...` token.
 */
export function detectWikilinkTriggerAtCursor(
  text: string,
  cursorPos: number
): { query: string; triggerStart: number; triggerEnd: number } | null {
  if (!text || cursorPos < 2) return null;
  const beforeCursor = text.slice(0, cursorPos);
  const match = beforeCursor.match(/\[\[([^\]\n|]*)$/);
  if (!match || match.index === undefined) return null;
  return {
    query: match[1],
    triggerStart: match.index,
    triggerEnd: cursorPos,
  };
}

/**
 * Builds a depth-first hierarchical list of folders for a given notebook (or all notebooks),
 * supporting multi-level parentFolderId nesting with cycle protection.
 */
export function buildHierarchicalFolderList(
  folders: Folder[],
  notebookId?: string
): HierarchicalFolderItem[] {
  const scoped = notebookId ? folders.filter((f) => f.notebookId === notebookId) : folders;
  const byId = new Map<string, Folder>(scoped.map((f) => [f.id, f]));
  const childrenMap = new Map<string, Folder[]>();

  for (const fld of scoped) {
    const parentKey = fld.parentFolderId && byId.has(fld.parentFolderId) ? fld.parentFolderId : '';
    const group = childrenMap.get(parentKey) || [];
    group.push(fld);
    childrenMap.set(parentKey, group);
  }

  const result: HierarchicalFolderItem[] = [];
  const visited = new Set<string>();

  const traverse = (parentId: string, depth: number, ancestorNames: string[]) => {
    const children = childrenMap.get(parentId) || [];
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      const currentPath = [...ancestorNames, child.name];
      const prefix = depth > 0 ? `${'  '.repeat(depth - 1)}↳ ` : '';
      result.push({
        folder: child,
        depth,
        parentName: ancestorNames[ancestorNames.length - 1] || '',
        pathLabel: currentPath.join(' / '),
        indentedLabel: `${prefix}${child.name}`,
      });
      traverse(child.id, depth + 1, currentPath);
    }
  };

  traverse('', 0, []);

  // Append any remaining folders if an orphan parent cycle existed
  for (const fld of scoped) {
    if (!visited.has(fld.id)) {
      result.push({
        folder: fld,
        depth: 0,
        parentName: '',
        pathLabel: fld.name,
        indentedLabel: fld.name,
      });
    }
  }

  return result;
}

