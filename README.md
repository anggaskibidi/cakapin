# Cakapin

**Translate yang ngerti gaya lo.**

Cakapin adalah penerjemah web ringan yang mengubah bahasa Indonesia sehari-hari — slang, singkatan, `wkwk`, `coy`, `banget`, `gimana sih` — menjadi bahasa Inggris kasual yang natural, bukan terjemahan kaku. Mendukung dua arah: **ID → EN** dan **EN → ID**.

Semuanya berjalan di browser: tanpa install, tanpa build, tanpa database.

![Pratinjau Cakapin](og-image.png)

## Fitur

- **Dua arah** — ID → EN dan EN → ID. Saat arah ditukar, hasil sebelumnya otomatis dipindahkan menjadi input baru.
- **Empat gaya** — Santai (default), Gaul, Sopan, dan Formal. Gaya memengaruhi pilihan kata, tingkat keformalan, dan penanganan tawa atau sapaan.
- **Mode mesin fleksibel** — Auto (klasik instan + penyempurnaan AI gratis), Klasik saja, atau AI sendiri dengan API key pengguna.
- **Terjemahan otomatis** — berhenti mengetik selama 650 ms, hasil langsung diproses. `Ctrl + Enter` untuk menerjemahkan segera.
- **Riwayat** — 12 terjemahan terakhir tersimpan di browser dan dapat diklik untuk dibuka kembali.
- **Salin & dengarkan** — salin hasil dengan satu klik, atau bacakan lewat suara bawaan browser/OS.
- **Profil gaya** — deskripsi singkat tentang cara bicara pengguna (opsional) yang dipakai AI agar hasil lebih personal.
- **Ringan & portabel** — empat berkas inti, tanpa framework, tanpa langkah build, siap di-deploy sebagai situs statis.

## Cara pakai

