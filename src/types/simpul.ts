/**
 * SIMPUL — Personal Knowledge Workspace
 * Core Domain Types & Canonical Document AST (Tiptap / ProseMirror Compatible)
 */

export type ThemeMode = 'light' | 'dark';
export type EditorMode = 'richtext' | 'markdown' | 'preview';
export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error' | 'offline';
export type ViewLayout = 'list' | 'grid';

/**
 * Canonical Tiptap / ProseMirror JSON AST Structure
 */
export interface TiptapMark {
  type: 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'link' | 'wikilink';
  attrs?: {
    href?: string;
    targetNoteId?: string;
    targetTitle?: string;
  };
}

export interface TiptapNode {
  type:
    | 'doc'
    | 'paragraph'
    | 'heading'
    | 'bulletList'
    | 'orderedList'
    | 'listItem'
    | 'taskList'
    | 'taskItem'
    | 'blockquote'
    | 'codeBlock'
    | 'callout'
    | 'table'
    | 'tableRow'
    | 'tableHeader'
    | 'tableCell'
    | 'image'
    | 'attachment'
    | 'horizontalRule'
    | 'text';
  attrs?: {
    level?: 1 | 2 | 3;
    checked?: boolean;
    language?: string;
    calloutType?: 'info' | 'note' | 'warning' | 'tip';
    calloutTitle?: string;
    src?: string;
    alt?: string;
    attachmentId?: string;
    fileName?: string;
    mimeType?: string;
    size?: number;
  };
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

export interface TiptapDocJSON {
  type: 'doc';
  content: TiptapNode[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  theme: ThemeMode;
  defaultEditorMode: EditorMode;
  autosaveDelayMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  ownerId: string;
  title: string;
  content: TiptapDocJSON;
  markdownContent: string;
  plainText: string;
  contentFormat: 'tiptap-json' | 'markdown';
  notebookId: string;
  folderId: string;
  projectId: string;
  tagIds: string[];
  isPinned: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  isDeleted: boolean;
  isDailyNote: boolean;
  dailyDateKey: string;
  revision: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Notebook {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  ownerId: string;
  name: string;
  parentFolderId: string;
  notebookId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface NoteLink {
  id: string;
  ownerId: string;
  sourceNoteId: string;
  targetNoteId: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  ownerId: string;
  fileName: string;
  displayName: string;
  mimeType: string;
  size: number;
  storagePath: string;
  downloadUrl: string;
  textPreview: string;
  linkedNoteIds: string[];
  createdAt: string;
}

export interface TaskChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDateMs: number;
  linkedNoteId: string;
  projectId: string;
  checklist: TaskChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'archived';
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Template {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  markdownBody: string;
  defaultTagIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  ownerId: string;
  title: string;
  remindAtMs: number;
  linkedNoteId: string;
  linkedTaskId: string;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConflictRecord {
  id: string;
  noteId: string;
  noteTitle: string;
  localMarkdown: string;
  remoteMarkdown: string;
  localRevision: number;
  remoteRevision: number;
  detectedAt: string;
}

export type NavigationSection =
  | 'home'
  | 'quick-capture'
  | 'recent'
  | 'favorites'
  | 'search'
  | 'all-notes'
  | 'graph'
  | 'tags'
  | 'notebooks'
  | 'daily-notes'
  | 'tasks'
  | 'projects'
  | 'reminders'
  | 'attachments'
  | 'archive'
  | 'trash'
  | 'templates'
  | 'settings-account'
  | 'settings-appearance'
  | 'settings-editor'
  | 'settings-backup';

export interface SearchFilters {
  query: string;
  notebookId: string;
  folderId: string;
  tagIds: string[];
  dateFrom: string;
  dateTo: string;
  onlyPinned: boolean;
  includeArchived: boolean;
  contentType: 'all' | 'has-tasks' | 'has-links' | 'has-attachments' | 'daily-note';
}

export interface SimpulBackupBundle {
  schemaVersion: '1.0.0';
  exportedAt: string;
  app: 'SIMPUL';
  data: {
    notes: Note[];
    notebooks: Notebook[];
    folders: Folder[];
    tags: Tag[];
    noteLinks: NoteLink[];
    attachments: Attachment[];
    tasks: Task[];
    projects: Project[];
    templates: Template[];
    reminders: Reminder[];
  };
}
