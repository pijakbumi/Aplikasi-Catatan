import React, { useState } from 'react';
import {
  BookOpen,
  Folder as FolderIcon,
  FolderPlus,
  Plus,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { buildHierarchicalFolderList } from '../../utils/hybridCodec';

export function OrganizationView({ initialTab = 'notebooks' }: { initialTab?: 'notebooks' | 'tags' }) {
  const {
    notebooks,
    folders,
    tags,
    notes,
    createNotebook,
    deleteNotebook,
    createFolder,
    deleteFolder,
    createTag,
    deleteTag,
    setSelectedNotebookFilter,
    setSelectedFolderFilter,
    setSelectedTagFilter,
    setActiveSection,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'notebooks' | 'tags'>(initialTab);
  const [nbName, setNbName] = useState('');
  const [nbDesc, setNbDesc] = useState('');
  const [folderName, setFolderName] = useState('');
  const [folderNotebookId, setFolderNotebookId] = useState(notebooks[0]?.id || '');
  const [parentFolderId, setParentFolderId] = useState('');
  const [tagName, setTagName] = useState('');

  const activeNotes = notes.filter((n) => !n.isDeleted);
  const candidateParentFolders = buildHierarchicalFolderList(folders, folderNotebookId);

  const handleCreateNb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nbName.trim()) return;
    createNotebook(nbName, nbDesc || 'Koleksi catatan tematik.');
    setNbName('');
    setNbDesc('');
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim() || !folderNotebookId) return;
    createFolder(folderName, folderNotebookId, parentFolderId);
    setFolderName('');
    setParentFolderId('');
  };

  const handleCreateTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    createTag(tagName);
    setTagName('');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
              Organisasi Pengetahuan: Notebook, Folder & Tags
            </h1>
            <p className="text-sm text-[var(--color-muted-fg)]">
              Atur koleksi utama catatan melalui Notebook, struktur hierarkis Folder opsional, dan
              kategorisasi lintas topik dengan Tags.
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('notebooks')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'notebooks'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Notebook & Folder ({notebooks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tags')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'tags'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Tags Lintas Notebook ({tags.length})
            </button>
          </div>
        </div>

        {activeTab === 'notebooks' ? (
          <div className="space-y-6">
            {/* Creation Forms (Flat Hairline Split) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-6 border-b border-[var(--color-border)]">
              <form
                onSubmit={handleCreateNb}
                className="space-y-3"
              >
                <div className="text-sm font-semibold text-[var(--color-fg)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>Buat Notebook Baru</span>
                </div>
                <div>
                  <label htmlFor="new-nb-name" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                    Nama Notebook
                  </label>
                  <input
                    id="new-nb-name"
                    type="text"
                    value={nbName}
                    onChange={(e) => setNbName(e.target.value)}
                    placeholder="Misal: Kajian Ekonomi Publik..."
                    className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                  />
                </div>
                <div>
                  <label htmlFor="new-nb-desc" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                    Deskripsi Singkat
                  </label>
                  <input
                    id="new-nb-desc"
                    type="text"
                    value={nbDesc}
                    onChange={(e) => setNbDesc(e.target.value)}
                    placeholder="Tujuan dan ruang lingkup koleksi catatan..."
                    className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Notebook</span>
                </button>
              </form>

              <form
                onSubmit={handleCreateFolder}
                className="space-y-3 md:pl-8 md:border-l border-[var(--color-border)]"
              >
                <div className="text-sm font-semibold text-[var(--color-fg)] flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>Buat Folder Hierarkis</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="new-fld-nb" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                      Di Dalam Notebook
                    </label>
                    <select
                      id="new-fld-nb"
                      value={folderNotebookId}
                      onChange={(e) => {
                        setFolderNotebookId(e.target.value);
                        setParentFolderId('');
                      }}
                      className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                    >
                      {notebooks.map((nb) => (
                        <option key={nb.id} value={nb.id}>
                          {nb.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="new-fld-parent" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                      Folder Induk (Opsional)
                    </label>
                    <select
                      id="new-fld-parent"
                      value={parentFolderId}
                      onChange={(e) => setParentFolderId(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                    >
                      <option value="">Tanpa Folder Induk (Root)</option>
                      {candidateParentFolders.map((item) => (
                        <option key={item.folder.id} value={item.folder.id}>
                          {item.indentedLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="new-fld-name" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                    Nama Folder
                  </label>
                  <input
                    id="new-fld-name"
                    type="text"
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    placeholder="Misal: Bab 1 — Landasan Teori..."
                    className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Folder</span>
                </button>
              </form>
            </div>

            {/* Notebooks & Folders Flat Hairline List */}
            <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
              {notebooks.map((nb) => {
                const nbNotes = activeNotes.filter((n) => n.notebookId === nb.id);
                const nbHierarchicalFolders = buildHierarchicalFolderList(folders, nb.id);
                return (
                  <div
                    key={nb.id}
                    className="py-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNotebookFilter(nb.id);
                            setSelectedFolderFilter('');
                            setActiveSection('all-notes');
                          }}
                          className="text-left text-base font-bold font-editorial text-[var(--color-fg)] hover:text-[var(--color-primary)] cursor-pointer"
                        >
                          {nb.name}
                        </button>
                        <p className="text-xs text-[var(--color-muted-fg)] mt-0.5">{nb.description}</p>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[var(--color-muted-fg)] shrink-0">
                        <span>{nbNotes.length} catatan</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNotebookFilter(nb.id);
                            setSelectedFolderFilter('');
                            setActiveSection('all-notes');
                          }}
                          className="font-sans font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                        >
                          Buka Koleksi →
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNotebook(nb.id)}
                          title="Hapus Notebook"
                          aria-label={`Hapus Notebook ${nb.name}`}
                          className="p-1 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {nbHierarchicalFolders.length > 0 && (
                      <div className="pl-4 border-l-2 border-[var(--color-border)] space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-muted-fg)]">
                          Folder Hierarkis ({nbHierarchicalFolders.length}):
                        </div>
                        <div className="divide-y divide-[var(--color-border)]">
                          {nbHierarchicalFolders.map((item) => {
                            const fld = item.folder;
                            const fldNotesCount = activeNotes.filter(
                              (n) => n.folderId === fld.id
                            ).length;
                            return (
                              <div
                                key={fld.id}
                                style={{ paddingLeft: `${item.depth * 18}px` }}
                                className="flex items-center justify-between py-1.5 text-xs"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedNotebookFilter(nb.id);
                                    setSelectedFolderFilter(fld.id);
                                    setActiveSection('all-notes');
                                  }}
                                  className="flex items-center gap-1.5 text-[var(--color-fg)] hover:text-[var(--color-primary)] cursor-pointer truncate min-w-0"
                                >
                                  {item.depth > 0 && (
                                    <span className="text-[var(--color-muted-fg)] font-mono shrink-0">
                                      ↳
                                    </span>
                                  )}
                                  <FolderIcon className="w-3 h-3 shrink-0 text-[var(--color-primary)]" />
                                  <span className="truncate font-medium">{fld.name}</span>
                                  {item.parentName && (
                                    <span className="text-[11px] text-[var(--color-muted-fg)] truncate">
                                      (di dalam {item.parentName})
                                    </span>
                                  )}
                                </button>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-[11px] font-mono tabular-nums text-[var(--color-muted-fg)]">
                                    {fldNotesCount} catatan
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => deleteFolder(fld.id)}
                                    aria-label={`Hapus Folder ${fld.name}`}
                                    className="text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateTag}
              className="pb-6 border-b border-[var(--color-border)] flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
            >
              <div className="flex-1">
                <label htmlFor="new-tag-name-input" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                  Nama Tag Lintas Notebook
                </label>
                <input
                  id="new-tag-name-input"
                  type="text"
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder="Misal: epistemologi, sintesis-2026..."
                  className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                />
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
              >
                <TagIcon className="w-3.5 h-3.5" />
                <span>Buat Tag</span>
              </button>
            </form>

            <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
              {tags.map((t) => {
                const count = activeNotes.filter((n) => n.tagIds.includes(t.id)).length;
                return (
                  <div
                    key={t.id}
                    className="py-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTagFilter(t.id);
                          setSelectedNotebookFilter('');
                          setSelectedFolderFilter('');
                          setActiveSection('all-notes');
                        }}
                        className="text-base font-bold font-editorial text-[var(--color-fg)] hover:text-[var(--color-primary)] cursor-pointer"
                      >
                        #{t.name}
                      </button>
                      <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                        {count} catatan
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteTag(t.id)}
                      aria-label={`Hapus Tag ${t.name}`}
                      className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
