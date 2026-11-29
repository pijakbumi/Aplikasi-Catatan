import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  FilePlus,
  LayoutGrid,
  List as ListIcon,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { HybridEditor } from '../../components/editor/HybridEditor';
import { ContextualInspector } from '../../components/layout/ContextualInspector';
import { getNoteSnippet } from '../../utils/hybridCodec';

interface NotesWorkspaceViewProps {
  mode: 'all' | 'recent' | 'favorites' | 'archive' | 'trash' | 'daily';
}

export function NotesWorkspaceView({ mode }: NotesWorkspaceViewProps) {
  const {
    notes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    notebooks,
    folders,
    tags,
    selectedNotebookFilter,
    setSelectedNotebookFilter,
    selectedFolderFilter,
    setSelectedFolderFilter,
    selectedTagFilter,
    setSelectedTagFilter,
    viewLayout,
    setViewLayout,
    sortBy,
    setSortBy,
    inspectorOpen,
    setInspectorOpen,
    focusMode,
    createNote,
    restoreNoteFromTrash,
    permanentlyDeleteNote,
    openOrCreateTodayDailyNote,
  } = useWorkspace();

  const [quickFilterText, setQuickFilterText] = useState('');
  const [selectedDailyDate, setSelectedDailyDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const notebookMap = useMemo(
    () => new Map(notebooks.map((nb) => [nb.id, nb.name])),
    [notebooks]
  );
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t.name])), [tags]);

  const filteredNotes = useMemo(() => {
    let list = notes.filter((n) => {
      if (mode === 'trash') return n.isDeleted;
      if (n.isDeleted) return false;
      if (mode === 'archive') return n.isArchived;
      if (n.isArchived) return false;
      if (mode === 'favorites') return n.isFavorite;
      if (mode === 'daily') return n.isDailyNote;
      return true;
    });

    if (mode === 'all') {
      if (selectedNotebookFilter) {
        list = list.filter((n) => n.notebookId === selectedNotebookFilter);
      }
      if (selectedFolderFilter) {
        list = list.filter((n) => n.folderId === selectedFolderFilter);
      }
      if (selectedTagFilter) {
        list = list.filter((n) => n.tagIds.includes(selectedTagFilter));
      }
    }

    if (quickFilterText.trim()) {
      const q = quickFilterText.trim().toLowerCase();
      list = list.filter(
        (n) => n.title.toLowerCase().includes(q) || n.plainText.toLowerCase().includes(q)
      );
    }

    return [...list].sort((a, b) => {
      if (mode !== 'recent' && a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'id');
      }
      if (sortBy === 'createdAt') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [
    mode,
    notes,
    quickFilterText,
    selectedFolderFilter,
    selectedNotebookFilter,
    selectedTagFilter,
    sortBy,
  ]);

  const displayedNote = useMemo(() => {
    if (activeNote && filteredNotes.some((n) => n.id === activeNote.id)) {
      return activeNote;
    }
    return filteredNotes[0] || null;
  }, [activeNote, filteredNotes]);

  const sectionTitle = () => {
    switch (mode) {
      case 'recent':
        return 'Catatan Terbaru';
      case 'favorites':
        return 'Catatan Favorit';
      case 'archive':
        return 'Arsip Catatan';
      case 'trash':
        return 'Sampah';
      case 'daily':
        return 'Jurnal Harian (Daily Notes)';
      default: {
        if (selectedFolderFilter) {
          const fld = folders.find((f) => f.id === selectedFolderFilter);
          return `Folder: ${fld?.name || 'Folder'}`;
        }
        if (selectedNotebookFilter) {
          return `Notebook: ${notebookMap.get(selectedNotebookFilter) || 'Notebook'}`;
        }
        if (selectedTagFilter) {
          return `Tag: #${tagMap.get(selectedTagFilter) || 'tag'}`;
        }
        return 'Semua Catatan';
      }
    }
  };

  return (
    <div className="flex-1 flex h-full overflow-hidden">
      {/* Left-Center Notes List / Grid Pane (Hidden when Focus Mode is on) */}
      {!focusMode && (
        <section
          aria-label="Daftar Catatan"
          className={`${
            viewLayout === 'grid' ? 'w-96 xl:w-[420px]' : 'w-72 xl:w-80'
          } h-full flex flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)] shrink-0`}
        >
          {/* List Header & Controls */}
          <div className="p-3 border-b border-[var(--color-border)] space-y-2 bg-[var(--color-bg)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold font-editorial text-[var(--color-fg)] truncate">
                {sectionTitle()}
              </h2>
              <div className="flex items-center gap-1 shrink-0">
                {(selectedNotebookFilter || selectedFolderFilter || selectedTagFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNotebookFilter('');
                      setSelectedFolderFilter('');
                      setSelectedTagFilter('');
                    }}
                    className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setViewLayout(viewLayout === 'list' ? 'grid' : 'list')}
                  title={viewLayout === 'list' ? 'Ubah ke Tampilan Grid' : 'Ubah ke Tampilan List'}
                  aria-label="Ubah Tata Letak Daftar Catatan"
                  className="p-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  {viewLayout === 'list' ? (
                    <LayoutGrid className="w-3.5 h-3.5" />
                  ) : (
                    <ListIcon className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Daily Notes Date Selector */}
            {mode === 'daily' && (
              <div className="flex items-center gap-2">
                <label htmlFor="daily-note-date-picker" className="sr-only">
                  Pilih Tanggal Jurnal Harian
                </label>
                <input
                  id="daily-note-date-picker"
                  type="date"
                  value={selectedDailyDate}
                  onChange={(e) => setSelectedDailyDate(e.target.value)}
                  className="flex-1 px-2.5 py-1 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                />
                <button
                  type="button"
                  onClick={() => openOrCreateTodayDailyNote(selectedDailyDate)}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Buka / Buat</span>
                </button>
              </div>
            )}

            {/* Quick Search & Sort Bar */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search
                  className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-muted-fg)]"
                  aria-hidden="true"
                />
                <label htmlFor="notes-list-filter-input" className="sr-only">
                  Filter daftar catatan
                </label>
                <input
                  id="notes-list-filter-input"
                  type="text"
                  value={quickFilterText}
                  onChange={(e) => setQuickFilterText(e.target.value)}
                  placeholder="Filter judul atau isi..."
                  className="w-full pl-8 pr-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                />
              </div>

              <div className="flex items-center gap-1">
                <ArrowUpDown className="w-3 h-3 text-[var(--color-muted-fg)]" aria-hidden="true" />
                <label htmlFor="notes-sort-select" className="sr-only">
                  Urutkan catatan berdasarkan
                </label>
                <select
                  id="notes-sort-select"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'updatedAt' | 'createdAt' | 'title')
                  }
                  className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                >
                  <option value="updatedAt">Diperbarui</option>
                  <option value="createdAt">Dibuat</option>
                  <option value="title">Judul A-Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notes Items List (Flat Hairline Rows) or Grid */}
          <div className="flex-1 overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <p className="text-sm font-medium text-[var(--color-fg)] mb-1">
                  {mode === 'archive'
                    ? 'Belum ada catatan yang diarsipkan'
                    : mode === 'trash'
                    ? 'Sampah kosong'
                    : 'Belum ada catatan pada tampilan ini'}
                </p>
                <p className="text-xs text-[var(--color-muted-fg)] mb-4">
                  {mode === 'archive'
                    ? 'Catatan yang Anda arsipkan akan tersimpan dengan rapi di halaman ini.'
                    : mode === 'trash'
                    ? 'Catatan yang dihapus sementara akan muncul di sini sebelum dihapus permanen.'
                    : 'Mulai tangkap ide atau dokumentasi baru ke dalam ruang kerja.'}
                </p>
                {mode !== 'trash' && mode !== 'archive' && (
                  <button
                    type="button"
                    onClick={() => createNote()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    <span>Buat Catatan Pertama</span>
                  </button>
                )}
              </div>
            ) : (
              <div
                className={
                  viewLayout === 'grid'
                    ? 'grid grid-cols-2 divide-x divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]'
                    : ''
                }
              >
                {filteredNotes.map((item) => {
                  const isSelected = displayedNote?.id === item.id;
                  const nbName = notebookMap.get(item.notebookId) || 'Umum';
                  const itemTagNames = item.tagIds
                    .map((tid) => tagMap.get(tid))
                    .filter(Boolean);

                  return (
                    <div
                      key={item.id}
                      className={`border-b border-[var(--color-border)] border-l-2 transition-colors ${
                        isSelected
                          ? 'border-l-[var(--color-primary)] bg-[var(--color-secondary)]'
                          : 'border-l-transparent bg-[var(--color-bg)] hover:bg-[var(--color-surface)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveNoteId(item.id)}
                        className="w-full text-left px-3.5 py-2.5 cursor-pointer"
                      >
                        {/* Line 1: 1-line title + pin/favorite indicator */}
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold font-editorial text-[var(--color-fg)] truncate">
                            {item.title}
                          </h3>
                          <div className="flex items-center gap-1 shrink-0">
                            {item.isPinned && (
                              <Pin
                                className="w-3 h-3 text-[var(--color-primary)]"
                                aria-label="Catatan Tersemat"
                              />
                            )}
                            {item.isFavorite && (
                              <Star
                                className="w-3 h-3 text-[var(--color-accent)]"
                                aria-label="Catatan Favorit"
                              />
                            )}
                          </div>
                        </div>

                        {/* Line 2: 1-line truncated snippet */}
                        <p className="mt-0.5 text-xs text-[var(--color-muted-fg)] truncate">
                          {getNoteSnippet(item, 110)}
                        </p>

                        {/* Line 3: 1 thin metadata line */}
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--color-muted-fg)] font-mono tabular-nums truncate">
                          <span className="truncate">{nbName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{item.wordCount} kata</span>
                          {itemTagNames.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {itemTagNames.map((t) => `#${t}`).join(' ')}
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      {/* Trash Recovery Controls */}
                      {mode === 'trash' && (
                        <div className="px-3.5 pb-2 pt-1 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => restoreNoteFromTrash(item.id)}
                            className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Pulihkan</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => permanentlyDeleteNote(item.id)}
                            className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-destructive)] hover:bg-[var(--color-surface)] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus Permanen</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Center Panel: Hybrid Editor */}
      <div className="flex-1 h-full overflow-hidden">
        {displayedNote ? (
          <HybridEditor note={displayedNote} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-[var(--color-bg)]">
            <h3 className="text-xl font-semibold font-editorial text-[var(--color-fg)] mb-2">
              {mode === 'archive'
                ? 'Belum ada catatan yang diarsipkan'
                : mode === 'trash'
                ? 'Sampah kosong'
                : 'Ruang Menulis Siap Digunakan'}
            </h3>
            <p className="text-sm text-[var(--color-muted-fg)] max-w-md mb-5">
              {mode === 'archive'
                ? 'Anda belum mengarsipkan catatan apa pun. Catatan yang diarsipkan tetap aman dan dapat dikembalikan kapan saja.'
                : mode === 'trash'
                ? 'Tidak ada catatan di dalam Sampah. Catatan yang dihapus dari ruang kerja akan ditampung sementara di sini.'
                : 'Pilih catatan di daftar kiri atau buat catatan baru untuk mulai menulis dengan Hybrid Editor (Rich Text, Markdown, dan Preview).'}
            </p>
            {mode !== 'archive' && mode !== 'trash' && (
              <button
                type="button"
                onClick={() => createNote()}
                className="px-4 py-2 text-sm font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
              >
                Buat Catatan Baru
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Panel: Contextual Inspector */}
      {inspectorOpen && !focusMode && <ContextualInspector note={displayedNote} />}
    </div>
  );
}