1. Buka aplikasinya (lihat bagian [Deploy ke Vercel](#deploy-ke-vercel) atau [Menjalankan secara lokal](#menjalankan-secara-lokal)).
2. Tulis pesan di kotak **Pesan lo** (maksimal 800 karakter).
3. Hasil muncul otomatis di kotak **Hasilnya**.
4. Atur arah, gaya, dan mesin sesuai kebutuhan lewat bilah kontrol atau tombol **Setelan**.

## Mode mesin

### Auto (default)

Dua lapis:

1. **Klasik — instan.** Teks dinormalisasi di browser (slang, singkatan, dan ekspresi seperti `wkwk`/`coy`/`anjir` diproses terlebih dahulu), lalu diterjemahkan melalui endpoint publik Google Translate dengan fallback MyMemory. Hasilnya kemudian disesuaikan dengan gaya yang dipilih.
2. **AI gratis — ±8 detik menyusul.** Hasil klasik disempurnakan oleh Pollinations (`text.pollinations.ai`) memakai teks, arah, gaya, dan profil pengguna.

Jika AI gratis sedang terkena limit, hasil klasik tetap digunakan dan sebuah catatan kecil muncul di bawah hasil. Cakapin menyimpan waktu cooldown dan mencoba lagi secara otomatis setelahnya. Jawaban AI yang kosong atau tidak lolos pemeriksaan kualitas (misalnya masih berbahasa sumber) akan ditolak dan diganti hasil klasik.

> **Batas AI gratis:** Pollinations membatasi **1 permintaan per 45 detik per jaringan (IP)**. Beberapa pengguna di balik IP yang sama (Wi-Fi kantor/kampus, NAT operator seluler) berbagi kuota tersebut. Untuk pemakaian tanpa batas, gunakan mode **AI sendiri**.

### Klasik aja

Hanya lapis klasik: instan, tanpa AI, tanpa akun, dan tanpa batas AI. Cocok saat koneksi lambat atau hasil cepat lebih diutamakan.

### AI sendiri (API key)

Menghubungkan penyedia apa pun yang kompatibel dengan format OpenAI. Preset yang tersedia:

| Provider | Base URL | Model default |
|---|---|---|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| Custom / lainnya | bebas (format OpenAI) | bebas |

API key disimpan di `localStorage` browser pengguna dan hanya dikirim ke provider yang dipilih. Pada situs yang di-host di Vercel, endpoint kustom harus menggunakan **HTTPS** agar tidak diblokir Content Security Policy di `vercel.json`.

## Deploy ke Vercel

Cakapin adalah situs statis murni — **tanpa build step**. Konfigurasi di `vercel.json` sudah mencakup `cleanUrls`, header keamanan (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`), dan `Cache-Control` agar pembaruan berkas langsung terlihat.

### Lewat dashboard (disarankan)

1. Unggah folder proyek ini ke repositori GitHub, GitLab, atau Bitbucket.
2. Buka [vercel.com/new](https://vercel.com/new) lalu impor repositori tersebut.
3. Biarkan pengaturan default: **Framework Preset: Other**, **Build Command** kosong, **Output Directory** default (root). Jika Vercel meminta konfirmasi, pilih *No framework*.
4. Klik **Deploy**. Situs akan tersedia di `https://<nama-proyek>.vercel.app`.

### Lewat CLI

```bash
npm i -g vercel
vercel          # deploy preview
vercel --prod   # deploy production
```

Atau tanpa instalasi global: `npx vercel --prod`.

### Setelah deploy

URL di `index.html` memakai placeholder `https://cakapin.vercel.app`. Jika nama proyek atau domain kustom berbeda, ganti URL tersebut di:

- `<link rel="canonical">`
- `og:url`
- `og:image` dan `twitter:image` — harus URL absolut
- `twitter:image`

Gambar pratinjau berbagi ada di `og-image.png` (1200×630). Untuk menggantinya, timpa berkas tersebut dengan gambar berukuran sama. Jika domain akhir berbeda, teks `cakapin.vercel.app` di dalam gambar juga perlu diperbarui.

## Menjalankan secara lokal

- **Paling cepat:** klik dua kali `index.html`. Semua fitur inti berjalan dari `file://`.
- **Server lokal** (disarankan untuk pengujian localStorage dan clipboard):

  ```bash
  npx serve .
  # atau
  python -m http.server 4173
  ```

  Lalu buka `http://localhost:4173/` (atau port yang tertera).

## Privasi dan data

- Tidak ada server, database, atau akun milik Cakapin. Setelan, riwayat, dan API key hanya disimpan di `localStorage` browser masing-masing pengguna:
  - `cakapin.settings.v1` — mode, arah, gaya, profil, preset, base URL, model, API key
  - `cakapin.history.v1` — 12 riwayat terakhir
  - `cakapin.aiCooldown` — waktu berakhirnya cooldown AI gratis
- Teks yang diterjemahkan dikirim ke layanan pihak ketiga untuk diproses:
  - mode **Klasik**: Google Translate (endpoint publik `clients5.google.com`), fallback MyMemory;
  - mode **Auto**: ditambah Pollinations (`text.pollinations.ai`);
  - mode **AI sendiri**: hanya ke provider yang dipilih pengguna.
- Jangan menyimpan API key di perangkat bersama, dan jangan gunakan layanan ini untuk data sensitif (kata sandi, data pribadi orang lain, dokumen rahasia).

## Struktur proyek

```
index.html          Halaman, markup, dan meta SEO/Open Graph
styles.css          Seluruh tampilan, termasuk layout responsif dan animasi
engine.js           Mesin terjemahan: normalisasi slang, placeholder ekspresi,
                    Google/MyMemory, prompt & pemanggilan AI, validasi hasil AI
app.js              Lapisan UI: auto-translate, arah, gaya, riwayat, setelan,
                    cooldown, toast, TTS
vercel.json         Konfigurasi Vercel: cleanUrls dan header keamanan
favicon.svg         Favicon vektor
favicon.ico         Favicon fallback (32×32 & 64×64)
apple-touch-icon.png  Ikon 180×180 untuk iOS
og-image.png        Gambar pratinjau berbagi 1200×630
LICENSE             Lisensi MIT
README.md           Dokumentasi ini
.gitignore          Supaya .vercel/ dan node_modules/ nggak ikut ke-commit
```

## Kustomisasi cepat

- **Contoh kalimat** — ubah konstanta `EXAMPLES` di `app.js`.
- **Warna & font** — ubah variabel CSS di bagian `:root` pada `styles.css`.
- **Daftar provider AI** — ubah `PRESETS` di `app.js`.
- **Kamus gaya & prompt AI** — lihat `engine.js` (konstanta `TONES`, kamus slang, dan prompt sistem).

## Batasan dan troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Hasil cuma "Klasik", AI gratis tidak muncul | Cooldown 45 detik (1 permintaan per jaringan). Tunggu — Cakapin otomatis mencoba lagi. Atau beralih ke mode AI sendiri. |
| "AI gratis ngasih jawaban yang kurang pas" | Jawaban AI tidak lolos pemeriksaan kualitas (misalnya masih berbahasa sumber), sehingga Cakapin memakai hasil klasik. Coba lagi atau ganti gaya. |
| "API key lo ditolak provider" | Periksa kembali API key, base URL, dan model di Setelan. |
| Gagal terhubung ke mesin terjemahan | Periksa koneksi internet. Endpoint publik Google/MyMemory dapat membatasi permintaan saat ramai. |
| Mode AI sendiri gagal saat dibuka dari `file://` | Sebagian provider menolak permintaan CORS dari `file://`. Gunakan server lokal atau deploy ke Vercel. |
| Endpoint kustom gagal di situs Vercel | Pastikan base URL memakai `https://` (diwajibkan CSP). |
| Tombol "Dengerin" tidak bersuara | Suara bergantung pada voice bawaan OS/browser. Di sebagian browser, diperlukan satu interaksi pengguna sebelum voice tersedia. |
| Font tampak berbeda | Google Fonts tidak termuat (offline atau diblokir). Font cadangan sistem tetap digunakan dan fungsi tidak terpengaruh. |

## Lisensi

Dirilis di bawah [MIT License](LICENSE).

Cakapin bukan produk resmi dan tidak berafiliasi dengan Google, MyMemory, Pollinations, OpenAI, OpenRouter, Groq, atau DeepSeek. Merek dan layanan pihak ketiga adalah milik masing-masing pemiliknya.
