/**
 * SIMPUL — Initial Editorial Seed Dataset
 * Provides deterministic, interconnected notes, notebooks, folders, tags, tasks, templates, and attachments
 * so every screen and knowledge graph relationship works immediately.
 */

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
} from '../types/simpul';
import {
  calculateWordCount,
  extractPlainTextFromTiptap,
  markdownToTiptapJSON,
} from './hybridCodec';
import { createDeterministicLinkId } from './knowledgeGraph';

export function buildSeedWorkspaceData(ownerId = 'local_user'): SimpulBackupBundle['data'] {
  const now = '2026-11-28T07:00:00.000Z';

  const notebooks: Notebook[] = [
    {
      id: 'nb_riset',
      ownerId,
      name: 'Riset & Metodologi',
      description: 'Kumpulan kerangka berpikir, sintesis literatur, dan metodologi penelitian.',
      color: '#1E4631',
      icon: 'BookOpen',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'nb_arsitektur',
      ownerId,
      name: 'Arsitektur Sistem',
      description: 'Dokumentasi teknis, desain skema data, dan catatan rekayasa perangkat lunak.',
      color: '#B07D3B',
      icon: 'Layers',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'nb_jurnal',
      ownerId,
      name: 'Jurnal & Refleksi Harian',
      description: 'Daily notes, log pembelajaran, dan evaluasi mingguan.',
      color: '#546158',
      icon: 'Calendar',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const folders: Folder[] = [
    {
      id: 'fld_epistemologi',
      ownerId,
      name: 'Epistemologi Pengetahuan',
      parentFolderId: '',
      notebookId: 'nb_riset',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'fld_kualitatif',
      ownerId,
      name: 'Metode Kualitatif',
      parentFolderId: 'fld_epistemologi',
      notebookId: 'nb_riset',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'fld_cloud',
      ownerId,
      name: 'Infrastruktur Cloud',
      parentFolderId: '',
      notebookId: 'nb_arsitektur',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tags: Tag[] = [
    { id: 'tag_pkm', ownerId, name: 'pkm', color: '#1E4631', createdAt: now },
    { id: 'tag_metodologi', ownerId, name: 'metodologi', color: '#B07D3B', createdAt: now },
    { id: 'tag_arsitektur', ownerId, name: 'arsitektur', color: '#2B5B84', createdAt: now },
    { id: 'tag_jurnal', ownerId, name: 'jurnal-harian', color: '#546158', createdAt: now },
  ];

  const titleToId = new Map<string, string>([
    ['metodologi penelitian', 'note_metodologi'],
    ['prinsip zettelkasten modern', 'note_zettelkasten'],
    ['arsitektur penyimpanan cloud', 'note_cloud_arch'],
    ['jurnal harian: 28 nov 2026', 'note_daily_today'],
    ['catatan lepas: gagasan desain editorial', 'note_orphan_editorial'],
  ]);

  function makeNote(params: {
    id: string;
    title: string;
    markdown: string;
    notebookId: string;
    folderId?: string;
    projectId?: string;
    tagIds: string[];
    isPinned?: boolean;
    isFavorite?: boolean;
    isDailyNote?: boolean;
    dailyDateKey?: string;
    updatedAt?: string;
  }): Note {
    const ast = markdownToTiptapJSON(params.markdown, titleToId);
    const plainText = extractPlainTextFromTiptap(ast);
    return {
      id: params.id,
      ownerId,
      title: params.title,
      content: ast,
      markdownContent: params.markdown,
      plainText,
      contentFormat: 'tiptap-json',
      notebookId: params.notebookId,
      folderId: params.folderId || '',
      projectId: params.projectId || '',
      tagIds: params.tagIds,
      isPinned: Boolean(params.isPinned),
      isFavorite: Boolean(params.isFavorite),
      isArchived: false,
      isDeleted: false,
      isDailyNote: Boolean(params.isDailyNote),
      dailyDateKey: params.dailyDateKey || '',
      revision: 1,
      wordCount: calculateWordCount(plainText),
      createdAt: now,
      updatedAt: params.updatedAt || now,
    };
  }

  const notes: Note[] = [
    makeNote({
      id: 'note_metodologi',
      title: 'Metodologi Penelitian',
      notebookId: 'nb_riset',
      folderId: 'fld_epistemologi',
      projectId: 'proj_tesis',
      tagIds: ['tag_pkm', 'tag_metodologi'],
      isPinned: true,
      isFavorite: true,
      updatedAt: '2026-11-28T07:10:00.000Z',
      markdown: [
        '# Kerangka Metodologi Penelitian',
        '',
        'Pendekatan sistematis untuk menangkap, memverifikasi, dan menyintesis temuan literatur menggunakan [[Prinsip Zettelkasten Modern]] serta dukungan [[Arsitektur Penyimpanan Cloud]].',
        '',
        '> [!INFO] Prinsip Utama',
        '> Setiap argumen ilmiah harus ditopang oleh catatan atomik yang memiliki identitas permanen dan sumber referensi yang terverifikasi.',
        '',
        '## Tahapan Kerja Utama',
        '',
        '- [x] Merumuskan pertanyaan riset utama',
        '- [x] Menyusun taksonomi catatan dan pustaka digital',
        '- [ ] Melakukan triangulasi data lapangan',
        '',
        '| Tahap | Fokus Analisis | Output Utama |',
        '| --- | --- | --- |',
        '| Eksplorasi | Literatur primer | Catatan referensi |',
        '| Sintesis | Pemetaan konsep | Graf pengetahuan |',
      ].join('\n'),
    }),
    makeNote({
      id: 'note_zettelkasten',
      title: 'Prinsip Zettelkasten Modern',
      notebookId: 'nb_riset',
      folderId: 'fld_kualitatif',
      projectId: 'proj_tesis',
      tagIds: ['tag_pkm'],
      isPinned: true,
      isFavorite: false,
      updatedAt: '2026-11-28T06:45:00.000Z',
      markdown: [
        '# Prinsip Zettelkasten Modern',
        '',
        'Sistem manajemen pengetahuan personal bertumpu pada catatan atomik yang saling terhubung dengan [[Metodologi Penelitian]].',
        '',
        '## Tiga Kaidah Konektivitas',
        '',
        '1. **Atomisitas**: Satu gagasan utuh dalam satu catatan yang mandiri.',
        '2. **Konektivitas ID Permanen**: Tautan antarcatatan disimpan berdasarkan ID sehingga perubahan judul tidak memutus relasi.',
        '3. **Sintesis Berkelanjutan**: Mengembangkan klaster pemikiran dari backlinks dan unlinked mentions.',
        '',
        '> Pengetahuan tumbuh bukan dari tumpukan arsip pasif, melainkan dari dialog antargagasan yang saling tertaut.',
      ].join('\n'),
    }),
    makeNote({
      id: 'note_cloud_arch',
      title: 'Arsitektur Penyimpanan Cloud',
      notebookId: 'nb_arsitektur',
      folderId: 'fld_cloud',
      projectId: 'proj_fondasi',
      tagIds: ['tag_arsitektur', 'tag_pkm'],
      isPinned: false,
      isFavorite: true,
      updatedAt: '2026-11-28T06:20:00.000Z',
      markdown: [
        '# Arsitektur Penyimpanan Cloud & Keamanan',
        '',
        'Rancangan sinkronisasi lintas perangkat untuk mendukung [[Metodologi Penelitian]] dan integritas dokumen.',
        '',
        '```typescript',
        'interface NoteLink {',
        '  id: string;',
        '  sourceNoteId: string;',
        '  targetNoteId: string;',
        '}',
        '```',
        '',
        '> [!WARNING] Batas Keamanan Multi-Tenant',
        '> Seluruh dokumen diisolasi di bawah path pengguna masing-masing dan divalidasi melalui Security Rules.',
      ].join('\n'),
    }),
    makeNote({
      id: 'note_daily_today',
      title: 'Jurnal Harian: 28 Nov 2026',
      notebookId: 'nb_jurnal',
      folderId: '',
      projectId: 'proj_fondasi',
      tagIds: ['tag_jurnal'],
      isPinned: false,
      isFavorite: false,
      isDailyNote: true,
      dailyDateKey: '2026-11-28',
      updatedAt: '2026-11-28T07:15:00.000Z',
      markdown: [
        '# Jurnal Harian — 28 Nov 2026',
        '',
        'Fokus hari ini adalah menyelesaikan evaluasi [[Metodologi Penelitian]] dan meninjau ulang struktur [[Prinsip Zettelkasten Modern]].',
        '',
        '## Prioritas Hari Ini',
        '',
        '- [x] Meninjau struktur notebook dan folder',
        '- [ ] Merapikan lampiran referensi PDF di Digital Library',
        '- [ ] Mengekspor cadangan JSON mingguan',
      ].join('\n'),
    }),
    makeNote({
      id: 'note_orphan_editorial',
      title: 'Catatan Lepas: Gagasan Desain Editorial',
      notebookId: 'nb_arsitektur',
      folderId: '',
      projectId: '',
      tagIds: ['tag_arsitektur'],
      isPinned: false,
      isFavorite: false,
      updatedAt: '2026-11-27T18:00:00.000Z',
      markdown: [
        '# Gagasan Desain Editorial',
        '',
        'Catatan ini belum memiliki wikilink masuk maupun keluar (Orphan Note), berguna untuk menguji deteksi catatan yatim pada Graph View. Di dalamnya terdapat penyebutan Metodologi Penelitian tanpa tautan langsung untuk mendemonstrasikan fitur Unlinked Mentions.',
      ].join('\n'),
    }),
  ];

  const noteLinks: NoteLink[] = [
    {
      id: createDeterministicLinkId('note_metodologi', 'note_zettelkasten'),
      ownerId,
      sourceNoteId: 'note_metodologi',
      targetNoteId: 'note_zettelkasten',
      createdAt: now,
    },
    {
      id: createDeterministicLinkId('note_metodologi', 'note_cloud_arch'),
      ownerId,
      sourceNoteId: 'note_metodologi',
      targetNoteId: 'note_cloud_arch',
      createdAt: now,
    },
    {
      id: createDeterministicLinkId('note_zettelkasten', 'note_metodologi'),
      ownerId,
      sourceNoteId: 'note_zettelkasten',
      targetNoteId: 'note_metodologi',
      createdAt: now,
    },
    {
      id: createDeterministicLinkId('note_cloud_arch', 'note_metodologi'),
      ownerId,
      sourceNoteId: 'note_cloud_arch',
      targetNoteId: 'note_metodologi',
      createdAt: now,
    },
    {
      id: createDeterministicLinkId('note_daily_today', 'note_metodologi'),
      ownerId,
      sourceNoteId: 'note_daily_today',
      targetNoteId: 'note_metodologi',
      createdAt: now,
    },
    {
      id: createDeterministicLinkId('note_daily_today', 'note_zettelkasten'),
      ownerId,
      sourceNoteId: 'note_daily_today',
      targetNoteId: 'note_zettelkasten',
      createdAt: now,
    },
  ];

  const attachments: Attachment[] = [
    {
      id: 'att_panduan_riset',
      ownerId,
      fileName: 'panduan-metodologi-2026.md',
      displayName: 'Panduan Metodologi Riset 2026.md',
      mimeType: 'text/markdown',
      size: 14820,
      storagePath: `users/${ownerId}/attachments/att_panduan_riset/panduan-metodologi-2026.md`,
      downloadUrl: '',
      textPreview:
        '# Ringkasan Eksekutif Metodologi 2026\n\nDokumen referensi utama untuk penyusunan instrumen penelitian, validasi sumber pustaka, dan pengkodean data kualitatif.',
      linkedNoteIds: ['note_metodologi', 'note_zettelkasten'],
      createdAt: now,
    },
    {
      id: 'att_skema_data',
      ownerId,
      fileName: 'spesifikasi-skema-cloud.json',
      displayName: 'Spesifikasi Skema Cloud v1.json',
      mimeType: 'application/json',
      size: 8420,
      storagePath: `users/${ownerId}/attachments/att_skema_data/spesifikasi-skema-cloud.json`,
      downloadUrl: '',
      textPreview:
        '{\n  "collection": "users/{uid}/notes/{noteId}",\n  "canonicalFormat": "tiptap-json",\n  "maxAttachmentSizeMB": 25\n}',
      linkedNoteIds: ['note_cloud_arch'],
      createdAt: now,
    },
  ];

  const projects: Project[] = [
    {
      id: 'proj_tesis',
      ownerId,
      name: 'Monograf & Sintesis Riset 2026',
      description: 'Pengelompokan catatan literatur, kerangka metodologi, dan daftar tugas penulisan.',
      status: 'active',
      color: '#1E4631',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj_fondasi',
      ownerId,
      name: 'Arsitektur Pengetahuan Pribadi',
      description: 'Penataan struktur notebook, standar tag, dan otomasi backup berkala.',
      status: 'active',
      color: '#B07D3B',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task_sintesis_bab1',
      ownerId,
      title: 'Menyelesaikan sintesis literatur pada catatan Metodologi Penelitian',
      description: 'Pastikan seluruh referensi utama memiliki tautan balik ke catatan atomik.',
      status: 'in_progress',
      priority: 'high',
      dueDateMs: new Date('2026-11-30T17:00:00.000Z').getTime(),
      linkedNoteId: 'note_metodologi',
      projectId: 'proj_tesis',
      checklist: [
        { id: 'chk_1', text: 'Memverifikasi 5 jurnal utama', completed: true },
        { id: 'chk_2', text: 'Menghubungkan wikilinks ke Zettelkasten', completed: true },
        { id: 'chk_3', text: 'Menulis rangkuman evaluasi', completed: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task_audit_backup',
      ownerId,
      title: 'Ekspor cadangan JSON mingguan dari ruang kerja SIMPUL',
      description: 'Simpan salinan arsip JSON terverifikasi ke penyimpanan lokal.',
      status: 'todo',
      priority: 'medium',
      dueDateMs: new Date('2026-11-29T12:00:00.000Z').getTime(),
      linkedNoteId: 'note_cloud_arch',
      projectId: 'proj_fondasi',
      checklist: [
        { id: 'chk_4', text: 'Unduh bundle JSON v1.0.0', completed: false },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task_review_zettelkasten',
      ownerId,
      title: 'Merapikan taksonomi tag lintas notebook',
      description: 'Menyatukan tag duplikat agar filter pencarian global tetap presisi.',
      status: 'done',
      priority: 'low',
      dueDateMs: new Date('2026-11-28T09:00:00.000Z').getTime(),
      linkedNoteId: 'note_zettelkasten',
      projectId: 'proj_fondasi',
      checklist: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const templates: Template[] = [
    {
      id: 'tpl_riset_literatur',
      ownerId,
      name: 'Catatan Telaah Literatur',
      description: 'Format terstruktur untuk merangkum buku, jurnal ilmiah, atau artikel referensi.',
      category: 'Riset & Akademik',
      defaultTagIds: ['tag_pkm', 'tag_metodologi'],
      createdAt: now,
      updatedAt: now,
      markdownBody: [
        '# Judul Referensi / Literatur',
        '',
        '> [!NOTE] Metadata Sumber',
        '> Penulis, Tahun Terbit, dan Tautan Sumber Utama.',
        '',
        '## Tesis & Argumen Utama',
        '',
        '- Gagasan kunci pertama',
        '- Gagasan kunci kedua',
        '',
        '## Keterkaitan dengan Catatan Lain',
        '',
        'Hubungkan dengan [[Metodologi Penelitian]] atau konsep terkait.',
        '',
        '## Tindak Lanjut',
        '',
        '- [ ] Ekstrak menjadi catatan atomik',
      ].join('\n'),
    },
    {
      id: 'tpl_jurnal_harian',
      ownerId,
      name: 'Jurnal Refleksi Harian',
      description: 'Template Daily Note untuk mencatat fokus utama, log pemikiran, dan evaluasi hari.',
      category: 'Produktivitas',
      defaultTagIds: ['tag_jurnal'],
      createdAt: now,
      updatedAt: now,
      markdownBody: [
        '# Jurnal Harian',
        '',
        '## Tiga Fokus Utama Hari Ini',
        '',
        '- [ ] Fokus utama 1',
        '- [ ] Fokus utama 2',
        '- [ ] Fokus utama 3',
        '',
        '## Catatan & Temuan Baru',
        '',
        'Tuliskan ide atau tautkan ke [[Prinsip Zettelkasten Modern]].',
        '',
        '## Refleksi Sore',
        '',
        '> Apa satu hal terpenting yang dipelajari hari ini?',
      ].join('\n'),
    },
    {
      id: 'tpl_dokumentasi_teknis',
      ownerId,
      name: 'Spesifikasi & Keputusan Arsitektur (ADR)',
      description: 'Dokumentasi keputusan teknis, konteks masalah, dan konsekuensi arsitektur.',
      category: 'Rekayasa & Teknis',
      defaultTagIds: ['tag_arsitektur'],
      createdAt: now,
      updatedAt: now,
      markdownBody: [
        '# ADR: Judul Keputusan Arsitektur',
        '',
        '> [!INFO] Status Keputusan',
        '> Diterima · Berlaku efektif mulai hari ini',
        '',
        '## Konteks & Permasalahan',
        '',
        'Uraikan latar belakang teknis serta keterkaitannya dengan [[Arsitektur Penyimpanan Cloud]].',
        '',
        '| Opsi | Kelebihan | Risiko |',
        '| --- | --- | --- |',
        '| Opsi A | Konsistensi tinggi | Kompleksitas awal |',
      ].join('\n'),
    },
  ];

  const reminders: Reminder[] = [
    {
      id: 'rem_tinjau_metodologi',
      ownerId,
      title: 'Tinjau kembali matriks Metodologi Penelitian sebelum pukul 17:00',
      remindAtMs: new Date('2026-11-29T10:00:00.000Z').getTime(),
      linkedNoteId: 'note_metodologi',
      linkedTaskId: 'task_sintesis_bab1',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rem_backup_mingguan',
      ownerId,
      title: 'Lakukan ekspor Backup JSON mingguan',
      remindAtMs: new Date('2026-11-30T08:00:00.000Z').getTime(),
      linkedNoteId: 'note_cloud_arch',
      linkedTaskId: 'task_audit_backup',
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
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
}
