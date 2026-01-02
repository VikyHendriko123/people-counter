const { app, BrowserWindow, Tray, Menu, dialog, ipcMain, powerSaveBlocker } = require('electron');
const { execFile, spawn } = require('child_process');
const path = require('path');
const http = require('http');

let flaskProcess, expressProcess, tray, win;
let isQuitting = false;

function confirmAndQuit() {
  const choice = dialog.showMessageBoxSync(win, {
    type: 'warning',
    buttons: ['Cancel', 'Exit'],
    defaultId: 1,
    cancelId: 0,
    title: 'Exit Confirmation',
    message: 'Are you sure you want to exit the Visitor Counter?',
    detail: 'This will stop all background processes including the CCTV stream and data server.',
  });

  if (choice === 1) {
    if (flaskProcess) flaskProcess.kill();
    if (expressProcess) expressProcess.kill();
    if (tray) tray.destroy();

    isQuitting = true;
    win.close(); 
  }
}

function createTray() {
    tray = new Tray(path.join(__dirname, 'assets', 'visitor_counter.ico'));
    const contextMenu = Menu.buildFromTemplate([
      { 
        label: 'Open Application', 
        click: () => win.show() 
      },
      { 
        label: 'Close Application', 
        click: () => confirmAndQuit()
      }
    ]);
  
    tray.setToolTip('Visitor Counter');
    tray.setContextMenu(contextMenu);
  
    tray.on('click', () => {
      win.show(); 
    });
}

function startFlask() {
  const flaskPath = path.join(process.resourcesPath, '..', 'flask', 'app.exe');
  flaskProcess = spawn(flaskPath, [], {
    cwd: path.dirname(flaskPath),
    stdio: 'pipe'
  });

  flaskProcess.on('error', (err) => {
    console.error('[Flask] Error:', err);
  });

  flaskProcess.stdout?.on('data', (data) => {
    console.log(`[Flask stdout] ${data}`);
  });
  
  flaskProcess.stderr?.on('data', (data) => {
    console.error(`[Flask stderr] ${data}`);
  });

  let flaskRestarting = false;
  flaskProcess.on('exit', (code, signal) => {
    console.warn(`[Flask] Exited with code ${code}, signal ${signal}`);
    if (code !== 0 && app.isReady()) {
      if (!flaskRestarting) {
        flaskRestarting = true;
        setTimeout(() => {
          console.log('[Flask] Restarting after crash...');
          startFlask();
          flaskRestarting = false;
        }, 5000); 
      }
    }
  });
}

function startExpress() {
  const expressPath = path.join(process.resourcesPath, 'server-win64.exe');
  expressProcess = execFile(expressPath, {
    cwd: path.dirname(expressPath)
  }, (error) => {
    if (error) console.error('Failed to start server.exe: ', error);
  });

  expressProcess.on('error', (err) => {
    console.error('[Express] Error:', err);
  });

  expressProcess.on('exit', (code, signal) => {
    console.warn(`[Express] Exited with code ${code}, signal ${signal}`);
    if (code !== 0 && app.isReady()) {
      console.log('[Express] Restarting...');
      startExpress();
    }
  });
}

function waitForServer(url, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    const check = () => {
      const req = http.get(url, (res) => {
        if (res.statusCode === 200 || res.statusCode === 404) {
          resolve();
        } else {
          retry();
        }
      });

      req.on('error', retry);
      req.setTimeout(1000, retry);

      function retry() {
        if (Date.now() - start >= timeout) {
          reject(new Error(`Timeout waiting for ${url}`));
        } else {
          setTimeout(check, 500);
        }
      }
    };

    check();
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, 
    height: 720,
    fullscreenable: true, 
    resizable: false,
    maximizable: false, 
    minimizable: true, 
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'visitor_counter.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      devTools: false
    }
  });

  win.setMenuBarVisibility(false);

  win.loadFile(path.join(__dirname, 'client', 'dist', 'index.html'));

  blockerId = powerSaveBlocker.start('prevent-app-suspension');
  console.log('Power save blocker active:', powerSaveBlocker.isStarted(blockerId));

  win.once('ready-to-show', () => {
    win.setFullScreen(true);
  });

  win.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      confirmAndQuit();
    }
  });
}

app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

app.on('window-all-closed', () => {
  if (flaskProcess) flaskProcess.kill();
  if (expressProcess) expressProcess.kill();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.on('app-close', () => {
  if (flaskProcess) flaskProcess.kill();
  if (expressProcess) expressProcess.kill();
  app.quit();
});

app.whenReady().then(async () => {
  startExpress();
  startFlask();

  try {
    await Promise.all([
      waitForServer('http://localhost:5000/start'), 
      waitForServer('http://0.0.0.0:4000/start') 
    ]);

    createWindow();
    createTray();
  } catch (err) {
    dialog.showErrorBox('Server Startup Error', err.message);
    app.quit();
  }
});