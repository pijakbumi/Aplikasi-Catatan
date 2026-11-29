import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../../services/firebase/config';
import {
  deleteAttachmentFromCloud,
  deleteFolderFromCloud,
  deleteNotebookFromCloud,
  deleteNoteFromCloud,
  deleteProjectFromCloud,
  deleteReminderFromCloud,
  deleteTagFromCloud,
  deleteTaskFromCloud,
  deleteTemplateFromCloud,
  ensureCloudUserProfile,
  fetchCloudWorkspaceData,
  saveFolderToCloud,
  saveNotebookToCloud,
  saveNoteLinkToCloud,
  saveNoteToCloud,
  saveProjectToCloud,
  saveReminderToCloud,
  saveTagToCloud,
  saveTaskToCloud,
  saveTemplateToCloud,
  updateAttachmentMetadataInCloud,
  updateCloudUserProfile,
  uploadAttachmentBinaryAndSaveMetadata,
} from '../../services/sync.service';
import {
  Attachment,
  ConflictRecord,
  EditorMode,
  Folder,
  NavigationSection,
  Note,
  Notebook,
  NoteLink,
  Project,
  Reminder,
  SaveStatus,
  SearchFilters,
  SimpulBackupBundle,
  Tag,
  Task,
  Template,
  ThemeMode,
  UserProfile,
  ViewLayout,
} from '../../types/simpul';
import {
  calculateWordCount,
  extractPlainTextFromTiptap,
  formatEditorialDate,
  markdownToTiptapJSON,
} from '../../utils/hybridCodec';
import {
  cleanupLinksForDeletedNote,
  propagateNoteTitleRename,
  syncNoteLinksForSource,
} from '../../utils/knowledgeGraph';
import { DEFAULT_SEARCH_FILTERS } from '../../utils/searchEngine';
import {
  FORBIDDEN_EXECUTABLE_MIMES,
  MAX_ATTACHMENT_SIZE_BYTES,
} from '../../utils/securityValidation';
import { buildSeedWorkspaceData } from '../../utils/seedData';
import { importMarkdownToNote, ImportReport, validateAndParseBackupJSON } from '../../utils/backupCodec';

const LOCAL_STORAGE_KEY = 'simpul_workspace_v1';

interface WorkspaceContextValue {
  // Auth & Profile
  firebaseUser: User | null;
  authReady: boolean;
  userProfile: UserProfile;
  isOnline: boolean;
  signInWithGoogle: () => Promise<void>;
  logoutUser: () => Promise<void>;
  updatePreferences: (prefs: Partial<Pick<UserProfile, 'displayName' | 'theme' | 'defaultEditorMode' | 'autosaveDelayMs'>>) => void;

