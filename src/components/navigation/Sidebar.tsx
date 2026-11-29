import React, { useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  FileText,
  Folder as FolderIcon,
  FolderKanban,
  GitBranch,
  Home,
  LayoutTemplate,
  Paperclip,
  Plus,
  Search,
  Sliders,
  Star,
  SunMoon,
  Tag as TagIcon,
  Trash2,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { NavigationSection } from '../../types/simpul';
import { buildHierarchicalFolderList } from '../../utils/hybridCodec';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const {
    activeSection,
    setActiveSection,
    notes,
    notebooks,
    folders,
    tags,
    tasks,
    selectedNotebookFilter,
    setSelectedNotebookFilter,
    selectedFolderFilter,
    setSelectedFolderFilter,
    selectedTagFilter,
    setSelectedTagFilter,
    setQuickCaptureOpen,
    createNote,
    openOrCreateTodayDailyNote,
  } = useWorkspace();

  const [notebooksExpanded, setNotebooksExpanded] = useState(false);
  const [tagsExpanded, setTagsExpanded] = useState(false);

  const activeNotesCount = notes.filter((n) => !n.isDeleted && !n.isArchived).length;
  const favoritesCount = notes.filter((n) => !n.isDeleted && n.isFavorite).length;
  const archiveCount = notes.filter((n) => !n.isDeleted && n.isArchived).length;
  const trashCount = notes.filter((n) => n.isDeleted).length;
  const openTasksCount = tasks.filter((t) => t.status !== 'done').length;

  const handleNav = (section: NavigationSection) => {
    setActiveSection(section);
    setSelectedNotebookFilter('');
    setSelectedFolderFilter('');
    setSelectedTagFilter('');
    onCloseMobile();
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-1 text-[13px] border-l-2 transition-colors cursor-pointer whitespace-nowrap ${
      isActive
        ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-medium'
        : 'border-transparent text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] hover:bg-[var(--color-secondary)]/50'
    }`;

  const groupHeaderClass =
    'px-3 mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]';

  const sidebarContent = (
    <aside
      aria-label="Navigasi Ruang Kerja SIMPUL"
      className={`h-full flex flex-col bg-[var(--color-surface)] border-r border-[var(--color-border)] select-none ${
        collapsed ? 'w-14' : 'w-56'
      } transition-all duration-150 shrink-0`}
    >
      {/* Top Action Strip: Single Primary CTA (+ Catatan Baru) */}
      <div className="p-2.5 border-b border-[var(--color-border)] flex items-center justify-between gap-2 shrink-0">
        {!collapsed ? (
          <button
            type="button"
            onClick={() => {
              createNote();
              setActiveSection('all-notes');
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Catatan Baru</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              createNote();
              setActiveSection('all-notes');
            }}
            title="Catatan Baru"
            aria-label="Buat Catatan Baru"
            className="w-8 h-8 mx-auto flex items-center justify-center rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup Menu Navigasi"
            className="md:hidden p-1.5 rounded text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-2.5 space-y-3">
        {/* 1. MAIN */}
        <div>
          {!collapsed && <div className={groupHeaderClass}>Utama</div>}
          <nav aria-label="Menu Utama" className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={navItemClass(activeSection === 'home')}
              title="Beranda"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Beranda</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('recent')}
              className={navItemClass(activeSection === 'recent')}
              title="Terbaru"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Terbaru</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('favorites')}
              className={navItemClass(activeSection === 'favorites')}
              title="Favorit"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Star className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Favorit</span>}
              </span>
              {!collapsed && favoritesCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {favoritesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('search')}
              className={navItemClass(activeSection === 'search')}
              title="Pencarian Global"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Pencarian</span>}
              </span>
              {!collapsed && (
                <span className="text-[11px] font-mono text-[var(--color-muted-fg)]">Ctrl+K</span>
              )}
            </button>
          </nav>
        </div>

        {/* 2. KNOWLEDGE */}
        <div>
          {!collapsed && <div className={groupHeaderClass}>Pengetahuan</div>}
          <nav aria-label="Menu Pengetahuan" className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('all-notes')}
              className={navItemClass(
                activeSection === 'all-notes' &&
                  !selectedNotebookFilter &&
                  !selectedTagFilter
              )}
              title="Semua Catatan"
            >
              <span className="flex items-center gap-2.5 truncate">
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Semua Catatan</span>}
              </span>
              {!collapsed && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {activeNotesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('graph')}
              className={navItemClass(activeSection === 'graph')}
              title="Graph View"
            >
              <span className="flex items-center gap-2.5 truncate">
                <GitBranch className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Graph View</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('notebooks')}
              className={navItemClass(activeSection === 'notebooks')}
              title="Kelola Notebook & Folder"
            >
              <span className="flex items-center gap-2.5 truncate">
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Notebook & Folder</span>}
              </span>
              {!collapsed && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {notebooks.length}
                </span>
              )}
            </button>

            {/* Expandable Notebooks tree in sidebar (collapsed by default) */}
            {!collapsed && (
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setNotebooksExpanded((p) => !p)}
                  className="flex items-center gap-1.5 pl-5 pr-3 py-0.5 text-[11px] text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] cursor-pointer"
                >
                  {notebooksExpanded ? (
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>Daftar Notebook</span>
                </button>
                {notebooksExpanded &&
                  notebooks.map((nb) => {
                    const nbFolders = buildHierarchicalFolderList(folders, nb.id);
                    const isNbSelected =
                      activeSection === 'all-notes' &&
                      selectedNotebookFilter === nb.id &&
                      !selectedFolderFilter;
                    return (
                      <div key={nb.id} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNotebookFilter(nb.id);
                            setSelectedFolderFilter('');
                            setSelectedTagFilter('');
                            setActiveSection('all-notes');
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center justify-between pl-6 pr-3 py-1 text-xs border-l-2 transition-colors cursor-pointer ${
                            isNbSelected
                              ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-medium'
                              : 'border-transparent text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                          }`}
                        >
                          <span className="truncate">{nb.name}</span>
                        </button>
                        {nbFolders.map((item) => {
                          const fld = item.folder;
                          const isFldSelected =
                            activeSection === 'all-notes' && selectedFolderFilter === fld.id;
                          return (
                            <button
                              key={fld.id}
                              type="button"
                              onClick={() => {
                                setSelectedNotebookFilter(nb.id);
                                setSelectedFolderFilter(fld.id);
                                setSelectedTagFilter('');
                                setActiveSection('all-notes');
                                onCloseMobile();
                              }}
                              style={{ paddingLeft: `${36 + item.depth * 12}px` }}
                              className={`w-full flex items-center gap-1.5 pr-3 py-1 text-xs border-l-2 transition-colors cursor-pointer ${
                                isFldSelected
                                  ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-medium'
                                  : 'border-transparent text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                              }`}
                            >
                              <FolderIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{fld.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleNav('tags')}
              className={navItemClass(activeSection === 'tags')}
              title="Tags"
            >
              <span className="flex items-center gap-2.5 truncate">
                <TagIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Tags</span>}
              </span>
              {!collapsed && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {tags.length}
                </span>
              )}
            </button>

            {/* Expandable #tag list in sidebar (collapsed by default) */}
            {!collapsed && (
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setTagsExpanded((p) => !p)}
                  className="flex items-center gap-1.5 pl-5 pr-3 py-0.5 text-[11px] text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] cursor-pointer"
                >
                  {tagsExpanded ? (
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>Daftar #tag</span>
                </button>
                {tagsExpanded && (
                  <div className="pl-6 pr-3 pt-0.5 flex flex-wrap gap-x-2 gap-y-1">
                    {tags.map((t) => {
                      const isSelected = activeSection === 'all-notes' && selectedTagFilter === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSelectedTagFilter(t.id);
                            setSelectedNotebookFilter('');
                            setSelectedFolderFilter('');
                            setActiveSection('all-notes');
                            onCloseMobile();
                          }}
                          className={`text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'text-[var(--color-primary)] font-semibold underline'
                              : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                          }`}
                        >
                          #{t.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>

        {/* 3. PRODUCTIVITY */}
        <div>
          {!collapsed && <div className={groupHeaderClass}>Produktivitas</div>}
          <nav aria-label="Menu Produktivitas" className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                openOrCreateTodayDailyNote();
                handleNav('daily-notes');
              }}
              className={navItemClass(activeSection === 'daily-notes')}
              title="Daily Notes"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Daily Notes</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('tasks')}
              className={navItemClass(activeSection === 'tasks')}
              title="Tugas & Checklist"
            >
              <span className="flex items-center gap-2.5 truncate">
                <CheckSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Tasks</span>}
              </span>
              {!collapsed && openTasksCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {openTasksCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('projects')}
              className={navItemClass(activeSection === 'projects')}
              title="Proyek Pribadi"
            >
              <span className="flex items-center gap-2.5 truncate">
                <FolderKanban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Projects</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('reminders')}
              className={navItemClass(activeSection === 'reminders')}
              title="Kalender & Pengingat"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Kalender & Pengingat</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('templates')}
              className={navItemClass(activeSection === 'templates')}
              title="Templates Catatan"
            >
              <span className="flex items-center gap-2.5 truncate">
                <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Templates</span>}
              </span>
            </button>
          </nav>
        </div>

        {/* 4. LIBRARY */}
        <div>
          {!collapsed && <div className={groupHeaderClass}>Pustaka</div>}
          <nav aria-label="Menu Pustaka" className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('attachments')}
              className={navItemClass(activeSection === 'attachments')}
              title="Digital Library & Lampiran"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Paperclip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Digital Library</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('archive')}
              className={navItemClass(activeSection === 'archive')}
              title="Arsip"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Arsip</span>}
              </span>
              {!collapsed && archiveCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {archiveCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('trash')}
              className={navItemClass(activeSection === 'trash')}
              title="Sampah"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Sampah</span>}
              </span>
              {!collapsed && trashCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                  {trashCount}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* 5. SETTINGS */}
        <div>
          {!collapsed && <div className={groupHeaderClass}>Pengaturan</div>}
          <nav aria-label="Menu Pengaturan" className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('settings-account')}
              className={navItemClass(activeSection === 'settings-account')}
              title="Akun & Sinkronisasi Cloud"
            >
              <span className="flex items-center gap-2.5 truncate">
                <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Akun & Cloud</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('settings-appearance')}
              className={navItemClass(activeSection === 'settings-appearance')}
              title="Tampilan & Tema"
            >
              <span className="flex items-center gap-2.5 truncate">
                <SunMoon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Tampilan</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('settings-editor')}
              className={navItemClass(activeSection === 'settings-editor')}
              title="Preferensi Editor"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Sliders className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Editor & Autosave</span>}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('settings-backup')}
              className={navItemClass(activeSection === 'settings-backup')}
              title="Cadangan & Ekspor Data"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Data & Backup</span>}
              </span>
            </button>
          </nav>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop / Tablet Persistent Sidebar */}
      <div className="hidden md:block h-full">{sidebarContent}</div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
