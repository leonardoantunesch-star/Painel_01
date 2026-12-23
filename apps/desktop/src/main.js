// Programa de desktop do Painel Eder Modas (Windows).
// Abre o painel publicado numa janela própria, com ícone na barra de tarefas, avisos do Windows
// e links externos (WhatsApp, e-mail) abrindo no navegador.
const { app, BrowserWindow, Menu, Notification, ipcMain, session, shell, net, screen } = require('electron');
const fs = require('fs');
const path = require('path');

const NOME = 'Painel Eder Modas';
app.setName(NOME);
app.setAppUserModelId('br.com.nexora.edermodas.painel'); // necessário para os avisos do Windows

// ---------- Configuração guardada no computador (endereço do painel e posição da janela) ----------
const arqConfig = () => path.join(app.getPath('userData'), 'config.json');
function lerConfig() { try { return JSON.parse(fs.readFileSync(arqConfig(), 'utf8')); } catch { return {}; } }
function salvarConfig(c) { fs.mkdirSync(path.dirname(arqConfig()), { recursive: true }); fs.writeFileSync(arqConfig(), JSON.stringify(c, null, 2)); }

// Aceita só https (ou http no próprio computador, para testes). Devolve a origem normalizada ou null.
function origemValida(texto) {
  try {
    const t = String(texto || '').trim();
    const u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t);
    const local = ['localhost', '127.0.0.1'].includes(u.hostname);
    if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return null;
    if (u.username || u.password) return null;
    return u.origin;
  } catch { return null; }
}
const painel = () => origemValida(lerConfig().painel);

// ---------- Uma janela só ----------
if (!app.requestSingleInstanceLock()) { app.quit(); }
let janela = null;
app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.show(); janela.focus(); } });

function boundsSalvos() {
  const b = lerConfig().janela;
  if (!b) return { width: 1280, height: 820 };
  // Só reaproveita a posição se ela ainda cabe em algum monitor (ex.: monitor desligado).
  const ok = screen.getAllDisplays().some((d) => b.x >= d.workArea.x - 50 && b.y >= d.workArea.y - 50 && b.x < d.workArea.x + d.workArea.width - 100 && b.y < d.workArea.y + d.workArea.height - 100);
  return ok ? b : { width: b.width || 1280, height: b.height || 820 };
}
function guardarBounds() {
  if (!janela || janela.isDestroyed()) return;
  const c = lerConfig(); c.janela = { ...janela.getNormalBounds(), max: janela.isMaximized() }; salvarConfig(c);
}

function abrirTelaInicial(erro) {
  janela.loadFile(path.join(__dirname, 'inicio.html'), { query: erro ? { erro } : {} });
}
function abrirPainel() {
  const o = painel();
  if (!o) return abrirTelaInicial();
  janela.loadURL(o + '/');
}

function criarJanela() {
  const b = boundsSalvos();
  janela = new BrowserWindow({
    ...b, minWidth: 380, minHeight: 600, show: false, title: NOME, backgroundColor: '#FFFFFF',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, spellcheck: true },
  });
  if (lerConfig().janela?.max) janela.maximize();
  janela.once('ready-to-show', () => janela.show());
  janela.on('close', guardarBounds);
  janela.webContents.session.setSpellCheckerLanguages(['pt-BR']);

  // Navegação: dentro do painel fica na janela; qualquer outro endereço abre no navegador do computador.
  janela.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:')) return;
    const o = painel(); let destino; try { destino = new URL(url); } catch { e.preventDefault(); return; }
    if (o && destino.origin === o) return;
    e.preventDefault(); abrirFora(destino);
  });
  janela.webContents.setWindowOpenHandler(({ url }) => {
    const o = painel(); let destino; try { destino = new URL(url); } catch { return { action: 'deny' }; }
    // Arquivos do próprio painel (ex.: "Baixar PDF") vão para a pasta Downloads e abrem no leitor do computador.
    if (o && destino.origin === o) { janela.webContents.downloadURL(destino.toString()); return { action: 'deny' }; }
    abrirFora(destino); return { action: 'deny' };
  });
  // Endereço salvo que não existe mais (ex.: projeto apagado na Vercel, "DEPLOYMENT_NOT_FOUND"):
  // em vez da página de erro em inglês, volta para a tela do endereço com o aviso.
  janela.webContents.on('did-navigate', (_e, url, codigo) => {
    const o = painel(); let u; try { u = new URL(url); } catch { return; }
    if (o && u.origin === o && codigo === 404 && (u.pathname === '/' || u.pathname === '/login')) abrirTelaInicial('nao-encontrado');
  });
  // Sem internet ou painel fora do ar: mostra a tela inicial com o aviso e o botão de tentar de novo.
  janela.webContents.on('did-fail-load', (_e, codigo, _desc, url, principal) => {
    if (!principal || codigo === -3 || url.startsWith('file:')) return;
    abrirTelaInicial('sem-conexao');
  });
  abrirPainel();
}

function abrirFora(u) {
  if (['https:', 'mailto:', 'tel:'].includes(u.protocol)) shell.openExternal(u.toString());
}

