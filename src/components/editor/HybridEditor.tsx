import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bold,
  CheckSquare,
  Code,
  Eye,
  FileCode,
  FilePlus,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Paperclip,
  Quote,
  Strikethrough,
  Table as TableIcon,
  Underline,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { EditorMode, Note, TiptapNode } from '../../types/simpul';
import {
  detectWikilinkTriggerAtCursor,
  tiptapJSONToMarkdown,
} from '../../utils/hybridCodec';

interface HybridEditorProps {
  note: Note;
}

export function HybridEditor({ note }: HybridEditorProps) {
  const {
    notes,
    notebooks,
    attachments,
    editorMode,
    setEditorMode,
    updateNoteDraft,
    openOrCreateNoteByTitle,
    createLinkedNoteInBackground,
    uploadAttachment,
    lastSavedAt,
    flushPendingSave,
    setActiveSection,
  } = useWorkspace();

  const editorScrollRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const richComposerRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [wikilinkSearch, setWikilinkSearch] = useState<string>('');
  const [showWikilinkPicker, setShowWikilinkPicker] = useState<boolean>(false);

  // Automatic `[[` inline autocomplete state when user types `[[` in Rich Text or Markdown
  const [inlineTrigger, setInlineTrigger] = useState<{
    query: string;
    triggerStart: number;
    triggerEnd: number;
  } | null>(null);
  const [inlineActiveIdx, setInlineActiveIdx] = useState<number>(0);

  // Auto-resize title and body textareas so there is only 1 scrollbar in the editor panel
  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.style.height = 'auto';
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
  }, [note.id, note.title]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.max(320, textareaRef.current.scrollHeight)}px`;
    }
    if (richComposerRef.current) {
      richComposerRef.current.style.height = 'auto';
      richComposerRef.current.style.height = `${Math.max(180, richComposerRef.current.scrollHeight)}px`;
    }
  }, [note.id, note.markdownContent, editorMode]);

  // Reset inline `[[` trigger when switching notes or modes
  useEffect(() => {
    setInlineTrigger(null);
  }, [note.id, editorMode]);

  // Listen for Outline click-to-jump events from the right Contextual Inspector
  useEffect(() => {
    const handleJumpToHeading = (ev: Event) => {
      const customEv = ev as CustomEvent<{
        headingId: string;
        blockIndex: number;
        text: string;
        level: number;
      }>;
      const detail = customEv.detail;
      if (!detail) return;

      if (editorMode === 'markdown' && textareaRef.current) {
        const prefix = '#'.repeat(detail.level) + ' ';
        const lines = note.markdownContent.split('\n');
        let charOffset = 0;
        for (const line of lines) {
          if (
            line.trim().toLowerCase() === `${prefix}${detail.text}`.trim().toLowerCase() ||
            line.replace(/^#{1,3}\s+/, '').trim().toLowerCase() === detail.text.trim().toLowerCase()
          ) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(charOffset, charOffset + line.length);
            if (editorScrollRef.current) {
              const ratio = charOffset / Math.max(1, note.markdownContent.length);
              editorScrollRef.current.scrollTo({
                top: Math.max(0, editorScrollRef.current.scrollHeight * ratio - 80),
                behavior: 'smooth',
              });
            }
            return;
          }
          charOffset += line.length + 1;
        }
      } else {
        const el = document.getElementById(detail.headingId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };

    window.addEventListener('simpul:jump-to-heading', handleJumpToHeading);
    return () => window.removeEventListener('simpul:jump-to-heading', handleJumpToHeading);
  }, [editorMode, note.markdownContent]);

  const idToTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of notes) {
      if (!n.isDeleted) map.set(n.id, n.title);
    }
    return map;
  }, [notes]);

  const notebookMap = useMemo(
    () => new Map(notebooks.map((nb) => [nb.id, nb.name])),
    [notebooks]
  );

  const matchingWikilinkNotes = useMemo(() => {
    const q = wikilinkSearch.trim().toLowerCase();
    return notes
      .filter((n) => !n.isDeleted && n.id !== note.id && (!q || n.title.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [notes, note.id, wikilinkSearch]);

  const inlineMatchingNotes = useMemo(() => {
    if (!inlineTrigger) return [];
    const q = inlineTrigger.query.trim().toLowerCase();
    return notes
      .filter((n) => !n.isDeleted && n.id !== note.id && (!q || n.title.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [inlineTrigger, note.id, notes]);

  const inlineCreateTitle = useMemo(() => {
    if (!inlineTrigger) return '';
    const q = inlineTrigger.query.trim();
    if (!q) return '';
    const exactMatch = notes.some(
      (n) => !n.isDeleted && n.title.trim().toLowerCase() === q.toLowerCase()
    );
    return exactMatch ? '' : q;
  }, [inlineTrigger, notes]);

  // Apply selection from the `[[` autocomplete dropdown
  const completeInlineWikilink = (targetTitle: string, shouldCreateNew = false) => {
    if (!inlineTrigger) return;
    const finalNoteTitle = shouldCreateNew
      ? createLinkedNoteInBackground(targetTitle).title
      : targetTitle;
    const currentMd = note.markdownContent;
    const before = currentMd.slice(0, inlineTrigger.triggerStart);
    const after = currentMd.slice(inlineTrigger.triggerEnd);
    // Avoid duplicating closing `]]` if already present immediately after cursor
    const cleanAfter = after.startsWith(']]') ? after.slice(2) : after;
    const inserted = `[[${finalNoteTitle}]]`;
    const nextMd = `${before}${inserted}${cleanAfter}`;
    updateNoteDraft(note.id, { markdownContent: nextMd });
    const nextCursor = before.length + inserted.length;
    setInlineTrigger(null);

    window.setTimeout(() => {
      const activeEl =
        editorMode === 'markdown' ? textareaRef.current : richComposerRef.current;
      if (activeEl) {
        activeEl.focus();
        activeEl.setSelectionRange(nextCursor, nextCursor);
      }
    }, 20);
  };

  const handleEditorTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const nextVal = e.target.value;
    const cursorPos = e.target.selectionStart ?? nextVal.length;
    updateNoteDraft(note.id, { markdownContent: nextVal });

    const detected = detectWikilinkTriggerAtCursor(nextVal, cursorPos);
    setInlineTrigger(detected);
    if (detected) {
      setInlineActiveIdx(0);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!inlineTrigger) return;
    const totalOptions =
      inlineMatchingNotes.length + (inlineCreateTitle ? 1 : 0);

    if (e.key === 'Escape') {
      e.preventDefault();
      setInlineTrigger(null);
      return;
    }

    if (totalOptions === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setInlineActiveIdx((prev) => (prev + 1) % totalOptions);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setInlineActiveIdx((prev) => (prev - 1 + totalOptions) % totalOptions);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      if (inlineActiveIdx < inlineMatchingNotes.length) {
        const chosen = inlineMatchingNotes[inlineActiveIdx];
        if (chosen) completeInlineWikilink(chosen.title, false);
      } else if (inlineCreateTitle) {
        completeInlineWikilink(inlineCreateTitle, true);
      }
    }
  };

  // Switch mode while guaranteeing canonical Tiptap JSON <-> Markdown round-trip
  const handleSwitchEditorMode = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return;
    if (note.content && Array.isArray(note.content.content) && note.content.content.length > 0) {
      const canonicalMd = tiptapJSONToMarkdown(note.content, idToTitleMap);
      if (canonicalMd && canonicalMd !== note.markdownContent) {
        updateNoteDraft(note.id, { markdownContent: canonicalMd });
      }
    }
    setEditorMode(nextMode);
  };

  // Helper to insert or wrap syntax in Markdown / RichText
  const insertSnippet = (prefix: string, suffix = '', defaultText = 'teks') => {
    const currentMd = note.markdownContent;
    const activeTextarea =
      editorMode === 'markdown' ? textareaRef.current : richComposerRef.current;
    if (activeTextarea) {
      const el = activeTextarea;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = currentMd.slice(start, end) || defaultText;
      const replacement = `${prefix}${selected}${suffix}`;
      const nextMd = currentMd.slice(0, start) + replacement + currentMd.slice(end);
      updateNoteDraft(note.id, { markdownContent: nextMd });
      window.setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
      }, 20);
    } else {
      const separator = currentMd.endsWith('\n') || !currentMd ? '' : '\n\n';
      const nextMd = `${currentMd}${separator}${prefix}${defaultText}${suffix}`;
      updateNoteDraft(note.id, { markdownContent: nextMd });
    }
  };

  // Toggle task item checkbox directly in Rich Text or Preview mode
  const handleToggleChecklistItem = (blockIndex: number, itemIndex: number) => {
    const nextContent: TiptapNode[] = note.content.content.map((node, bIdx) => {
      if (bIdx !== blockIndex || node.type !== 'taskList' || !node.content) return node;
      return {
        ...node,
        content: node.content.map((item, iIdx) => {
          if (iIdx !== itemIndex) return item;
          return {
            ...item,
            attrs: {
              ...item.attrs,
              checked: !item.attrs?.checked,
            },
          };
        }),
      };
    });
    const nextMd = tiptapJSONToMarkdown({ type: 'doc', content: nextContent }, idToTitleMap);
    updateNoteDraft(note.id, { markdownContent: nextMd });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const att = await uploadAttachment(file, note.id);
      if (att.mimeType.startsWith('image/')) {
        insertSnippet(`![${att.displayName}](${att.downloadUrl})`, '', '');
      } else {
        insertSnippet(`![attachment:${att.displayName}](${att.id})`, '', '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      e.target.value = '';
    }
  };

  // Renders the `[[` autocomplete dropdown menu in Rich Text or Markdown mode
  const renderInlineWikilinkAutocomplete = () => {
    if (!inlineTrigger) return null;
    return (
      <div
        role="listbox"
        aria-label="Autocomplete Wikilink"
        className="my-2 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-2 shadow-sm font-sans"
      >
        <div className="flex items-center justify-between px-2 pb-1.5 mb-1 border-b border-[var(--color-border)] text-[11px] font-mono text-[var(--color-muted-fg)]">
          <span>
            Tautkan Catatan: [[{inlineTrigger.query || '...'}
          </span>
          <span>↑↓ Pilih · Enter Sisipkan · Esc Tutup</span>
        </div>

        <div className="max-h-48 overflow-y-auto space-y-0.5">
          {inlineMatchingNotes.map((target, idx) => {
            const active = idx === inlineActiveIdx;
            const nbName = notebookMap.get(target.notebookId) || 'Umum';
            return (
              <button
                key={target.id}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  // Prevent textarea blur before selection completes
                  e.preventDefault();
                  completeInlineWikilink(target.title, false);
                }}
                className={`w-full text-left px-2.5 py-1.5 text-xs rounded flex items-center justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                    : 'text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
                }`}
              >
                <span className="truncate">[[{target.title}]]</span>
                <span className="text-[10px] font-mono text-[var(--color-muted-fg)] shrink-0">
                  {nbName}
                </span>
              </button>
            );
          })}

          {inlineCreateTitle ? (
            <button
              type="button"
              role="option"
              aria-selected={inlineActiveIdx === inlineMatchingNotes.length}
              onMouseDown={(e) => {
                e.preventDefault();
                completeInlineWikilink(inlineCreateTitle, true);
              }}
              className={`w-full text-left px-2.5 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 cursor-pointer ${
                inlineActiveIdx === inlineMatchingNotes.length
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'bg-[var(--color-secondary)] text-[var(--color-primary)] hover:opacity-90'
              }`}
            >
              <FilePlus className="w-3.5 h-3.5 shrink-0" />
              <span>+ Buat catatan baru &ldquo;{inlineCreateTitle}&rdquo;</span>
            </button>
          ) : (
            inlineMatchingNotes.length === 0 && (
              <div className="px-2.5 py-1.5 text-xs text-[var(--color-muted-fg)]">
                Ketik judul setelah [[ untuk mencari atau membuat catatan baru secara instan.
              </div>
            )
          )}
        </div>
      </div>
    );
  };

  // Renders inline Tiptap nodes with clickable wikilinks (resolved by permanent ID first!) and rich styling
  const renderInlineNodes = (nodes?: TiptapNode[]) => {
    if (!nodes || nodes.length === 0) return null;
    return nodes.map((n, idx) => {
      let content: React.ReactNode = n.text || '';
      if (n.marks && n.marks.length > 0) {
        for (const mark of n.marks) {
          if (mark.type === 'wikilink') {
            const targetId = mark.attrs?.targetNoteId;
            const resolvedTitle =
              (targetId && idToTitleMap.get(targetId)) || mark.attrs?.targetTitle || n.text || '';
            const targetExists = notes.some(
              (item) =>
                !item.isDeleted &&
                ((targetId && item.id === targetId) ||
                  item.title.trim().toLowerCase() === resolvedTitle.trim().toLowerCase())
            );
            return (
              <button
                key={idx}
                type="button"
                onClick={() => openOrCreateNoteByTitle(resolvedTitle, targetId)}
                className={`inline-flex items-center gap-1 font-sans text-sm font-medium underline underline-offset-4 cursor-pointer mx-0.5 ${
                  targetExists
                    ? 'text-[var(--color-primary)] decoration-[var(--color-primary)]'
                    : 'text-[var(--color-accent)] decoration-dashed decoration-[var(--color-accent)]'
                }`}
                title={
                  targetExists
                    ? `Buka catatan: ${resolvedTitle}`
                    : `Catatan belum ada — Klik untuk membuat "${resolvedTitle}"`
                }
              >
                <span>[[{resolvedTitle}]]</span>
              </button>
            );
          }
          if (mark.type === 'bold') content = <strong key={idx}>{content}</strong>;
          if (mark.type === 'italic') content = <em key={idx}>{content}</em>;
          if (mark.type === 'underline') content = <u key={idx}>{content}</u>;
          if (mark.type === 'strike') content = <del key={idx}>{content}</del>;
          if (mark.type === 'code') content = <code key={idx}>{content}</code>;
          if (mark.type === 'link') {
            content = (
              <a
                key={idx}
                href={mark.attrs?.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-primary)] underline underline-offset-2"
              >
                {content}
              </a>
            );
          }
        }
      }
      return <React.Fragment key={idx}>{content}</React.Fragment>;
    });
  };

  // Renders the canonical AST in Rich Text / Preview
  const renderCanonicalNodes = (isInteractiveRichMode: boolean) => {
    const docNodes = note.content?.content || [];

    return (
      <div className="simpul-prose space-y-4">
        {docNodes.map((node, bIdx) => {
          switch (node.type) {
            case 'heading': {
              const level = node.attrs?.level || 1;
              if (level === 1) {
                return (
                  <h1 key={bIdx} id={`heading-${bIdx}`}>
                    {renderInlineNodes(node.content)}
                  </h1>
                );
              }
              if (level === 2) {
                return (
                  <h2 key={bIdx} id={`heading-${bIdx}`}>
                    {renderInlineNodes(node.content)}
                  </h2>
                );
              }
              return (
                <h3 key={bIdx} id={`heading-${bIdx}`}>
                  {renderInlineNodes(node.content)}
                </h3>
              );
            }

            case 'paragraph':
              return <p key={bIdx}>{renderInlineNodes(node.content)}</p>;

            case 'horizontalRule':
              return <hr key={bIdx} />;

            case 'blockquote':
              return (
                <blockquote key={bIdx}>
                  {(node.content || []).map((p, pIdx) => (
                    <div key={pIdx}>{renderInlineNodes(p.content)}</div>
                  ))}
                </blockquote>
              );

            case 'callout': {
              const cType = node.attrs?.calloutType || 'info';
              const cTitle = node.attrs?.calloutTitle || cType.toUpperCase();
              return (
                <div
                  key={bIdx}
                  className="border-l-2 border-[var(--color-primary)] pl-4 py-1.5 my-3 font-sans"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-fg)] mb-1">
                    <AlertCircle className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{cTitle}</span>
                  </div>
                  <div className="text-sm text-[var(--color-surface-fg)] leading-relaxed">
                    {(node.content || []).map((p, pIdx) => (
                      <div key={pIdx}>{renderInlineNodes(p.content)}</div>
                    ))}
                  </div>
                </div>
              );
            }

            case 'bulletList':
              return (
                <ul key={bIdx} className="list-disc pl-6 space-y-1.5">
                  {(node.content || []).map((li, liIdx) => (
                    <li key={liIdx}>
                      {(li.content || []).map((p, pIdx) => (
                        <span key={pIdx}>{renderInlineNodes(p.content)}</span>
                      ))}
                    </li>
                  ))}
                </ul>
              );

            case 'orderedList':
              return (
                <ol key={bIdx} className="list-decimal pl-6 space-y-1.5">
                  {(node.content || []).map((li, liIdx) => (
                    <li key={liIdx}>
                      {(li.content || []).map((p, pIdx) => (
                        <span key={pIdx}>{renderInlineNodes(p.content)}</span>
                      ))}
                    </li>
                  ))}
                </ol>
              );

            case 'taskList':
              return (
                <div key={bIdx} className="space-y-2 my-3 font-sans">
                  {(node.content || []).map((ti, tiIdx) => {
                    const checked = Boolean(ti.attrs?.checked);
                    return (
                      <label
                        key={tiIdx}
                        className="flex items-start gap-2.5 text-sm cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleChecklistItem(bIdx, tiIdx)}
                          className="mt-1 w-4 h-4 accent-[var(--color-primary)] rounded cursor-pointer"
                        />
                        <span
                          className={
                            checked ? 'line-through text-[var(--color-muted-fg)]' : 'text-[var(--color-fg)]'
                          }
                        >
                          {(ti.content || []).map((p, pIdx) => (
                            <span key={pIdx}>{renderInlineNodes(p.content)}</span>
                          ))}
                        </span>
                      </label>
                    );
                  })}
                </div>
              );

            case 'codeBlock': {
              const lang = node.attrs?.language || 'plaintext';
              const codeText = (node.content || []).map((c) => c.text || '').join('');
              return (
                <div key={bIdx} className="my-3">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-muted-fg)] pb-1">
                    {lang}
                  </div>
                  <pre className="!mt-0">
                    <code>{codeText}</code>
                  </pre>
                </div>
              );
            }

            case 'table': {
              const rows = node.content || [];
              return (
                <div key={bIdx} className="overflow-x-auto my-3">
                  <table>
                    <tbody>
                      {rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {(row.content || []).map((cell, cIdx) => {
                            const Tag = cell.type === 'tableHeader' ? 'th' : 'td';
                            return (
                              <Tag key={cIdx}>
                                {(cell.content || []).map((p, pIdx) => (
                                  <span key={pIdx}>{renderInlineNodes(p.content)}</span>
                                ))}
                              </Tag>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }

            case 'image':
              return (
                <figure
                  key={bIdx}
                  className="my-4 py-3 border-y border-[var(--color-border)]"
                >
                  {node.attrs?.src ? (
                    <img
                      src={node.attrs.src}
                      alt={node.attrs.alt || 'Gambar Catatan'}
                      referrerPolicy="no-referrer"
                      className="max-h-96 w-auto object-contain mx-auto"
                    />
                  ) : (
                    <div className="h-24 flex items-center justify-center text-xs text-[var(--color-muted-fg)]">
                      Pratinjau Gambar: {node.attrs?.alt || 'Gambar'}
                    </div>
                  )}
                  {node.attrs?.alt && (
                    <figcaption className="mt-2 text-center text-xs font-sans text-[var(--color-muted-fg)]">
                      {node.attrs.alt}
                    </figcaption>
                  )}
                </figure>
              );

            case 'attachment': {
              const att = attachments.find((a) => a.id === node.attrs?.attachmentId);
              return (
                <div
                  key={bIdx}
                  className="my-3 py-2.5 border-y border-[var(--color-border)] flex items-center justify-between gap-3 font-sans"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                    <div className="truncate">
                      <div className="text-sm font-medium text-[var(--color-fg)] truncate">
                        {att?.displayName || node.attrs?.fileName || 'Lampiran Dokumen'}
                      </div>
                      {att && (
                        <div className="text-xs text-[var(--color-muted-fg)] font-mono tabular-nums">
                          {att.mimeType} · {(att.size / 1024).toFixed(1)} KB
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('attachments')}
                    className="px-3 py-1 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] cursor-pointer shrink-0"
                  >
                    Buka di Library
                  </button>
                </div>
              );
            }

            default:
              return null;
          }
        })}

        {/* In Rich Text mode, provide a borderless auto-resizing live editing canvas */}
        {isInteractiveRichMode && (
          <div className="pt-4 mt-6 border-t border-[var(--color-border)] font-sans">
            <label
              htmlFor={`richtext-composer-${note.id}`}
              className="block text-[11px] font-mono uppercase tracking-widest text-[var(--color-muted-fg)] mb-2"
            >
              Kanvas Penulisan Cepat (Mendukung Format Visual, Wikilinks [[Judul]], & Markdown)
            </label>
            {renderInlineWikilinkAutocomplete()}
            <textarea
              id={`richtext-composer-${note.id}`}
              ref={richComposerRef}
              value={note.markdownContent}
              onChange={handleEditorTextChange}
              onKeyDown={handleEditorKeyDown}
              onBlur={() => {
                setInlineTrigger(null);
                void flushPendingSave();
              }}
              placeholder="Ketik paragraf, daftar checklist, atau hubungkan catatan dengan [[Judul Catatan]]..."
              className="w-full p-0 text-base font-editorial leading-relaxed border-0 bg-transparent text-[var(--color-fg)] focus:outline-none focus:ring-0 resize-none overflow-hidden"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--color-bg)]">
      {/* Hybrid Editor Mode Switcher & Formatting Toolbar (flex-shrink-0, non-sticky) */}
      <div className="px-6 py-2 border-b border-[var(--color-border)] bg-[var(--color-bg)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Segmented Mode Control (Rich Text | Markdown | Preview) */}
        <div
          role="tablist"
          aria-label="Mode Hybrid Editor"
          className="flex items-center gap-0.5 p-0.5 rounded border border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          {(
            [
              { id: 'richtext', label: 'Rich Text', icon: FileText },
              { id: 'markdown', label: 'Markdown', icon: FileCode },
              { id: 'preview', label: 'Preview', icon: Eye },
            ] as { id: EditorMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = editorMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSwitchEditorMode(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                    : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Formatting Controls (Active in Rich Text & Markdown modes) */}
        {editorMode !== 'preview' && (
          <div className="flex flex-wrap items-center gap-0.5">
            <button
              type="button"
              onClick={() => insertSnippet('# ', '', 'Subjudul H1')}
              title="Heading 1"
              aria-label="Sisipkan Heading 1"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Heading1 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('## ', '', 'Subjudul H2')}
              title="Heading 2"
              aria-label="Sisipkan Heading 2"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('### ', '', 'Subjudul H3')}
              title="Heading 3"
              aria-label="Sisipkan Heading 3"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <span className="mx-1 h-3.5 w-px bg-[var(--color-border)]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => insertSnippet('**', '**', 'teks tebal')}
              title="Tebal (Bold)"
              aria-label="Format Tebal"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('*', '*', 'teks miring')}
              title="Miring (Italic)"
              aria-label="Format Miring"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('<u>', '</u>', 'garis bawah')}
              title="Garis Bawah (Underline)"
              aria-label="Format Garis Bawah"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('~~', '~~', 'coret')}
              title="Coret (Strikethrough)"
              aria-label="Format Coret"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <span className="mx-1 h-3.5 w-px bg-[var(--color-border)]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => insertSnippet('- ', '', 'Butir daftar')}
              title="Bullet List"
              aria-label="Sisipkan Daftar Butir"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('1. ', '', 'Langkah terurut')}
              title="Numbered List"
              aria-label="Sisipkan Daftar Bernomor"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('- [ ] ', '', 'Item tindak lanjut')}
              title="Checklist"
              aria-label="Sisipkan Checklist"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
            </button>

            <span className="mx-1 h-3.5 w-px bg-[var(--color-border)]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => insertSnippet('> ', '', 'Kutipan penting')}
              title="Blockquote"
              aria-label="Sisipkan Kutipan"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertSnippet('> [!INFO] Catatan Penting\n> ', '', 'Isi penjelasan callout.')
              }
              title="Callout"
              aria-label="Sisipkan Callout"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertSnippet(
                  '| Kolom 1 | Kolom 2 |\n| --- | --- |\n| ',
                  ' | Nilai B |',
                  'Nilai A'
                )
              }
              title="Tabel"
              aria-label="Sisipkan Tabel"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <TableIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('```typescript\n', '\n```', 'const simpul = true;')}
              title="Code Block"
              aria-label="Sisipkan Blok Kode"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('---', '', '')}
              title="Garis Pemisah"
              aria-label="Sisipkan Garis Pemisah"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <span className="mx-1 h-3.5 w-px bg-[var(--color-border)]" aria-hidden="true" />

            {/* Wikilink Picker Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowWikilinkPicker((p) => !p)}
                title="Tautkan Catatan (Wikilink [[...]])"
                aria-label="Sisipkan Wikilink"
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>[[Wikilink]]</span>
              </button>

              {showWikilinkPicker && (
                <div className="absolute right-0 mt-1.5 w-72 z-30 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-2.5 shadow-sm">
                  <label htmlFor="wikilink-search-input" className="sr-only">
                    Cari atau Buat Catatan Tujuan Wikilink
                  </label>
                  <input
                    id="wikilink-search-input"
                    type="text"
                    value={wikilinkSearch}
                    onChange={(e) => setWikilinkSearch(e.target.value)}
                    placeholder="Ketik judul catatan tujuan..."
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg)] mb-2"
                    autoFocus
                  />
                  <div className="max-h-44 overflow-y-auto space-y-1">
                    {matchingWikilinkNotes.map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => {
                          insertSnippet(`[[${target.title}]]`, '', '');
                          setShowWikilinkPicker(false);
                          setWikilinkSearch('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-xs rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] truncate cursor-pointer"
                      >
                        {target.title}
                      </button>
                    ))}
                    {wikilinkSearch.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          const newTitle = wikilinkSearch.trim();
                          const created = createLinkedNoteInBackground(newTitle);
                          insertSnippet(`[[${created.title}]]`, '', '');
                          setShowWikilinkPicker(false);
                          setWikilinkSearch('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-xs font-medium rounded bg-[var(--color-secondary)] text-[var(--color-primary)] cursor-pointer"
                      >
                        + Tautkan & Buat &ldquo;{wikilinkSearch.trim()}&rdquo;
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* File / Image Attachment Upload */}
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt,.md,.csv,.json"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Lampirkan File atau Gambar (Maks 25 MB)"
              aria-label="Unggah Lampiran ke Catatan"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <Paperclip className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertSnippet('![Deskripsi Gambar](', ')', 'https://example.com/diagram.png')
              }
              title="Sisipkan Tautan Gambar"
              aria-label="Sisipkan Gambar"
              className="p-1.5 rounded hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Single Scroll Area for Note Title + Note Body (flex-1 overflow-y-auto px-10 py-8) */}
      <div ref={editorScrollRef} className="flex-1 overflow-y-auto px-10 py-8">
        <div className="max-w-[68ch] mx-auto">
          {/* Document Header (Full Unclipped Title + Clean Monospace Metadata Line) */}
          <div className="pb-4 mb-6 border-b border-[var(--color-border)]">
            <label htmlFor={`note-title-input-${note.id}`} className="sr-only">
              Judul Catatan
            </label>
            <textarea
              id={`note-title-input-${note.id}`}
              ref={titleRef}
              rows={1}
              value={note.title}
              onChange={(e) => updateNoteDraft(note.id, { title: e.target.value })}
              onBlur={() => void flushPendingSave()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}
              placeholder="Judul Catatan..."
              className="w-full text-2xl md:text-3xl font-bold font-editorial leading-tight bg-transparent text-[var(--color-fg)] focus:outline-none resize-none overflow-hidden"
            />

            {/* Clean unboxed metadata without duplicate "Status: Tersimpan" */}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-fg)] font-mono tabular-nums">
              <span>Revisi #{note.revision}</span>
              <span aria-hidden="true">·</span>
              <span>{note.wordCount} kata</span>
              <span aria-hidden="true">·</span>
              <span>
                Diperbarui{' '}
                {new Date(note.updatedAt || lastSavedAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {editorMode === 'markdown' ? (
            <div>
              <label htmlFor={`markdown-textarea-${note.id}`} className="sr-only">
                Editor Sintaks Markdown
              </label>
              {renderInlineWikilinkAutocomplete()}
              <textarea
                id={`markdown-textarea-${note.id}`}
                ref={textareaRef}
                value={note.markdownContent}
                onChange={handleEditorTextChange}
                onKeyDown={handleEditorKeyDown}
                onBlur={() => {
                  setInlineTrigger(null);
                  void flushPendingSave();
                }}
                placeholder="Tulis dengan sintaks Markdown dan gunakan [[Judul Catatan]] untuk menghubungkan pengetahuan..."
                className="w-full p-0 font-mono text-sm leading-relaxed border-0 bg-transparent text-[var(--color-fg)] focus:outline-none focus:ring-0 resize-none overflow-hidden"
              />
            </div>
          ) : editorMode === 'richtext' ? (
            <div>{renderCanonicalNodes(true)}</div>
          ) : (
            <div>{renderCanonicalNodes(false)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
