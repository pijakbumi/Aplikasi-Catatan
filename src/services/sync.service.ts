/**
 * SIMPUL — Data & Cloud Synchronization Service Layer (PRD §7.2, §8, §9)
 * Centralizes all Firestore and Cloud Storage operations under /users/{uid}.
 * Enforces client-side schema validation before writing and uses serverTimestamp()
 * to satisfy Temporal Integrity rules in firestore.rules.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  Attachment,
  Folder,
  Note,
  Notebook,
  NoteLink,
  Project,
  Reminder,
  SimpulBackupBundle,
  Tag,
  Task,
  Template,
  UserProfile,
} from '../types/simpul';
import {
  validateAttachmentPayload,
  validateNotePayload,
  validateTaskPayload,
  validateUserProfilePayload,
} from '../utils/securityValidation';
import { db, storage } from './firebase/config';
import { handleFirestoreError, OperationType } from './firebase/errorHandler';

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function ensureCloudUserProfile(profile: UserProfile, emailVerified: boolean): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  const refDoc = doc(db, 'users', profile.uid);
  try {
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid: d.uid,
        displayName: d.displayName,
        email: d.email,
        theme: d.theme,
        defaultEditorMode: d.defaultEditorMode,
        autosaveDelayMs: d.autosaveDelayMs,
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const check = validateUserProfilePayload(
    profile.uid,
    {
      uid: profile.uid,
      displayName: profile.displayName,
      email: profile.email,
      theme: profile.theme,
      defaultEditorMode: profile.defaultEditorMode,
      autosaveDelayMs: profile.autosaveDelayMs,
    },
    emailVerified
  );
  if (!check.valid) {
    throw new Error(check.error);
  }

  try {
    await setDoc(refDoc, {
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 120),
      email: profile.email.slice(0, 254),
      theme: profile.theme,
      defaultEditorMode: profile.defaultEditorMode,
      autosaveDelayMs: profile.autosaveDelayMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudUserProfile(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'email' | 'theme' | 'defaultEditorMode' | 'autosaveDelayMs'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.slice(0, 120),
      email: updates.email.slice(0, 254),
      theme: updates.theme,
      defaultEditorMode: updates.defaultEditorMode,
      autosaveDelayMs: updates.autosaveDelayMs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveNoteToCloud(
  uid: string,
  note: Note,
  isNew: boolean
): Promise<{ conflictDetected: boolean; remoteNote?: Note }> {
  const path = `users/${uid}/notes/${note.id}`;
  const notePayload = {
    id: note.id,
    ownerId: uid,
    title: note.title.slice(0, 300),
    content: note.content,
    markdownContent: note.markdownContent.slice(0, 200000),
    plainText: note.plainText.slice(0, 200000),
    contentFormat: note.contentFormat,
    notebookId: note.notebookId || '',
    folderId: note.folderId || '',
    projectId: note.projectId || '',
    tagIds: note.tagIds.slice(0, 20),
    isPinned: note.isPinned,
    isFavorite: note.isFavorite,
    isArchived: note.isArchived,
    isDeleted: note.isDeleted,
    isDailyNote: note.isDailyNote,
    dailyDateKey: note.dailyDateKey || '',
    revision: note.revision,
    wordCount: note.wordCount,
  };

  const validation = validateNotePayload(uid, note.id, notePayload, true);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const refDoc = doc(db, 'users', uid, 'notes', note.id);

  try {
    const existingSnap = await getDoc(refDoc);
    if (!existingSnap.exists() || isNew) {
      if (!existingSnap.exists()) {
        await setDoc(refDoc, {
          ...notePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { conflictDetected: false };
      }
    }

    const remoteData = existingSnap.data();
    if (remoteData && typeof remoteData.revision === 'number' && remoteData.revision > note.revision) {
      const remoteNote: Note = {
        ...(remoteData as Omit<Note, 'createdAt' | 'updatedAt'>),
        createdAt: toIsoString(remoteData.createdAt),
        updatedAt: toIsoString(remoteData.updatedAt),
      };
      return { conflictDetected: true, remoteNote };
    }

    await updateDoc(refDoc, {
      title: notePayload.title,
      content: notePayload.content,
      markdownContent: notePayload.markdownContent,
      plainText: notePayload.plainText,
      contentFormat: notePayload.contentFormat,
      notebookId: notePayload.notebookId,
      folderId: notePayload.folderId,
      projectId: notePayload.projectId,
      tagIds: notePayload.tagIds,
      isPinned: notePayload.isPinned,
      isFavorite: notePayload.isFavorite,
      isArchived: notePayload.isArchived,
      isDeleted: notePayload.isDeleted,
      isDailyNote: notePayload.isDailyNote,
      dailyDateKey: notePayload.dailyDateKey,
      revision: notePayload.revision,
      wordCount: notePayload.wordCount,
      updatedAt: serverTimestamp(),
    });
    return { conflictDetected: false };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteNoteFromCloud(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNotebookToCloud(uid: string, notebook: Notebook): Promise<void> {
  const path = `users/${uid}/notebooks/${notebook.id}`;
  const refDoc = doc(db, 'users', uid, 'notebooks', notebook.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: notebook.id,
        ownerId: uid,
        name: notebook.name.slice(0, 120),
        description: notebook.description.slice(0, 500),
        color: notebook.color.slice(0, 32),
        icon: notebook.icon.slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        name: notebook.name.slice(0, 120),
        description: notebook.description.slice(0, 500),
        color: notebook.color.slice(0, 32),
        icon: notebook.icon.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNotebookFromCloud(uid: string, notebookId: string): Promise<void> {
  const path = `users/${uid}/notebooks/${notebookId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notebooks', notebookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFolderToCloud(uid: string, folder: Folder): Promise<void> {
  const path = `users/${uid}/folders/${folder.id}`;
  const refDoc = doc(db, 'users', uid, 'folders', folder.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: folder.id,
        ownerId: uid,
        name: folder.name.slice(0, 120),
        parentFolderId: folder.parentFolderId || '',
        notebookId: folder.notebookId || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        name: folder.name.slice(0, 120),
        parentFolderId: folder.parentFolderId || '',
        notebookId: folder.notebookId || '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFolderFromCloud(uid: string, folderId: string): Promise<void> {
  const path = `users/${uid}/folders/${folderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'folders', folderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTagToCloud(uid: string, tag: Tag): Promise<void> {
  const path = `users/${uid}/tags/${tag.id}`;
  const refDoc = doc(db, 'users', uid, 'tags', tag.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: tag.id,
        ownerId: uid,
        name: tag.name.slice(0, 80),
        color: tag.color.slice(0, 32),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        name: tag.name.slice(0, 80),
        color: tag.color.slice(0, 32),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTagFromCloud(uid: string, tagId: string): Promise<void> {
  const path = `users/${uid}/tags/${tagId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tags', tagId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNoteLinkToCloud(uid: string, link: NoteLink): Promise<void> {
  const path = `users/${uid}/noteLinks/${link.id}`;
  const refDoc = doc(db, 'users', uid, 'noteLinks', link.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: link.id,
        ownerId: uid,
        sourceNoteId: link.sourceNoteId,
        targetNoteId: link.targetNoteId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNoteLinkFromCloud(uid: string, linkId: string): Promise<void> {
  const path = `users/${uid}/noteLinks/${linkId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'noteLinks', linkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadAttachmentBinaryAndSaveMetadata(
  uid: string,
  file: File,
  attachment: Attachment,
  isCloudActive: boolean
): Promise<Attachment> {
  const validation = validateAttachmentPayload(
    uid,
    attachment.id,
    {
      id: attachment.id,
      ownerId: uid,
      fileName: attachment.fileName,
      displayName: attachment.displayName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      storagePath: attachment.storagePath,
      downloadUrl: attachment.downloadUrl,
      textPreview: attachment.textPreview,
      linkedNoteIds: attachment.linkedNoteIds,
    },
    true
  );
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  let downloadUrl = attachment.downloadUrl;
  if (isCloudActive) {
    try {
      const storageRef = ref(storage, attachment.storagePath);
      await uploadBytes(storageRef, file, { contentType: attachment.mimeType });
      downloadUrl = await getDownloadURL(storageRef);
    } catch {
      // Fallback to object URL if Cloud Storage bucket rules are not yet enabled in starter tier
      downloadUrl = downloadUrl || URL.createObjectURL(file);
    }

    const path = `users/${uid}/attachments/${attachment.id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'attachments', attachment.id), {
        id: attachment.id,
        ownerId: uid,
        fileName: attachment.fileName,
        displayName: attachment.displayName,
        mimeType: attachment.mimeType,
        size: attachment.size,
        storagePath: attachment.storagePath,
        downloadUrl,
        textPreview: attachment.textPreview.slice(0, 50000),
        linkedNoteIds: attachment.linkedNoteIds.slice(0, 50),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return {
    ...attachment,
    downloadUrl,
  };
}

export async function updateAttachmentMetadataInCloud(uid: string, attachment: Attachment): Promise<void> {
  const path = `users/${uid}/attachments/${attachment.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'attachments', attachment.id), {
      displayName: attachment.displayName.slice(0, 255),
      downloadUrl: attachment.downloadUrl.slice(0, 2048),
      textPreview: attachment.textPreview.slice(0, 50000),
      linkedNoteIds: attachment.linkedNoteIds.slice(0, 50),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAttachmentFromCloud(uid: string, attachment: Attachment): Promise<void> {
  try {
    const storageRef = ref(storage, attachment.storagePath);
    await deleteObject(storageRef);
  } catch {
    // Ignore storage deletion if file wasn't in bucket
  }
  const path = `users/${uid}/attachments/${attachment.id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'attachments', attachment.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTaskToCloud(uid: string, task: Task): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  const payload = {
    id: task.id,
    ownerId: uid,
    title: task.title.slice(0, 250),
    description: task.description.slice(0, 2000),
    status: task.status,
    priority: task.priority,
    dueDateMs: task.dueDateMs,
    linkedNoteId: task.linkedNoteId || '',
    projectId: task.projectId || '',
    checklist: task.checklist.slice(0, 50),
  };
  const check = validateTaskPayload(uid, task.id, payload, true);
  if (!check.valid) throw new Error(check.error);

  const refDoc = doc(db, 'users', uid, 'tasks', task.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        title: payload.title,
        description: payload.description,
        status: payload.status,
        priority: payload.priority,
        dueDateMs: payload.dueDateMs,
        linkedNoteId: payload.linkedNoteId,
        projectId: payload.projectId,
        checklist: payload.checklist,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTaskFromCloud(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProjectToCloud(uid: string, project: Project): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  const refDoc = doc(db, 'users', uid, 'projects', project.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: project.id,
        ownerId: uid,
        name: project.name.slice(0, 150),
        description: project.description.slice(0, 1000),
        status: project.status,
        color: project.color.slice(0, 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        name: project.name.slice(0, 150),
        description: project.description.slice(0, 1000),
        status: project.status,
        color: project.color.slice(0, 32),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectFromCloud(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTemplateToCloud(uid: string, template: Template): Promise<void> {
  const path = `users/${uid}/templates/${template.id}`;
  const refDoc = doc(db, 'users', uid, 'templates', template.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: template.id,
        ownerId: uid,
        name: template.name.slice(0, 150),
        description: template.description.slice(0, 500),
        category: template.category.slice(0, 64),
        markdownBody: template.markdownBody.slice(0, 100000),
        defaultTagIds: template.defaultTagIds.slice(0, 20),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        name: template.name.slice(0, 150),
        description: template.description.slice(0, 500),
        category: template.category.slice(0, 64),
        markdownBody: template.markdownBody.slice(0, 100000),
        defaultTagIds: template.defaultTagIds.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTemplateFromCloud(uid: string, templateId: string): Promise<void> {
  const path = `users/${uid}/templates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveReminderToCloud(uid: string, reminder: Reminder): Promise<void> {
  const path = `users/${uid}/reminders/${reminder.id}`;
  const refDoc = doc(db, 'users', uid, 'reminders', reminder.id);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        id: reminder.id,
        ownerId: uid,
        title: reminder.title.slice(0, 250),
        remindAtMs: reminder.remindAtMs,
        linkedNoteId: reminder.linkedNoteId || '',
        linkedTaskId: reminder.linkedTaskId || '',
        isCompleted: reminder.isCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(refDoc, {
        title: reminder.title.slice(0, 250),
        remindAtMs: reminder.remindAtMs,
        linkedNoteId: reminder.linkedNoteId || '',
        linkedTaskId: reminder.linkedTaskId || '',
        isCompleted: reminder.isCompleted,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReminderFromCloud(uid: string, reminderId: string): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Loads the entire user workspace from Firestore subcollections
 */
