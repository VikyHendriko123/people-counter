# People Counter Application

A desktop and mobile application for counting people using computer vision technology based on YOLOv11.

---

## 📦 Getting Started

### 🔧 Desktop Installation

1. Go to the `desktop` folder and install dependencies in the project root:

```bash
cd desktop
pnpm install
```

1. Pindah ke folder desktop dan instal dependensi pada root project:

```bash
cd desktop
pnpm install
```

### 📖 React Client

2. Move into the client folder, install React dependencies and run in development mode:

```bash
pnpm install
pnpm run dev
```

3. Production build for React:

```bash
pnpm run build
```

### 📖 Express Server

1. Go to the `server` folder and install dependencies:

```bash
cd server
pnpm install
```

2. Run the server in development mode

```bash
pnpm run server
```

3. Production build for Express:

```bash
pkg . --out-path ./dist
```

### 🧠 Flask Server

_Note_: CUDA 12.4 and cuDNN 9.6 are required.

1. Create a Python virtual environment:

```bash
cd server
python -m venv env
```

2. Activate the virtual environment:

- On Windows (Powershell/CMD):

```bas
env\scripts\activate
```

- On macOS/Linux:

```bash
source env/bin/activate
```

3. Install requirements:

```bash
pip install -r requirements.txt
```

4. Build production

Make sure `app.spec` exists, then run:

```bash
pyinstaller app.spec
```

An `.exe` will be created inside the `/dist/` folder.

### 🧠 Electron

In the desktop root folder, run the electron build:

```bash
pnpm run build
```

_Note_: Ensure the React client, Express server, and Flask (model) are built beforehand.

## 🤖 Mobile App

### Mobile

1. Instal Flutter
   - Ensure the Flutter SDK is installed. Follow the official guide at[flutter.dev](https://flutter.dev/docs/get-started/install)
2. Instalasi Dependensi
   Open a terminal in the Flutter project directory and run:
   ```bash
   cd android
   cd client
   flutter pub get
   ```
3. Run the app on an emulator or physical device
   - Make sure an emulator is running or a physical device is connected.
   - Run the app with:
   ```bash
   flutter run
   ```
4. Build a production app
   - For Android:

   ```bash
   flutter build apk --release
   ```

   - For iOS:

   ```bash
   flutter build ios --release
   ```

## Express Server for Mobile

1. Move into the mobile server folder and install dependencies:

```bash
cd server
pnpm install
```

2. Run the server in development mode:

```bash
pnpm run server
```

---

🛠️ Technologies Used

- Frontend: React, Electron
- Backend: Express.js, FastAPI
- Mobile: Flutter
- Computer Vision: YOLOv11
- Packaging: PyInstaller, pkg
- Package Manager: pnpm

🗄️ Database

This project uses MongoDB as the database. Configure the database connection using environment variables (for example, in a `.env` file). Example entries:

```
MONGODB_URI=mongodb+srv://username:password@project-name.tgpyr.mongodb.net
```

Ensure the servers (Express / mobile server / any backend that needs DB access) read the `MONGODB_URI` from environment variables.

## Environment (env) Guidance

- I replaced references to the Python virtual environment folder name `env` with `.venv` to follow a common convention. If you prefer a different name, let me know.
- Create a `.env` file in the relevant server folders (e.g., `desktop/server/` and `mobile/server/`) with the required variables such as `MONGODB_URI` and any other secrets (e.g., `PORT`, `JWT_SECRET`, etc.).
- Example `.env`:

```
MONGODB_URI=mongodb://username:password@host:port/dbname
PORT=3000
```
