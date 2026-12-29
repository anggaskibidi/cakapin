# Cakapin

Translate ID ↔ EN buat obrolan sehari-hari, bukan buat skripsi.

Cakapin bantu nerjemahin kalimat kasual lengkap sama slang, singkatan, `wkwk`, `coy`, dan sejenisnya jadi bahasa Inggris (atau sebaliknya) yang tetap terdengar natural. Jalan sepenuhnya di browser tanpa database.

![Pratinjau Cakapin](og-image.png)

## Yang bisa dilakukan

- Terjemahan dua arah (ID → EN dan EN → ID). Kalau arah ditukar, hasil terakhir otomatis pindah jadi input baru.
- Empat pilihan gaya: **Santai**, **Gaul**, **Sopan**, dan **Formal**.
- Auto-translate setelah berhenti mengetik 650 ms, atau tekan `Ctrl + Enter` buat langsung jalan.
- Simpan sampai 12 riwayat terakhir di browser, plus tombol salin dan bacakan suara (Web Speech API).
- Profil gaya opsional di menu Setelan biar hasil AI lebih sesuai sama cara ngomong kamu.

## Cara kerja mesin terjemahan

Ada tiga mode yang bisa dipilih di **Setelan**:

1. **Auto (default)**
   Hasil dari mesin Klasik langsung muncul duluan, lalu dirapikan sama AI gratis dari Pollinations (`text.pollinations.ai`). Karena Pollinations membatasi 1 request per 45 detik per IP, kalau lagi kena cooldown atau hasilnya kurang pas, hasil Klasik tetap dipakai.

2. **Klasik aja**
   Instan tanpa AI dan tanpa akun. Teks dinormalisasi dulu di `engine.js` (kamus slang & ekspresi), lalu diterjemahkan lewat endpoint publik Google Translate dengan fallback ke MyMemory.

3. **AI sendiri (BYOK)**
   Bisa sambungin API key dari provider apa pun yang kompatibel dengan format OpenAI:

   | Provider | Base URL | Model default |
   | --- | --- | --- |
   | OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
   | OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
   | Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
   | DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
   | Custom | Bebas (disarankan HTTPS) | Bebas |

## Jalankan secara lokal

Karena cuma file statis (`index.html`, `styles.css`, `engine.js`, `app.js`), kamu bisa langsung klik dua kali `index.html`.

Kalau mau pakai server lokal biar clipboard, `localStorage`, dan request CORS aman:

```bash
npx serve .
```

Atau lewat server Express bawaan:

```bash
npm install
npm run dev
```

## Privasi

Nggak ada backend atau database di tengah. Setelan, riwayat, dan API key cuma disimpan di `localStorage` browser (`cakapin.settings.v1`, `cakapin.history.v1`, `cakapin.aiCooldown`). Teks yang kamu ketik dikirim langsung dari browser ke layanan terjemahan yang aktif (Google Translate, MyMemory, Pollinations, atau provider AI pilihanmu).

## Lisensi

[MIT](LICENSE). Tidak berafiliasi dengan Google, MyMemory, Pollinations, OpenAI, OpenRouter, Groq, maupun DeepSeek.
