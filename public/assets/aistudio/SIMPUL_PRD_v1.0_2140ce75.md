# SIMPUL --- Product Requirements Document (PRD)

**Versi:** 1.0\
**Tanggal:** 28 November 2026\
**Status:** Draft dasar produk\
**Platform:** Web application\
**Pendekatan:** Dibangun sepenuhnya dari nol

------------------------------------------------------------------------

## 1. Ringkasan Produk

**Simpul** adalah aplikasi *Personal Knowledge Workspace* berbasis web
untuk menangkap, menyimpan, mengorganisasi, menghubungkan, dan menemukan
kembali informasi pribadi dalam satu tempat.

Simpul menggabungkan kemudahan pencatatan dan pengelolaan dokumen
seperti Evernote dengan sistem *connected knowledge* seperti Obsidian,
serta pola kerja workspace modern.

Simpul dirancang untuk penggunaan individu dan akses lintas perangkat
melalui penyimpanan cloud.

### 1.1 Visi

Menjadi ruang kerja pengetahuan pribadi yang membuat informasi mudah
dicatat, tertata, saling terhubung, dan mudah ditemukan kembali.

### 1.2 Prinsip Produk

1.  **Capture without friction** --- mencatat informasi harus cepat dan
    sederhana.
2.  **Organize without restriction** --- pengguna bebas mengatur catatan
    sesuai kebutuhannya.
3.  **Connect knowledge naturally** --- catatan dapat saling terhubung.
4.  **Retrieve efficiently** --- informasi yang pernah disimpan harus
    mudah ditemukan.
5.  **Own and protect your data** --- data pengguna aman dan dapat
    diekspor.

### 1.3 Positioning

Simpul bukan sekadar aplikasi notes, melainkan *cloud-based personal
knowledge management system*.

------------------------------------------------------------------------

## 2. Tujuan Produk

### 2.1 Tujuan Utama

-   Menyediakan satu tempat untuk menyimpan catatan, ide, jurnal,
    referensi, dan dokumentasi.
-   Memudahkan pengorganisasian melalui notebook, folder, dan tags.
-   Menyediakan editor yang mendukung Rich Text dan Markdown.
-   Menghubungkan catatan melalui wikilinks, backlinks, dan graph.
-   Mengelola dokumen serta lampiran dalam Digital Library.
-   Menyediakan fitur produktivitas pribadi.
-   Menyinkronkan data melalui cloud dan melindungi data berdasarkan
    akun pengguna.

### 2.2 Bukan Tujuan Produk

Pada versi awal, Simpul **tidak** ditujukan untuk:

-   Kolaborasi tim secara real-time.
-   Menggantikan aplikasi pengolah kata kompleks.
-   Menjadi penyimpanan file umum seperti Google Drive.
-   Menjadi project management suite yang kompleks.
-   Menyediakan chatbot atau fitur AI di dalam aplikasi.

**Catatan:** Google AI Studio digunakan sebagai alat bantu pembangunan
aplikasi. Hal tersebut tidak berarti Simpul harus memiliki fitur AI.
Integrasi AI produk ditunda sampai fondasi aplikasi stabil.

------------------------------------------------------------------------

## 3. Target Pengguna dan Skenario

### 3.1 Target Pengguna

Pengguna individu yang membutuhkan sistem untuk menyimpan dan mengelola
informasi pribadi, akademik, pekerjaan, pembelajaran, maupun ide.

### 3.2 Skenario Penggunaan

  Skenario                 Aktivitas
  ------------------------ ------------------------------------------
  Mencatat ide             Membuat catatan melalui Quick Capture
  Menyusun materi          Mengelompokkan catatan dalam notebook
  Menulis dokumentasi      Menggunakan Rich Text atau Markdown
  Menyimpan referensi      Mengunggah dokumen atau menyimpan tautan
  Menulis jurnal           Membuat Daily Notes
  Mengelola pekerjaan      Membuat tasks dan checklist
  Menghubungkan gagasan    Menggunakan wikilinks dan backlinks
  Menemukan informasi      Menggunakan global search dan filter
  Akses lintas perangkat   Membuka data yang tersimpan di cloud

------------------------------------------------------------------------

## 4. Ruang Lingkup Produk

Simpul memiliki enam kelompok modul utama.

### 4.1 Notes Management

