import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus,
  FolderKanban,
  GitBranch,
  LayoutTemplate,
  Pin,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { Task } from '../../types/simpul';
import {
  formatEditorialDate,
  formatPriorityLabel,
  getLocalDateKey,
  getNoteSnippet,
} from '../../utils/hybridCodec';

/**
 * 1. HOME DASHBOARD VIEW — Editorial Workspace Overview & Writing Statistics (PRD §4.6 & §5)
 */
export function HomeWorkspaceView() {
  const {
    userProfile,
    notes,
    notebooks,
    noteLinks,
    tasks,
    reminders,
    setActiveNoteId,
    setActiveSection,
    createNote,
    openOrCreateTodayDailyNote,
    updateTask,
  } = useWorkspace();

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.isDeleted && !n.isArchived),
    [notes]
  );
  const pinnedNotes = useMemo(
    () => activeNotes.filter((n) => n.isPinned).slice(0, 4),
    [activeNotes]
  );
  const recentNotes = useMemo(
    () =>
      [...activeNotes]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5),
    [activeNotes]
  );
  const totalWords = useMemo(
    () => activeNotes.reduce((sum, n) => sum + (n.wordCount || 0), 0),
    [activeNotes]
  );
  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done').slice(0, 5),
    [tasks]
  );
  const pendingReminders = useMemo(
    () => reminders.filter((r) => !r.isCompleted).slice(0, 4),
    [reminders]
  );

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Editorial Hero Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--color-muted-fg)] mb-1">
              SIMPUL · Personal Knowledge Workspace
            </div>
            <h1 className="text-2xl md:text-3xl font-bold font-editorial text-[var(--color-fg)]">
              Ruang Kerja Pengetahuan — {userProfile.displayName}
            </h1>
            <p className="text-sm text-[var(--color-muted-fg)] mt-1">
              Tangkap gagasan tanpa hambatan, hubungkan catatan dengan ID permanen, dan temukan
              kembali pengetahuan Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                openOrCreateTodayDailyNote();
                setActiveSection('daily-notes');
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>Daily Note Hari Ini</span>
            </button>

            <button
              type="button"
              onClick={() => {
                createNote();
                setActiveSection('all-notes');
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>Buka Editor Catatan</span>
            </button>
          </div>
        </div>

        {/* Single Flat Metric Row Separated by Thin Vertical Hairlines */}
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--color-border)] border-y border-[var(--color-border)] bg-[var(--color-bg)]">
          <div className="py-4 pr-4">
            <div className="text-xs text-[var(--color-muted-fg)]">Catatan Aktif</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--color-fg)]">
              {activeNotes.length}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-muted-fg)]">
              Dalam {notebooks.length} notebook
            </div>
          </div>

          <div className="py-4 md:px-6">
            <div className="text-xs text-[var(--color-muted-fg)]">Statistik Menulis</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--color-fg)]">
              {totalWords.toLocaleString('id-ID')}
            </div>
            <div className="mt-0.5 text-xs text-[var(--color-muted-fg)]">Total kata tersimpan</div>
          </div>

          <div className="py-4 md:px-6">
            <div className="text-xs text-[var(--color-muted-fg)]">Relasi Pengetahuan</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--color-fg)]">
              {noteLinks.length}
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('graph')}
              className="mt-0.5 text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Lihat di Graph View →
            </button>
          </div>

          <div className="py-4 md:pl-6">
            <div className="text-xs text-[var(--color-muted-fg)]">Tugas & Tindak Lanjut</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--color-fg)]">
              {tasks.filter((t) => t.status === 'done').length} / {tasks.length}
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('tasks')}
              className="mt-0.5 text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Kelola Tasks →
            </button>
          </div>
        </div>

        {/* Two-Column Editorial Split: Pinned/Recent Notes vs Active Tasks/Reminders (Flat Hairline) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left 2 Columns: Pinned & Recent Notes */}
          <div className="lg:col-span-2 space-y-8">
            {pinnedNotes.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    <span>Catatan Tersemat (Pinned)</span>
                  </h2>
                </div>
                <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] bg-[var(--color-bg)]">
                  {pinnedNotes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setActiveNoteId(n.id);
                        setActiveSection('all-notes');
                      }}
                      className="w-full text-left py-3 px-2 hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold font-editorial text-[var(--color-fg)] truncate">
                          {n.title}
                        </h3>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--color-muted-fg)] truncate">
                        {getNoteSnippet(n, 115)}
                      </p>
                      <div className="mt-1 text-[11px] font-mono tabular-nums text-[var(--color-muted-fg)]">
                        {n.wordCount} kata · Revisi #{n.revision} · {formatEditorialDate(n.updatedAt)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
                  Baru Saja Diedit
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('all-notes')}
                  className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Buka Semua Catatan →
                </button>
              </div>

              <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] bg-[var(--color-bg)]">
                {recentNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setActiveNoteId(n.id);
                      setActiveSection('all-notes');
                    }}
                    className="w-full text-left py-3 px-2 hover:bg-[var(--color-surface)] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold font-editorial text-[var(--color-fg)] truncate">
                        {n.title}
                      </div>
                      <div className="text-xs text-[var(--color-muted-fg)] truncate mt-0.5">
                        {getNoteSnippet(n, 110)}
                      </div>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)] shrink-0">
                      {n.wordCount} kata · {formatEditorialDate(n.updatedAt)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Active Tasks & Reminders (Flat Hairline List) */}
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>Tugas Aktif</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('tasks')}
                  className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Semua
                </button>
              </div>

              {pendingTasks.length === 0 ? (
                <p className="text-xs text-[var(--color-muted-fg)] py-2 border-y border-[var(--color-border)]">
                  Semua tugas telah diselesaikan.
                </p>
              ) : (
                <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {pendingTasks.map((t) => (
                    <div
                      key={t.id}
                      className="py-2.5 flex items-start gap-2.5"
                    >
                      <input
                        type="checkbox"
                        checked={t.status === 'done'}
                        onChange={() =>
                          updateTask(t.id, {
                            status: t.status === 'done' ? 'todo' : 'done',
                          })
                        }
                        aria-label={`Selesaikan tugas ${t.title}`}
                        className="mt-0.5 w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--color-fg)]">
                          {t.title}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--color-muted-fg)] mt-0.5">
                          Prioritas: {formatPriorityLabel(t.priority)}
                          {t.dueDateMs > 0 ? ` · ${formatEditorialDate(t.dueDateMs)}` : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  <span>Pengingat Terjadwal</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('reminders')}
                  className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Kelola
                </button>
              </div>

              {pendingReminders.length === 0 ? (
                <p className="text-xs text-[var(--color-muted-fg)] py-2 border-y border-[var(--color-border)]">
                  Tidak ada pengingat aktif.
                </p>
              ) : (
                <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {pendingReminders.map((r) => (
                    <div
                      key={r.id}
                      className="py-2.5 text-xs"
                    >
                      <div className="font-medium text-[var(--color-fg)]">{r.title}</div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--color-muted-fg)] mt-1">
                        {formatEditorialDate(r.remindAtMs)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. TASKS & CHECKLIST VIEW (PRD §4.6 & §8.7) — Flat Hairline UI
 */
export function TasksView() {
  const {
    tasks,
    notes,
    projects,
    createTask,
    updateTask,
    deleteTask,
    setActiveNoteId,
    setActiveSection,
  } = useWorkspace();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Task['priority']>('medium');
  const [dueDate, setDueDate] = useState('2026-11-30');
  const [linkedNoteId, setLinkedNoteId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Task['status']>('all');
  const [newSubtaskText, setNewSubtaskText] = useState<Record<string, string>>({});

  const activeNotes = notes.filter((n) => !n.isDeleted);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask({
      title,
      description,
      priority,
      dueDateMs: dueDate ? new Date(`${dueDate}T17:00:00`).getTime() : 0,
      linkedNoteId,
      projectId,
    });
    setTitle('');
    setDescription('');
  };

  const filteredTasks = tasks.filter(
    (t) => statusFilter === 'all' || t.status === statusFilter
  );

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-[var(--color-border)] pb-4">
          <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
            Manajemen Tugas & Checklist Pribadi
          </h1>
          <p className="text-sm text-[var(--color-muted-fg)]">
            Kelola tindak lanjut pekerjaan dan hubungkan langsung dengan catatan atau proyek terkait.
          </p>
        </div>

        {/* Create Task Form (Flat Hairline Section) */}
        <form
          onSubmit={handleCreateTask}
          className="pb-6 border-b border-[var(--color-border)] space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label htmlFor="task-title-input" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Judul Tugas Baru
              </label>
              <input
                id="task-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Verifikasi kutipan jurnal pada catatan Metodologi..."
                className="w-full px-3 py-1.5 text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>

            <div>
              <label htmlFor="task-priority-select" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Prioritas
              </label>
              <select
                id="task-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Task['priority'])}
                className="w-full px-3 py-1.5 text-sm rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-due-input" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Tenggat Waktu
              </label>
              <input
                id="task-due-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>

            <div>
              <label htmlFor="task-note-select" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Catatan Terkait (Opsional)
              </label>
              <select
                id="task-note-select"
                value={linkedNoteId}
                onChange={(e) => setLinkedNoteId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="">Tanpa Catatan</option>
                {activeNotes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-project-select" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Proyek (Opsional)
              </label>
              <select
                id="task-project-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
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
          </div>

          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              aria-label="Deskripsi tambahan tugas"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan atau deskripsi singkat tugas..."
              className="flex-1 px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Tugas</span>
            </button>
          </div>
        </form>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 p-0.5 w-fit rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
          {(
            [
              { id: 'all', label: `Semua (${tasks.length})` },
              { id: 'todo', label: 'Belum Dikerjakan' },
              { id: 'in_progress', label: 'Sedang Berjalan' },
              { id: 'done', label: 'Selesai' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 text-xs rounded cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-fg)] font-semibold border border-[var(--color-border)]'
                  : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tasks List (Flat Hairline Rows) */}
        <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
          {filteredTasks.map((t) => {
            const linkedNote = notes.find((n) => n.id === t.linkedNoteId);
            const project = projects.find((p) => p.id === t.projectId);
            return (
              <div
                key={t.id}
                className="py-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={t.status === 'done'}
                      onChange={() =>
                        updateTask(t.id, {
                          status: t.status === 'done' ? 'todo' : 'done',
                        })
                      }
                      aria-label={`Tandai tugas ${t.title}`}
                      className="mt-1 w-4 h-4 accent-[var(--color-primary)] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-base font-bold font-editorial ${
                          t.status === 'done'
                            ? 'line-through text-[var(--color-muted-fg)]'
                            : 'text-[var(--color-fg)]'
                        }`}
                      >
                        {t.title}
                      </h3>
                      {t.description && (
                        <p className="text-xs text-[var(--color-muted-fg)] mt-0.5">
                          {t.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[var(--color-muted-fg)]">
                        <span>Prioritas: {formatPriorityLabel(t.priority)}</span>
                        {t.dueDateMs > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Tenggat: {formatEditorialDate(t.dueDateMs)}
                            </span>
                          </>
                        )}
                        {project && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Proyek: {project.name}</span>
                          </>
                        )}
                        {linkedNote && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveNoteId(linkedNote.id);
                                setActiveSection('all-notes');
                              }}
                              className="font-sans text-[var(--color-primary)] hover:underline cursor-pointer"
                            >
                              Catatan: {linkedNote.title} →
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor={`status-select-${t.id}`} className="sr-only">
                      Ubah Status Tugas
                    </label>
                    <select
                      id={`status-select-${t.id}`}
                      value={t.status}
                      onChange={(e) =>
                        updateTask(t.id, { status: e.target.value as Task['status'] })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                    >
                      <option value="todo">Belum Dikerjakan</option>
                      <option value="in_progress">Sedang Berjalan</option>
                      <option value="done">Selesai</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      aria-label={`Hapus tugas ${t.title}`}
                      className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Task Checklist Sub-items */}
                <div className="pl-7 space-y-1.5">
                  {t.checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => {
                          const nextList = t.checklist.map((c) =>
                            c.id === item.id ? { ...c, completed: !c.completed } : c
                          );
                          updateTask(t.id, { checklist: nextList });
                        }}
                        className="accent-[var(--color-primary)]"
                      />
                      <span
                        className={
                          item.completed
                            ? 'line-through text-[var(--color-muted-fg)]'
                            : 'text-[var(--color-fg)]'
                        }
                      >
                        {item.text}
                      </span>
                    </label>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const txt = (newSubtaskText[t.id] || '').trim();
                      if (!txt) return;
                      updateTask(t.id, {
                        checklist: [
                          ...t.checklist,
                          { id: `chk_${Date.now()}`, text: txt, completed: false },
                        ],
                      });
                      setNewSubtaskText((prev) => ({ ...prev, [t.id]: '' }));
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      aria-label={`Tambah butir checklist untuk ${t.title}`}
                      value={newSubtaskText[t.id] || ''}
                      onChange={(e) =>
                        setNewSubtaskText((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="+ Tambah butir checklist..."
                      className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                    >
                      Tambah
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 3. PROJECTS VIEW — Simple Personal Projects Grouping Notes & Tasks (PRD §4.6) — Flat Hairline UI
 */
export function ProjectsView() {
  const {
    projects,
    notes,
    tasks,
    createProject,
    updateProject,
    deleteProject,
    setActiveNoteId,
    setActiveSection,
  } = useWorkspace();

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name, desc || 'Pengelompokan catatan dan tugas pribadi.');
    setName('');
    setDesc('');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-[var(--color-border)] pb-4">
          <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
            Proyek Pribadi (Personal Projects)
          </h1>
          <p className="text-sm text-[var(--color-muted-fg)]">
            Pengelompokan ringan untuk menyatukan catatan riset dan daftar tugas pribadi dalam satu
            konteks kerja.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="pb-6 border-b border-[var(--color-border)] grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label htmlFor="proj-name" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Nama Proyek
            </label>
            <input
              id="proj-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: Publikasi Artikel Ilmiah..."
              className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>
          <div>
            <label htmlFor="proj-desc" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Deskripsi
            </label>
            <input
              id="proj-desc"
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Fokus proyek..."
              className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Buat Proyek</span>
          </button>
        </form>

        <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
          {projects.map((proj) => {
            const projNotes = notes.filter((n) => !n.isDeleted && n.projectId === proj.id);
            const projTasks = tasks.filter((t) => t.projectId === proj.id);
            return (
              <div
                key={proj.id}
                className="py-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold font-editorial text-[var(--color-fg)]">
                      {proj.name}
                    </h3>
                    <p className="text-xs text-[var(--color-muted-fg)] mt-0.5">
                      {proj.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status proyek ${proj.name}`}
                      value={proj.status}
                      onChange={(e) =>
                        updateProject(proj.id, {
                          status: e.target.value as typeof proj.status,
                        })
                      }
                      className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)]"
                    >
                      <option value="active">Aktif</option>
                      <option value="completed">Selesai</option>
                      <option value="archived">Arsip</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteProject(proj.id)}
                      aria-label={`Hapus proyek ${proj.name}`}
                      className="p-1 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
                      Catatan Terkait ({projNotes.length})
                    </div>
                    {projNotes.length === 0 ? (
                      <div className="text-xs text-[var(--color-muted-fg)]">Belum ada catatan terkait.</div>
                    ) : (
                      <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
                        {projNotes.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setActiveNoteId(n.id);
                              setActiveSection('all-notes');
                            }}
                            className="w-full text-left py-2 text-xs hover:text-[var(--color-primary)] flex items-center justify-between cursor-pointer"
                          >
                            <span className="truncate font-medium text-[var(--color-fg)]">{n.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary)]" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
                      Tugas Proyek ({projTasks.filter((t) => t.status === 'done').length}/
                      {projTasks.length} selesai)
                    </div>
                    {projTasks.length === 0 ? (
                      <div className="text-xs text-[var(--color-muted-fg)]">Belum ada tugas proyek.</div>
                    ) : (
                      <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
                        {projTasks.map((t) => (
                          <div
                            key={t.id}
                            className="py-2 text-xs text-[var(--color-fg)] flex items-center gap-2"
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                t.status === 'done'
                                  ? 'text-[var(--color-primary)]'
                                  : 'text-[var(--color-muted-fg)]'
                              }`}
                            />
                            <span className={t.status === 'done' ? 'line-through text-[var(--color-muted-fg)]' : ''}>
                              {t.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 4. CALENDAR & REMINDERS VIEW (PRD §4.6) — Flat Hairline UI
 */
export function RemindersCalendarView() {
  const {
    reminders,
    notes,
    tasks,
    createReminder,
    toggleReminderCompleted,
    deleteReminder,
    openOrCreateTodayDailyNote,
    setActiveNoteId,
    setActiveSection,
  } = useWorkspace();

  const [title, setTitle] = useState('');
  const [dateStr, setDateStr] = useState('2026-11-29');
  const [linkedNoteId, setLinkedNoteId] = useState('');

  // Dynamic Month & Year Navigation (Default: November 2026)
  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(10); // 0-indexed: 10 = November

  const activeNotes = notes.filter((n) => !n.isDeleted);
  const todayKey = getLocalDateKey();

  const MONTH_NAMES_FULL = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const MONTH_NAMES_SHORT = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createReminder({
      title,
      remindAtMs: new Date(`${dateStr}T09:00:00`).getTime(),
      linkedNoteId,
    });
    setTitle('');
  };

  // Calculate real 7-column calendar cells with Monday-first offset
  const firstDayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthKeyPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateKey = `${monthKeyPrefix}-${String(day).padStart(2, '0')}`;
    const hasDailyNote = activeNotes.some(
      (n) => n.isDailyNote && n.dailyDateKey === dateKey
    );
    const dayTasks = tasks.filter(
      (t) =>
        t.dueDateMs > 0 &&
        getLocalDateKey(t.dueDateMs) === dateKey
    );
    const dayReminders = reminders.filter(
      (r) => getLocalDateKey(r.remindAtMs) === dateKey
    );
    return {
      day,
      dateKey,
      isToday: dateKey === todayKey,
      hasDailyNote,
      dayTasks,
      dayReminders,
    };
  });

  const totalGridSlots = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;
  const trailingEmptySlots = totalGridSlots - (firstDayOffset + daysInMonth);

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-[var(--color-border)] pb-4">
          <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
            Kalender Pengetahuan & Pengingat
          </h1>
          <p className="text-sm text-[var(--color-muted-fg)]">
            Pantau jadwal Daily Notes, tenggat tugas, dan pengingat tinjauan catatan.
          </p>
        </div>

        {/* Create Reminder Form (Flat Hairline Section) */}
        <form
          onSubmit={handleAddReminder}
          className="pb-6 border-b border-[var(--color-border)] grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div className="md:col-span-2">
            <label htmlFor="rem-title" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Judul Pengingat
            </label>
            <input
              id="rem-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Evaluasi kembali catatan Metodologi..."
              className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>
          <div>
            <label htmlFor="rem-date" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Tanggal Pengingat
            </label>
            <input
              id="rem-date"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>
          <div>
            <label htmlFor="rem-note" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Tautkan Catatan
            </label>
            <div className="flex items-center gap-2">
              <select
                id="rem-note"
                value={linkedNoteId}
                onChange={(e) => setLinkedNoteId(e.target.value)}
                className="flex-1 px-2 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              >
                <option value="">Tanpa Catatan</option>
                {activeNotes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer shrink-0"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>

        {/* Reminders List (Flat Hairline Rows) */}
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
            Daftar Pengingat ({reminders.length})
          </h2>
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {reminders.map((r) => {
              const linkedNote = notes.find((n) => n.id === r.linkedNoteId);
              return (
                <div
                  key={r.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={r.isCompleted}
                      onChange={() => toggleReminderCompleted(r.id)}
                      aria-label={`Selesaikan pengingat ${r.title}`}
                      className="w-4 h-4 accent-[var(--color-primary)] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-medium ${
                          r.isCompleted
                            ? 'line-through text-[var(--color-muted-fg)]'
                            : 'text-[var(--color-fg)]'
                        }`}
                      >
                        {r.title}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-[var(--color-muted-fg)] flex flex-wrap items-center gap-2 mt-0.5">
                        <span>
                          Jadwal: {formatEditorialDate(r.remindAtMs)}
                        </span>
                        {linkedNote && (
                          <>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveNoteId(linkedNote.id);
                                setActiveSection('all-notes');
                              }}
                              className="font-sans text-[var(--color-primary)] hover:underline cursor-pointer"
                            >
                              Buka: {linkedNote.title}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteReminder(r.id)}
                    aria-label={`Hapus pengingat ${r.title}`}
                    className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real 7-Column Monthly Calendar Grid with Day Headers, Offsets & Month Navigation */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
              Kalender Bulanan (Klik Tanggal untuk Membuka Daily Note)
            </h2>

            {/* Month & Year Navigation (< Bulan Tahun > + Hari Ini) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGoToToday}
                className="px-2.5 py-1 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
              >
                Hari Ini
              </button>

              <div className="flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan Sebelumnya"
                  title="Bulan Sebelumnya"
                  className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 py-1 text-xs font-semibold font-editorial text-[var(--color-fg)] min-w-[128px] text-center">
                  {MONTH_NAMES_FULL[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan Berikutnya"
                  title="Bulan Berikutnya"
                  className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-l border-[var(--color-border)]">
            {/* 7 Day-of-Week Header Cells (Sen..Min) */}
            {DAY_HEADERS.map((dayLabel) => (
              <div
                key={dayLabel}
                className="py-2 px-2.5 border-r border-b border-[var(--color-border)] bg-[var(--color-surface)] text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--color-muted-fg)] text-center"
              >
                {dayLabel}
              </div>
            ))}

            {/* Leading Offset Empty Cells */}
            {Array.from({ length: firstDayOffset }, (_, idx) => (
              <div
                key={`empty-lead-${idx}`}
                aria-hidden="true"
                className="min-h-[82px] p-2.5 border-r border-b border-[var(--color-border)] bg-[var(--color-surface)]/40"
              />
            ))}

            {/* Actual Calendar Day Cells */}
            {calendarDays.map((d) => (
              <button
                key={d.dateKey}
                type="button"
                onClick={() => {
                  openOrCreateTodayDailyNote(d.dateKey);
                  setActiveSection('daily-notes');
                }}
                className={`min-h-[82px] text-left p-2.5 border-r border-b border-[var(--color-border)] transition-colors flex flex-col justify-between cursor-pointer ${
                  d.isToday
                    ? 'bg-[var(--color-secondary)] ring-1 ring-inset ring-[var(--color-primary)]'
                    : 'bg-[var(--color-bg)] hover:bg-[var(--color-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-mono tabular-nums">
                  <span
                    className={`font-bold ${
                      d.isToday ? 'text-[var(--color-primary)]' : 'text-[var(--color-fg)]'
                    }`}
                  >
                    {d.day} {MONTH_NAMES_SHORT[viewMonth]}
                  </span>
                  {d.isToday ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-sans font-semibold rounded bg-[var(--color-primary)] text-[var(--color-on-primary)]">
                      Hari Ini
                    </span>
                  ) : (
                    d.hasDailyNote && (
                      <span className="text-[10px] font-sans text-[var(--color-primary)] font-semibold">
                        Jurnal
                      </span>
                    )
                  )}
                </div>
                <div className="mt-2 space-y-0.5 text-[11px] text-[var(--color-muted-fg)]">
                  {d.isToday && d.hasDailyNote && (
                    <div className="text-[10px] font-semibold text-[var(--color-primary)]">
                      ✓ Jurnal Aktif
                    </div>
                  )}
                  {d.dayTasks.length > 0 && <div>{d.dayTasks.length} tugas</div>}
                  {d.dayReminders.length > 0 && <div>{d.dayReminders.length} pengingat</div>}
                  {!d.hasDailyNote && d.dayTasks.length === 0 && d.dayReminders.length === 0 && (
                    <div className="opacity-60">+ Buat Jurnal</div>
                  )}
                </div>
              </button>
            ))}

            {/* Trailing Offset Empty Cells */}
            {Array.from({ length: trailingEmptySlots }, (_, idx) => (
              <div
                key={`empty-trail-${idx}`}
                aria-hidden="true"
                className="min-h-[82px] p-2.5 border-r border-b border-[var(--color-border)] bg-[var(--color-surface)]/40"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 5. TEMPLATES VIEW (PRD §4.6) — Flat Hairline UI
 */
export function TemplatesView() {
  const { templates, createTemplate, applyTemplateToNewNote, deleteTemplate } =
    useWorkspace();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Riset & Akademik');
  const [desc, setDesc] = useState('');
  const [body, setBody] = useState('# Judul Catatan\n\n## Poin Utama\n\n- ');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !body.trim()) return;
    createTemplate({
      name,
      category,
      description: desc || 'Template catatan kustom.',
      markdownBody: body,
    });
    setName('');
    setDesc('');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto px-8 py-8 bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="border-b border-[var(--color-border)] pb-4">
          <h1 className="text-2xl font-bold font-editorial text-[var(--color-fg)]">
            Pustaka Template Catatan
          </h1>
          <p className="text-sm text-[var(--color-muted-fg)]">
            Gunakan struktur siap pakai untuk telaah literatur, jurnal harian, maupun keputusan
            arsitektur.
          </p>
        </div>

        {/* Templates Flat Hairline List */}
        <div className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)]">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="py-5 flex flex-col md:flex-row md:items-start justify-between gap-6"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-muted-fg)]">
                    {tpl.category}
                  </span>
                </div>
                <h3 className="text-base font-bold font-editorial text-[var(--color-fg)]">
                  {tpl.name}
                </h3>
                <p className="text-xs text-[var(--color-muted-fg)]">{tpl.description}</p>
                <pre className="py-2 pl-3 border-l-2 border-[var(--color-border)] font-mono text-[11px] text-[var(--color-muted-fg)] whitespace-pre-wrap">
                  {tpl.markdownBody}
                </pre>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => applyTemplateToNewNote(tpl.id)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:bg-[var(--color-surface)] text-[var(--color-fg)] cursor-pointer"
                >
                  <LayoutTemplate className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  <span>Gunakan Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteTemplate(tpl.id)}
                  aria-label={`Hapus template ${tpl.name}`}
                  className="p-1.5 text-[var(--color-muted-fg)] hover:text-[var(--color-destructive)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Create Custom Template Form (Flat Hairline Section) */}
        <form
          onSubmit={handleCreate}
          className="pt-2 space-y-4"
        >
          <h2 className="text-base font-bold font-editorial text-[var(--color-fg)]">
            Buat Template Baru
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label htmlFor="tpl-name" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Nama Template
              </label>
              <input
                id="tpl-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Ringkasan Wawancara..."
                className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>
            <div>
              <label htmlFor="tpl-cat" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Kategori
              </label>
              <input
                id="tpl-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>
            <div>
              <label htmlFor="tpl-desc" className="block text-xs text-[var(--color-muted-fg)] mb-1">
                Deskripsi
              </label>
              <input
                id="tpl-desc"
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Keterangan singkat..."
                className="w-full px-3 py-1.5 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tpl-body" className="block text-xs text-[var(--color-muted-fg)] mb-1">
              Kerangka Isi Markdown
            </label>
            <textarea
              id="tpl-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full p-3 font-mono text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
          >
            Simpan Template Baru
          </button>
        </form>
      </div>
    </div>
  );
}
