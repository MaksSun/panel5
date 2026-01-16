// electron/main.cjs
const { app, BrowserWindow, Menu, globalShortcut, BrowserView, ipcMain } = require('electron');
const path = require('path');
const urlMod = require('url');

const VIEW_SIZE = { width: 1200, height: 800 };
const HEADER_H = 44;
const HOTKEY_QUIT = 'Control+Alt+Shift+Q';
const HOTKEY_CLOSE_VIEW = 'Escape';

let mainWindow = null;
let linkView = null;        // здесь грузится внешний сайт
let headerView = null;      // верхняя полоска с крестиком

function getAppUrl() {
  const dev = process.env.VITE_DEV_SERVER_URL;
  if (dev) return dev;
  return urlMod.pathToFileURL(path.join(__dirname, '../dist/index.html')).toString();
}
function getAppOrigin() {
  try { return new URL(getAppUrl()).origin; } catch { return ''; }
}
function isExternalHttp(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    const appOrigin = getAppOrigin();
    if (appOrigin && appOrigin.startsWith('http')) return u.origin !== appOrigin;
    return true;
  } catch { return false; }
}

function getCenteredBounds(win, size) {
  const { width, height } = win.getContentBounds();
  const w = Math.min(size.width, Math.max(320, width - 80));
  const h = Math.min(size.height, Math.max(240, height - 80));
  const x = Math.floor((width - w) / 2);
  const y = Math.floor((height - h) / 2);
  return { x, y, width: w, height: h };
}

/* Простая страничка для хедера (×) */
const headerHtml = 'data:text/html;charset=UTF-8,' + encodeURIComponent(`
<!doctype html>
<meta charset="utf-8">
<style>
  html,body{margin:0;height:100%}
  .bar{
    height:100%; display:flex; align-items:center; justify-content:space-between;
    background:rgba(17,24,39,.9); color:#fff; font:14px/1.2 system-ui, sans-serif;
    -webkit-user-select:none; user-select:none; padding:0 10px; box-sizing:border-box;
  }
  .title{opacity:.85; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:calc(100% - 80px)}
  .btn{
    width:28px; height:28px; border-radius:6px; border:0; background:#ef4444; color:#fff; cursor:pointer;
    font-size:18px; line-height:28px; display:inline-flex; align-items:center; justify-content:center;
  }
  .btn:hover{ filter:brightness(1.05) }
</style>
<div class="bar">
  <div class="title">Внешний сайт</div>
  <button id="x" class="btn" title="Закрыть">×</button>
</div>
<script>
  document.getElementById('x').addEventListener('click', () => {
    window.overlayAPI && window.overlayAPI.close();
  });
  // ESC на всякий случай
  window.addEventListener('keydown', (e)=>{ if(e.key==='Escape'){ window.overlayAPI && window.overlayAPI.close(); }});
</script>
`);

function positionOverlayViews() {
  if (!mainWindow || !linkView) return;
  const b = getCenteredBounds(mainWindow, VIEW_SIZE);
  // сайт — под хедером
  linkView.setBounds({ x: b.x, y: b.y + HEADER_H, width: b.width, height: b.height - HEADER_H });
  linkView.setAutoResize({ width: false, height: false });

  if (headerView) {
    headerView.setBounds({ x: b.x, y: b.y, width: b.width, height: HEADER_H });
    headerView.setAutoResize({ width: false, height: false });
    // убедимся, что хедер сверху
    if (mainWindow.getBrowserViews().includes(headerView)) {
      mainWindow.setTopBrowserView(headerView);
    }
  }
}

function showLinkInView(url) {
  if (!mainWindow) return;

  // основной view с сайтом
  if (!linkView) {
    linkView = new BrowserView({
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
      }
    });
    mainWindow.on('resize', positionOverlayViews);
    mainWindow.on('enter-full-screen', positionOverlayViews);
    mainWindow.on('leave-full-screen', positionOverlayViews);
  }

  // верхняя панель с крестиком
  if (!headerView) {
    headerView = new BrowserView({
      webPreferences: {
        contextIsolation: true,
        preload: path.join(__dirname, 'preload-overlay.cjs'), // <- (1)
        sandbox: true
      }
    });
    headerView.webContents.loadURL(headerHtml);
  }

  // добавить в окно оба view и раскидать границы
  if (!mainWindow.getBrowserViews().includes(linkView)) mainWindow.addBrowserView(linkView);
  if (!mainWindow.getBrowserViews().includes(headerView)) mainWindow.addBrowserView(headerView);
  positionOverlayViews();

  // любое window.open внутри сайта — остаёмся в том же view
  linkView.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalHttp(url)) linkView.webContents.loadURL(url);
    return { action: 'deny' };
  });

  linkView.webContents.loadURL(url);
}

function closeLinkView() {
  if (!mainWindow) return;
  // просто убираем оба вьюха из окна (пересоздавать не обязательно)
  if (headerView && mainWindow.getBrowserViews().includes(headerView)) {
    mainWindow.removeBrowserView(headerView);
  }
  if (linkView && mainWindow.getBrowserViews().includes(linkView)) {
    mainWindow.removeBrowserView(linkView);
  }
}

function attachInterceptorsToMain(win) {
  const wc = win.webContents;

  wc.setWindowOpenHandler(({ url }) => {
    if (isExternalHttp(url)) { showLinkInView(url); return { action: 'deny' }; }
    return { action: 'deny' };
  });

  wc.on('will-navigate', (e, url) => {
    if (isExternalHttp(url)) { e.preventDefault(); showLinkInView(url); }
  });
}

function createMainWindow() {
  const startUrl = getAppUrl();

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    fullscreen: true,
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.setMenuBarVisibility(false);

  attachInterceptorsToMain(mainWindow);
  mainWindow.loadURL(startUrl);

  mainWindow.on('closed', () => { mainWindow = null; });
}

function registerShortcuts() {
  globalShortcut.register(HOTKEY_QUIT, () => app.quit());
  globalShortcut.register(HOTKEY_CLOSE_VIEW, closeLinkView);
}

// IPC от кнопки "×" в хедере
ipcMain.on('overlay:close', closeLinkView);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createMainWindow();
    registerShortcuts();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
  });
}

app.on('will-quit', () => globalShortcut.unregisterAll());

app.on('web-contents-created', (_e, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (isExternalHttp(url) && mainWindow) showLinkInView(url);
    return { action: 'deny' };
  });
});
