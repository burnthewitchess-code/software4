// Velora - interface. Fala com o backend Rust pelos comandos do Tauri.
const T = window.__TAURI__.core;
const inv = (cmd, args) => T.invoke(cmd, args);
const $ = (s, e = document) => e.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = (f) => f.replace(/\.[^.]+$/, '');

const S = { view: 'home', mouse: [], wps: [], profiles: [], cfg: { theme: 'dark', active: null }, filter: 'all', open: null };

const NAV = [
  ['home', 'Home', 'M3 11l9-8 9 8M5 10v10h14V10'],
  ['mouse', 'Mouse', 'M12 3a6 6 0 0 1 6 6v6a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6zM12 3v6'],
  ['dpi', 'DPI', 'M12 4v4M12 16v4M4 12h4M16 12h4'],
  ['perf', 'Performance', 'M13 3L5 14h6l-1 7 8-11h-6z'],
  ['btn', 'Botões', 'M5 5h14v14H5zM12 5v7'],
  ['led', 'Iluminação', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2'],
  ['prof', 'Perfis', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0'],
  ['wall', 'Wallpapers', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'],
  ['cfg', 'Configurações', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4'],
];
// Controles que dependem do protocolo do mouse. Ficam bloqueados até a verificação.
const LOCKED = {
  dpi: ['DPI', 'Estágios de DPI e cor de cada estágio'],
  perf: ['Performance', 'Taxa de polling'],
  btn: ['Botões', 'Remapeamento de botões'],
  led: ['Iluminação', 'Modos e brilho do RGB'],
};

const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const MOUSE_SVG = `<svg viewBox="0 0 100 150" fill="none" stroke="var(--a1)" stroke-width="3" stroke-linecap="round"><path d="M50 4C28 4 14 22 14 48v54c0 28 16 44 36 44s36-16 36-44V48C86 22 72 4 50 4z"/><path d="M50 4v50M14 56h72"/><rect x="46" y="20" width="8" height="18" rx="4" fill="var(--a1)"/></svg>`;

function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toast.id);
  toast.id = setTimeout(() => (t.className = ''), 3400);
}
const call = async (cmd, args) => {
  try { return await inv(cmd, args); } catch (e) { toast(String(e), true); return undefined; }
};
const saveCfg = () => call('write_json', { file: 'settings.json', value: S.cfg });
const saveProfiles = () => call('write_json', { file: 'profiles.json', value: S.profiles });
const activeProfile = () => S.profiles.find((p) => p.id === S.cfg.active);
const wpByPath = (p) => S.wps.find((w) => w.path === p);

// ---------- Renderização ----------
function renderSide() {
  const m = S.mouse[0];
  $('#side').innerHTML =
    `<div class="brand"><div class="logo"></div>Velora</div>` +
    NAV.map(([id, label, d]) => `<button class="nav ${S.view === id ? 'on' : ''}" data-a="nav" data-v="${id}">${ic(d)}${label}</button>`).join('') +
    `<div class="stat"><span class="dot ${m ? 'ok' : ''}"></span>${m ? 'Mouse conectado' : 'Mouse não detectado'}</div>`;
}

function viewHome() {
  const m = S.mouse[0];
  const p = activeProfile();
  return `<h1>Home</h1><p class="sub">Resumo do seu mouse e acesso rápido.</p>
  <div class="card hero ${m ? '' : 'off'}">${MOUSE_SVG}
    <div><div class="val" style="font-size:24px">${m ? esc(m.product) : 'Attack Shark X11'}</div>
    <p class="sub" style="margin:6px 0 16px">${m ? 'Conectado por ' + esc(m.connection).toLowerCase() + '.' : 'Conecte o mouse por cabo ou pelo dongle 2.4 GHz.'}</p>
    <div class="row"><button class="btn pri" data-a="nav" data-v="wall">Escolher wallpaper</button><button class="btn" data-a="nav" data-v="prof">Perfis</button></div></div></div>
  <div class="grid g4">
    <div class="card"><div class="lbl">Status da conexão</div><div class="val">${m ? 'Conectado' : 'Desconectado'}</div></div>
    <div class="card"><div class="lbl">Perfil ativo</div><div class="val ${p ? '' : 'dim'}">${p ? esc(p.name) : 'Nenhum'}</div></div>
    <div class="card"><div class="lbl">DPI atual</div><div class="val dim">Indisponível</div></div>
    <div class="card"><div class="lbl">Polling rate</div><div class="val dim">Indisponível</div></div>
  </div>
  <p class="sub" style="margin-top:18px">DPI e polling aparecem quando a leitura do mouse for verificada.</p>`;
}

function viewMouse() {
  const m = S.mouse[0];
  const body = m
    ? `<div class="grid g4"><div class="card"><div class="lbl">Dispositivo</div><div class="val">${esc(m.product)}</div></div>
       <div class="card"><div class="lbl">Conexão</div><div class="val">${esc(m.connection)}</div></div>
       <div class="card"><div class="lbl">ID do fabricante</div><div class="val">${m.vendor_id.toString(16).padStart(4, '0')}</div></div>
       <div class="card"><div class="lbl">ID do produto</div><div class="val">${m.product_id.toString(16).padStart(4, '0')}</div></div></div>
       <p class="sub" style="margin-top:18px">O tipo de conexão é deduzido do ID do produto, com base em informações de projetos da comunidade.</p>`
    : `<div class="card lock"><div class="val">Nenhum mouse Attack Shark encontrado</div><p>Conecte o X11 por cabo USB ou pelo dongle 2.4 GHz. Pelo Bluetooth ele não aparece aqui.</p></div>`;
  return `<h1>Mouse</h1><p class="sub">Detecção do dispositivo conectado ao Windows.</p>${body}<div class="row" style="margin-top:18px"><button class="btn" data-a="scan">Verificar agora</button></div>`;
}

function viewLocked() {
  const [t, what] = LOCKED[S.view];
  return `<h1>${t}</h1><p class="sub">${what}.</p><div class="card lock"><div class="val">Indisponível nesta versão</div>
  <p>O protocolo do X11 para este controle ainda não foi confirmado, e o Velora não envia nada ao mouse sem isso. O controle será liberado depois de verificado e testado.</p></div>`;
}

function viewProf() {
  const opts = (sel) => `<option value="">Sem wallpaper</option>` + S.wps.map((w) => `<option value="${esc(w.path)}" ${w.path === sel ? 'selected' : ''}>${esc(nm(w.name))}</option>`).join('');
  const rows = S.profiles.map((p) => `<div class="card prof">
    <input type="text" value="${esc(p.name)}" data-pname="${p.id}" aria-label="Nome do perfil">
    <select data-pwp="${p.id}" aria-label="Wallpaper do perfil">${opts(p.wallpaper)}</select>
    ${S.cfg.active === p.id ? '<span class="tag">Ativo</span>' : `<button class="btn" data-a="pon" data-v="${p.id}">Ativar</button>`}
    <button class="btn bad" data-a="pdel" data-v="${p.id}">Excluir</button></div>`).join('');
  return `<h1>Perfis</h1><p class="sub">Cada perfil guarda um wallpaper. Ao ativar, o Velora aplica o wallpaper no Windows. As configurações do mouse serão adicionadas ao perfil quando forem liberadas.</p>
  ${rows || '<div class="card lock"><div class="val">Nenhum perfil ainda</div><p>Crie um perfil para guardar um wallpaper.</p></div>'}
  <div class="row" style="margin-top:6px"><button class="btn pri" data-a="pnew">Novo perfil</button></div>`;
}

function viewWall() {
  const list = S.wps.filter((w) => S.filter === 'all' || (S.filter === 'built' ? w.builtin : !w.builtin));
  const chip = (id, l) => `<button class="chip ${S.filter === id ? 'on' : ''}" data-a="filter" data-v="${id}">${l}</button>`;
  const cards = list.map((w) => `<button class="card wp" data-a="open" data-v="${esc(w.path)}"><img loading="lazy" src="${T.convertFileSrc(w.path)}" alt=""><span>${esc(nm(w.name))}</span></button>`).join('');
  return `<h1>Wallpapers</h1><p class="sub">Veja a prévia e aplique como plano de fundo do Windows. Você também pode adicionar suas imagens (JPG, PNG ou BMP).</p>
  <div class="row sp"><div class="row">${chip('all', 'Todos')}${chip('built', 'Incluídos')}${chip('mine', 'Minhas imagens')}</div><button class="btn pri" data-a="add">Adicionar imagem</button></div>
  <div class="wgrid">${cards || '<div class="card lock"><div class="val">Nenhuma imagem aqui</div><p>Use Adicionar imagem para trazer as suas.</p></div>'}</div>`;
}

function viewCfg() {
  const b = (t, l) => `<button class="btn ${S.cfg.theme === t ? 'pri' : ''}" data-a="theme" data-v="${t}">${l}</button>`;
  return `<h1>Configurações</h1><p class="sub">Aparência do aplicativo.</p><div class="card"><div class="lbl">Tema</div><div class="row" style="margin-top:8px">${b('dark', 'Escuro')}${b('light', 'Claro')}</div></div>`;
}

function render() {
  document.documentElement.dataset.theme = S.cfg.theme;
  renderSide();
  const v = S.view;
  $('#main').innerHTML = LOCKED[v] ? viewLocked() : { home: viewHome, mouse: viewMouse, prof: viewProf, wall: viewWall, cfg: viewCfg }[v]();
  const w = S.open && wpByPath(S.open);
  const modal = $('#modal');
  modal.hidden = !w;
  modal.innerHTML = w
    ? `<div class="card mbox"><img src="${T.convertFileSrc(w.path)}" alt=""><div class="row sp"><div class="val">${esc(nm(w.name))}</div>
       <div class="row">${w.builtin ? '' : '<button class="btn bad" data-a="del">Excluir</button>'}<button class="btn" data-a="close">Fechar</button><button class="btn pri" data-a="apply">Aplicar no Windows</button></div></div></div>`
    : '';
}

// ---------- Dados ----------
async function loadWps() { S.wps = (await call('list_wallpapers')) || []; }
async function scan(manual) {
  const r = await call('detect_mouse');
  if (!r) return;
  const changed = JSON.stringify(r) !== JSON.stringify(S.mouse);
  S.mouse = r;
  if (changed || manual) { if (['home', 'mouse'].includes(S.view)) render(); else renderSide(); }
  if (manual) toast(r.length ? 'Mouse encontrado.' : 'Nenhum mouse Attack Shark encontrado.', !r.length);
}
async function applyWallpaper(path) {
  const ok = (await call('set_wallpaper', { path })) === null;
  if (ok) toast('Wallpaper aplicado.');
  return ok;
}
async function addFiles(files) {
  for (const f of files) {
    const data = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(f); });
    await call('add_wallpaper', { name: f.name, data });
  }
  await loadWps();
  render();
  toast('Imagem adicionada.');
}

