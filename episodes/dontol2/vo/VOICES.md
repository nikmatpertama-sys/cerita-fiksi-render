# VOICES — Dontol2

Status: **resep draf dikunci untuk sampel; belum disetujui untuk full generation.**

Bahasa naskah dan VO: Bahasa Indonesia (id-ID).

- Model utama: Gemini `gemini-3.8-flash-tts` melalui Gemini Enterprise Agent Platform (Google Cloud OAuth/service account).
- Provider cadangan: ElevenLabs `eleven_v4`; style/speed tidak dikirim karena tidak didukung v4.
- Narasi POV Dontol dan dialog Dontol menggunakan identitas suara yang sama, tetapi tetap dua kelompok generate terpisah.
- Dialog karakter penting: satu kelompok suara masing-masing.
- Dialog extra `Anak-anak` dan `Warga` digabung dalam kelompok suara generik `EXTRAS`; label asal tetap dipertahankan di peta segmen.
- Semua voice sample maksimal 50 karakter per provider/voice.
- Tidak ada full VO sebelum sampel didengar dan disetujui.
- Jika QC menemukan suara sumber tidak konsisten, hasil ditahan. Generate ulang/switch provider untuk grup itu hanya setelah konfirmasi user.
- Rotasi key hanya sesudah penolakan eksplisit dan terverifikasi belum ada audio. Timeout/koneksi putus menghentikan proses untuk menghindari biaya ganda.

## Daftar identitas suara sementara

| Kelompok | Voice Gemini | Identitas |
|---|---|---|
| NARASI | Charon | Dontol |
| DIALOG Dontol | Charon | Dontol |
| DIALOG Bu Sari | Kore | Bu Sari |
| DIALOG Raka | Alnilam | Raka |
| DIALOG Pak Darma | Gacrux | Pak Darma |
| DIALOG Bu Lastri | Vindemiatrix | Bu Lastri |
| DIALOG Dimas | Puck | Dimas |
| DIALOG Nadia | Leda | Nadia |
| EXTRAS | Callirrhoe | Kelompok umum |

Voice fallback ElevenLabs belum dikunci karena katalog voice bahasa Indonesia dari akun user perlu diperiksa, dan voice ID yang sama harus tersedia di akun yang dipakai untuk rotasi.

Status akses Gemini: API key `GEMINI1–3` tidak dapat mengautentikasi Gemini Enterprise TTS. Perlu minimal satu secret `GCP_TTS_SA1_JSON` berisi service-account JSON Google Cloud dengan akses `roles/aiplatform.user`; SA2/SA3 hanya menambah rotasi bila berasal dari project berbeda.

## Catatan akses Gemini

Model Gemini 3.8 Flash TTS di dokumentasi Google saat ini diakses melalui Gemini Enterprise/Agent Platform dengan OAuth/service account, bukan sekadar Gemini Developer API key. Secret GEMINI1–3 saat ini lolos cek Gemini Developer API, tetapi belum bisa dinyatakan punya hak panggil model Enterprise. Lihat preflight terakhir.  


## Status fallback ELE1–ELE3 (hasil preflight API key)

- Ketiga key berada di paket Free dan katalog API masing-masing hanya memuat suara bahasa Inggris.
- Voice Library voices tidak dapat dipakai lewat API pada paket Free. Suara Indonesia dari katalog workspace ElevenLabs yang terhubung bukan berarti tersedia di ketiga API key tersebut.
- Sisa kuota TTS terakhir yang terukur: ELE1 1.804, ELE2 598, ELE3 11 karakter (total 2.413). Ini tidak cukup untuk menjadi cadangan seluruh naskah 1.432 kata.
- Karena itu field fallback dibiarkan kosong, bukan dipaksa menggunakan voice beraksen Inggris untuk dialog Bahasa Indonesia. Fallback otomatis baru boleh diaktifkan setelah ada voice Indonesia yang benar-benar dimiliki/tersedia lewat API pada akun yang dipakai dan kuotanya memadai.