Fitur: - Membuat, melihat, mengedit, dan menghapus catatan. - Quick
Capture. - Pin dan Favorites. - Archive dan Trash. - Restore catatan
dari Trash. - Duplicate note. - Recent notes dan recently edited. -
Pengurutan berdasarkan judul, tanggal dibuat, dan tanggal diperbarui. -
Tampilan list dan grid.

### 4.2 Organization

Fitur: - Notebook sebagai koleksi utama catatan. - Folder untuk
pengelompokan hierarkis opsional. - Tags untuk kategorisasi lintas
notebook. - Pemindahan catatan antar-notebook dan folder. - Filter
catatan berdasarkan notebook, folder, dan tags.

Ketentuan: - Catatan tidak wajib memiliki folder. - Catatan dapat
memiliki beberapa tags. - Struktur organisasi tidak boleh menghalangi
pencarian dan relasi antarnote.

### 4.3 Hybrid Editor

Sediakan tiga mode: 1. **Rich Text** --- editor visual dengan toolbar.
2. **Markdown** --- penulisan menggunakan sintaks Markdown. 3.
**Preview** --- tampilan hasil render.

Elemen yang didukung: - Heading. - Bold, italic, underline,
strikethrough. - Bullet list dan numbered list. - Checklist. -
Blockquote. - Table. - Code block. - Callout. - Hyperlink. - Wikilink. -
Image. - File attachment. - Horizontal divider.

Ketentuan editor: - Ketiga mode bekerja pada satu dokumen yang sama. -
Perubahan mode tidak boleh menghilangkan konten atau format yang
didukung. - Autosave berjalan tanpa harus berpindah halaman. - Status
penyimpanan terlihat oleh pengguna. - Format yang tidak dapat dikonversi
harus dipertahankan atau diberi peringatan; jangan membuang konten
diam-diam.

### 4.4 Knowledge Management

Fitur: - Wikilinks untuk menghubungkan catatan. - Backlinks untuk
melihat catatan yang merujuk ke catatan aktif. - Outgoing links. -
Unlinked mentions sebagai pengembangan lanjutan. - Global graph. - Local
graph. - Orphan notes, yaitu catatan tanpa relasi.

Ketentuan: - Setiap catatan memiliki ID permanen. - Relasi disimpan
menggunakan ID, bukan hanya judul. - Perubahan judul tidak memutus
relasi. - Penghapusan catatan harus menangani relasi yang mengarah
kepadanya.

### 4.5 Digital Library

Fitur: - Upload file. - Drag-and-drop upload. - Preview gambar. -
Preview PDF. - Download file. - Mengubah nama tampilan file. - Menghapus
file. - Menghubungkan file dengan satu atau lebih catatan. - Melihat
seluruh attachment pada satu halaman Library.

Jenis file awal: - PDF. - DOCX, XLSX, PPTX. - JPG, PNG, WebP. - File
teks dan format lain yang diizinkan.

Ketentuan: - File binary disimpan di Cloud Storage, bukan sebagai Base64
dalam Firestore. - Metadata file disimpan di Firestore. - Terapkan
validasi MIME type dan ukuran file. - Batas awal yang disarankan: 25 MB
per file, dapat diubah melalui konfigurasi. - Jangan menjalankan atau
menampilkan file executable.

### 4.6 Personal Productivity

Fitur: - Daily Notes. - Tasks. - Checklist. - Templates. - Calendar
view. - Reminders. - Projects sederhana. - Statistik menulis dasar.

Projects hanya berfungsi sebagai pengelompokan catatan dan tugas
pribadi, bukan sistem manajemen proyek kompleks.

### 4.7 Account, Cloud, dan Settings

Fitur: - Google Sign-In. - Logout. - Profil pengguna. - Preferensi
tampilan. - Theme settings. - Pengaturan editor. - Pengaturan
autosave. - Backup dan export. - Restore data. - Informasi penggunaan
storage jika tersedia.

------------------------------------------------------------------------

## 5. Struktur Navigasi

### Main

-   Home
-   Quick Capture
-   Recent
-   Favorites
-   Search

### Knowledge

-   All Notes
-   Graph View
-   Tags
-   Notebooks

### Productivity

-   Daily Notes
-   Tasks
-   Projects
-   Reminders

### Library

-   Attachments
-   Archive
-   Trash

### Settings

-   Account
-   Appearance
-   Editor
-   Data & Backup

Navigasi harus dapat diciutkan. Pada layar kecil, sidebar berubah
menjadi drawer atau navigasi yang sesuai untuk perangkat mobile.

------------------------------------------------------------------------

