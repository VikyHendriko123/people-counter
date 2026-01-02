# Aplikasi SIMO Desktop

Aplikasi desktop untuk membaca meteran air PDAM 
yang dibuat menggunakan React + Electron dan FastAPI.

---

## 📦 Getting Started

### 🔧 Instalasi Client

1. Pindah ke folder client dan install dependensi:

```bash
cd client
npm install
```

### Development

2. Jalankan dalam mode development

```bash
npm run dev
```

3. Production build

```bash
npm run build
```

### 🧠 Instalasi FastAPI 

*Catatan*: Perlu instalasi CUDA versi 12.4 dan CUDNN versi 9.6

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
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
pip install ultralytics==8.3.172 --no-deps
pip install ultralytics-thop==2.0.14 --no-deps
```

atau kalau mau jalankan lewat **Docker** dan akses lokal

```bash
docker compose up -d --build
```

*Catatan* : Pastikan sudah install **Docker Dekstop**


4. Build production

Pastikan *app.spec* ada, lalu jalankan perintah ini
```bash
pyinstaller app.spec
```

Setelahnya nanti ada muncul file .exe di folder */dist/*

### 🧠 Electron
1. Instalasi Electron

```bash
cd electron
npm install
```

### Development

2. Jalankan dalam mode development

```bash
npm run start
```

*Catatan*: Jalankan dulu client React kalau client belum dibuild

3. Production build

Sebelum itu, buat folder */electron/src/build/*, lalu pindahkan isi dari folder *dist* dari */client/dist* ke folder */electron/build/client* dan pindahkan isi dari folder */fastapi/dist/app/* ke folder */electron/build/fastapi*

Kalau pakai electron forge jalankan
```bash
npm run package
```

Kalau pakai nsis jalankan

```bash
npm run build:win
```

4. Production publish

```bash
npm run publish
```

Pakai Github sebagai provider untuk publish, memerlukan username dan repo Github

### 🤖 Model 
Tersedia 3 variant model yaitu
- OPENVINO
- ONNX
- TensorRT

Tinggal ubah pemanggilan *model.py* dengan *modelOpenvino.py*

### ⚠️ Catatan 
Versi Python 3.11.1