// ---------- Eventos ----------
document.addEventListener('click', async (e) => {
  if (e.target.id === 'modal') { S.open = null; return render(); }
  const t = e.target.closest('[data-a]');
  if (!t) return;
  const a = t.dataset.a, v = t.dataset.v;
  if (a === 'nav') { S.view = v; S.open = null; render(); }
  else if (a === 'scan') scan(true);
  else if (a === 'filter') { S.filter = v; render(); }
  else if (a === 'theme') { S.cfg.theme = v; render(); saveCfg(); }
  else if (a === 'add') $('#file').click();
  else if (a === 'open') { S.open = v; render(); }
  else if (a === 'close') { S.open = null; render(); }
  else if (a === 'apply') await applyWallpaper(S.open);
  else if (a === 'del') {
    if ((await call('delete_wallpaper', { path: S.open })) === null) {
      S.profiles.forEach((p) => { if (p.wallpaper === S.open) p.wallpaper = ''; });
      saveProfiles(); S.open = null; await loadWps(); render(); toast('Imagem excluída.');
    }
  } else if (a === 'pnew') {
    S.profiles.push({ id: 'p' + Date.now(), name: 'Perfil ' + (S.profiles.length + 1), wallpaper: '' });
    saveProfiles(); render();
  } else if (a === 'pon') {
    const p = S.profiles.find((x) => x.id === v);
    if (p.wallpaper && !(await applyWallpaper(p.wallpaper))) return;
    S.cfg.active = v; saveCfg(); render();
    toast('Perfil "' + p.name + '" ativado.');
  } else if (a === 'pdel') {
    S.profiles = S.profiles.filter((x) => x.id !== v);
    if (S.cfg.active === v) { S.cfg.active = null; saveCfg(); }
    saveProfiles(); render();
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.open) { S.open = null; render(); } });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'file') { addFiles([...t.files]); t.value = ''; }
  else if (t.dataset.pname) { const p = S.profiles.find((x) => x.id === t.dataset.pname); p.name = t.value.trim() || p.name; saveProfiles(); renderSide(); }
  else if (t.dataset.pwp) { S.profiles.find((x) => x.id === t.dataset.pwp).wallpaper = t.value; saveProfiles(); }
});

// ---------- Início ----------
(async () => {
  const cfg = await call('read_json', { file: 'settings.json' });
  if (cfg) S.cfg = { ...S.cfg, ...cfg };
  const prof = await call('read_json', { file: 'profiles.json' });
  if (Array.isArray(prof)) S.profiles = prof;
  await loadWps();
  render();
  scan();
  setInterval(scan, 3000);
})();