## 6. Prinsip UI/UX dan Design Direction

### 6.1 Arah Visual

Gunakan pendekatan **Modern Editorial Workspace**: - Clean dan
minimal. - Tenang, profesional, dan tidak ramai. - Fokus pada
keterbacaan dan ruang menulis. - Whitespace yang cukup. - Hierarki
tipografi jelas. - Komponen konsisten. - Dekorasi visual seperlunya.

Hindari: - Dashboard SaaS generik. - Terlalu banyak nested cards. -
Gradient mencolok. - Shadow berat. - Toolbar penuh tombol. - Animasi
dekoratif yang tidak membantu pekerjaan.

### 6.2 Layout Utama

Gunakan pola tiga panel:

  Panel              Fungsi
  ------------------ ---------------------------------------------------
  Sidebar kiri       Navigasi, notebook, folder, tags
  Workspace tengah   Daftar catatan, editor, search, graph, library
  Inspector kanan    Properties, tags, backlinks, outline, attachments

Inspector kanan dapat disembunyikan untuk memberi ruang lebih luas saat
menulis.

### 6.3 Design System

Design system harus dibuat sebelum pengembangan fitur.

Arah awal palet: - Pine Green sebagai warna primer. - Warm Ivory sebagai
latar utama. - Soft Stone sebagai warna sekunder. - Brass sebagai aksen
terbatas. - Dark Forest untuk teks utama.

Tipografi yang dapat digunakan: - IBM Plex Sans untuk UI. - Source Serif
4 untuk pengalaman membaca. - IBM Plex Mono untuk kode.

Warna, ukuran teks, spacing, radius, border, elevation, dan state
interaksi harus didefinisikan sebagai design tokens. Nilai final
ditetapkan setelah eksplorasi visual dan pemeriksaan kontras.

### 6.4 Responsivitas dan Aksesibilitas

-   Mendukung desktop, tablet, dan mobile.
-   Target lebar pengujian: 375, 768, 1024, dan 1440 piksel.
-   Mendukung navigasi keyboard.
-   Memiliki visible focus state.
-   Kontras warna memadai.
-   Memperhatikan semantic HTML dan label kontrol.
-   Menghormati preferensi reduced motion.
-   Target aksesibilitas: WCAG 2.2 AA.

------------------------------------------------------------------------

## 7. Arsitektur dan Teknologi

### 7.1 Rekomendasi Stack

  Lapisan                   Teknologi
  ------------------------- --------------------------------------------
  Development environment   Google AI Studio Build
  Frontend                  React + TypeScript
  Build tool                Vite
  Styling                   Tailwind CSS atau sistem styling konsisten
  UI icons                  Lucide
  Routing                   React Router
  Rich text editor          Tiptap
  Graph visualization       React Flow atau D3.js
  Authentication            Firebase Authentication
  Database                  Cloud Firestore
  File storage              Firebase Cloud Storage
  Hosting                   Google Cloud Run
  Validation                Zod atau validasi TypeScript yang setara

Versi dan kompatibilitas dependency harus diperiksa pada saat
implementasi. Jangan memasang library yang tumpang tindih tanpa alasan.

### 7.2 Prinsip Arsitektur

-   Pisahkan UI, business logic, dan data access.
-   Seluruh operasi database melalui service layer.
-   Komponen UI tidak mengandung query Firestore yang tersebar.
-   Gunakan TypeScript types untuk seluruh model data.
-   Validasi input di sisi aplikasi dan sisi server bila relevan.
-   Gunakan Firebase Security Rules sebagai batas keamanan utama untuk
    akses langsung dari client.
-   Rahasia dan kredensial privileged tidak boleh berada di frontend.

### 7.3 Struktur Folder Awal

``` text
src/
├── app/
│   ├── router/
│   └── providers/
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── editor/
│   └── common/
├── features/
│   ├── notes/
│   ├── notebooks/
│   ├── folders/
│   ├── tags/
│   ├── graph/
│   ├── library/
│   ├── search/
│   ├── tasks/
│   ├── projects/
│   ├── templates/
│   └── settings/
├── services/
│   ├── firebase/
│   ├── notes.service.ts
│   ├── notebooks.service.ts
│   ├── attachments.service.ts
│   ├── search.service.ts
│   └── sync.service.ts
├── hooks/
├── types/
├── utils/
└── styles/
```

Struktur boleh disesuaikan selama pemisahan tanggung jawab tetap
terjaga.

------------------------------------------------------------------------

