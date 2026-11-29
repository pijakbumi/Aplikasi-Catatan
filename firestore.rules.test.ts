import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateNotePayload,
  validateAttachmentPayload,
  validateTaskPayload,
  validateUserProfilePayload,
} from './src/utils/securityValidation';

test('Dirty Dozen #1 & #8: Rejects cross-tenant ownerId spoofing and ID mismatch', () => {
  const res = validateNotePayload(
    'user_1',
    'note_1',
    {
      id: 'note_1',
      ownerId: 'user_victim',
      title: 'Test Note',
      content: { type: 'doc', content: [] },
      markdownContent: 'Test',
      plainText: 'Test',
      contentFormat: 'tiptap-json',
      notebookId: 'nb_1',
      folderId: '',
      projectId: '',
      tagIds: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      isDeleted: false,
      isDailyNote: false,
      dailyDateKey: '',
      revision: 1,
      wordCount: 1,
    },
    true
  );
  assert.equal(res.valid, false);
});

test('Dirty Dozen #2: Rejects unverified email write', () => {
  const res = validateUserProfilePayload(
    'user_1',
    {
      uid: 'user_1',
      displayName: 'Budi',
      email: 'budi@example.com',
      theme: 'light',
      defaultEditorMode: 'richtext',
      autosaveDelayMs: 1000,
    },
    false // email_verified = false
  );
  assert.equal(res.valid, false);
});

test('Dirty Dozen #3: Rejects shadow field injection on Note payload', () => {
  const res = validateNotePayload(
    'user_1',
    'note_1',
    {
      id: 'note_1',
      ownerId: 'user_1',
      title: 'Valid Note',
      content: { type: 'doc', content: [] },
      markdownContent: 'Test',
      plainText: 'Test',
      contentFormat: 'tiptap-json',
      notebookId: 'nb_1',
      folderId: '',
      projectId: '',
      tagIds: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      isDeleted: false,
      isDailyNote: false,
      dailyDateKey: '',
      revision: 1,
      wordCount: 1,
      isAdmin: true, // Shadow field
    } as Record<string, unknown>,
    true
  );
  assert.equal(res.valid, false);
});

test('Dirty Dozen #5 & #6 & #7: Rejects bad ID pattern, oversized title, and >20 tagIds', () => {
  const badIdRes = validateNotePayload(
    'user_1',
    'bad$id!',
    {
      id: 'bad$id!',
      ownerId: 'user_1',
      title: 'Note',
      content: { type: 'doc', content: [] },
      markdownContent: '',
      plainText: '',
      contentFormat: 'tiptap-json',
      notebookId: '',
      folderId: '',
      projectId: '',
      tagIds: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      isDeleted: false,
      isDailyNote: false,
      dailyDateKey: '',
      revision: 1,
      wordCount: 0,
    },
    true
  );
  assert.equal(badIdRes.valid, false);

  const oversizedTitleRes = validateNotePayload(
    'user_1',
    'note_1',
    {
      id: 'note_1',
      ownerId: 'user_1',
      title: 'A'.repeat(305),
      content: { type: 'doc', content: [] },
      markdownContent: '',
      plainText: '',
      contentFormat: 'tiptap-json',
      notebookId: '',
      folderId: '',
      projectId: '',
      tagIds: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      isDeleted: false,
      isDailyNote: false,
      dailyDateKey: '',
      revision: 1,
      wordCount: 0,
    },
    true
  );
  assert.equal(oversizedTitleRes.valid, false);

  const arrayBombRes = validateNotePayload(
    'user_1',
    'note_1',
    {
      id: 'note_1',
      ownerId: 'user_1',
      title: 'Valid',
      content: { type: 'doc', content: [] },
      markdownContent: '',
      plainText: '',
      contentFormat: 'tiptap-json',
      notebookId: '',
      folderId: '',
      projectId: '',
      tagIds: Array.from({ length: 25 }, (_, i) => `tag_${i}`),
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      isDeleted: false,
      isDailyNote: false,
      dailyDateKey: '',
      revision: 1,
      wordCount: 0,
    },
    true
  );
  assert.equal(arrayBombRes.valid, false);
});

test('Dirty Dozen #11: Rejects oversized (>25MB) or executable attachments', () => {
  const oversized = validateAttachmentPayload(
    'user_1',
    'att_1',
    {
      id: 'att_1',
      ownerId: 'user_1',
      fileName: 'huge.pdf',
      displayName: 'huge.pdf',
      mimeType: 'application/pdf',
      size: 30 * 1024 * 1024,
      storagePath: 'users/user_1/attachments/att_1/huge.pdf',
      downloadUrl: '',
      textPreview: '',
      linkedNoteIds: [],
    },
    true
  );
  assert.equal(oversized.valid, false);

  const executable = validateAttachmentPayload(
    'user_1',
    'att_2',
    {
      id: 'att_2',
      ownerId: 'user_1',
      fileName: 'malware.exe',
      displayName: 'malware.exe',
      mimeType: 'application/x-msdownload',
      size: 1024,
      storagePath: 'users/user_1/attachments/att_2/malware.exe',
      downloadUrl: '',
      textPreview: '',
      linkedNoteIds: [],
    },
    true
  );
  assert.equal(executable.valid, false);
});

test('Dirty Dozen #12: Rejects invalid enum state on Task', () => {
  const invalidTask = validateTaskPayload(
    'user_1',
    'task_1',
    {
      id: 'task_1',
      ownerId: 'user_1',
      title: 'Write PRD',
      description: '',
      status: 'hacked_status',
      priority: 'high',
      dueDateMs: 0,
      linkedNoteId: '',
      projectId: '',
      checklist: [],
    },
    true
  );
  assert.equal(invalidTask.valid, false);
});
