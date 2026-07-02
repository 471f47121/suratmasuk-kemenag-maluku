# PRD — Aplikasi Manajemen Surat Dinas (Kemenag Maluku)

## Original Problem Statement
"buatkan aplikasi surat masuk seperti ini, ada user admin utama, user pengguna biasa, user pimpinan, tambahkan bidang dan Tim untuk lembaran disposisinya"

Referensi UI: sistem PTSP Kemenag Maluku (Kanwil Kemenag Prov. Maluku) — tema hijau, kartu statistik, chart triwulan/tahunan, dan lembar disposisi resmi dengan Bidang & Tim Kerja.

## Personas
- **Admin Utama** — kelola user, kelola bidang/tim, semua CRUD surat, disposisi, hapus data
- **Pimpinan** — lihat surat masuk, buat disposisi ke Bidang & Tim Kerja
- **Pengguna Biasa (Staff)** — input surat masuk & keluar, lihat disposisi

## Architecture
- **Backend**: FastAPI + Motor (MongoDB async), JWT auth (bcrypt + cookies + Bearer), Emergent Object Storage untuk lampiran
- **Frontend**: React 19 + Tailwind + shadcn/ui + Recharts + lucide-react + sonner (toast)
- **Design**: Green Kemenag `#007D40` primary, Work Sans (headings) + IBM Plex Sans (body)

## Implemented (2 Feb 2026)
- Login multi-role (admin / pimpinan / staff) + seed otomatis 3 akun demo
- Dashboard: 4 stat cards (Surat Masuk / Keluar / Disposisi / Pengguna), chart Triwulan (Bar) + Tahunan (Line), Ringkasan Hari Ini, Aktivitas Terbaru
- Surat Masuk: CRUD lengkap + auto No. Agenda, upload lampiran PDF/gambar via Object Storage
- Surat Keluar: CRUD lengkap
- Disposisi: buat disposisi dari surat masuk dengan checkbox multi-select 9 Bidang + 9 Tim Kerja
- Lembar Disposisi cetak: kop resmi Kemenag, tabel metadata, isi disposisi, daftar Diteruskan Kepada bertanda centang, print A4 landscape/portrait via `window.print()`
- Buku Agenda: rekap surat masuk dengan filter bulan & search
- Galeri File: grid preview lampiran (PDF & image)
- Manajemen User (admin): CRUD user + assign bidang
- Manajemen Bidang & Tim Kerja (admin): CRUD 18 item terseed (Kabag TU, Kabid Madrasah, Pakis, Bimas Islam/Kristen, Pembimas Katolik/Hindu/Buddha, Sekretariat + 9 Tim Kerja)

## Test Credentials
- admin@kemenag.go.id / admin123
- pimpinan@kemenag.go.id / pimpinan123
- staff@kemenag.go.id / staff123

## Backlog (P1 / P2)
- P1: Detail view disposisi dengan riwayat tindak lanjut per Bidang/Tim
- P1: Notifikasi in-app saat surat baru masuk / disposisi baru untuk role terkait
- P1: Export laporan bulanan (Excel/PDF) dari Buku Agenda
- P2: Ubah numbering Lembar Disposisi menjadi 1-9 Bidang + a-i Tim Kerja terpisah (cosmetic)
- P2: Tanda tangan digital / QR pada lembar disposisi
- P2: Multi-tenant / cabang kanwil
- P2: Approval flow disposisi berjenjang