  // UI Navigation & Layout
  activeSection: NavigationSection;
  setActiveSection: (sec: NavigationSection) => void;
  activeNoteId: string;
  setActiveNoteId: (id: string) => void;
  selectedNotebookFilter: string;
  setSelectedNotebookFilter: (id: string) => void;
  selectedFolderFilter: string;
  setSelectedFolderFilter: (id: string) => void;
  selectedTagFilter: string;
  setSelectedTagFilter: (id: string) => void;
  viewLayout: ViewLayout;
  setViewLayout: (layout: ViewLayout) => void;
  sortBy: 'updatedAt' | 'createdAt' | 'title';
  setSortBy: (sort: 'updatedAt' | 'createdAt' | 'title') => void;
  editorMode: EditorMode;
  setEditorMode: (mode: EditorMode) => void;
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  focusMode: boolean;
  setFocusMode: (focus: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;

  // Data Entities
  notes: Note[];
  activeNote: Note | null;
  notebooks: Notebook[];
  folders: Folder[];
  tags: Tag[];
  noteLinks: NoteLink[];
  attachments: Attachment[];
  tasks: Task[];
  projects: Project[];
  templates: Template[];
  reminders: Reminder[];

  // Save & Sync State
  saveStatus: SaveStatus;
  lastSavedAt: string;
  conflicts: ConflictRecord[];
  resolveConflict: (conflictId: string, resolution: 'keep-local' | 'use-remote' | 'fork-both') => void;
  flushPendingSave: () => Promise<void>;
  retrySave: () => Promise<void>;

  // Search Filters
  searchFilters: SearchFilters;
  setSearchFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;

  // Notes Operations
  createNote: (params?: {
    title?: string;
    markdown?: string;
    notebookId?: string;
    folderId?: string;
    projectId?: string;
    tagIds?: string[];
    isDailyNote?: boolean;
    dailyDateKey?: string;
    keepCurrentActive?: boolean;
  }) => Note;
  updateNoteDraft: (noteId: string, updates: { title?: string; markdownContent?: string }) => void;
  updateNoteMetadata: (
    noteId: string,
    updates: Partial<Pick<Note, 'notebookId' | 'folderId' | 'projectId' | 'tagIds' | 'isPinned' | 'isFavorite' | 'isArchived'>>
  ) => void;
  duplicateNote: (noteId: string) => Note | null;
  moveNoteToTrash: (noteId: string) => void;
  restoreNoteFromTrash: (noteId: string) => void;
  permanentlyDeleteNote: (noteId: string) => void;
  openOrCreateNoteByTitle: (targetTitle: string, targetNoteId?: string) => void;
  createLinkedNoteInBackground: (targetTitle: string) => Note;
  openOrCreateTodayDailyNote: (dateKey?: string) => Note;

  // Organization Operations
  createNotebook: (name: string, description: string, color?: string) => Notebook;
  updateNotebook: (id: string, updates: Partial<Pick<Notebook, 'name' | 'description' | 'color'>>) => void;
  deleteNotebook: (id: string) => void;
  createFolder: (name: string, notebookId: string, parentFolderId?: string) => Folder;
  deleteFolder: (id: string) => void;
  createTag: (name: string, color?: string) => Tag;
  deleteTag: (id: string) => void;

  // Digital Library Operations
  uploadAttachment: (file: File, linkedNoteId?: string) => Promise<Attachment>;
  renameAttachment: (attachmentId: string, newDisplayName: string) => void;
  toggleAttachmentNoteLink: (attachmentId: string, noteId: string) => void;
  deleteAttachment: (attachmentId: string) => void;

  // Productivity Operations
  createTask: (params: {
    title: string;
    description?: string;
    priority?: Task['priority'];
    dueDateMs?: number;
    linkedNoteId?: string;
    projectId?: string;
  }) => Task;
  updateTask: (taskId: string, updates: Partial<Omit<Task, 'id' | 'ownerId' | 'createdAt'>>) => void;
  deleteTask: (taskId: string) => void;
  createProject: (name: string, description: string, color?: string) => Project;
  updateProject: (projectId: string, updates: Partial<Pick<Project, 'name' | 'description' | 'status' | 'color'>>) => void;
  deleteProject: (projectId: string) => void;
  createTemplate: (params: { name: string; description: string; category: string; markdownBody: string; defaultTagIds?: string[] }) => Template;
  applyTemplateToNewNote: (templateId: string) => Note | null;
  deleteTemplate: (templateId: string) => void;
  createReminder: (params: { title: string; remindAtMs: number; linkedNoteId?: string; linkedTaskId?: string }) => Reminder;
  toggleReminderCompleted: (reminderId: string) => void;
  deleteReminder: (reminderId: string) => void;

  // Data Backup & Restore
  importBackupJSON: (rawJson: string, mode: 'merge' | 'overwrite') => ImportReport;
  importMarkdownFile: (rawMarkdown: string, fileName: string) => Note;
  resetAllWorkspaceData: () => void;

  // Status feedback message
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Load initial local cache or deterministic seed
  const initialBundle = useMemo(() => {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.notes) && parsed.notes.length > 0) {
          parsed.notes = parsed.notes.map((n: Note) => ({
            ...n,
            title:
              n.id === 'note_daily_today' && n.title === 'Jurnal Harian: 28 November 2026'
                ? 'Jurnal Harian: 28 Nov 2026'
                : n.title,
            plainText: n.content ? extractPlainTextFromTiptap(n.content) : n.plainText,
          }));
          return parsed as SimpulBackupBundle['data'] & { profile?: UserProfile };
        }
      }
    } catch {
      // ignore corrupted cache
    }
    return buildSeedWorkspaceData('local_user');
  }, []);

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const savedProfile = (initialBundle as { profile?: UserProfile }).profile;
    return (
      savedProfile || {
        uid: 'local_user',
        displayName: 'Peneliti & Penulis Independen',
        email: 'workspace@simpul.local',
        theme: 'light',
        defaultEditorMode: 'richtext',
        autosaveDelayMs: 900,
        createdAt: '2026-11-28T07:00:00.000Z',
        updatedAt: '2026-11-28T07:00:00.000Z',
      }
    );
  });

  const [notes, setNotes] = useState<Note[]>(initialBundle.notes);
  const [notebooks, setNotebooks] = useState<Notebook[]>(initialBundle.notebooks);
  const [folders, setFolders] = useState<Folder[]>(initialBundle.folders);
  const [tags, setTags] = useState<Tag[]>(initialBundle.tags);
  const [noteLinks, setNoteLinks] = useState<NoteLink[]>(initialBundle.noteLinks);
  const [attachments, setAttachments] = useState<Attachment[]>(initialBundle.attachments);
  const [tasks, setTasks] = useState<Task[]>(initialBundle.tasks);
  const [projects, setProjects] = useState<Project[]>(initialBundle.projects);
  const [templates, setTemplates] = useState<Template[]>(initialBundle.templates);
  const [reminders, setReminders] = useState<Reminder[]>(initialBundle.reminders);

  // Navigation & View state
  const [activeSection, setActiveSection] = useState<NavigationSection>('all-notes');
  const [activeNoteId, setActiveNoteId] = useState<string>(
    initialBundle.notes.find((n) => !n.isDeleted)?.id || ''
  );
  const [selectedNotebookFilter, setSelectedNotebookFilter] = useState<string>('');
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('list');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'createdAt' | 'title'>('updatedAt');
  const [editorMode, setEditorMode] = useState<EditorMode>(userProfile.defaultEditorMode);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState<boolean>(false);

  // Save, Sync & Conflicts
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string>(new Date().toISOString());
  const [conflicts, setConflicts] = useState<ConflictRecord[]>([]);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>(DEFAULT_SEARCH_FILTERS);
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Metodologi Penelitian',
    'Zettelkasten',
    'Arsitektur Cloud',
  ]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Theme class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (userProfile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userProfile.theme]);

  // Network online/offline listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSaveStatus('saved');
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSaveStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Global keyboard shortcuts (Ctrl/Cmd + K for Command Palette, Ctrl/Cmd + Shift + N for Quick Capture)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persist local cache automatically for offline resilience & recovery
  useEffect(() => {
    try {
      const payload = {
        profile: userProfile,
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
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings in private mode
    }
  }, [
    userProfile,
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
  ]);

  // Firebase Auth listener & Cloud synchronization bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        const uid = user.uid;
        try {
          const cloudProfile = await ensureCloudUserProfile(
            {
              uid,
              displayName: user.displayName || 'Pengguna SIMPUL',
              email: user.email || 'user@simpul.app',
              theme: userProfile.theme,
              defaultEditorMode: userProfile.defaultEditorMode,
              autosaveDelayMs: userProfile.autosaveDelayMs,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            Boolean(user.emailVerified)
          );
          setUserProfile(cloudProfile);

          const cloudData = await fetchCloudWorkspaceData(uid);
          if (cloudData && cloudData.notes.length > 0) {
            setNotes(cloudData.notes);
            setNotebooks(cloudData.notebooks);
            setFolders(cloudData.folders);
            setTags(cloudData.tags);
            setNoteLinks(cloudData.noteLinks);
            setAttachments(cloudData.attachments);
            setTasks(cloudData.tasks);
            setProjects(cloudData.projects);
            setTemplates(cloudData.templates);
            setReminders(cloudData.reminders);
            setActiveNoteId(cloudData.notes.find((n) => !n.isDeleted)?.id || '');
            showToast('Data ruang kerja berhasil disinkronkan dari Cloud Firestore.');
          } else {
            // Seed user's empty cloud account with initial data owned by uid
            const seeded = buildSeedWorkspaceData(uid);
            setNotes(seeded.notes);
            setNotebooks(seeded.notebooks);
            setFolders(seeded.folders);
            setTags(seeded.tags);
            setNoteLinks(seeded.noteLinks);
            setAttachments(seeded.attachments);
            setTasks(seeded.tasks);
            setProjects(seeded.projects);
            setTemplates(seeded.templates);
            setReminders(seeded.reminders);

            await Promise.all([
              ...seeded.notebooks.map((nb) => saveNotebookToCloud(uid, nb)),
              ...seeded.folders.map((fld) => saveFolderToCloud(uid, fld)),
              ...seeded.tags.map((tg) => saveTagToCloud(uid, tg)),
              ...seeded.notes.map((nt) => saveNoteToCloud(uid, nt, true)),
              ...seeded.noteLinks.map((lnk) => saveNoteLinkToCloud(uid, lnk)),
              ...seeded.projects.map((pr) => saveProjectToCloud(uid, pr)),
              ...seeded.tasks.map((tsk) => saveTaskToCloud(uid, tsk)),
              ...seeded.templates.map((tpl) => saveTemplateToCloud(uid, tpl)),
              ...seeded.reminders.map((rem) => saveReminderToCloud(uid, rem)),
            ]);
            showToast('Ruang kerja Cloud Firestore berhasil diinisialisasi.');
          }
        } catch (err) {
          console.error('Cloud bootstrap error:', err);
          setSaveStatus('error');
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      showToast(
        error instanceof Error
          ? `Gagal masuk dengan Google: ${error.message}`
          : 'Gagal masuk dengan Google.'
      );
    }
  }, [showToast]);

  const logoutUser = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Berhasil keluar dari sesi akun.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Gagal keluar.');
    }
  }, [showToast]);

  const updatePreferences = useCallback(
    (
      prefs: Partial<
        Pick<UserProfile, 'displayName' | 'theme' | 'defaultEditorMode' | 'autosaveDelayMs'>
      >
    ) => {
      setUserProfile((prev) => {
        const next: UserProfile = {
          ...prev,
          ...prefs,
          updatedAt: new Date().toISOString(),
        };
        if (prefs.defaultEditorMode) {
          setEditorMode(prefs.defaultEditorMode);
        }
        if (firebaseUser) {
          updateCloudUserProfile(firebaseUser.uid, {
            displayName: next.displayName,
            email: next.email,
            theme: next.theme,
            defaultEditorMode: next.defaultEditorMode,
            autosaveDelayMs: next.autosaveDelayMs,
          }).catch((e) => console.error('Failed to sync profile:', e));
        }
        return next;
      });
      showToast('Preferensi ruang kerja disimpan.');
    },
    [firebaseUser, showToast]
  );

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) || null,
    [notes, activeNoteId]
  );

  // Debounced autosave queue with monotonically increasing sequence counter
  // so older saves never overwrite newer edits (PRD §9.1–9.3)
  const autosaveTimerRef = useRef<number | null>(null);
  const pendingNoteRef = useRef<Note | null>(null);
  const lastFailedNoteRef = useRef<Note | null>(null);
  const dirtyNoteIdsRef = useRef<Set<string>>(new Set());
  const saveSeqRef = useRef<number>(0);

  const commitNoteSave = useCallback(
    async (noteToSave: Note) => {
      const currentSeq = ++saveSeqRef.current;
      const nowIso = new Date().toISOString();
      const wasDirty = dirtyNoteIdsRef.current.has(noteToSave.id);
      dirtyNoteIdsRef.current.delete(noteToSave.id);

      const nextRevision = wasDirty ? noteToSave.revision + 1 : noteToSave.revision;
      const savedSnapshot: Note = {
        ...noteToSave,
        revision: nextRevision,
        updatedAt: nowIso,
      };

      // Increment revision in state when the save actually commits
      if (wasDirty) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === savedSnapshot.id
              ? {
                  ...n,
                  revision: Math.max(n.revision + 1, nextRevision),
                  updatedAt: nowIso,
                }
              : n
          )
        );
      }

      if (!isOnline) {
        setSaveStatus('offline');
        lastFailedNoteRef.current = savedSnapshot;
        return;
      }
      setSaveStatus('saving');

      try {
        if (firebaseUser) {
          const result = await saveNoteToCloud(firebaseUser.uid, savedSnapshot, false);
          if (currentSeq !== saveSeqRef.current) return; // superseded by newer save
          if (result.conflictDetected && result.remoteNote) {
            setConflicts((prev) => [
              ...prev.filter((c) => c.noteId !== savedSnapshot.id),
              {
                id: `conflict_${savedSnapshot.id}_${Date.now()}`,
                noteId: savedSnapshot.id,
                noteTitle: savedSnapshot.title,
                localMarkdown: savedSnapshot.markdownContent,
                remoteMarkdown: result.remoteNote!.markdownContent,
                localRevision: savedSnapshot.revision,
                remoteRevision: result.remoteNote!.revision,
                detectedAt: new Date().toISOString(),
              },
            ]);
            lastFailedNoteRef.current = savedSnapshot;
            setSaveStatus('error');
            showToast('Konflik revisi terdeteksi. Tinjau pemulihan versi.');
            return;
          }
        }
        if (currentSeq === saveSeqRef.current) {
          setSaveStatus('saved');
          setLastSavedAt(nowIso);
          pendingNoteRef.current = null;
          lastFailedNoteRef.current = null;
        }
      } catch (err) {
        console.error('Autosave error:', err);
        if (currentSeq === saveSeqRef.current) {
          lastFailedNoteRef.current = savedSnapshot;
          setSaveStatus('error');
        }
      }
    },
    [firebaseUser, isOnline, showToast]
  );

  const flushPendingSave = useCallback(async () => {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    if (pendingNoteRef.current) {
      const note = pendingNoteRef.current;
      pendingNoteRef.current = null;
      await commitNoteSave(note);
    }
  }, [commitNoteSave]);

  const retrySave = useCallback(async () => {
    const candidate = lastFailedNoteRef.current || pendingNoteRef.current || activeNote;
    if (!candidate) {
      setSaveStatus(isOnline ? 'saved' : 'offline');
      return;
    }
    dirtyNoteIdsRef.current.add(candidate.id);
    await commitNoteSave(candidate);
  }, [activeNote, commitNoteSave, isOnline]);

  // Wrapped setters that automatically flush pending saves on note switch, section switch, or editor mode switch (PRD §9.1)
  const handleSetActiveNoteId = useCallback(
    (nextId: string) => {
      if (nextId !== activeNoteId && pendingNoteRef.current) {
        void flushPendingSave();
      }
      setActiveNoteId(nextId);
    },
    [activeNoteId, flushPendingSave]
  );

  const handleSetActiveSection = useCallback(
    (nextSec: NavigationSection) => {
      if (nextSec !== activeSection && pendingNoteRef.current) {
        void flushPendingSave();
      }
      setActiveSection(nextSec);
    },
    [activeSection, flushPendingSave]
  );

  const handleSetEditorMode = useCallback(
    (nextMode: EditorMode) => {
      if (nextMode !== editorMode && pendingNoteRef.current) {
        void flushPendingSave();
      }
      setEditorMode(nextMode);
    },
    [editorMode, flushPendingSave]
  );

  const updateNoteDraft = useCallback(
    (noteId: string, updates: { title?: string; markdownContent?: string }) => {
      setSaveStatus(isOnline ? 'saving' : 'offline');

      setNotes((prevNotes) => {
        const target = prevNotes.find((n) => n.id === noteId);
        if (!target) return prevNotes;

        const oldTitle = target.title;
        const nextTitle =
          updates.title !== undefined ? updates.title || 'Catatan Tanpa Judul' : target.title;
        const titleChanged = nextTitle.trim() !== oldTitle.trim();

        const titleToIdMap = new Map<string, string>();
        for (const n of prevNotes) {
          if (!n.isDeleted) {
            const t = n.id === noteId ? nextTitle : n.title;
            titleToIdMap.set(t.trim().toLowerCase(), n.id);
          }
        }

        const nextMarkdown =
          updates.markdownContent !== undefined ? updates.markdownContent : target.markdownContent;
        const nextAst = markdownToTiptapJSON(nextMarkdown, titleToIdMap, target.content);
        const nextPlain = extractPlainTextFromTiptap(nextAst);
        const nextWordCount = calculateWordCount(nextPlain);

        const updatedNote: Note = {
          ...target,
          title: nextTitle,
          content: nextAst,
          markdownContent: nextMarkdown,
          plainText: nextPlain,
          wordCount: nextWordCount,
          updatedAt: new Date().toISOString(),
        };

        let nextNotesList = prevNotes.map((n) => (n.id === noteId ? updatedNote : n));
        if (titleChanged) {
          nextNotesList = propagateNoteTitleRename(noteId, nextTitle, nextNotesList, oldTitle);
        }

        // Recompute NoteLinks for this source note
        setNoteLinks((prevLinks) => {
          const synced = syncNoteLinksForSource(
            updatedNote,
            nextNotesList,
            prevLinks,
            firebaseUser?.uid || userProfile.uid
          );
          if (firebaseUser) {
            const newSourceLinks = synced.filter((l) => l.sourceNoteId === noteId);
            for (const lnk of newSourceLinks) {
              saveNoteLinkToCloud(firebaseUser.uid, lnk).catch(() => {});
            }
          }
          return synced;
        });

        dirtyNoteIdsRef.current.add(noteId);
        pendingNoteRef.current = updatedNote;
        if (autosaveTimerRef.current) {
          window.clearTimeout(autosaveTimerRef.current);
        }
        autosaveTimerRef.current = window.setTimeout(() => {
          commitNoteSave(updatedNote);
        }, userProfile.autosaveDelayMs || 900);

        return nextNotesList;
      });
    },
    [commitNoteSave, firebaseUser, isOnline, userProfile.autosaveDelayMs, userProfile.uid]
  );

  const createNote = useCallback(
    (params?: {
      title?: string;
      markdown?: string;
      notebookId?: string;
      folderId?: string;
      projectId?: string;
      tagIds?: string[];
      isDailyNote?: boolean;
      dailyDateKey?: string;
      keepCurrentActive?: boolean;
    }): Note => {
      if (!params?.keepCurrentActive && pendingNoteRef.current) {
        void flushPendingSave();
      }
      const ownerId = firebaseUser?.uid || userProfile.uid;
      const now = new Date().toISOString();
      const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const title = (params?.title || 'Catatan Baru').trim();
      const markdown = params?.markdown ?? '';

      const titleToIdMap = new Map<string, string>();
      for (const n of notes) {
        if (!n.isDeleted) titleToIdMap.set(n.title.trim().toLowerCase(), n.id);
      }
      const ast = markdownToTiptapJSON(markdown, titleToIdMap);
      const plainText = extractPlainTextFromTiptap(ast);

      const newNote: Note = {
        id,
        ownerId,
        title,
        content: ast,
        markdownContent: markdown,
        plainText,
        contentFormat: 'tiptap-json',
        notebookId: params?.notebookId ?? (selectedNotebookFilter || notebooks[0]?.id || ''),
        folderId: params?.folderId ?? (selectedFolderFilter || ''),
        projectId: params?.projectId ?? '',
        tagIds: params?.tagIds ?? (selectedTagFilter ? [selectedTagFilter] : []),
        isPinned: false,
        isFavorite: false,
        isArchived: false,
        isDeleted: false,
        isDailyNote: Boolean(params?.isDailyNote),
        dailyDateKey: params?.dailyDateKey || '',
        revision: 1,
        wordCount: calculateWordCount(plainText),
        createdAt: now,
        updatedAt: now,
      };

      setNotes((prev) => {
        const nextList = [newNote, ...prev];
        setNoteLinks((prevLinks) =>
          syncNoteLinksForSource(newNote, nextList, prevLinks, ownerId)
        );
        return nextList;
      });
      if (!params?.keepCurrentActive) {
        setActiveNoteId(newNote.id);
      }

      if (firebaseUser) {
        saveNoteToCloud(firebaseUser.uid, newNote, true).catch((e) =>
          console.error('Failed to create note in cloud:', e)
        );
      }
      setSaveStatus(isOnline ? 'saved' : 'offline');
      setLastSavedAt(now);
      return newNote;
    },
    [
      firebaseUser,
      flushPendingSave,
      isOnline,
      notebooks,
      notes,
      selectedFolderFilter,
      selectedNotebookFilter,
      selectedTagFilter,
      userProfile.uid,
    ]
  );

  const updateNoteMetadata = useCallback(
    (
      noteId: string,
      updates: Partial<
        Pick<
          Note,
          | 'notebookId'
          | 'folderId'
          | 'projectId'
          | 'tagIds'
          | 'isPinned'
          | 'isFavorite'
          | 'isArchived'
        >
      >
    ) => {
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== noteId) return n;
          const updated: Note = {
            ...n,
            ...updates,
            revision: n.revision + 1,
            updatedAt: new Date().toISOString(),
          };
          if (firebaseUser) {
            saveNoteToCloud(firebaseUser.uid, updated, false).catch((e) =>
              console.error('Failed metadata sync:', e)
            );
          }
          return updated;
        })
      );
      setLastSavedAt(new Date().toISOString());
    },
    [firebaseUser]
  );

  const duplicateNote = useCallback(
    (noteId: string): Note | null => {
      const orig = notes.find((n) => n.id === noteId);
      if (!orig) return null;
      const copy = createNote({
        title: `${orig.title} (Salinan)`,
        markdown: orig.markdownContent,
        notebookId: orig.notebookId,
        folderId: orig.folderId,
        projectId: orig.projectId,
        tagIds: [...orig.tagIds],
      });
      showToast(`Catatan "${orig.title}" berhasil diduplikasi.`);
      return copy;
    },
    [createNote, notes, showToast]
  );

  const moveNoteToTrash = useCallback(
    (noteId: string) => {
      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== noteId) return n;
          const trashed: Note = {
            ...n,
            isDeleted: true,
            isPinned: false,
            revision: n.revision + 1,
            updatedAt: new Date().toISOString(),
          };
          if (firebaseUser) {
            saveNoteToCloud(firebaseUser.uid, trashed, false).catch(() => {});
          }
          return trashed;
        })
      );
      setNoteLinks((prev) => cleanupLinksForDeletedNote(noteId, prev));
      showToast('Catatan dipindahkan ke Sampah.');
    },
    [firebaseUser, showToast]
  );

  const restoreNoteFromTrash = useCallback(
    (noteId: string) => {
      setNotes((prev) => {
        const nextList = prev.map((n) => {
          if (n.id !== noteId) return n;
          const restored: Note = {
            ...n,
            isDeleted: false,
            revision: n.revision + 1,
            updatedAt: new Date().toISOString(),
          };
          if (firebaseUser) {
            saveNoteToCloud(firebaseUser.uid, restored, false).catch(() => {});
          }
          return restored;
        });
        const restoredNote = nextList.find((n) => n.id === noteId);
        if (restoredNote) {
          setNoteLinks((prevLinks) =>
            syncNoteLinksForSource(
              restoredNote,
              nextList,
              prevLinks,
              firebaseUser?.uid || userProfile.uid
            )
          );
        }
        return nextList;
      });
      showToast('Catatan dipulihkan dari Sampah.');
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const permanentlyDeleteNote = useCallback(
    (noteId: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setNoteLinks((prev) => cleanupLinksForDeletedNote(noteId, prev));
      if (activeNoteId === noteId) {
        const remaining = notes.find((n) => n.id !== noteId && !n.isDeleted);
        setActiveNoteId(remaining?.id || '');
      }
      if (firebaseUser) {
        deleteNoteFromCloud(firebaseUser.uid, noteId).catch(() => {});
      }
      showToast('Catatan dihapus secara permanen.');
    },
    [activeNoteId, firebaseUser, notes, showToast]
  );

  const openOrCreateNoteByTitle = useCallback(
    (targetTitle: string, targetNoteId?: string) => {
      if (pendingNoteRef.current) {
        void flushPendingSave();
      }
      // 1. Always prioritize permanent targetNoteId first (remains connected even if target title changed!)
      if (targetNoteId) {
        const byId = notes.find((n) => !n.isDeleted && n.id === targetNoteId);
        if (byId) {
          setActiveNoteId(byId.id);
          setActiveSection('all-notes');
          return;
        }
      }
      // 2. Fallback to exact title lookup
      const clean = targetTitle.trim();
      if (!clean) return;
      const existing = notes.find(
        (n) => !n.isDeleted && n.title.trim().toLowerCase() === clean.toLowerCase()
      );
      if (existing) {
        setActiveNoteId(existing.id);
        setActiveSection('all-notes');
      } else {
        const created = createNote({
          title: clean,
          markdown: '',
        });
        setActiveNoteId(created.id);
        setActiveSection('all-notes');
        showToast(`Catatan baru "${clean}" dibuat dari Wikilink.`);
      }
    },
    [createNote, flushPendingSave, notes, showToast]
  );

  const createLinkedNoteInBackground = useCallback(
    (targetTitle: string): Note => {
      const clean = targetTitle.trim() || 'Catatan Baru';
      const existing = notes.find(
        (n) => !n.isDeleted && n.title.trim().toLowerCase() === clean.toLowerCase()
      );
      if (existing) return existing;
      const created = createNote({
        title: clean,
        markdown: '',
        keepCurrentActive: true,
      });
      showToast(`Catatan baru "${clean}" dibuat dan ditautkan.`);
      return created;
    },
    [createNote, notes, showToast]
  );

  const openOrCreateTodayDailyNote = useCallback(
    (dateKey?: string): Note => {
      const targetKey = dateKey || new Date().toISOString().slice(0, 10);
      const formattedDate = formatEditorialDate(targetKey);
      const existing = notes.find(
        (n) => !n.isDeleted && n.isDailyNote && n.dailyDateKey === targetKey
      );
      if (existing) {
        setActiveNoteId(existing.id);
        return existing;
      }
      const journalNb =
        notebooks.find((nb) => nb.name.toLowerCase().includes('jurnal')) || notebooks[0];
      const journalTag = tags.find((t) => t.name.includes('jurnal'));
      const created = createNote({
        title: `Jurnal Harian: ${formattedDate}`,
        notebookId: journalNb?.id || '',
        tagIds: journalTag ? [journalTag.id] : [],
        isDailyNote: true,
        dailyDateKey: targetKey,
        markdown: [
          '## Fokus & Prioritas Hari Ini',
          '',
          '- [ ] Prioritas utama 1',
          '- [ ] Prioritas utama 2',
          '',
          '## Catatan & Gagasan',
          '',
          'Hubungkan pemikiran hari ini dengan [[Metodologi Penelitian]].',
        ].join('\n'),
      });
      showToast(`Daily Note ${formattedDate} siap ditulis.`);
      return created;
    },
    [createNote, notebooks, notes, showToast, tags]
  );

  const resolveConflict = useCallback(
    (conflictId: string, resolution: 'keep-local' | 'use-remote' | 'fork-both') => {
      const conflict = conflicts.find((c) => c.id === conflictId);
      if (!conflict) return;

      if (resolution === 'keep-local') {
        updateNoteDraft(conflict.noteId, { markdownContent: conflict.localMarkdown });
      } else if (resolution === 'use-remote') {
        updateNoteDraft(conflict.noteId, { markdownContent: conflict.remoteMarkdown });
      } else if (resolution === 'fork-both') {
        createNote({
          title: `${conflict.noteTitle} (Versi Pemulihan Konflik)`,
          markdown: conflict.localMarkdown,
        });
        updateNoteDraft(conflict.noteId, { markdownContent: conflict.remoteMarkdown });
      }
      setConflicts((prev) => prev.filter((c) => c.id !== conflictId));
      setSaveStatus('saved');
      showToast('Konflik revisi berhasil diselesaikan.');
    },
    [conflicts, createNote, showToast, updateNoteDraft]
  );

  // Organization actions
  const createNotebook = useCallback(
    (name: string, description: string, color = '#1E4631'): Notebook => {
      const now = new Date().toISOString();
      const nb: Notebook = {
        id: `nb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        name: name.trim(),
        description: description.trim(),
        color,
        icon: 'BookOpen',
        createdAt: now,
        updatedAt: now,
      };
      setNotebooks((prev) => [...prev, nb]);
      if (firebaseUser) saveNotebookToCloud(firebaseUser.uid, nb).catch(() => {});
      showToast(`Notebook "${nb.name}" dibuat.`);
      return nb;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const updateNotebook = useCallback(
    (id: string, updates: Partial<Pick<Notebook, 'name' | 'description' | 'color'>>) => {
      setNotebooks((prev) =>
        prev.map((nb) => {
          if (nb.id !== id) return nb;
          const next = { ...nb, ...updates, updatedAt: new Date().toISOString() };
          if (firebaseUser) saveNotebookToCloud(firebaseUser.uid, next).catch(() => {});
          return next;
        })
      );
    },
    [firebaseUser]
  );

  const deleteNotebook = useCallback(
    (id: string) => {
      setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
      setNotes((prev) =>
        prev.map((n) => (n.notebookId === id ? { ...n, notebookId: '' } : n))
      );
      if (selectedNotebookFilter === id) setSelectedNotebookFilter('');
      if (firebaseUser) deleteNotebookFromCloud(firebaseUser.uid, id).catch(() => {});
      showToast('Notebook dihapus.');
    },
    [firebaseUser, selectedNotebookFilter, showToast]
  );

  const createFolder = useCallback(
    (name: string, notebookId: string, parentFolderId = ''): Folder => {
      const now = new Date().toISOString();
      const folder: Folder = {
        id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        name: name.trim(),
        notebookId,
        parentFolderId,
        createdAt: now,
        updatedAt: now,
      };
      setFolders((prev) => [...prev, folder]);
      if (firebaseUser) saveFolderToCloud(firebaseUser.uid, folder).catch(() => {});
      showToast(`Folder "${folder.name}" dibuat.`);
      return folder;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const deleteFolder = useCallback(
    (id: string) => {
      setFolders((prev) => prev.filter((f) => f.id !== id && f.parentFolderId !== id));
      setNotes((prev) => prev.map((n) => (n.folderId === id ? { ...n, folderId: '' } : n)));
      if (selectedFolderFilter === id) setSelectedFolderFilter('');
      if (firebaseUser) deleteFolderFromCloud(firebaseUser.uid, id).catch(() => {});
      showToast('Folder dihapus.');
    },
    [firebaseUser, selectedFolderFilter, showToast]
  );

  const createTag = useCallback(
    (name: string, color = '#1E4631'): Tag => {
      const clean = name.trim().toLowerCase().replace(/\s+/g, '-');
      const existing = tags.find((t) => t.name.toLowerCase() === clean);
      if (existing) return existing;
      const tag: Tag = {
        id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        name: clean,
        color,
        createdAt: new Date().toISOString(),
      };
      setTags((prev) => [...prev, tag]);
      if (firebaseUser) saveTagToCloud(firebaseUser.uid, tag).catch(() => {});
      showToast(`Tag #${tag.name} ditambahkan.`);
      return tag;
    },
    [firebaseUser, showToast, tags, userProfile.uid]
  );

  const deleteTag = useCallback(
    (id: string) => {
      setTags((prev) => prev.filter((t) => t.id !== id));
      setNotes((prev) =>
        prev.map((n) => ({ ...n, tagIds: n.tagIds.filter((tid) => tid !== id) }))
      );
      if (selectedTagFilter === id) setSelectedTagFilter('');
      if (firebaseUser) deleteTagFromCloud(firebaseUser.uid, id).catch(() => {});
      showToast('Tag dihapus.');
    },
    [firebaseUser, selectedTagFilter, showToast]
  );

  // Digital Library actions
  const uploadAttachment = useCallback(
    async (file: File, linkedNoteId?: string): Promise<Attachment> => {
      if (file.size <= 0 || file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        throw new Error('Ukuran file melebihi batas maksimum 25 MB.');
      }
      const lowerName = file.name.toLowerCase();
      if (
        FORBIDDEN_EXECUTABLE_MIMES.has(file.type) ||
        lowerName.endsWith('.exe') ||
        lowerName.endsWith('.bat') ||
        lowerName.endsWith('.sh')
      ) {
        throw new Error('File executable tidak diizinkan demi keamanan.');
      }

      const ownerId = firebaseUser?.uid || userProfile.uid;
      const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const mimeType = file.type || 'application/octet-stream';
      const localUrl = URL.createObjectURL(file);

      let textPreview = '';
      if (
        mimeType.startsWith('text/') ||
        mimeType === 'application/json' ||
        lowerName.endsWith('.md') ||
        lowerName.endsWith('.txt') ||
        lowerName.endsWith('.csv')
      ) {
        try {
          textPreview = (await file.text()).slice(0, 15000);
        } catch {
          textPreview = '';
        }
      }

      const baseAttachment: Attachment = {
        id,
        ownerId,
        fileName: file.name.slice(0, 255),
        displayName: file.name.slice(0, 255),
        mimeType,
        size: file.size,
        storagePath: `users/${ownerId}/attachments/${id}/${file.name.slice(0, 180)}`,
        downloadUrl: localUrl,
        textPreview,
        linkedNoteIds: linkedNoteId ? [linkedNoteId] : [],
        createdAt: new Date().toISOString(),
      };

      const saved = await uploadAttachmentBinaryAndSaveMetadata(
        ownerId,
        file,
        baseAttachment,
        Boolean(firebaseUser)
      );

      setAttachments((prev) => [saved, ...prev]);
      showToast(`Lampiran "${saved.displayName}" berhasil diunggah.`);
      return saved;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const renameAttachment = useCallback(
    (attachmentId: string, newDisplayName: string) => {
      const clean = newDisplayName.trim();
      if (!clean) return;
      setAttachments((prev) =>
        prev.map((att) => {
          if (att.id !== attachmentId) return att;
          const updated = { ...att, displayName: clean.slice(0, 255) };
          if (firebaseUser) updateAttachmentMetadataInCloud(firebaseUser.uid, updated).catch(() => {});
          return updated;
        })
      );
      showToast('Nama tampilan file diperbarui.');
    },
    [firebaseUser, showToast]
  );

  const toggleAttachmentNoteLink = useCallback(
    (attachmentId: string, noteId: string) => {
      setAttachments((prev) =>
        prev.map((att) => {
          if (att.id !== attachmentId) return att;
          const exists = att.linkedNoteIds.includes(noteId);
          const nextLinked = exists
            ? att.linkedNoteIds.filter((id) => id !== noteId)
            : [...att.linkedNoteIds, noteId];
          const updated = { ...att, linkedNoteIds: nextLinked };
          if (firebaseUser) updateAttachmentMetadataInCloud(firebaseUser.uid, updated).catch(() => {});
          return updated;
        })
      );
    },
    [firebaseUser]
  );

  const deleteAttachment = useCallback(
    (attachmentId: string) => {
      const target = attachments.find((a) => a.id === attachmentId);
      setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
      if (target && firebaseUser) {
        deleteAttachmentFromCloud(firebaseUser.uid, target).catch(() => {});
      }
      showToast('File dihapus dari Digital Library.');
    },
    [attachments, firebaseUser, showToast]
  );

  // Productivity actions
  const createTask = useCallback(
    (params: {
      title: string;
      description?: string;
      priority?: Task['priority'];
      dueDateMs?: number;
      linkedNoteId?: string;
      projectId?: string;
    }): Task => {
      const now = new Date().toISOString();
      const task: Task = {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        title: params.title.trim(),
        description: (params.description || '').trim(),
        status: 'todo',
        priority: params.priority || 'medium',
        dueDateMs: params.dueDateMs || 0,
        linkedNoteId: params.linkedNoteId || '',
        projectId: params.projectId || '',
        checklist: [],
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [task, ...prev]);
      if (firebaseUser) saveTaskToCloud(firebaseUser.uid, task).catch(() => {});
      showToast(`Tugas "${task.title}" dibuat.`);
      return task;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const updateTask = useCallback(
    (taskId: string, updates: Partial<Omit<Task, 'id' | 'ownerId' | 'createdAt'>>) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const updated: Task = {
            ...t,
            ...updates,
            updatedAt: new Date().toISOString(),
          };
          if (firebaseUser) saveTaskToCloud(firebaseUser.uid, updated).catch(() => {});
          return updated;
        })
      );
    },
    [firebaseUser]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (firebaseUser) deleteTaskFromCloud(firebaseUser.uid, taskId).catch(() => {});
      showToast('Tugas dihapus.');
    },
    [firebaseUser, showToast]
  );

  const createProject = useCallback(
    (name: string, description: string, color = '#1E4631'): Project => {
      const now = new Date().toISOString();
      const project: Project = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        name: name.trim(),
        description: description.trim(),
        status: 'active',
        color,
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => [...prev, project]);
      if (firebaseUser) saveProjectToCloud(firebaseUser.uid, project).catch(() => {});
      showToast(`Proyek "${project.name}" dibuat.`);
      return project;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const updateProject = useCallback(
    (projectId: string, updates: Partial<Pick<Project, 'name' | 'description' | 'status' | 'color'>>) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const next = { ...p, ...updates, updatedAt: new Date().toISOString() };
          if (firebaseUser) saveProjectToCloud(firebaseUser.uid, next).catch(() => {});
          return next;
        })
      );
    },
    [firebaseUser]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setNotes((prev) => prev.map((n) => (n.projectId === projectId ? { ...n, projectId: '' } : n)));
      setTasks((prev) => prev.map((t) => (t.projectId === projectId ? { ...t, projectId: '' } : t)));
      if (firebaseUser) deleteProjectFromCloud(firebaseUser.uid, projectId).catch(() => {});
      showToast('Proyek dihapus.');
    },
    [firebaseUser, showToast]
  );

  const createTemplate = useCallback(
    (params: {
      name: string;
      description: string;
      category: string;
      markdownBody: string;
      defaultTagIds?: string[];
    }): Template => {
      const now = new Date().toISOString();
      const tpl: Template = {
        id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        name: params.name.trim(),
        description: params.description.trim(),
        category: params.category.trim() || 'Umum',
        markdownBody: params.markdownBody,
        defaultTagIds: params.defaultTagIds || [],
        createdAt: now,
        updatedAt: now,
      };
      setTemplates((prev) => [...prev, tpl]);
      if (firebaseUser) saveTemplateToCloud(firebaseUser.uid, tpl).catch(() => {});
      showToast(`Template "${tpl.name}" disimpan.`);
      return tpl;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const applyTemplateToNewNote = useCallback(
    (templateId: string): Note | null => {
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) return null;
      const created = createNote({
        title: `${tpl.name} — ${new Date().toISOString().slice(0, 10)}`,
        markdown: tpl.markdownBody,
        tagIds: [...tpl.defaultTagIds],
      });
      setActiveSection('all-notes');
      showToast(`Catatan dibuat dari template "${tpl.name}".`);
      return created;
    },
    [createNote, showToast, templates]
  );

  const deleteTemplate = useCallback(
    (templateId: string) => {
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
      if (firebaseUser) deleteTemplateFromCloud(firebaseUser.uid, templateId).catch(() => {});
      showToast('Template dihapus.');
    },
    [firebaseUser, showToast]
  );

  const createReminder = useCallback(
    (params: {
      title: string;
      remindAtMs: number;
      linkedNoteId?: string;
      linkedTaskId?: string;
    }): Reminder => {
      const now = new Date().toISOString();
      const rem: Reminder = {
        id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: firebaseUser?.uid || userProfile.uid,
        title: params.title.trim(),
        remindAtMs: params.remindAtMs,
        linkedNoteId: params.linkedNoteId || '',
        linkedTaskId: params.linkedTaskId || '',
        isCompleted: false,
        createdAt: now,
        updatedAt: now,
      };
      setReminders((prev) => [...prev, rem]);
      if (firebaseUser) saveReminderToCloud(firebaseUser.uid, rem).catch(() => {});
      showToast('Pengingat dijadwalkan.');
      return rem;
    },
    [firebaseUser, showToast, userProfile.uid]
  );

  const toggleReminderCompleted = useCallback(
    (reminderId: string) => {
      setReminders((prev) =>
        prev.map((r) => {
          if (r.id !== reminderId) return r;
          const next = { ...r, isCompleted: !r.isCompleted, updatedAt: new Date().toISOString() };
          if (firebaseUser) saveReminderToCloud(firebaseUser.uid, next).catch(() => {});
          return next;
        })
      );
    },
    [firebaseUser]
  );

  const deleteReminder = useCallback(
    (reminderId: string) => {
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      if (firebaseUser) deleteReminderFromCloud(firebaseUser.uid, reminderId).catch(() => {});
      showToast('Pengingat dihapus.');
    },
    [firebaseUser, showToast]
  );

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 8));
  }, []);

  // Backup & Restore operations
  const importBackupJSON = useCallback(
    (rawJson: string, mode: 'merge' | 'overwrite'): ImportReport => {
      const existingIds = new Set(notes.map((n) => n.id));
      const report = validateAndParseBackupJSON(rawJson, existingIds, mode);
      if (!report.validSchema || !report.bundle) {
        return report;
      }
      const d = report.bundle.data;
      if (mode === 'overwrite') {
        setNotes(d.notes);
        setNotebooks(d.notebooks);
        setFolders(d.folders);
        setTags(d.tags);
        setNoteLinks(d.noteLinks);
        setAttachments(d.attachments);
        setTasks(d.tasks);
        setProjects(d.projects);
        setTemplates(d.templates);
        setReminders(d.reminders);
        setActiveNoteId(d.notes[0]?.id || '');
      } else {
        const mergeById = <T extends { id: string }>(curr: T[], incoming: T[]): T[] => {
          const map = new Map(curr.map((item) => [item.id, item]));
          for (const item of incoming) {
            if (!map.has(item.id)) map.set(item.id, item);
          }
          return Array.from(map.values());
        };
        setNotes((prev) => mergeById(prev, d.notes));
        setNotebooks((prev) => mergeById(prev, d.notebooks));
        setFolders((prev) => mergeById(prev, d.folders));
        setTags((prev) => mergeById(prev, d.tags));
        setNoteLinks((prev) => mergeById(prev, d.noteLinks));
        setAttachments((prev) => mergeById(prev, d.attachments));
        setTasks((prev) => mergeById(prev, d.tasks));
        setProjects((prev) => mergeById(prev, d.projects));
        setTemplates((prev) => mergeById(prev, d.templates));
        setReminders((prev) => mergeById(prev, d.reminders));
      }
      showToast(`Restore selesai: ${report.succeededCount} entitas berhasil dimuat.`);
      return report;
    },
    [notes, showToast]
  );

  const importMarkdownFile = useCallback(
    (rawMarkdown: string, fileName: string): Note => {
      const titleToIdMap = new Map<string, string>();
      for (const n of notes) {
        if (!n.isDeleted) titleToIdMap.set(n.title.trim().toLowerCase(), n.id);
      }
      const imported = importMarkdownToNote({
        rawMarkdown,
        fallbackTitle: fileName,
        ownerId: firebaseUser?.uid || userProfile.uid,
        defaultNotebookId: notebooks[0]?.id || '',
        noteTitleToIdMap: titleToIdMap,
      });
      setNotes((prev) => {
        const nextList = [imported, ...prev];
        setNoteLinks((prevLinks) =>
          syncNoteLinksForSource(
            imported,
            nextList,
            prevLinks,
            firebaseUser?.uid || userProfile.uid
          )
        );
        return nextList;
      });
      setActiveNoteId(imported.id);
      setActiveSection('all-notes');
      if (firebaseUser) saveNoteToCloud(firebaseUser.uid, imported, true).catch(() => {});
      showToast(`File Markdown "${imported.title}" berhasil diimpor.`);
      return imported;
    },
    [firebaseUser, notebooks, notes, showToast, userProfile.uid]
  );

  const resetAllWorkspaceData = useCallback(() => {
    const fresh = buildSeedWorkspaceData(firebaseUser?.uid || userProfile.uid);
    setNotes(fresh.notes);
    setNotebooks(fresh.notebooks);
    setFolders(fresh.folders);
    setTags(fresh.tags);
    setNoteLinks(fresh.noteLinks);
    setAttachments(fresh.attachments);
    setTasks(fresh.tasks);
    setProjects(fresh.projects);
    setTemplates(fresh.templates);
    setReminders(fresh.reminders);
    setActiveNoteId(fresh.notes[0]?.id || '');
    showToast('Ruang kerja dikembalikan ke data awal.');
  }, [firebaseUser, showToast, userProfile.uid]);

  const value: WorkspaceContextValue = {
    firebaseUser,
    authReady,
    userProfile,
    isOnline,
    signInWithGoogle,
    logoutUser,
    updatePreferences,
    activeSection,
    setActiveSection: handleSetActiveSection,
    activeNoteId,
    setActiveNoteId: handleSetActiveNoteId,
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
    editorMode,
    setEditorMode: handleSetEditorMode,
    inspectorOpen,
    setInspectorOpen,
    focusMode,
    setFocusMode,
    commandPaletteOpen,
    setCommandPaletteOpen,
    quickCaptureOpen,
    setQuickCaptureOpen,
    notes,
    activeNote,
    notebooks,
    folders,
    tags,
    noteLinks,
    attachments,
    tasks,
    projects,
    templates,
    reminders,
    saveStatus,
    lastSavedAt,
    conflicts,
    resolveConflict,
    flushPendingSave,
    retrySave,
    searchFilters,
    setSearchFilters,
    recentSearches,
    addRecentSearch,
    createNote,
    updateNoteDraft,
    updateNoteMetadata,
    duplicateNote,
    moveNoteToTrash,
    restoreNoteFromTrash,
    permanentlyDeleteNote,
    openOrCreateNoteByTitle,
    createLinkedNoteInBackground,
    openOrCreateTodayDailyNote,
    createNotebook,
    updateNotebook,
    deleteNotebook,
    createFolder,
    deleteFolder,
    createTag,
    deleteTag,
    uploadAttachment,
    renameAttachment,
    toggleAttachmentNoteLink,
    deleteAttachment,
    createTask,
    updateTask,
    deleteTask,
    createProject,
    updateProject,
    deleteProject,
    createTemplate,
    applyTemplateToNewNote,
    deleteTemplate,
    createReminder,
    toggleReminderCompleted,
    deleteReminder,
    importBackupJSON,
    importMarkdownFile,
    resetAllWorkspaceData,
    toastMessage,
    showToast,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