export async function fetchCloudWorkspaceData(uid: string): Promise<SimpulBackupBundle['data'] | null> {
  const notesPath = `users/${uid}/notes`;
  try {
    const notesSnap = await getDocs(collection(db, 'users', uid, 'notes'));
    if (notesSnap.empty) {
      return null;
    }

    const [
      notebooksSnap,
      foldersSnap,
      tagsSnap,
      linksSnap,
      attachmentsSnap,
      tasksSnap,
      projectsSnap,
      templatesSnap,
      remindersSnap,
    ] = await Promise.all([
      getDocs(collection(db, 'users', uid, 'notebooks')),
      getDocs(collection(db, 'users', uid, 'folders')),
      getDocs(collection(db, 'users', uid, 'tags')),
      getDocs(collection(db, 'users', uid, 'noteLinks')),
      getDocs(collection(db, 'users', uid, 'attachments')),
      getDocs(collection(db, 'users', uid, 'tasks')),
      getDocs(collection(db, 'users', uid, 'projects')),
      getDocs(collection(db, 'users', uid, 'templates')),
      getDocs(collection(db, 'users', uid, 'reminders')),
    ]);

    return {
      notes: notesSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Note, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      notebooks: notebooksSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Notebook, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      folders: foldersSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Folder, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      tags: tagsSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Tag, 'createdAt'>),
          createdAt: toIsoString(data.createdAt),
        };
      }),
      noteLinks: linksSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<NoteLink, 'createdAt'>),
          createdAt: toIsoString(data.createdAt),
        };
      }),
      attachments: attachmentsSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Attachment, 'createdAt'>),
          createdAt: toIsoString(data.createdAt),
        };
      }),
      tasks: tasksSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Task, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      projects: projectsSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Project, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      templates: templatesSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Template, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
      reminders: remindersSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Reminder, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, notesPath);
  }
}
