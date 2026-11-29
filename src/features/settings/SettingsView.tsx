import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileText,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Sliders,
  SunMoon,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { EditorMode, ThemeMode } from '../../types/simpul';
import {
  createBackupBundle,
  exportNoteToMarkdownFile,
  ImportReport,
} from '../../utils/backupCodec';

interface SettingsViewProps {
  activeTab: 'account' | 'appearance' | 'editor' | 'backup';
}

export function SettingsView({ activeTab }: SettingsViewProps) {
  const {
    firebaseUser,
    userProfile,
    isOnline,
    signInWithGoogle,
    logoutUser,
    updatePreferences,
    focusMode,
    setFocusMode,
    viewLayout,
    setViewLayout,
    notes,
    notebooks,
    folders,
    tags,
    noteLinks,
    attachments,
    tasks,
    projects,
    templates,
    reminders,
    importBackupJSON,
    importMarkdownFile,
    resetAllWorkspaceData,
    setActiveSection,
    showToast,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [importMode, setImportMode] = useState<'merge' | 'overwrite'>('merge');
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [lastImportReport, setLastImportReport] = useState<ImportReport | null>(null);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const mdInputRef = useRef<HTMLInputElement | null>(null);

  const totalAttachmentBytes = attachments.reduce((acc, a) => acc + (a.size || 0), 0);

  const handleExportFullJSON = () => {
    const bundle = createBackupBundle({
      notes,
      notebooks,
      folders,
      tags,
      noteLinks,
      attachments,
      tasks,
      projects,
      templates,
      reminders,
    });
    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simpul-backup-v1.0.0-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON v1.0.0 berhasil diunduh.');
  };

  const handleExportAllMarkdown = () => {
    const idToTitle = new Map(notes.map((n) => [n.id, n.title]));
    const activeNotes = notes.filter((n) => !n.isDeleted);
    const combined = activeNotes
      .map((n) => exportNoteToMarkdownFile(n, idToTitle))
      .join('\n\n================================================================================\n\n');
    const blob = new Blob([combined], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simpul-notes-export-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${activeNotes.length} catatan diekspor ke arsip Markdown.`);
  };

  const handleExportAttachmentsManifest = () => {
    const manifest = {
      exportedAt: new Date().toISOString(),
      totalAttachments: attachments.length,
      totalBytes: totalAttachmentBytes,
      files: attachments,
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simpul-attachments-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Arsip metadata lampiran berhasil diekspor.');
  };

  const handleImportJSONFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (importMode === 'overwrite' && !confirmOverwrite) {
      showToast('Centang konfirmasi penimpaan data terlebih dahulu.');
      e.target.value = '';
      return;
    }
    const raw = await file.text();
    const report = importBackupJSON(raw, importMode);
    setLastImportReport(report);
    e.target.value = '';
  };

  const handleImportMarkdown = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    importMarkdownFile(raw, file.name);
    e.target.value = '';
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header & Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
              Pengaturan Ruang Kerja & Cadangan Data
            </h1>
            <p className="text-sm text-[var(--color-muted-fg)]">
              Kelola akun, sinkronisasi cloud, tampilan editorial, preferensi editor, serta ekspor
              dan pemulihan data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
            <button
              type="button"
              onClick={() => setActiveSection('settings-account')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'account'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Akun & Cloud
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('settings-appearance')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'appearance'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Tampilan
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('settings-editor')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('settings-backup')}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                activeTab === 'backup'
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              Data & Backup
            </button>
          </div>
        </div>

        {/* 1. ACCOUNT & CLOUD SYNC (Flat Hairline Sections) */}
        {activeTab === 'account' && (
          <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
            <div className="py-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UserCheck className="w-5 h-5 text-[var(--color-primary)] shrink-0" />
                  <div>
                    <div className="text-base font-bold font-editorial text-[var(--color-fg)]">
                      {firebaseUser ? firebaseUser.displayName || userProfile.displayName : userProfile.displayName}
                    </div>
                    <div className="text-xs font-mono text-[var(--color-muted-fg)]">
                      {firebaseUser
                        ? `${firebaseUser.email} · UID: ${firebaseUser.uid}`
                        : 'Mode Ruang Kerja Lokal + Cache Offline Aktif'}
                    </div>
                  </div>
                </div>

                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar (Logout)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    <span>Masuk dengan Google (Cloud Sync)</span>
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (displayName.trim()) {
                    updatePreferences({ displayName: displayName.trim() });
                  }
                }}
                className="pt-4 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-end gap-3"
              >
                <div className="flex-1">
                  <label
                    htmlFor="profile-display-name"
                    className="block text-xs text-[var(--color-muted-fg)] mb-1"
                  >
                    Nama Tampilan Profil
                  </label>
                  <input
                    id="profile-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
                >
                  Simpan Profil
                </button>
              </form>
            </div>

            {/* Security & Storage Summary (Flat Hairline Split) */}
            <div className="py-5 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-fg)]">
                  <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>Keamanan & Privasi Akun Pribadi</span>
                </div>
                <p className="text-xs text-[var(--color-muted-fg)] leading-relaxed">
                  Seluruh catatan, dokumen, dan lampiran Anda disimpan secara privat di ruang
                  penyimpanan akun pribadi serta hanya dapat diakses oleh sesi akun Anda yang
                  terautentikasi.
                </p>
              </div>

              <div className="space-y-1.5 md:pl-8 md:border-l border-[var(--color-border)]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-fg)]">
                  <Cloud className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>Penggunaan Penyimpanan & Status Jaringan</span>
                </div>
                <div className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)] space-y-1">
                  <div>Status Jaringan: {isOnline ? 'Daring (Online)' : 'Luring (Offline Cache)'}</div>
                  <div>
                    Catatan: {notes.length} dokumen · Relasi: {noteLinks.length} tautan
                  </div>
                  <div>
                    Lampiran Library: {attachments.length} file (
                    {(totalAttachmentBytes / 1024).toFixed(1)} KB / Batas 25 MB per file)
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. APPEARANCE SETTINGS (Flat Hairline Sections) */}
        {activeTab === 'appearance' && (
          <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
            <div className="py-5 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold font-editorial text-[var(--color-fg)]">
                <SunMoon className="w-5 h-5 text-[var(--color-primary)]" />
                <span>Tema & Tata Letak Modern Editorial</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)] border-y border-[var(--color-border)]">
                {(
                  [
                    {
                      id: 'light',
                      title: 'Warm Ivory & Pine Green (Terang)',
                      desc: 'Latar kertas gading hangat (#FCFBF8) dengan teks Dark Forest berketajaman tinggi.',
                    },
                    {
                      id: 'dark',
                      title: 'Deep Forest Slate (Gelap)',
                      desc: 'Kenyamanan membaca malam hari dengan kontras optik seimbang.',
                    },
                  ] as { id: ThemeMode; title: string; desc: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updatePreferences({ theme: t.id })}
                    className={`text-left p-4 border-l-2 transition-colors cursor-pointer ${
                      userProfile.theme === t.id
                        ? 'border-l-[var(--color-primary)] bg-[var(--color-secondary)]'
                        : 'border-l-transparent bg-[var(--color-bg)] hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    <div className="text-sm font-bold font-editorial text-[var(--color-fg)]">
                      {t.title}
                    </div>
                    <p className="text-xs text-[var(--color-muted-fg)] mt-1">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="py-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--color-fg)]">
                  Focus Mode (Mode Menulis Bebas Gangguan)
                </div>
                <div className="text-xs text-[var(--color-muted-fg)]">
                  Menyembunyikan daftar catatan dan panel inspector kanan saat sedang menulis.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocusMode(!focusMode)}
                className={`px-4 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  focusMode
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]'
                }`}
              >
                {focusMode ? 'Nonaktifkan Focus Mode' : 'Aktifkan Focus Mode'}
              </button>
            </div>

            <div className="py-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--color-fg)]">
                  Tampilan Daftar Catatan Default
                </div>
                <div className="text-xs text-[var(--color-muted-fg)]">
                  Pilih antara tampilan baris vertikal (List) atau dua kolom (Grid).
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewLayout('list')}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    viewLayout === 'list'
                      ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]'
                  }`}
                >
                  List View
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('grid')}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    viewLayout === 'grid'
                      ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-fg)] font-semibold'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]'
                  }`}
                >
                  Grid View
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. EDITOR & AUTOSAVE SETTINGS (Flat Hairline Sections) */}
        {activeTab === 'editor' && (
          <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
            <div className="py-5 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold font-editorial text-[var(--color-fg)]">
                <Sliders className="w-5 h-5 text-[var(--color-primary)]" />
                <span>Preferensi Hybrid Editor & Autosave</span>
              </div>

              <div>
                <label
                  htmlFor="default-editor-mode-select"
                  className="block text-sm font-medium text-[var(--color-fg)] mb-1"
                >
                  Mode Editor Default
                </label>
                <p className="text-xs text-[var(--color-muted-fg)] mb-2">
                  Ketiga mode bekerja pada dokumen kanonis yang sama tanpa kehilangan format.
                </p>
                <select
                  id="default-editor-mode-select"
                  value={userProfile.defaultEditorMode}
                  onChange={(e) =>
                    updatePreferences({ defaultEditorMode: e.target.value as EditorMode })
                  }
                  className="px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                >
                  <option value="richtext">Rich Text (Editor Visual + Toolbar)</option>
                  <option value="markdown">Markdown (Sintaks Teks Murni)</option>
                  <option value="preview">Preview (Tampilan Baca Editorial)</option>
                </select>
              </div>
            </div>

            <div className="py-5">
              <label
                htmlFor="autosave-delay-select"
                className="block text-sm font-medium text-[var(--color-fg)] mb-1"
              >
                Jeda Simpan Otomatis (Autosave)
              </label>
              <p className="text-xs text-[var(--color-muted-fg)] mb-2">
                Menentukan jeda waktu otomatis sebelum perubahan dikirim ke penyimpanan.
              </p>
              <select
                id="autosave-delay-select"
                value={userProfile.autosaveDelayMs}
                onChange={(e) =>
                  updatePreferences({ autosaveDelayMs: Number(e.target.value) })
                }
                className="px-3 py-1.5 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value={800}>800 ms (Responsif Cepat)</option>
                <option value={900}>900 ms (Direkomendasikan)</option>
                <option value={1000}>1.000 ms (Standar 1 Detik)</option>
                <option value={1200}>1.200 ms (Hemat Penulisan Cloud)</option>
              </select>
            </div>
          </div>
        )}

        {/* 4. DATA, BACKUP, EXPORT & IMPORT (Flat Hairline Sections) */}
        {activeTab === 'backup' && (
          <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
            {/* Export Section */}
            <div className="py-5 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold font-editorial text-[var(--color-fg)]">
                <Download className="w-5 h-5 text-[var(--color-primary)]" />
                <span>Ekspor & Cadangkan Data (Format Terbuka)</span>
              </div>
              <p className="text-xs text-[var(--color-muted-fg)]">
                Anda memegang kendali penuh atas data pengetahuan Anda. Ekspor seluruh basis data ke
                JSON berversi schema (v1.0.0), arsip Markdown, atau katalog lampiran.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={handleExportFullJSON}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>Ekspor Seluruh Data (.JSON)</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportAllMarkdown}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Ekspor Catatan (.MD)</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportAttachmentsManifest}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor Arsip Lampiran</span>
                </button>
              </div>
            </div>

            {/* Import & Restore Section */}
            <div className="py-5 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold font-editorial text-[var(--color-fg)]">
                <Upload className="w-5 h-5 text-[var(--color-primary)]" />
                <span>Impor & Pemulihan Data (Restore)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-[var(--color-fg)]">
                    Pulihkan dari Backup JSON SIMPUL (v1.0.0)
                  </div>
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="import-mode"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                        className="accent-[var(--color-primary)]"
                      />
                      <span>Gabungkan Tanpa Duplikasi (Direkomendasikan)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="import-mode"
                        checked={importMode === 'overwrite'}
                        onChange={() => setImportMode('overwrite')}
                        className="accent-[var(--color-primary)]"
                      />
                      <span>Timpa Seluruh Data Saat Ini (Overwrite)</span>
                    </label>

                    {importMode === 'overwrite' && (
                      <label className="flex items-center gap-2 pt-1 text-[var(--color-destructive)] font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmOverwrite}
                          onChange={(e) => setConfirmOverwrite(e.target.checked)}
                          className="accent-[var(--color-destructive)]"
                        />
                        <span>Saya memahami operasi ini akan menggantikan data yang ada</span>
                      </label>
                    )}
                  </div>

                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJSONFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    <span>Pilih Berkas Backup .JSON</span>
                  </button>
                </div>

                <div className="flex flex-col justify-between space-y-3 md:pl-8 md:border-l border-[var(--color-border)]">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[var(--color-fg)]">
                      Impor Berkas Markdown (.MD)
                    </div>
                    <p className="text-xs text-[var(--color-muted-fg)]">
                      Konversi berkas Markdown eksternal (termasuk frontmatter dan wikilinks)
                      menjadi catatan SIMPUL baru.
                    </p>
                  </div>

                  <input
                    ref={mdInputRef}
                    type="file"
                    accept=".md,.markdown,text/markdown,text/plain"
                    onChange={handleImportMarkdown}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => mdInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    <span>Pilih Berkas .MD untuk Diimpor</span>
                  </button>
                </div>
              </div>

              {/* Detailed Import Validation Report (PRD §15) */}
              {lastImportReport && (
                <div className="pt-4 border-t border-[var(--color-border)] space-y-1.5 text-xs font-mono tabular-nums">
                  <div className="flex items-center gap-2 font-sans font-semibold text-sm text-[var(--color-fg)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)]" />
                    <span>Laporan Validasi & Impor Backup</span>
                  </div>
                  <div>
                    Schema Valid: {lastImportReport.validSchema ? 'Ya' : 'Tidak'} (Versi:{' '}
                    {lastImportReport.schemaVersion})
                  </div>
                  <div>Entitas Berhasil Dimuat: {lastImportReport.succeededCount}</div>
                  <div>Duplikat Dilewati: {lastImportReport.skippedDuplicateCount}</div>
                  <div>Entitas Gagal / Ditolak: {lastImportReport.failedCount}</div>
                  {lastImportReport.errors.length > 0 && (
                    <ul className="list-disc pl-5 text-[var(--color-destructive)]">
                      {lastImportReport.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Reset Demo / Seed Workspace */}
            <div className="py-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--color-fg)]">
                  Atur Ulang ke Data Awal Ruang Kerja
                </div>
                <div className="text-xs text-[var(--color-muted-fg)]">
                  Memulihkan contoh catatan metodologi, Zettelkasten, dan graf pengetahuan bawaan.
                </div>
              </div>
              <button
                type="button"
                onClick={resetAllWorkspaceData}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data Awal</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
