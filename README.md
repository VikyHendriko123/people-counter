# Aplikasi People Counter

Aplikasi desktop dan mobile untuk menghitung jumlah orang menggunakan teknologi computer vision berbasis YOLOv11.

---

## 📦 Getting Started

### 🔧 Instalasi Desktop

1. Pindah ke folder desktop dan instal dependensi pada root project:

```bash
cd desktop
pnpm install
```

## 📖 React Client

2. Pindah ke dalam folder client dan jalankan instalasi dependensi React dan jalankan mode development

```bash
pnpm install
pnpm run dev
```

3. Production build untuk React

```bash
pnpm run build
```

## 📖 Express Server

1. Pindah ke folder server dan jalankan instalasi dependensi

```bash
cd server
pnpm install
```

2. Jalankan server dalam mode development

```bash
pnpm run server
```

3. Production build untuk Express

```bash
pkg . --out-path ./dist
```

## 🧠 Flask Server

_Catatan_: Perlu instalasi CUDA versi 12.4 dan CUDNN versi 9.6

1. Buat environment virtual Python:

```bash
cd server
python -m venv env
```

2. Aktifkan env

```bas
env\scripts\activate
```

3. Selanjutnya install requirements

```bash
pip install -r requirements.txt
```

4. Build production

Pastikan _app.spec_ ada, lalu jalankan perintah ini

```bash
pyinstaller app.spec
```

Setelahnya nanti ada muncul file .exe di folder _/dist/_

## 🧠 Electron

Di folder root dekstop, jalankan perintah build electron

```bash
pnpm run build
```

_Catatan_ : Pastikan sudah install **CLient**, **Server**, dan **Flask** sudah di build sebelumnya

### 🤖 Mobile App
## Mobile 
1. Instalasi Flutter
   - Pastikan sudah menginstal Flutter SDK, ikuti panduan resmi di [flutter.dev](https://flutter.dev/docs/get-started/install)
2. Instalasi Dependensi
   - Buka terminal di direktori proyek Flutter dan jalankan:
   ```bash
   cd android
   cd client
   flutter pub get
   ```
3. Menjalankan Aplikasi di Emulator atau Perangkat Fisik
   - Pastikan emulator sudah berjalan atau perangkat fisik sudah terhubung.
   - Jalankan aplikasi dengan perintah:
   ```bash
   flutter run
   ```
4. Build Aplikasi untuk Produksi
   - Untuk Android:

   ```bash
   flutter build apk --release
   ```

   - Untuk iOS:

   ```bash
   flutter build ios --release
   ```
## Server Express Mobile
1. Pindah ke folder server-mobile dan jalankan instalasi dependensi

```bash
cd server
pnpm install
```
2. Jalankan server dalam mode development

```bash
pnpm run server
```

---

## 🛠️ Teknologi yang Digunakan

- Frontend: React, Electron
- Backend: Express.js, FastAPI
- Mobile: Flutter
- Computer Vision: YOLOv11
- Packaging: PyInstaller, pkg
- Manajemen Paket: pnpm
