import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Copy,
  Download,
  FileText,
  Link2,
  ListTree,
  Paperclip,
  Pin,
  Plus,
  Star,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { Note } from '../../types/simpul';
import { exportNoteToMarkdownFile } from '../../utils/backupCodec';
import {
  buildHierarchicalFolderList,
  extractOutline,
  formatEditorialDate,
  getNoteSnippet,
  OutlineItem,
} from '../../utils/hybridCodec';
import {
  getBacklinksForNote,
  getOutgoingLinksForNote,
  getUnlinkedMentionsForNote,
} from '../../utils/knowledgeGraph';

interface ContextualInspectorProps {
  note: Note | null;
}

export function ContextualInspector({ note }: ContextualInspectorProps) {
  const {
    notes,
    notebooks,
    folders,
    tags,
    projects,
    noteLinks,
    attachments,
    updateNoteMetadata,
    updateNoteDraft,
    duplicateNote,
    moveNoteToTrash,
    setActiveNoteId,
    setActiveSection,
    createTag,
    toggleAttachmentNoteLink,
    showToast,
  } = useWorkspace();

  const [newTagName, setNewTagName] = useState('');
  const [selectedLibraryAttachmentId, setSelectedLibraryAttachmentId] = useState('');

  const idToTitleMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of notes) {
      if (!n.isDeleted) m.set(n.id, n.title);
    }
    return m;
  }, [notes]);

  const backlinks = useMemo(
    () => (note ? getBacklinksForNote(note.id, notes, noteLinks) : []),
    [note, notes, noteLinks]
  );

  const outgoingLinks = useMemo(
    () => (note ? getOutgoingLinksForNote(note.id, notes, noteLinks) : []),
    [note, notes, noteLinks]
  );

  const unlinkedMentions = useMemo(
    () => (note ? getUnlinkedMentionsForNote(note, notes, noteLinks) : []),
    [note, notes, noteLinks]
  );

  const outline = useMemo(() => (note ? extractOutline(note.content) : []), [note]);

  const linkedAttachments = useMemo(() => {
    if (!note) return [];
    const embeddedIds = new Set<string>();
    for (const block of note.content?.content || []) {
      if (block.type === 'attachment' && block.attrs?.attachmentId) {
        embeddedIds.add(block.attrs.attachmentId);
      }
    }
    return attachments.filter(
      (a) => a.linkedNoteIds.includes(note.id) || embeddedIds.has(a.id)
    );
  }, [attachments, note]);

  const unlinkedAttachments = useMemo(() => {
    if (!note) return [];
    const linkedIds = new Set(linkedAttachments.map((a) => a.id));
    return attachments.filter((a) => !linkedIds.has(a.id));
  }, [attachments, linkedAttachments, note]);

  if (!note) {
    return (
      <aside
        aria-label="Inspektur Kontekstual"
        className="w-72 xl:w-80 h-full bg-[var(--color-surface)] border-l border-[var(--color-border)] p-5 text-sm text-[var(--color-muted-fg)] shrink-0"
      >
        Pilih atau buat catatan untuk melihat properti, backlinks, outline, dan lampiran tertaut.
      </aside>
    );
  }

  const hierarchicalFolders = buildHierarchicalFolderList(
    folders,
    note.notebookId || undefined
  );

  const handleJumpToOutlineItem = (item: OutlineItem) => {
    window.dispatchEvent(
      new CustomEvent('simpul:jump-to-heading', {
        detail: {
          headingId: item.id,
          blockIndex: item.blockIndex,
          text: item.text,
          level: item.level,
        },
      })
    );
  };

  const handleAddTagToNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    const tag = createTag(newTagName);
    if (!note.tagIds.includes(tag.id)) {
      updateNoteMetadata(note.id, { tagIds: [...note.tagIds, tag.id] });
    }
    setNewTagName('');
  };

  const handleDownloadMarkdown = () => {
    const md = exportNoteToMarkdownFile(note, idToTitleMap);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'catatan'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Catatan "${note.title}" diekspor ke Markdown.`);
  };

  const handleConvertMentionToWikilink = (sourceNoteId: string) => {
    const src = notes.find((n) => n.id === sourceNoteId);
    if (!src) return;
    const regex = new RegExp(`(${note.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
    const updatedMd = src.markdownContent.replace(regex, `[[${note.title}]]`);
    updateNoteDraft(src.id, { markdownContent: updatedMd });
    showToast(`Penyebutan di "${src.title}" diubah menjadi Wikilink.`);
  };

  return (
    <aside
      aria-label="Inspektur Kontekstual Catatan"
      className="w-72 xl:w-80 h-full overflow-y-auto bg-[var(--color-surface)] border-l border-[var(--color-border)] p-4 space-y-6 shrink-0"
    >
      {/* Quick Actions Bar */}
      <div>
        <div className="text-xs font-semibold text-[var(--color-muted-fg)] mb-2">
          Tindakan Catatan
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => updateNoteMetadata(note.id, { isPinned: !note.isPinned })}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap cursor-pointer ${
              note.isPinned
                ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary)]" />
            <span>{note.isPinned ? 'Tersemat' : 'Sematkan'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateNoteMetadata(note.id, { isFavorite: !note.isFavorite })}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap cursor-pointer ${
              note.isFavorite
                ? 'border-[var(--color-accent)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
            }`}
          >
            <Star className="w-3.5 h-3.5 shrink-0 text-[var(--color-accent)]" />
            <span>Favorit</span>
          </button>

          <button
            type="button"
            onClick={() => updateNoteMetadata(note.id, { isArchived: !note.isArchived })}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap cursor-pointer ${
              note.isArchived
                ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
            }`}
          >
            <Archive className="w-3.5 h-3.5 shrink-0" />
            <span>{note.isArchived ? 'Diarsipkan' : 'Arsipkan'}</span>
          </button>

          <button
            type="button"
            onClick={() => duplicateNote(note.id)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>Duplikat</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Ekspor .MD</span>
          </button>

          <button
            type="button"
            onClick={() => moveNoteToTrash(note.id)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-destructive)] hover:bg-[var(--color-surface)] whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Sampah</span>
          </button>
        </div>
      </div>

      {/* 1. Document Outline (H1–H3 Clickable Navigation) */}
      <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ListTree className="w-3.5 h-3.5" />
            <span>Outline ({outline.length})</span>
          </span>
          <span className="text-[10px] font-mono">H1–H3</span>
        </div>
        {outline.length === 0 ? (
          <p className="text-xs text-[var(--color-muted-fg)]">
            Tambahkan Heading (#, ##, ###) untuk membentuk daftar isi otomatis.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {outline.map((item) => {
              const indentClass =
                item.level === 2 ? 'pl-3' : item.level >= 3 ? 'pl-6' : 'pl-0';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleJumpToOutlineItem(item)}
                  className={`w-full text-left flex items-center justify-between gap-2 text-xs text-[var(--color-fg)] hover:text-[var(--color-primary)] py-1.5 cursor-pointer ${indentClass}`}
                  title={`Lompat ke H${item.level}: ${item.text}`}
                >
                  <span className="truncate">{item.text}</span>
                  <span className="text-[10px] font-mono text-[var(--color-muted-fg)] shrink-0">
                    H{item.level}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Linked Attachments (Lampiran Tertaut) */}
      <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
            <Paperclip className="w-3.5 h-3.5" />
            <span>Lampiran Tertaut ({linkedAttachments.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setActiveSection('attachments')}
            className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            Kelola Library
          </button>
        </div>

        {linkedAttachments.length === 0 ? (
          <p className="text-xs text-[var(--color-muted-fg)]">
            Belum ada dokumen lampiran yang ditautkan ke catatan ini.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {linkedAttachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveSection('attachments')}
                  className="flex items-center gap-1.5 truncate text-left hover:text-[var(--color-primary)] cursor-pointer min-w-0 flex-1"
                  title={`Buka ${att.displayName} di Digital Library`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary)]" />
                  <span className="truncate text-[var(--color-fg)]">{att.displayName}</span>
                </button>
                <span className="text-[10px] font-mono text-[var(--color-muted-fg)] shrink-0">
                  {Math.max(1, Math.round(att.size / 1024))} KB
                </span>
                <button
                  type="button"
                  onClick={() => toggleAttachmentNoteLink(att.id, note.id)}
                  title="Lepaskan tautan lampiran dari catatan ini"
                  className="text-[11px] text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer shrink-0"
                >
                  Lepas
                </button>
              </div>
            ))}
          </div>
        )}

        {unlinkedAttachments.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            <label htmlFor="inspector-link-attachment-select" className="sr-only">
              Tautkan Lampiran dari Digital Library
            </label>
            <select
              id="inspector-link-attachment-select"
              value={selectedLibraryAttachmentId}
              onChange={(e) => setSelectedLibraryAttachmentId(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            >
              <option value="">+ Tautkan file dari Library...</option>
              {unlinkedAttachments.map((att) => (
                <option key={att.id} value={att.id}>
                  {att.displayName}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedLibraryAttachmentId}
              onClick={() => {
                if (!selectedLibraryAttachmentId) return;
                toggleAttachmentNoteLink(selectedLibraryAttachmentId, note.id);
                setSelectedLibraryAttachmentId('');
                showToast('Lampiran berhasil ditautkan ke catatan ini.');
              }}
              className="px-2.5 py-1 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] disabled:opacity-50 cursor-pointer shrink-0"
            >
              Tautkan
            </button>
          </div>
        )}
      </div>

      {/* 3. Connected Knowledge: Backlinks, Outgoing Links, Unlinked Mentions */}
      <div className="pt-3 border-t border-[var(--color-border)] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5" />
            <span>Backlinks ({backlinks.length})</span>
          </span>
          <button
            type="button"
            onClick={() => setActiveSection('graph')}
            className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            Buka Graph
          </button>
        </div>

        {backlinks.length === 0 ? (
          <p className="text-xs text-[var(--color-muted-fg)]">
            Belum ada catatan lain yang merujuk ke catatan ini.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {backlinks.map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setActiveNoteId(src.id)}
                className="w-full text-left py-2 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
              >
                <div className="text-xs font-medium text-[var(--color-fg)] flex items-center justify-between">
                  <span className="truncate">{src.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--color-muted-fg)]" />
                </div>
                <div className="text-[11px] text-[var(--color-muted-fg)] truncate mt-0.5">
                  {getNoteSnippet(src, 80)}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Outgoing Links */}
        <div className="pt-1">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] mb-1.5">
            Tautan Keluar ({outgoingLinks.length})
          </div>
          {outgoingLinks.length === 0 ? (
            <p className="text-xs text-[var(--color-muted-fg)]">
              Gunakan sintaks [[Judul Catatan]] untuk menautkan gagasan.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {outgoingLinks.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => setActiveNoteId(target.id)}
                  className="w-full flex items-center justify-between py-1.5 text-xs hover:text-[var(--color-primary)] text-[var(--color-fg)] cursor-pointer"
                >
                  <span className="truncate">{target.title}</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Unlinked Mentions */}
        {unlinkedMentions.length > 0 && (
          <div className="pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] mb-1.5">
              Penyebutan Belum Tertaut ({unlinkedMentions.length})
            </div>
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {unlinkedMentions.map((m) => (
                <div
                  key={m.sourceNoteId}
                  className="py-2 text-xs space-y-1"
                >
                  <div className="font-medium text-[var(--color-fg)]">{m.sourceNoteTitle}</div>
                  <div className="text-[11px] text-[var(--color-muted-fg)]">{m.snippet}</div>
                  <button
                    type="button"
                    onClick={() => handleConvertMentionToWikilink(m.sourceNoteId)}
                    className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    + Jadikan [[Wikilink]]
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. Organization Properties (Notebook, Folder, Project) */}
      <div className="pt-3 border-t border-[var(--color-border)] space-y-3">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
          Properti & Organisasi
        </div>

        <div>
          <label
            htmlFor="inspector-notebook-select"
            className="block text-xs text-[var(--color-muted-fg)] mb-1"
          >
            Notebook
          </label>
          <select
            id="inspector-notebook-select"
            value={note.notebookId}
            onChange={(e) =>
              updateNoteMetadata(note.id, { notebookId: e.target.value, folderId: '' })
            }
            className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
          >
            <option value="">Tanpa Notebook</option>
            {notebooks.map((nb) => (
              <option key={nb.id} value={nb.id}>
                {nb.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="inspector-folder-select"
            className="block text-xs text-[var(--color-muted-fg)] mb-1"
          >
            Folder (Opsional)
          </label>
          <select
            id="inspector-folder-select"
            value={note.folderId}
            onChange={(e) => updateNoteMetadata(note.id, { folderId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
          >
            <option value="">Tanpa Folder</option>
            {hierarchicalFolders.map((item) => (
              <option key={item.folder.id} value={item.folder.id}>
                {item.indentedLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="inspector-project-select"
            className="block text-xs text-[var(--color-muted-fg)] mb-1"
          >
            Proyek Terkait
          </label>
          <select
            id="inspector-project-select"
            value={note.projectId}
            onChange={(e) => updateNoteMetadata(note.id, { projectId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
          >
            <option value="">Tanpa Proyek</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-1 text-xs font-mono tabular-nums text-[var(--color-muted-fg)] space-y-1">
          <div>ID Permanen: {note.id}</div>
          <div>
            Dibuat: {formatEditorialDate(note.createdAt)}
          </div>
        </div>
      </div>

      {/* 5. Tags Management */}
      <div className="pt-3 border-t border-[var(--color-border)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
            <TagIcon className="w-3.5 h-3.5" />
            <span>Tags Lintas Notebook</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => {
            const active = note.tagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => {
                  const next = active
                    ? note.tagIds.filter((id) => id !== tag.id)
                    : [...note.tagIds, tag.id];
                  updateNoteMetadata(note.id, { tagIds: next });
                }}
                className={`px-2 py-1 text-xs rounded border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                }`}
              >
                #{tag.name}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddTagToNote} className="flex items-center gap-1.5">
          <label htmlFor="inspector-new-tag" className="sr-only">
            Tambah Tag Baru
          </label>
          <input
            id="inspector-new-tag"
            type="text"
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="Tag baru..."
            className="flex-1 px-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
          />
          <button
            type="submit"
            aria-label="Tambahkan Tag"
            className="px-2.5 py-1 text-xs font-medium rounded bg-[var(--color-secondary)] text-[var(--color-fg)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