## 8. Data Model dan Database

Gunakan struktur data per pengguna dengan Firebase UID sebagai batas
kepemilikan.

Struktur konseptual:

``` text
users/{uid}
  profile
  settings/preferences
  notes/{noteId}
  notebooks/{notebookId}
  folders/{folderId}
  tags/{tagId}
  noteLinks/{linkId}
  attachments/{attachmentId}
  tasks/{taskId}
  projects/{projectId}
  templates/{templateId}
  reminders/{reminderId}
```

### 8.1 Notes

Field utama: - `id` - `title` - `content` - `contentFormat` -
`notebookId` - `folderId` - `tagIds` - `isPinned` - `isArchived` -
`isDeleted` - `createdAt` - `updatedAt` - `revision`

Gunakan Tiptap JSON sebagai format konten kanonis. Markdown dapat
disediakan sebagai format input, output, dan pertukaran.

### 8.2 Notebook

Field utama: - `id` - `name` - `description` - `color` - `icon` -
`createdAt` - `updatedAt`

### 8.3 Folder

Field utama: - `id` - `name` - `parentFolderId` - `notebookId` -
`createdAt` - `updatedAt`

### 8.4 Tags

Field utama: - `id` - `name` - `color` - `createdAt`

### 8.5 Note Links

Field utama: - `id` - `sourceNoteId` - `targetNoteId` - `createdAt`

Gunakan identitas relasi yang mencegah duplikasi pasangan source-target.

### 8.6 Attachments

Field utama: - `id` - `fileName` - `displayName` - `mimeType` - `size` -
`storagePath` - `linkedNoteIds` - `createdAt`

### 8.7 Tasks

Field utama: - `id` - `title` - `description` - `status` - `dueDate` -
`priority` - `linkedNoteId` - `projectId` - `createdAt` - `updatedAt`

Gunakan timestamp Firestore, bukan string tanggal bebas, untuk field
waktu yang perlu diurutkan atau difilter.

------------------------------------------------------------------------

## 9. Penyimpanan, Autosave, dan Sinkronisasi

### 9.1 Autosave

-   Gunakan debounce sekitar 800--1.200 ms sebagai titik awal.
-   Tampilkan status Menyimpan, Tersimpan, dan Gagal menyimpan.
-   Simpan ketika editor kehilangan fokus atau pengguna berpindah
    halaman.
-   Pastikan operasi save yang lebih lama tidak menimpa perubahan yang
    lebih baru.
-   Berikan recovery untuk perubahan yang belum berhasil dikirim.

### 9.2 Sinkronisasi

-   Cloud menjadi sumber data utama.
-   Gunakan listener hanya pada data yang diperlukan.
-   Hindari listener real-time yang tidak digunakan.
-   Cache lokal dapat membantu kecepatan dan penggunaan offline.
-   Status offline dan kegagalan sinkronisasi harus terlihat.

### 9.3 Konflik Edit

Versi awal menggunakan conflict detection dan recovery: - Simpan
revision atau updatedAt yang relevan. - Deteksi perubahan yang terjadi
sejak dokumen dibuka. - Jangan diam-diam menimpa versi lain. - Sediakan
mekanisme mempertahankan dan memulihkan versi konflik.

Jangan mengklaim sinkronisasi bebas konflik tanpa implementasi dan
pengujian yang membuktikannya.

------------------------------------------------------------------------

## 10. Search

### Basic Search

-   Judul catatan.
-   Isi catatan.
-   Nama notebook.
-   Tags.

### Advanced Filters

-   Notebook.
-   Folder.
-   Tags.
-   Rentang tanggal.
-   Status pin.
-   Status archive.
-   Jenis konten.

Firestore bukan mesin full-text search. Untuk versi awal, gunakan indeks
pencarian aplikasi yang diperbarui dari data tersinkronisasi. Evaluasi
layanan pencarian khusus jika volume data meningkat.

Sediakan: - Global search. - Search results. - Filter. - Recent searches
(opsional). - Command Palette dengan shortcut `Ctrl/Cmd + K`.

------------------------------------------------------------------------

## 11. Graph dan Wikilinks

### Wikilinks

Contoh sintaks:

``` markdown
[[Metodologi Penelitian]]
```

Saat pengguna mengetik wikilink: - Tampilkan pilihan catatan yang
cocok. - Izinkan membuka catatan tujuan. - Izinkan membuat catatan baru
jika belum tersedia.

### Graph

