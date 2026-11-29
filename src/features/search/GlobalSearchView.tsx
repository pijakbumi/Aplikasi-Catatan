import React, { useMemo } from 'react';
import { ArrowUpRight, Filter, RotateCcw, Search } from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { formatEditorialDate } from '../../utils/hybridCodec';
import { DEFAULT_SEARCH_FILTERS, searchAndFilterNotes } from '../../utils/searchEngine';

export function GlobalSearchView() {
  const {
    notes,
    notebooks,
    folders,
    tags,
    noteLinks,
    attachments,
    searchFilters,
    setSearchFilters,
    recentSearches,
    addRecentSearch,
    setActiveNoteId,
    setActiveSection,
  } = useWorkspace();

  const results = useMemo(
    () =>
      searchAndFilterNotes({
        notes,
        notebooks,
        tags,
        noteLinks,
        attachments,
        filters: searchFilters,
      }),
    [attachments, noteLinks, notebooks, notes, searchFilters, tags]
  );

  const availableFolders = folders.filter(
    (f) => !searchFilters.notebookId || f.notebookId === searchFilters.notebookId
  );

  const toggleTagFilter = (tagId: string) => {
    setSearchFilters((prev) => {
      const exists = prev.tagIds.includes(tagId);
      return {
        ...prev,
        tagIds: exists ? prev.tagIds.filter((id) => id !== tagId) : [...prev.tagIds, tagId],
      };
    });
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="border-b border-[var(--color-border)] pb-4">
          <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
            Pencarian Global & Filter Lanjutan
          </h1>
          <p className="text-sm text-[var(--color-muted-fg)]">
            Temukan kembali catatan berdasarkan judul, isi teks, nama notebook, tag, rentang
            tanggal, maupun jenis konten.
          </p>
        </div>

        {/* Search Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addRecentSearch(searchFilters.query);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted-fg)]"
              aria-hidden="true"
            />
            <label htmlFor="global-search-query-input" className="sr-only">
              Kata kunci pencarian global
            </label>
            <input
              id="global-search-query-input"
              type="text"
              value={searchFilters.query}
              onChange={(e) =>
                setSearchFilters((prev) => ({ ...prev, query: e.target.value }))
              }
              placeholder="Ketik kata kunci judul, konsep, notebook, atau tag..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer whitespace-nowrap"
          >
            Simpan Pencarian
          </button>

          <button
            type="button"
            onClick={() => setSearchFilters(DEFAULT_SEARCH_FILTERS)}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </form>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--color-muted-fg)]">Pencarian terakhir:</span>
            {recentSearches.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setSearchFilters((prev) => ({ ...prev, query: q }))}
                className="text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                &ldquo;{q}&rdquo;
              </button>
            ))}
          </div>
        )}

        {/* Advanced Filters Grid (Flat Hairline Section) */}
        <div className="py-4 border-y border-[var(--color-border)] space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter Lanjutan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label
                htmlFor="filter-notebook"
                className="block text-xs text-[var(--color-muted-fg)] mb-1"
              >
                Notebook
              </label>
              <select
                id="filter-notebook"
                value={searchFilters.notebookId}
                onChange={(e) =>
                  setSearchFilters((prev) => ({
                    ...prev,
                    notebookId: e.target.value,
                    folderId: '',
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="">Semua Notebook</option>
                {notebooks.map((nb) => (
                  <option key={nb.id} value={nb.id}>
                    {nb.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-folder"
                className="block text-xs text-[var(--color-muted-fg)] mb-1"
              >
                Folder
              </label>
              <select
                id="filter-folder"
                value={searchFilters.folderId}
                onChange={(e) =>
                  setSearchFilters((prev) => ({ ...prev, folderId: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="">Semua Folder</option>
                {availableFolders.map((fld) => (
                  <option key={fld.id} value={fld.id}>
                    {fld.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-content-type"
                className="block text-xs text-[var(--color-muted-fg)] mb-1"
              >
                Jenis Konten
              </label>
              <select
                id="filter-content-type"
                value={searchFilters.contentType}
                onChange={(e) =>
                  setSearchFilters((prev) => ({
                    ...prev,
                    contentType: e.target.value as typeof prev.contentType,
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="all">Semua Jenis Konten</option>
                <option value="has-tasks">Memiliki Checklist / Tasks</option>
                <option value="has-links">Memiliki Relasi Wikilink</option>
                <option value="has-attachments">Memiliki Lampiran</option>
                <option value="daily-note">Hanya Daily Notes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-date-from"
                className="block text-xs text-[var(--color-muted-fg)] mb-1"
              >
                Dari Tanggal
              </label>
              <input
                id="filter-date-from"
                type="date"
                value={searchFilters.dateFrom}
                onChange={(e) =>
                  setSearchFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>

            <div>
              <label
                htmlFor="filter-date-to"
                className="block text-xs text-[var(--color-muted-fg)] mb-1"
              >
                Sampai Tanggal
              </label>
              <input
                id="filter-date-to"
                type="date"
                value={searchFilters.dateTo}
                onChange={(e) =>
                  setSearchFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--color-muted-fg)] mr-1">Filter Tag:</span>
              {tags.map((tag) => {
                const active = searchFilters.tagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTagFilter(tag.id)}
                    className={`px-2 py-0.5 text-xs rounded border cursor-pointer ${
                      active
                        ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-muted-fg)]'
                    }`}
                  >
                    #{tag.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={searchFilters.onlyPinned}
                  onChange={(e) =>
                    setSearchFilters((prev) => ({ ...prev, onlyPinned: e.target.checked }))
                  }
                  className="accent-[var(--color-primary)]"
                />
                <span>Hanya yang Disematkan (Pinned)</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={searchFilters.includeArchived}
                  onChange={(e) =>
                    setSearchFilters((prev) => ({
                      ...prev,
                      includeArchived: e.target.checked,
                    }))
                  }
                  className="accent-[var(--color-primary)]"
                />
                <span>Sertakan Arsip</span>
              </label>
            </div>
          </div>
        </div>

        {/* Search Results List (Flat Hairline Rows) */}
        <div className="space-y-3">
          <div className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
            Menampilkan {results.length} catatan yang cocok
          </div>

          {results.length === 0 ? (
            <div className="py-8 text-center border-b border-[var(--color-border)] text-sm text-[var(--color-muted-fg)]">
              Tidak ditemukan catatan yang sesuai dengan kriteria pencarian dan filter di atas.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {results.map(({ note, notebookName, tagNames, matchSnippet }) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => {
                    addRecentSearch(searchFilters.query);
                    setActiveNoteId(note.id);
                    setActiveSection('all-notes');
                  }}
                  className="w-full text-left py-4 px-2 hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold font-editorial text-[var(--color-fg)] truncate">
                      {note.title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  </div>

                  <p className="mt-1 text-xs text-[var(--color-muted-fg)] truncate">
                    {matchSnippet}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                    <span>{notebookName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{note.wordCount} kata</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Diperbarui {formatEditorialDate(note.updatedAt)}
                    </span>
                    {tagNames.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{tagNames.map((t) => `#${t}`).join(' ')}</span>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
