import React, { useState } from 'react';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import {
  CommandPaletteModal,
  ConflictRecoveryModal,
  QuickCaptureModal,
} from '../common/Modals';
import { Sidebar } from '../navigation/Sidebar';
import { GraphView } from '../../features/graph/GraphView';
import { DigitalLibraryView } from '../../features/library/DigitalLibraryView';
import { OrganizationView } from '../../features/notebooks/OrganizationView';
import { NotesWorkspaceView } from '../../features/notes/NotesWorkspaceView';
import { GlobalSearchView } from '../../features/search/GlobalSearchView';
import { SettingsView } from '../../features/settings/SettingsView';
import {
  HomeWorkspaceView,
  ProjectsView,
  RemindersCalendarView,
  TasksView,
  TemplatesView,
} from '../../features/tasks/ProductivityView';

export function WorkspaceShell() {
  const {
    activeSection,
    setActiveSection,
    setQuickCaptureOpen,
    setCommandPaletteOpen,
    inspectorOpen,
    setInspectorOpen,
    saveStatus,
    retrySave,
    toastMessage,
    notes,
  } = useWorkspace();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isEditorContextVisible = (() => {
    if (
      ![
        'all-notes',
        'quick-capture',
        'recent',
        'favorites',
        'archive',
        'trash',
        'daily-notes',
      ].includes(activeSection)
    ) {
      return false;
    }
    if (activeSection === 'archive') {
      return notes.some((n) => !n.isDeleted && n.isArchived);
    }
    if (activeSection === 'trash') {
      return notes.some((n) => n.isDeleted);
    }
    return true;
  })();

  const saveStatusText = () => {
    switch (saveStatus) {
      case 'saving':
        return 'Menyimpan...';
      case 'saved':
        return 'Tersimpan';
      case 'offline':
        return 'Luring';
      case 'error':
        return 'Gagal menyimpan';
      default:
        return 'Tersimpan';
    }
  };

  const saveDotColor = () => {
    switch (saveStatus) {
      case 'saving':
      case 'offline':
        return 'bg-[var(--color-warning)]';
      case 'error':
        return 'bg-[var(--color-destructive)]';
      default:
        return 'bg-[var(--color-success)]';
    }
  };

  const renderMainWorkspace = () => {
    switch (activeSection) {
      case 'home':
        return <HomeWorkspaceView />;
      case 'all-notes':
      case 'quick-capture':
        return <NotesWorkspaceView mode="all" />;
      case 'recent':
        return <NotesWorkspaceView mode="recent" />;
      case 'favorites':
        return <NotesWorkspaceView mode="favorites" />;
      case 'archive':
        return <NotesWorkspaceView mode="archive" />;
      case 'trash':
        return <NotesWorkspaceView mode="trash" />;
      case 'daily-notes':
        return <NotesWorkspaceView mode="daily" />;
      case 'graph':
        return <GraphView />;
      case 'notebooks':
        return <OrganizationView initialTab="notebooks" />;
      case 'tags':
        return <OrganizationView initialTab="tags" />;
      case 'search':
        return <GlobalSearchView />;
      case 'attachments':
        return <DigitalLibraryView />;
      case 'tasks':
        return <TasksView />;
      case 'projects':
        return <ProjectsView />;
      case 'reminders':
        return <RemindersCalendarView />;
      case 'templates':
        return <TemplatesView />;
      case 'settings-account':
        return <SettingsView activeTab="account" />;
      case 'settings-appearance':
        return <SettingsView activeTab="appearance" />;
      case 'settings-editor':
        return <SettingsView activeTab="editor" />;
      case 'settings-backup':
        return <SettingsView activeTab="backup" />;
      default:
        return <NotesWorkspaceView mode="all" />;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--color-bg)] text-[var(--color-fg)]">
      {/* Single 52px Minimal Editorial Hairline Topbar */}
      <header className="h-[52px] px-3 sm:px-4 border-b border-[var(--color-border)] bg-[var(--color-bg)] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        {/* Left: Sidebar Toggle, Wordmark, and Global Search (Ctrl+K) */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 max-w-xl">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Buka Menu Navigasi Mobile"
            className="md:hidden p-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Tampilkan Sidebar' : 'Ciutkan Sidebar'}
            aria-label={sidebarCollapsed ? 'Bentangkan Sidebar Kiri' : 'Ciutkan Sidebar Kiri'}
            className="hidden md:flex items-center justify-center p-1.5 rounded text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <a
            href="#workspace"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('home');
            }}
            className="text-base font-bold font-editorial tracking-tight text-[var(--color-fg)] whitespace-nowrap shrink-0"
          >
            SIMPUL
          </a>

          {/* Global Search Input Trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Pencarian Global dan Command Palette (Ctrl+K)"
            className="flex-1 min-w-0 max-w-sm h-8 px-2.5 sm:px-3 rounded border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-elevated)] text-xs text-[var(--color-muted-fg)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-[var(--color-muted-fg)]" aria-hidden="true" />
              <span className="hidden sm:inline truncate">Cari catatan atau perintah...</span>
            </span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-muted-fg)] shrink-0">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Right: Autosave Status Indicator (Editor only), Single Quick Capture Button, and Inspector Toggle (Editor only) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {isEditorContextVisible && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-1.5 px-1.5 sm:px-2 py-1 text-xs text-[var(--color-muted-fg)] whitespace-nowrap"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${saveDotColor()}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{saveStatusText()}</span>
              {saveStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => void retrySave()}
                  className="ml-1 px-2 py-0.5 text-[11px] font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}

          {/* Single Quick Capture button (Secondary Thin White Outline) */}
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            className="h-8 px-2.5 sm:px-3 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
            <span>Quick Capture</span>
          </button>

          {/* Toggle Inspector button (only on Editor/Notes pages) */}
          {isEditorContextVisible && (
            <button
              type="button"
              onClick={() => setInspectorOpen(!inspectorOpen)}
              title={inspectorOpen ? 'Sembunyikan Inspector Kanan' : 'Tampilkan Inspector Kanan'}
              aria-label="Toggle Panel Inspector Kanan"
              aria-pressed={inspectorOpen}
              className={`h-8 px-2.5 text-xs font-medium rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                inspectorOpen
                  ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
              }`}
            >
              {inspectorOpen ? (
                <PanelRightClose className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden md:inline">Inspector</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Three-Panel Body: Left Sidebar + Center Workspace/Editor + Right Contextual Inspector */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />

        <main id="workspace" className="flex-1 flex overflow-hidden">
          {renderMainWorkspace()}
        </main>
      </div>

      {/* Global Modals */}
      <CommandPaletteModal />
      <QuickCaptureModal />
      <ConflictRecoveryModal />

      {/* Accessible Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded border border-[var(--color-border)] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs font-medium"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