Global Graph: - Menampilkan relasi seluruh catatan sesuai filter. - Node
dapat dipilih. - Klik node membuka catatan. - Sediakan zoom, pan, dan
pencarian node.

Local Graph: - Menampilkan relasi catatan aktif. - Memiliki batas
kedalaman relasi.

Gunakan pagination, filtering, atau pembatasan node agar graph tetap
responsif ketika data bertambah.

------------------------------------------------------------------------

## 12. Functional Requirements

  ID      Modul          Kebutuhan                        Prioritas
  ------- -------------- -------------------------------- -----------
  FR-01   Account        Google Sign-In                   P0
  FR-02   Account        Logout dan session               P0
  FR-03   Notes          CRUD catatan                     P0
  FR-04   Notes          Autosave dan cloud persistence   P0
  FR-05   Notes          Pin, archive, trash, restore     P0
  FR-06   Editor         Rich Text                        P0
  FR-07   Editor         Markdown dan Preview             P0
  FR-08   Organization   Notebook dan folder              P0
  FR-09   Organization   Tags                             P0
  FR-10   Knowledge      Wikilinks dan backlinks          P0
  FR-11   Knowledge      Graph view                       P1
  FR-12   Search         Global search                    P0
  FR-13   Search         Advanced filters                 P1
  FR-14   Productivity   Quick Capture                    P0
  FR-15   Productivity   Daily Notes                      P1
  FR-16   Productivity   Templates                        P1
  FR-17   Productivity   Tasks                            P1
  FR-18   Productivity   Calendar dan reminders           P2
  FR-19   Library        Upload dan preview attachment    P1
  FR-20   Library        Digital Library                  P1
  FR-21   Productivity   Projects sederhana               P2
  FR-22   Cloud          Sinkronisasi                     P0
  FR-23   Cloud          Offline cache dan recovery       P1
  FR-24   Data           JSON export/import               P0
  FR-25   Data           Markdown export/import           P1
  FR-26   Data           Backup dan restore               P0
  FR-27   UI             List dan grid view               P1
  FR-28   UI             Theme dan focus mode             P1
  FR-29   UI             Keyboard shortcuts               P1
  FR-30   Security       Isolasi data per pengguna        P0

**Prioritas:** - P0: wajib untuk fondasi aplikasi yang dapat
digunakan. - P1: fitur penting untuk pengalaman produk lengkap. - P2:
pengembangan lanjutan.

------------------------------------------------------------------------

## 13. Non-Functional Requirements

  -----------------------------------------------------------------------
  Aspek                               Persyaratan
  ----------------------------------- -----------------------------------
  Performance                         Interaksi editor dan navigasi
                                      terasa responsif

  Reliability                         Status penyimpanan akurat dan
                                      kegagalan dapat dipulihkan

  Security                            Data terisolasi per akun

  Scalability                         Mendukung pertumbuhan jumlah
                                      catatan dan lampiran

  Accessibility                       Target WCAG 2.2 AA

  Responsive                          Desktop, tablet, dan mobile

  Maintainability                     Modular, typed, dan terdokumentasi

  Portability                         Data dapat diekspor dalam format
                                      terbuka

  Data integrity                      Relasi dan konten tidak rusak
                                      ketika judul atau metadata berubah
  -----------------------------------------------------------------------

Target performa perlu diukur pada perangkat dan ukuran data yang
realistis. Hindari menetapkan klaim performa tanpa pengujian.

------------------------------------------------------------------------

## 14. Keamanan dan Privasi

-   Gunakan Firebase Authentication.
-   Batasi akses Firestore berdasarkan UID pemilik.
-   Terapkan Storage Rules untuk membatasi file berdasarkan UID.
-   Validasi tipe dan ukuran file.
-   Jangan menyimpan API key privileged di frontend.
-   Jangan mengandalkan UI sebagai satu-satunya lapisan keamanan.
-   Sediakan mekanisme export data pengguna.
-   Sediakan penghapusan data akun dan file terkait sesuai kebijakan
    produk.
-   Uji akses lintas akun menggunakan Firebase Emulator Suite.
-   Pertimbangkan backup berkala dan prosedur pemulihan.

------------------------------------------------------------------------

## 15. Backup, Import, dan Export

Sediakan: - Export seluruh data ke JSON. - Export catatan ke Markdown. -
Export attachment sebagai arsip file. - Import data dari format Simpul
yang terdokumentasi. - Validasi sebelum import. - Laporan jumlah data
berhasil dan gagal. - Pencegahan duplikasi saat import. - Konfirmasi
sebelum operasi restore yang berpotensi menimpa data.

