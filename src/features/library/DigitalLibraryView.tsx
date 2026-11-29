import React, { useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { Attachment } from '../../types/simpul';
import { formatEditorialDate } from '../../utils/hybridCodec';

export function DigitalLibraryView() {
  const {
    attachments,
    notes,
    uploadAttachment,
    renameAttachment,
    toggleAttachmentNoteLink,
    deleteAttachment,
    setActiveNoteId,
    setActiveSection,
    showToast,
  } = useWorkspace();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);
  const [selectedLinkNoteId, setSelectedLinkNoteId] = useState<string>('');
  const [filterMime, setFilterMime] = useState<'all' | 'image' | 'pdf' | 'doc'>('all');

  const activeNotes = notes.filter((n) => !n.isDeleted);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    for (let i = 0; i < fileList.length; i++) {
      try {
        await uploadAttachment(fileList[i], selectedLinkNoteId || undefined);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal mengunggah file.');
      }
    }
  };

  const filteredAttachments = attachments.filter((att) => {
    if (filterMime === 'image') return att.mimeType.startsWith('image/');
    if (filterMime === 'pdf') return att.mimeType === 'application/pdf';
    if (filterMime === 'doc')
      return !att.mimeType.startsWith('image/') && att.mimeType !== 'application/pdf';
    return true;
  });

  const handleDownload = (att: Attachment) => {
    if (att.downloadUrl) {
      const a = document.createElement('a');
      a.href = att.downloadUrl;
      a.download = att.fileName;
      a.click();
    } else if (att.textPreview) {
      const blob = new Blob([att.textPreview], { type: `${att.mimeType};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
    showToast(`Mengunduh "${att.displayName}"...`);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
              Digital Library & Lampiran
            </h1>
            <p className="text-sm text-[var(--color-muted-fg)]">
              Kelola dokumen referensi, PDF, gambar, dan berkas yang terhubung dengan catatan Anda
              (Batas ukuran: 25 MB per file).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt,.md,.csv,.json"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Berkas</span>
            </button>
          </div>
        </div>

        {/* Drag and Drop Upload Strip (Flat Hairline Section) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`pb-5 border-b border-[var(--color-border)] transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isDragging ? 'bg-[var(--color-secondary)] px-3 py-3' : ''
          }`}
        >
          <div className="flex items-start gap-3">
            <Paperclip className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[var(--color-fg)]">
                Tarik dan lepas berkas ke area ini, atau pilih catatan untuk ditautkan otomatis
              </div>
              <div className="text-xs text-[var(--color-muted-fg)]">
                Format yang didukung: PDF, DOCX, XLSX, PPTX, JPG, PNG, WebP, Markdown, JSON, TXT (File executable ditolak otomatis).
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="library-default-note-link" className="sr-only">
              Tautkan otomatis ke catatan
            </label>
            <select
              id="library-default-note-link"
              value={selectedLinkNoteId}
              onChange={(e) => setSelectedLinkNoteId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            >
              <option value="">Unggah tanpa tautan awal</option>
              {activeNotes.map((n) => (
                <option key={n.id} value={n.id}>
                  Tautkan ke: {n.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 p-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
            {(
              [
                { id: 'all', label: `Semua (${attachments.length})` },
                { id: 'doc', label: 'Dokumen & Teks' },
                { id: 'pdf', label: 'PDF' },
                { id: 'image', label: 'Gambar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMime(tab.id)}
                className={`px-3 py-1 text-xs rounded cursor-pointer ${
                  filterMime === tab.id
                    ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                    : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Attachments Flat Hairline List */}
        <div>
          {filteredAttachments.length === 0 ? (
            <div className="py-8 text-center border-y border-[var(--color-border)] text-sm text-[var(--color-muted-fg)]">
              Belum ada lampiran pada kategori ini.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {filteredAttachments.map((att) => {
                const isImage = att.mimeType.startsWith('image/');
                return (
                  <div
                    key={att.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-1 shrink-0">
                        {isImage ? (
                          <ImageIcon className="w-4 h-4 text-[var(--color-primary)]" />
                        ) : (
                          <FileText className="w-4 h-4 text-[var(--color-primary)]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {editingId === att.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              renameAttachment(att.id, editNameValue);
                              setEditingId(null);
                            }}
                            className="flex items-center gap-2"
                          >
                            <label htmlFor={`rename-att-${att.id}`} className="sr-only">
                              Nama tampilan baru
                            </label>
                            <input
                              id={`rename-att-${att.id}`}
                              type="text"
                              value={editNameValue}
                              onChange={(e) => setEditNameValue(e.target.value)}
                              className="px-2.5 py-1 text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                              autoFocus
                            />
                            <button
                              type="submit"
                              className="px-2.5 py-1 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 text-xs rounded border border-[var(--color-border)] cursor-pointer"
                            >
                              Batal
                            </button>
                          </form>
                        ) : (
                          <div className="text-base font-semibold font-editorial text-[var(--color-fg)] truncate">
                            {att.displayName}
                          </div>
                        )}

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                          <span>{att.mimeType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{(att.size / 1024).toFixed(1)} KB</span>
                          <span aria-hidden="true">·</span>
                          <span>Diunggah {formatEditorialDate(att.createdAt)}</span>
                        </div>

                        {/* Linked Notes list */}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[var(--color-muted-fg)] flex items-center gap-1">
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Tertaut ke catatan:</span>
                          </span>
                          {att.linkedNoteIds.length === 0 ? (
                            <span className="text-[var(--color-muted-fg)] italic">
                              Belum ditautkan
                            </span>
                          ) : (
                            att.linkedNoteIds.map((nid) => {
                              const n = notes.find((item) => item.id === nid);
                              if (!n) return null;
                              return (
                                <button
                                  key={nid}
                                  type="button"
                                  onClick={() => {
                                    setActiveNoteId(n.id);
                                    setActiveSection('all-notes');
                                  }}
                                  className="text-[var(--color-primary)] font-medium hover:underline cursor-pointer"
                                >
                                  {n.title}
                                </button>
                              );
                            })
                          )}

                          {/* Dropdown to link/unlink a note */}
                          <label htmlFor={`link-note-select-${att.id}`} className="sr-only">
                            Tautkan atau lepaskan catatan
                          </label>
                          <select
                            id={`link-note-select-${att.id}`}
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                toggleAttachmentNoteLink(att.id, e.target.value);
                              }
                            }}
                            className="px-2 py-0.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                          >
                            <option value="">+ Tautkan / Lepas Catatan...</option>
                            {activeNotes.map((n) => (
                              <option key={n.id} value={n.id}>
                                {att.linkedNoteIds.includes(n.id) ? '✓ ' : ''}
                                {n.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Attachment Actions (Outline buttons) */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewAttachment(att)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(att.id);
                          setEditNameValue(att.displayName);
                        }}
                        title="Ubah Nama Tampilan"
                        aria-label={`Ubah nama ${att.displayName}`}
                        className="p-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownload(att)}
                        title="Unduh File"
                        aria-label={`Unduh ${att.displayName}`}
                        className="p-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteAttachment(att.id)}
                        title="Hapus File"
                        aria-label={`Hapus ${att.displayName}`}
                        className="p-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-destructive)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Attachment Preview Modal (Image, PDF, Text) */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau Berkas: ${previewAttachment.displayName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-w-3xl w-full max-h-[85vh] flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-editorial text-[var(--color-fg)]">
                  {previewAttachment.displayName}
                </h3>
                <div className="text-xs font-mono text-[var(--color-muted-fg)]">
                  {previewAttachment.mimeType} · {(previewAttachment.size / 1024).toFixed(1)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                aria-label="Tutup Pratinjau"
                className="p-1.5 rounded hover:bg-[var(--color-secondary)] text-[var(--color-muted-fg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[var(--color-bg)]">
              {previewAttachment.mimeType.startsWith('image/') && previewAttachment.downloadUrl ? (
                <img
                  src={previewAttachment.downloadUrl}
                  alt={previewAttachment.displayName}
                  referrerPolicy="no-referrer"
                  className="max-h-[60vh] mx-auto rounded object-contain"
                />
              ) : previewAttachment.mimeType === 'application/pdf' &&
                previewAttachment.downloadUrl ? (
                <iframe
                  src={previewAttachment.downloadUrl}
                  title={previewAttachment.displayName}
                  className="w-full h-[60vh] rounded border border-[var(--color-border)]"
                />
              ) : previewAttachment.textPreview ? (
                <pre className="p-4 rounded border border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap">
                  {previewAttachment.textPreview}
                </pre>
              ) : (
                <div className="p-8 text-center text-sm text-[var(--color-muted-fg)]">
                  Berkas biner siap diunduh ({previewAttachment.fileName}).
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
