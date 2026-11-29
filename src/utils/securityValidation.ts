/**
 * SIMPUL — Security & Schema Validation Mirroring firebase-blueprint.json & firestore.rules
 * Verbatim validation constants and regex guards for client-side and unit-test verification.
 */

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const MAX_ID_LENGTH = 128;
export const MAX_NOTE_TITLE_LENGTH = 300;
export const MAX_NOTE_CONTENT_LENGTH = 200000;
export const MAX_TAG_ARRAY_LENGTH = 20;
export const MAX_ATTACHMENT_SIZE_BYTES = 26214400; // 25 MB per PRD §4.5

export const FORBIDDEN_EXECUTABLE_MIMES = new Set([
  'application/x-msdownload',
  'application/x-executable',
  'application/x-sh',
  'application/x-bat',
  'application/x-dosexec',
]);

export const ALLOWED_ATTACHMENT_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
]);

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= MAX_ID_LENGTH && ID_REGEX.test(id);
}

export function isOptionalId(id: unknown): id is string {
  return typeof id === 'string' && id.length <= MAX_ID_LENGTH && (id.length === 0 || ID_REGEX.test(id));
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateUserProfilePayload(
  authUid: string,
  payload: Record<string, unknown>,
  emailVerified: boolean
): ValidationResult {
  if (!emailVerified) {
    return { valid: false, error: 'Email pengguna belum terverifikasi.' };
  }
  const allowedKeys = [
    'uid',
    'displayName',
    'email',
    'theme',
    'defaultEditorMode',
    'autosaveDelayMs',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(payload);
  for (const k of keys) {
    if (!allowedKeys.includes(k)) {
      return { valid: false, error: `Field tidak diizinkan: ${k}` };
    }
  }
  if (payload.uid !== authUid || !isValidId(payload.uid)) {
    return { valid: false, error: 'UID tidak cocok atau tidak valid.' };
  }
  if (typeof payload.displayName !== 'string' || payload.displayName.length < 1 || payload.displayName.length > 120) {
    return { valid: false, error: 'Nama tampilan harus 1-120 karakter.' };
  }
  if (typeof payload.email !== 'string' || payload.email.length < 3 || payload.email.length > 254) {
    return { valid: false, error: 'Email harus 3-254 karakter.' };
  }
  if (payload.theme !== 'light' && payload.theme !== 'dark') {
    return { valid: false, error: 'Tema tidak valid.' };
  }
  if (
    payload.defaultEditorMode !== 'richtext' &&
    payload.defaultEditorMode !== 'markdown' &&
    payload.defaultEditorMode !== 'preview'
  ) {
    return { valid: false, error: 'Mode editor tidak valid.' };
  }
  if (
    typeof payload.autosaveDelayMs !== 'number' ||
    payload.autosaveDelayMs < 300 ||
    payload.autosaveDelayMs > 10000
  ) {
    return { valid: false, error: 'Delay autosave harus antara 300-10000 ms.' };
  }
  return { valid: true };
}

export function validateNotePayload(
  authUid: string,
  pathNoteId: string,
  payload: Record<string, unknown>,
  emailVerified = true
): ValidationResult {
  if (!emailVerified) {
    return { valid: false, error: 'Email belum terverifikasi.' };
  }
  const requiredKeys = [
    'id',
    'ownerId',
    'title',
    'content',
    'markdownContent',
    'plainText',
    'contentFormat',
    'notebookId',
    'folderId',
    'projectId',
    'tagIds',
    'isPinned',
    'isFavorite',
    'isArchived',
    'isDeleted',
    'isDailyNote',
    'dailyDateKey',
    'revision',
    'wordCount',
  ];
  const allowedKeys = [...requiredKeys, 'createdAt', 'updatedAt'];
  const keys = Object.keys(payload);
  for (const req of requiredKeys) {
    if (!(req in payload)) {
      return { valid: false, error: `Field wajib hilang: ${req}` };
    }
  }
  for (const k of keys) {
    if (!allowedKeys.includes(k)) {
      return { valid: false, error: `Shadow field terdeteksi: ${k}` };
    }
  }
  if (payload.id !== pathNoteId || !isValidId(payload.id)) {
    return { valid: false, error: 'ID catatan tidak valid atau tidak sesuai path.' };
  }
  if (payload.ownerId !== authUid || !isValidId(payload.ownerId)) {
    return { valid: false, error: 'ownerId tidak cocok dengan pengguna aktif.' };
  }
  if (
    typeof payload.title !== 'string' ||
    payload.title.trim().length < 1 ||
    payload.title.length > MAX_NOTE_TITLE_LENGTH
  ) {
    return { valid: false, error: `Judul catatan harus 1-${MAX_NOTE_TITLE_LENGTH} karakter.` };
  }
  if (typeof payload.content !== 'object' || payload.content === null || Array.isArray(payload.content)) {
    return { valid: false, error: 'Konten kanonis harus berupa objek JSON Tiptap.' };
  }
  if (typeof payload.markdownContent !== 'string' || payload.markdownContent.length > MAX_NOTE_CONTENT_LENGTH) {
    return { valid: false, error: 'Konten Markdown melebihi batas ukuran.' };
  }
  if (typeof payload.plainText !== 'string' || payload.plainText.length > MAX_NOTE_CONTENT_LENGTH) {
    return { valid: false, error: 'Konten teks melebihi batas ukuran.' };
  }
  if (payload.contentFormat !== 'tiptap-json' && payload.contentFormat !== 'markdown') {
    return { valid: false, error: 'Format konten tidak valid.' };
  }
  if (!isOptionalId(payload.notebookId) || !isOptionalId(payload.folderId) || !isOptionalId(payload.projectId)) {
    return { valid: false, error: 'ID relasi organisasi tidak valid.' };
  }
  if (!Array.isArray(payload.tagIds) || payload.tagIds.length > MAX_TAG_ARRAY_LENGTH) {
    return { valid: false, error: `Jumlah tag maksimal ${MAX_TAG_ARRAY_LENGTH}.` };
  }
  for (const tagId of payload.tagIds) {
    if (!isValidId(tagId)) {
      return { valid: false, error: 'Elemen tagIds tidak valid.' };
    }
  }
  if (
    typeof payload.isPinned !== 'boolean' ||
    typeof payload.isFavorite !== 'boolean' ||
    typeof payload.isArchived !== 'boolean' ||
    typeof payload.isDeleted !== 'boolean' ||
    typeof payload.isDailyNote !== 'boolean'
  ) {
    return { valid: false, error: 'Flag boolean catatan tidak valid.' };
  }
  if (typeof payload.dailyDateKey !== 'string' || payload.dailyDateKey.length > 32) {
    return { valid: false, error: 'dailyDateKey tidak valid.' };
  }
  if (typeof payload.revision !== 'number' || payload.revision < 1) {
    return { valid: false, error: 'Revision harus angka >= 1.' };
  }
  if (typeof payload.wordCount !== 'number' || payload.wordCount < 0) {
    return { valid: false, error: 'wordCount harus angka >= 0.' };
  }
  return { valid: true };
}

export function validateAttachmentPayload(
  authUid: string,
  pathAttachmentId: string,
  payload: Record<string, unknown>,
  emailVerified = true
): ValidationResult {
  if (!emailVerified) {
    return { valid: false, error: 'Email belum terverifikasi.' };
  }
  const requiredKeys = [
    'id',
    'ownerId',
    'fileName',
    'displayName',
    'mimeType',
    'size',
    'storagePath',
    'downloadUrl',
    'textPreview',
    'linkedNoteIds',
  ];
  const allowedKeys = [...requiredKeys, 'createdAt'];
  for (const req of requiredKeys) {
    if (!(req in payload)) {
      return { valid: false, error: `Field wajib hilang: ${req}` };
    }
  }
  for (const k of Object.keys(payload)) {
    if (!allowedKeys.includes(k)) {
      return { valid: false, error: `Shadow field terdeteksi: ${k}` };
    }
  }
  if (payload.id !== pathAttachmentId || !isValidId(payload.id)) {
    return { valid: false, error: 'ID lampiran tidak valid.' };
  }
  if (payload.ownerId !== authUid || !isValidId(payload.ownerId)) {
    return { valid: false, error: 'ownerId lampiran tidak cocok.' };
  }
  if (typeof payload.fileName !== 'string' || payload.fileName.length < 1 || payload.fileName.length > 255) {
    return { valid: false, error: 'Nama file harus 1-255 karakter.' };
  }
  if (
    typeof payload.displayName !== 'string' ||
    payload.displayName.trim().length < 1 ||
    payload.displayName.length > 255
  ) {
    return { valid: false, error: 'Nama tampilan file harus 1-255 karakter.' };
  }
  if (typeof payload.mimeType !== 'string' || payload.mimeType.length < 3 || payload.mimeType.length > 128) {
    return { valid: false, error: 'MIME type tidak valid.' };
  }
  if (FORBIDDEN_EXECUTABLE_MIMES.has(payload.mimeType) || payload.fileName.toLowerCase().endsWith('.exe')) {
    return { valid: false, error: 'File executable dilarang demi keamanan.' };
  }
  if (typeof payload.size !== 'number' || payload.size <= 0 || payload.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return { valid: false, error: 'Ukuran file harus antara 1 byte hingga 25 MB.' };
  }
  if (!Array.isArray(payload.linkedNoteIds) || payload.linkedNoteIds.length > 50) {
    return { valid: false, error: 'linkedNoteIds tidak valid.' };
  }
  return { valid: true };
}

export function validateTaskPayload(
  authUid: string,
  pathTaskId: string,
  payload: Record<string, unknown>,
  emailVerified = true
): ValidationResult {
  if (!emailVerified) {
    return { valid: false, error: 'Email belum terverifikasi.' };
  }
  const requiredKeys = [
    'id',
    'ownerId',
    'title',
    'description',
    'status',
    'priority',
    'dueDateMs',
    'linkedNoteId',
    'projectId',
    'checklist',
  ];
  const allowedKeys = [...requiredKeys, 'createdAt', 'updatedAt'];
  for (const req of requiredKeys) {
    if (!(req in payload)) {
      return { valid: false, error: `Field wajib hilang: ${req}` };
    }
  }
  for (const k of Object.keys(payload)) {
    if (!allowedKeys.includes(k)) {
      return { valid: false, error: `Shadow field terdeteksi: ${k}` };
    }
  }
  if (payload.id !== pathTaskId || !isValidId(payload.id)) {
    return { valid: false, error: 'ID tugas tidak valid.' };
  }
  if (payload.ownerId !== authUid || !isValidId(payload.ownerId)) {
    return { valid: false, error: 'ownerId tugas tidak cocok.' };
  }
  if (typeof payload.title !== 'string' || payload.title.trim().length < 1 || payload.title.length > 250) {
    return { valid: false, error: 'Judul tugas harus 1-250 karakter.' };
  }
  if (typeof payload.description !== 'string' || payload.description.length > 2000) {
    return { valid: false, error: 'Deskripsi tugas maksimal 2000 karakter.' };
  }
  if (payload.status !== 'todo' && payload.status !== 'in_progress' && payload.status !== 'done') {
    return { valid: false, error: 'Status tugas tidak valid.' };
  }
  if (payload.priority !== 'low' && payload.priority !== 'medium' && payload.priority !== 'high') {
    return { valid: false, error: 'Prioritas tugas tidak valid.' };
  }
  if (typeof payload.dueDateMs !== 'number' || payload.dueDateMs < 0) {
    return { valid: false, error: 'Tanggal jatuh tempo tidak valid.' };
  }
  if (!isOptionalId(payload.linkedNoteId) || !isOptionalId(payload.projectId)) {
    return { valid: false, error: 'ID catatan atau proyek terkait tidak valid.' };
  }
  if (!Array.isArray(payload.checklist) || payload.checklist.length > 50) {
    return { valid: false, error: 'Checklist maksimal 50 item.' };
  }
  return { valid: true };
}