Format backup harus memiliki versi schema agar formatnya dapat
dikembangkan tanpa kehilangan kompatibilitas.

------------------------------------------------------------------------

## 16. Tahapan Pengembangan

### Fase 1 --- Foundation

-   Design system.
-   Application shell.
-   Navigation.
-   Firebase setup.
-   Authentication.
-   Firestore schema.
-   Security Rules.
-   Notes CRUD dasar.

### Fase 2 --- Writing Experience

-   Tiptap editor.
-   Rich Text.
-   Markdown.
-   Preview.
-   Autosave.
-   Checklist, tables, callouts.
-   Attachment dasar.

### Fase 3 --- Knowledge Management

-   Notebook.
-   Folder.
-   Tags.
-   Wikilinks.
-   Backlinks.
-   Global graph.
-   Local graph.

### Fase 4 --- Library dan Search

-   Digital Library.
-   Upload dan preview.
-   Global search.
-   Advanced filters.
-   Command Palette.

### Fase 5 --- Productivity

-   Daily Notes.
-   Tasks.
-   Templates.
-   Projects.
-   Calendar.
-   Reminders.

### Fase 6 --- Stabilization dan Release

-   Backup dan restore.
-   Offline handling.
-   Conflict recovery.
-   Security audit.
-   Performance testing.
-   Accessibility audit.
-   Responsive testing.
-   Deployment ke Cloud Run.

### Future Development --- AI (Tidak termasuk rilis awal)

-   AI Knowledge Assistant.
-   Semantic Search.
-   Summarization.
-   Smart Tagging.
-   AI Writing Assistant.

------------------------------------------------------------------------

## 17. Definition of Done

Simpul dapat dinyatakan siap untuk rilis awal apabila:

-   Pengguna dapat login dan logout.
-   Pengguna dapat membuat, mengedit, dan menghapus catatan.
-   Catatan tersimpan di cloud.
-   Autosave memiliki status yang akurat.
-   Rich Text, Markdown, dan Preview berfungsi sesuai format yang
    didukung.
-   Notebook, folder, dan tags berfungsi.
-   Wikilinks dan backlinks mengarah ke catatan yang benar.
-   Search dapat menemukan catatan yang tersimpan.
-   Attachment dapat diunggah, dibuka, dan dihapus.
-   Backup dan restore telah diuji.
-   Security Rules mencegah akses lintas pengguna.
-   Tampilan responsif dan dapat digunakan dengan keyboard.
-   Tidak ada tombol utama yang hanya menjadi dekorasi.
-   Tidak ada data yang hilang secara diam-diam ketika terjadi error.

------------------------------------------------------------------------

## 18. Risiko dan Mitigasi

  -----------------------------------------------------------------------
  Risiko                              Mitigasi
  ----------------------------------- -----------------------------------
  Konversi Rich Text dan Markdown     Tetapkan format kanonis dan uji
  kehilangan format                   round-trip

  Konflik edit lintas perangkat       Revision check dan conflict
                                      recovery

  Biaya cloud meningkat               Pantau read/write, storage, dan
                                      transfer

  Search tidak memadai                Indeks aplikasi, evaluasi search
                                      service

  Graph lambat                        Filter, depth limit, dan pembatasan
                                      node

  File tidak aman atau terlalu besar  Validasi MIME, ukuran, dan akses

  Security Rules terlalu longgar      Emulator testing dan audit rules

  Pembangunan AI Studio tidak         Fase kecil, acceptance criteria,
  konsisten                           dan regression test
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 19. Keputusan Produk yang Ditetapkan

  Komponen            Keputusan
  ------------------- ------------------------------
  Nama produk         SIMPUL
  Kategori            Personal Knowledge Workspace
  Platform            Web
  Pengguna            Individu
  Penyimpanan         Cloud-first
  Backend             Firebase
  Editor              Hybrid
  Desain              Custom Modern Editorial
  Cakupan             Complete, dibangun bertahap
  AI dalam produk     Ditunda
  Basis pembangunan   Sepenuhnya dari nol

**Prinsip akhir:** bangun fondasi data, editor, dan relasi antarnote
dengan benar sebelum memperluas fitur. Simpul harus menjadi aplikasi
yang benar-benar dapat digunakan, bukan sekadar kumpulan halaman dan
mockup.