// ---------- Ponte com as páginas (preload) ----------
// Aviso do Windows pedido pelo painel (novas mensagens, Pix pago, contas vencendo...).
ipcMain.on('notificar', (e, { titulo, texto }) => {
  const o = painel(); if (!o || !e.senderFrame || new URL(e.senderFrame.url).origin !== o) return;
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: String(titulo).slice(0, 120), body: String(texto).slice(0, 400), icon: path.join(__dirname, 'icon.png') });
  n.on('click', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.show(); janela.focus(); } });
  n.show();
});

// Tela inicial: confere se o endereço é mesmo o painel da Eder Modas antes de salvar.
ipcMain.handle('salvar-endereco', async (e, texto) => {
  if (!e.senderFrame || !e.senderFrame.url.startsWith('file:')) return { erro: 'Pedido inválido.' };
  const o = origemValida(texto);
  if (!o) return { erro: 'Digite o endereço completo do painel, começando com https:// (ex.: https://painel.edermodas.com.br).' };
  try {
    const r = await net.fetch(o + '/login', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    const html = await r.text();
    if (!r.ok || !html.includes('Painel de gestão')) return { erro: 'Esse endereço abriu, mas não é o painel da Eder Modas. Confira e tente de novo.' };
  } catch { return { erro: 'Não foi possível abrir esse endereço. Confira a internet e o endereço digitado.' }; }
  const c = lerConfig(); c.painel = o; salvarConfig(c);
  abrirPainel();
  return { ok: true };
});
ipcMain.handle('endereco-atual', (e) => (e.senderFrame?.url.startsWith('file:') ? painel() || '' : ''));
ipcMain.on('tentar-de-novo', (e) => { if (e.senderFrame?.url.startsWith('file:')) abrirPainel(); });

// ---------- Menu em português ----------
function montarMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Painel', submenu: [
      { label: 'Início do painel', accelerator: 'Alt+Home', click: () => abrirPainel() },
      { label: 'Recarregar', accelerator: 'F5', click: () => janela?.webContents.reload() },
      { type: 'separator' },
      { label: 'Trocar endereço do painel...', click: () => abrirTelaInicial('trocar') },
      { type: 'separator' },
      { label: 'Sair', accelerator: 'Alt+F4', role: 'quit' },
    ] },
    { label: 'Editar', submenu: [
      { label: 'Desfazer', role: 'undo' }, { label: 'Refazer', role: 'redo' }, { type: 'separator' },
      { label: 'Recortar', role: 'cut' }, { label: 'Copiar', role: 'copy' }, { label: 'Colar', role: 'paste' }, { label: 'Selecionar tudo', role: 'selectAll' },
    ] },
    { label: 'Exibir', submenu: [
      { label: 'Aumentar texto', role: 'zoomIn', accelerator: 'CmdOrCtrl+=' }, { label: 'Diminuir texto', role: 'zoomOut' }, { label: 'Tamanho normal', role: 'resetZoom' },
      { type: 'separator' }, { label: 'Tela cheia', role: 'togglefullscreen' },
    ] },
    { label: 'Ajuda', submenu: [
      { label: `Versão ${app.getVersion()}`, enabled: false },
      { label: 'Feito pela ChromaSync', enabled: false },
    ] },
  ]));
}

app.whenReady().then(() => {
  // Permissões: só avisos (notificações) e área de transferência, e só para o painel. Câmera, microfone etc. ficam bloqueados.
  const permitidas = new Set(['notifications', 'clipboard-sanitized-write', 'clipboard-read', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, det) => {
    const o = painel(); let origem = ''; try { origem = new URL(det.requestingUrl).origin; } catch {}
    cb(permitidas.has(perm) && !!o && origem === o);
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm, origem) => { let o = ''; try { o = new URL(origem).origin; } catch {} return permitidas.has(perm) && !!painel() && o === painel(); });
  // Downloads (PDFs dos relatórios, planilhas): salva em Downloads sem perguntar, avisa e abre o arquivo.
  session.defaultSession.on('will-download', (_e, item) => {
    const pasta = app.getPath('downloads'); const nome = item.getFilename().replace(/[\\/:*?"<>|]/g, '_');
    const ext = path.extname(nome); const base = path.basename(nome, ext); let destino = path.join(pasta, nome);
    for (let i = 1; fs.existsSync(destino); i++) destino = path.join(pasta, `${base} (${i})${ext}`);
    item.setSavePath(destino);
    item.once('done', (_ev, estado) => {
      if (estado !== 'completed') return;
      if (Notification.isSupported()) new Notification({ title: 'Arquivo baixado', body: `${path.basename(destino)} está na pasta Downloads.`, icon: path.join(__dirname, 'icon.png') }).show();
      if (/\.(pdf|csv|xlsx?)$/i.test(destino)) shell.openPath(destino);
    });
  });
  // Nenhuma página nova recebe o preload além das janelas do próprio programa.
  app.on('web-contents-created', (_e, wc) => wc.on('will-attach-webview', (ev) => ev.preventDefault()));
  montarMenu();
  criarJanela();
});
app.on('window-all-closed', () => app.quit());
