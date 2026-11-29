import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  FilePlus,
  GitBranch,
  Search,
  SunMoon,
  X,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { getNoteSnippet } from '../../utils/hybridCodec';

/**
 * 1. Command Palette Modal (Ctrl/Cmd + K) — PRD §10
 */
export function CommandPaletteModal() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    notes,
    setActiveNoteId,
    setActiveSection,
    createNote,
    openOrCreateTodayDailyNote,
    userProfile,
    updatePreferences,
    setQuickCaptureOpen,
  } = useWorkspace();

  const [query, setQuery] = useState('');

  const matchingNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter(
        (n) =>
          !n.isDeleted &&
          (!q || n.title.toLowerCase().includes(q) || n.plainText.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [notes, query]);

  if (!commandPaletteOpen) return null;

  const close = () => {
    setCommandPaletteOpen(false);
    setQuery('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette SIMPUL"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50 p-4"
    >
      <div className="max-w-xl w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[var(--color-muted-fg)]" aria-hidden="true" />
          <label htmlFor="command-palette-input" className="sr-only">
            Cari catatan atau jalankan perintah
          </label>
          <input
            id="command-palette-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik judul catatan atau pilih tindakan cepat..."
            className="flex-1 text-sm bg-transparent text-[var(--color-fg)] focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={close}
            aria-label="Tutup Command Palette"
            className="p-1 rounded hover:bg-[var(--color-secondary)] text-[var(--color-muted-fg)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {/* Quick Commands */}
          <div>
            <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--color-muted-fg)]">
              Perintah Cepat
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  createNote(query.trim() ? { title: query.trim() } : undefined);
                  setActiveSection('all-notes');
                  close();
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs rounded hover:bg-[var(--color-secondary)] text-[var(--color-fg)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FilePlus className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>
                    Buat Catatan Baru{query.trim() ? `: "${query.trim()}"` : ''}
                  </span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-muted-fg)]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  close();
                  setQuickCaptureOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs rounded hover:bg-[var(--color-secondary)] text-[var(--color-fg)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  <span>Buka Quick Capture</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--color-muted-fg)]">
                  Ctrl+Shift+N
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  openOrCreateTodayDailyNote();
                  setActiveSection('daily-notes');
                  close();
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs rounded hover:bg-[var(--color-secondary)] text-[var(--color-fg)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>Buka Jurnal Harian Hari Ini (Daily Note)</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-muted-fg)]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSection('graph');
                  close();
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs rounded hover:bg-[var(--color-secondary)] text-[var(--color-fg)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>Buka Peta Pengetahuan (Graph View)</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-muted-fg)]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  updatePreferences({
                    theme: userProfile.theme === 'light' ? 'dark' : 'light',
                  });
                  close();
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs rounded hover:bg-[var(--color-secondary)] text-[var(--color-fg)] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <SunMoon className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>
                    Ganti Tema ke {userProfile.theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
                  </span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-muted-fg)]" />
              </button>
            </div>
          </div>

          {/* Matching Notes */}
          <div>
            <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--color-muted-fg)]">
              Catatan ({matchingNotes.length})
            </div>
            <div className="space-y-0.5">
              {matchingNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setActiveNoteId(n.id);
                    setActiveSection('all-notes');
                    close();
                  }}
                  className="w-full text-left px-3 py-2 rounded hover:bg-[var(--color-secondary)] cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[var(--color-fg)]">{n.title}</div>
                  <div className="text-[11px] text-[var(--color-muted-fg)] truncate">
                    {getNoteSnippet(n, 90)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. Quick Capture Modal — PRD §1.2 ("Capture without friction") & §4.1
 */
export function QuickCaptureModal() {
  const {
    quickCaptureOpen,
    setQuickCaptureOpen,
    notebooks,
    tags,
    createNote,
    setActiveSection,
    showToast,
  } = useWorkspace();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [notebookId, setNotebookId] = useState(notebooks[0]?.id || '');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  if (!quickCaptureOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle =
      title.trim() || `Tangkapan Cepat — ${new Date().toLocaleTimeString('id-ID')}`;
    const finalMd = body.trim();

    createNote({
      title: finalTitle,
      markdown: finalMd,
      notebookId: notebookId || notebooks[0]?.id || '',
      tagIds: selectedTags,
    });
    setTitle('');
    setBody('');
    setSelectedTags([]);
    setQuickCaptureOpen(false);
    setActiveSection('all-notes');
    showToast(`Quick Capture "${finalTitle}" tersimpan.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Capture Ide & Catatan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <form
        onSubmit={handleSave}
        className="max-w-lg w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 space-y-4 shadow-lg"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-editorial text-[var(--color-fg)] flex items-center gap-2">
            <Zap className="w-4 h-4 text-[var(--color-accent)]" />
            <span>Quick Capture — Tangkap Gagasan Cepat</span>
          </h2>
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(false)}
            aria-label="Tutup Quick Capture"
            className="p-1 rounded hover:bg-[var(--color-secondary)] text-[var(--color-muted-fg)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label
            htmlFor="quick-capture-title"
            className="block text-xs font-medium text-[var(--color-muted-fg)] mb-1"
          >
            Judul Catatan
          </label>
          <input
            id="quick-capture-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Misal: Hipotesis Bab 2 atau Ringkasan Rapat..."
            className="w-full px-3 py-2 text-sm rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg)]"
            autoFocus
          />
        </div>

        <div>
          <label
            htmlFor="quick-capture-body"
            className="block text-xs font-medium text-[var(--color-muted-fg)] mb-1"
          >
            Isi Catatan (Mendukung Markdown & [[Wikilink]])
          </label>
          <textarea
            id="quick-capture-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            placeholder="Tulis gagasan, kutipan, atau daftar checklist (- [ ] item)..."
            className="w-full px-3 py-2 text-sm rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg)] resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="quick-capture-notebook"
              className="block text-xs font-medium text-[var(--color-muted-fg)] mb-1"
            >
              Simpan di Notebook
            </label>
            <select
              id="quick-capture-notebook"
              value={notebookId}
              onChange={(e) => setNotebookId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg)]"
            >
              {notebooks.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--color-muted-fg)] mb-1">
              Tags
            </span>
            <div className="flex flex-wrap gap-1">
              {tags.map((t) => {
                const active = selectedTags.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setSelectedTags((prev) =>
                        active ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                      )
                    }
                    className={`px-2 py-0.5 text-xs rounded border cursor-pointer ${
                      active
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-muted-fg)]'
                    }`}
                  >
                    #{t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(false)}
            className="px-3.5 py-2 text-xs font-medium rounded border border-[var(--color-border)] text-[var(--color-fg)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
          >
            Simpan & Buka Catatan
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * 3. Conflict Detection & Recovery Modal — PRD §9.3
 */
export function ConflictRecoveryModal() {
  const { conflicts, resolveConflict } = useWorkspace();
  const activeConflict = conflicts[0];
  if (!activeConflict) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pemulihan Konflik Edit Lintas Perangkat"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-w-2xl w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-[var(--color-warning)]">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="text-lg font-bold font-editorial text-[var(--color-fg)]">
            Konflik Revisi Terdeteksi pada &ldquo;{activeConflict.noteTitle}&rdquo;
          </h2>
        </div>

        <p className="text-xs text-[var(--color-muted-fg)]">
          Dokumen ini memiliki revisi yang lebih baru di Cloud (#{activeConflict.remoteRevision})
          dibandingkan basis revisi lokal Anda (#{activeConflict.localRevision}). Pilih cara
          pemulihan agar tidak ada perubahan yang hilang secara diam-diam:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
            <div className="text-xs font-semibold mb-1">Versi Lokal Anda</div>
            <pre className="text-xs font-mono max-h-40 overflow-y-auto whitespace-pre-wrap">
              {activeConflict.localMarkdown}
            </pre>
          </div>
          <div className="p-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
            <div className="text-xs font-semibold mb-1">Versi Cloud Terbaru</div>
            <pre className="text-xs font-mono max-h-40 overflow-y-auto whitespace-pre-wrap">
              {activeConflict.remoteMarkdown}
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => resolveConflict(activeConflict.id, 'use-remote')}
            className="px-3.5 py-2 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
          >
            Gunakan Versi Cloud
          </button>
          <button
            type="button"
            onClick={() => resolveConflict(activeConflict.id, 'keep-local')}
            className="px-3.5 py-2 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
          >
            Timpa dengan Versi Lokal
          </button>
          <button
            type="button"
            onClick={() => resolveConflict(activeConflict.id, 'fork-both')}
            className="px-4 py-2 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
          >
            Pertahankan Keduanya (Buat Salinan Konflik)
          </button>
        </div>
      </div>
    </div>
  );
}
