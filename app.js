/* =========================================================
   Foco · estudos e hábitos — app local, sem servidor.
   Tudo fica salvo no navegador (localStorage). Faça backup em Ajustes.
   ========================================================= */
'use strict';
(() => {
  const STORE_KEY = 'foco.v1';
  const TIMER_KEY = 'foco.timer.v1';
  const NB_STYLES = { auto: 'Automático', ondas: 'Ondas japonesas', correio: 'Correio aéreo', marmore: 'Mármore', noite: 'Céu estrelado', kraft: 'Kraft costurado', geo: 'Bauhaus' };
  const COLORS = ['blue', 'sky', 'teal', 'green', 'yellow', 'peach', 'red', 'pink', 'mauve', 'lavender'];
  const COLOR_NAMES = { mauve: 'Lilás', blue: 'Azul', green: 'Verde', peach: 'Pêssego', pink: 'Rosa', teal: 'Turquesa', yellow: 'Amarelo', red: 'Vermelho', lavender: 'Lavanda', sky: 'Céu' };
  const WD_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  /* ---------------- utilidades ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = (v, def = 0) => {
    if (v === null || v === undefined || v === '') return def;
    const n = Number(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : def;
  };
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const colorOk = (c) => COLORS.includes(c) ? c : 'blue';

  /* ---------------- datas (sempre no fuso local) ---------------- */
  // Capa: arquivo da pasta capas/ ou imagem enviada (data URL pequena)
  const linkOk = (v) => { try { const u = new URL(String(v || '').trim()); return /^https?:$/.test(u.protocol) ? u.href.slice(0, 500) : ''; } catch (_) { return ''; } };
  const JP_LINK = 'https://japanese.akitaonrails.com/pt-br/lessons/everyday/first-words/';
  const coverOk = (v) => (typeof v === 'string' && (/^capas\/[a-z0-9][a-z0-9-]{0,80}\.(jpg|jpeg|png|webp)$/.test(v) || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 450000))) ? v : '';
  const initials = (name) => String(name || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 || /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '•';
  const pad = (n) => String(n).padStart(2, '0');
  const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
  const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const todayKey = () => dkey(today());
  const fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d);
  const fmtKey = (k, o = { day: 'numeric', month: 'short' }) => isKey(k) ? fmt(fromKey(k), o).replace('.', '') : '';
  const weekStart = (d) => addDays(d, -((d.getDay() + 6) % 7)); // segunda-feira
  const fmtMin = (m) => {
    m = Math.max(0, Math.round(m));
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h}h${r ? pad(r) : ''}` : `${r} min`;
  };
  const fmtClock = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };

  /* ---------------- ícones ---------------- */
  const ICONS = {
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronsLeft: '<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    home: '<path d="m3 10.5 9-7 9 7V20a1.5 1.5 0 0 1-1.5 1.5H15v-6.5H9v6.5H4.5A1.5 1.5 0 0 1 3 20z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    cap: '<path d="M22 9.5 12 5 2 9.5l10 4.5z"/><path d="M6 11.5V16c3.5 2.5 8.5 2.5 12 0v-4.5"/><path d="M22 9.5V15"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7v7M12 7v4M16 7v9"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.5 1.5M9.5 2.5h5M19 6l1.5-1.5"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    flame: '<path d="M12 22c4.4 0 7-3 7-6.8 0-3.2-2-5.4-3.5-7.2-.4 1.8-1.4 3-2.8 3.4C13.5 8 12.6 4.8 9.6 2c.2 3.6-4.6 6.6-4.6 12.2C5 19 7.6 22 12 22z"/>',
    trash: '<path d="M3 6h18M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6M5.5 6l1 14a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-14M10 11v6M14 11v6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/>',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.3-4.3"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    download: '<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 20h16"/>',
    upload: '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 20h16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
    star: '<path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" fill="currentColor" stroke="none"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
    restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    file: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    notebook: '<path d="M6 3h11.5A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3v18M3.5 7.5h4M3.5 12h4M3.5 16.5h4M10.5 8h5"/>',
    highlighter: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    eraser: '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21z"/><path d="M22 21H7M5 11l9 9"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    car: '<path d="M5 17h14M3.5 17v-4.2a2 2 0 0 1 .4-1.2L6.5 8a2 2 0 0 1 1.6-.8h7.8a2 2 0 0 1 1.6.8l2.6 3.6a2 2 0 0 1 .4 1.2V17"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M3.5 12.5h17"/>',
    fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
    wallet: '<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4h-12A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/><path d="M3 6.5A2.5 2.5 0 0 0 5.5 9h13A1.5 1.5 0 0 1 20 10.5V15h-4a2 2 0 0 1 0-4h4"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    minus: '<path d="M5 12h14"/>',
    bookOpen: '<path d="M2.5 5.5c3-1.3 6.2-1.3 9.5.8 3.3-2.1 6.5-2.1 9.5-.8v13c-3-1.3-6.2-1.3-9.5.8-3.3-2.1-6.5-2.1-9.5-.8z"/><path d="M12 6.3v13"/>',
    page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    note: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  };
  const icon = (name, size) => `<svg class="icon i-${name}" ${size ? `style="font-size:${size}px"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  /* ---------------- estado ---------------- */
  function defaults() {
    const now = new Date();
    const goalYear = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
    const ids = { estudo: uid(), leitura: uid(), academia: uid(), cardio: uid(), mba: uid(), ingles: uid(), japones: uid() };
    const all = [0, 1, 2, 3, 4, 5, 6];
    const created = todayKey();
    return {
      version: 1,
      settings: { name: 'Pedro', theme: 'grafite', weeklyGoal: 300, calendarId: '' },
      habits: [
        { id: ids.estudo, name: 'Estudo', emoji: '📚', color: 'sky', link: 'study', days: all, archived: false, createdAt: created },
        { id: ids.leitura, name: 'Leitura', emoji: '📖', color: 'lavender', link: 'reading', days: all, archived: false, createdAt: created },
        { id: ids.academia, name: 'Academia', emoji: '🏋️', color: 'green', link: null, days: [1, 2, 3, 4, 5], archived: false, createdAt: created },
        { id: ids.cardio, name: 'Cardio', emoji: '🏃', color: 'peach', link: null, days: [2, 4, 6], archived: false, createdAt: created },
      ],
      log: {},
      courses: [
        { id: ids.mba, name: 'MBA em Data Science', category: 'MBA', color: 'blue', cover: 'capas/curso-mba-usp.jpg', notes: '', status: 'auto', createdAt: created, lessons: [] },
        { id: ids.ingles, name: 'Inglês', category: 'Idioma', color: 'blue', notes: '', status: 'auto', createdAt: created, lessons: [] },
        { id: ids.japones, name: 'Japonês', category: 'Idioma', color: 'red', notes: '', status: 'auto', createdAt: created, lessons: [] },
      ],
      notebooks: [
        { id: uid(), name: 'Inglês', color: 'blue', courseId: ids.ingles, paper: 'lines', pages: [uid()], last: 0, createdAt: Date.now(), updatedAt: Date.now() },
        { id: uid(), name: 'Japonês', color: 'red', courseId: ids.japones, paper: 'grid', link: JP_LINK, pages: [uid()], last: 0, createdAt: Date.now() - 1, updatedAt: Date.now() - 1 },
      ],
      plan: [
        { id: uid(), title: 'Inglês', courseId: ids.ingles, days: [1, 3], start: '19:30', end: '20:30', color: 'blue', from: created, until: '' },
        { id: uid(), title: 'Japonês', courseId: ids.japones, days: [4], start: '19:30', end: '20:30', color: 'red', from: created, until: '' },
        { id: uid(), title: 'Japonês', courseId: ids.japones, days: [6], start: '10:00', end: '11:00', color: 'red', from: created, until: '' },
      ],
      books: [],
      goals: [
        { id: uid(), title: 'Ler 12 livros', year: goalYear, kind: 'books', target: 12, current: 0, habitId: null },
        { id: uid(), title: 'Estudar 150 horas', year: goalYear, kind: 'hours', target: 150, current: 0, habitId: null },
        { id: uid(), title: 'Treinar 150 dias', year: goalYear, kind: 'habit', target: 150, current: 0, habitId: ids.academia },
      ],
      tasks: [],
      sessions: [],
    };
  }

  function normalize(s, { fresh = false } = {}) {
    const d = defaults();
    if (!s || typeof s !== 'object' || Array.isArray(s)) return d;
    const arr = (v) => Array.isArray(v) ? v : [];
    const str = (v, def = '') => (typeof v === 'string' ? v : (v == null ? def : String(v)));
    const keyOr = (v) => isKey(v) ? v : '';
    const settings = { ...d.settings, ...(s.settings && typeof s.settings === 'object' ? s.settings : {}) };
    if (settings.theme === 'dark') settings.theme = 'grafite';
    else if (settings.theme === 'light') settings.theme = 'papel';
    if (!['grafite', 'macchiato', 'carvao', 'claro', 'papel', 'system'].includes(settings.theme)) settings.theme = 'grafite';
    settings.weeklyGoal = clamp(num(settings.weeklyGoal, 300), 0, 10080);
    settings.name = str(settings.name, 'Pedro').slice(0, 40);
    settings.calendarId = str(settings.calendarId).trim().slice(0, 200);
    const hhmm = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

    const log = {};
    if (s.log && typeof s.log === 'object' && !Array.isArray(s.log)) {
      for (const [k, v] of Object.entries(s.log)) {
        if (isKey(k) && Array.isArray(v)) {
          const ids = [...new Set(v.filter((x) => typeof x === 'string'))];
          if (ids.length) log[k] = ids;
        }
      }
    }
    return {
      version: 1,
      settings,
      habits: arr(s.habits).filter((h) => h && h.id && h.name).map((h) => ({
        id: str(h.id), name: str(h.name).slice(0, 80), emoji: str(h.emoji, '✅').slice(0, 8) || '✅',
        color: colorOk(h.color), link: ['study', 'reading'].includes(h.link) ? h.link : null,
        days: (Array.isArray(h.days) && h.days.length ? [...new Set(h.days.map(Number).filter((x) => x >= 0 && x <= 6))] : [0, 1, 2, 3, 4, 5, 6]),
        archived: !!h.archived, createdAt: keyOr(h.createdAt) || todayKey(),
      })),
      log,
      courses: arr(s.courses).filter((c) => c && c.id).map((c) => ({
        id: str(c.id), name: str(c.name, 'Curso').slice(0, 140) || 'Curso', category: str(c.category).slice(0, 60),
        color: colorOk(c.color), notes: str(c.notes), status: ['auto', 'nao', 'andamento', 'pausado', 'feito'].includes(c.status) ? c.status : 'auto',
        createdAt: keyOr(c.createdAt) || todayKey(), cover: coverOk(c.cover),
        lessons: arr(c.lessons).filter((l) => l && l.id).map((l) => ({ id: str(l.id), title: str(l.title).slice(0, 300), module: str(l.module).slice(0, 120), done: !!l.done, doneAt: l.done ? (keyOr(l.doneAt) || null) : null, notes: str(l.notes).slice(0, 50000) })),
      })),
      books: arr(s.books).filter((b) => b && b.id).map((b) => ({
        id: str(b.id), title: str(b.title, 'Livro').slice(0, 200) || 'Livro', author: str(b.author).slice(0, 120), category: str(b.category).slice(0, 60),
        status: ['quero', 'lendo', 'lido'].includes(b.status) ? b.status : 'quero',
        pagesRead: Math.max(0, Math.round(num(b.pagesRead))), pagesTotal: Math.max(0, Math.round(num(b.pagesTotal))),
        start: keyOr(b.start), end: keyOr(b.end), rating: clamp(Math.round(num(b.rating)), 0, 5), notes: str(b.notes),
        createdAt: keyOr(b.createdAt) || todayKey(), cover: coverOk(b.cover),
      })),
      goals: arr(s.goals).filter((g) => g && g.id).map((g) => ({
        id: str(g.id), title: str(g.title, 'Meta').slice(0, 140) || 'Meta', year: Math.round(num(g.year, new Date().getFullYear())),
        kind: ['manual', 'books', 'hours', 'habit', 'lessons', 'pages'].includes(g.kind) ? g.kind : 'manual',
        target: Math.max(1, num(g.target, 1)), current: Math.max(0, num(g.current)), habitId: g.habitId ? str(g.habitId) : null,
      })),
      tasks: arr(s.tasks).filter((t) => t && t.id).map((t) => ({
        id: str(t.id), title: str(t.title, 'Tarefa').slice(0, 300) || 'Tarefa', status: ['todo', 'doing', 'done'].includes(t.status) ? t.status : 'todo',
        due: keyOr(t.due), priority: ['baixa', 'media', 'alta'].includes(t.priority) ? t.priority : 'media', tag: str(t.tag).slice(0, 40),
        notes: str(t.notes), createdAt: Number.isFinite(t.createdAt) ? t.createdAt : Date.now(), doneAt: keyOr(t.doneAt),
      })),
      notebooks: arr(s.notebooks).filter((n) => n && n.id).map((n) => {
        const pages = arr(n.pages).filter((x) => typeof x === 'string' && x);
        if (!pages.length) pages.push(uid());
        return {
          id: str(n.id), name: str(n.name, 'Caderno').slice(0, 60) || 'Caderno', color: colorOk(n.color), courseId: n.courseId ? str(n.courseId) : null,
          paper: ['lines', 'grid', 'dots', 'blank'].includes(n.paper) ? n.paper : 'lines', pages: [...new Set(pages)],
          link: n.link === undefined && /japon/.test(norm(n.name)) ? JP_LINK : linkOk(n.link),
          cover: NB_STYLES[n.cover] ? n.cover : 'auto', glyph: [...str(n.glyph).trim()].slice(0, 3).join(''),
          last: clamp(Math.round(num(n.last)), 0, pages.length - 1), createdAt: num(n.createdAt, Date.now()), updatedAt: num(n.updatedAt, Date.now()),
        };
      }),
      plan: arr(s.plan).filter((p) => p && p.id).map((p) => ({
        id: str(p.id), title: str(p.title, 'Estudo').slice(0, 100) || 'Estudo', courseId: p.courseId ? str(p.courseId) : null,
        days: Array.isArray(p.days) ? [...new Set(p.days.map(Number).filter((x) => x >= 0 && x <= 6))] : [],
        start: hhmm(p.start) ? p.start : '19:00', end: hhmm(p.end) ? p.end : '20:00', color: colorOk(p.color),
        from: keyOr(p.from) || todayKey(), until: keyOr(p.until),
      })).filter((p) => p.days.length && p.end > p.start),
      sessions: arr(s.sessions).filter((x) => x && x.id && isKey(x.date)).map((x) => ({
        id: str(x.id), date: x.date, minutes: clamp(Math.round(num(x.minutes)), 0, 1440), courseId: x.courseId ? str(x.courseId) : null, note: str(x.note).slice(0, 200),
      })).filter((x) => x.minutes > 0),
      ...(fresh ? {} : {}),
    };
  }

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { /* armazenamento bloqueado */ }
    if (!raw) return defaults();
    try {
      return normalize(JSON.parse(raw));
    } catch (e) {
      // Não perde dados: guarda o conteúdo corrompido antes de recomeçar.
      try { localStorage.setItem(`${STORE_KEY}.corrompido.${Date.now()}`, raw); } catch (_) {}
      console.error('Dados corrompidos, backup salvo.', e);
      return defaults();
    }
  }

  let S = load();
  let storageOk = true;
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(S));
      storageOk = true;
    } catch (e) {
      if (storageOk) toast('Não consegui salvar no navegador. Exporte um backup em Ajustes.', { error: true });
      storageOk = false;
    }
  }
  // Mudança + salvar + redesenhar
  function commit(fn) { fn(); save(); render(); }
  function snapshot() { return JSON.stringify(S); }
  function restore(snap) { S = normalize(JSON.parse(snap)); save(); applyTheme(); render(); }
  function withUndo(msg, fn) {
    const snap = snapshot();
    commit(fn);
    toast(msg, { action: 'Desfazer', onAction: () => { restore(snap); toast('Desfeito'); } });
  }

  /* ---------------- histórico vindo do Notion (notion-data.js) ---------------- */
  // Junta o histórico ao que já existe, sem duplicar: livros e cursos pelo nome, aulas pelo título, metas por título + ano.
  const hmsToMin = (v) => { const m = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(v || ''); return m ? (+m[1]) * 60 + (+m[2]) + (+m[3]) / 60 : 0; };
  function mergeNotion(D) {
    const r = { books: 0, covers: 0, courses: 0, lessons: 0, days: 0, goals: 0, sessions: 0 };
    if (!D || typeof D !== 'object') return r;
    const coverPath = (slug) => coverOk(slug ? `capas/${slug}.jpg` : '');
    for (const nc of Array.isArray(D.courses) ? D.courses : []) {
      if (!nc || !nc.name) continue;
      const keys = [nc.name, nc.notionName, ...(Array.isArray(nc.match) ? nc.match : [])].filter(Boolean).map(norm);
      let c = S.courses.find((x) => keys.includes(norm(x.name)));
      if (!c) {
        c = { id: uid(), name: String(nc.name).slice(0, 140), category: nc.category || '', color: colorOk(nc.color), notes: nc.notes || '', status: ['andamento', 'pausado', 'feito', 'nao'].includes(nc.status) ? nc.status : 'auto', createdAt: todayKey(), cover: '', lessons: [] };
        S.courses.push(c); r.courses++;
      }
      if (!c.category && nc.category) c.category = nc.category;
      if (!c.cover && nc.cover) { c.cover = coverPath(nc.cover); if (c.cover) r.covers++; }
      if (!c.notes && nc.notes) c.notes = nc.notes;
      let rows;
      if (nc.gen && typeof nc.gen.dates === 'string') {
        rows = nc.gen.dates.split(/\s+/).filter(Boolean).map((d, i) => ({ done: d !== '-', date: d, dur: nc.gen.dur, module: '', title: `${nc.gen.prefix || 'Aula '}${i + 1}` }));
      } else {
        rows = String(nc.lessons || '').split('\n').map((ln) => ln.trim()).filter(Boolean).map((ln) => {
          const [done, date, dur, module, ...t] = ln.split('|');
          return { done: done === '1', date, dur, module, title: t.join('|').trim() };
        });
      }
      const have = new Set(c.lessons.map((l) => norm(l.title)));
      const perDay = {};
      for (const x of rows) {
        if (!x.title || have.has(norm(x.title))) continue;
        have.add(norm(x.title));
        c.lessons.push({ id: uid(), title: x.title.slice(0, 300), module: String(x.module || '').slice(0, 120), done: x.done, doneAt: x.done && isKey(x.date) ? x.date : null });
        r.lessons++;
        const m = hmsToMin(x.dur);
        if (x.done && isKey(x.date) && m > 1.5) perDay[x.date] = (perDay[x.date] || 0) + m;
      }
      for (const [date, m] of Object.entries(perDay)) { S.sessions.push({ id: uid(), date, minutes: clamp(Math.round(m), 1, 1440), courseId: c.id, note: 'Aulas (Notion)' }); r.sessions++; }
    }
    const byTitle = new Map(S.books.map((b) => [norm(b.title), b]));
    for (const ln of String(D.books || '').split('\n')) {
      if (!ln.trim()) continue;
      const [title, author, category, lidas, total, ini, fim, nota, adq, capa] = ln.split('|').map((x) => (x || '').trim());
      if (!title) continue;
      const ex = byTitle.get(norm(title));
      if (ex) { if (!ex.cover && capa) { ex.cover = coverPath(capa); if (ex.cover) r.covers++; } continue; }
      const read = Math.max(0, Math.round(num(lidas))), tot = Math.max(0, Math.round(num(total)));
      const status = tot && read >= tot ? 'lido' : (read > 0 || isKey(ini)) ? 'lendo' : 'quero';
      const b = {
        id: uid(), title: title.slice(0, 200), author: author.slice(0, 120), category: category.slice(0, 60), status, pagesRead: Math.min(read, tot || read), pagesTotal: tot,
        start: isKey(ini) ? ini : '', end: status === 'lido' && isKey(fim) ? fim : '', rating: clamp(Math.round(num(nota)), 0, 5), notes: adq === '0' ? 'Ainda não comprei.' : '',
        createdAt: todayKey(), cover: coverPath(capa),
      };
      if (b.start && b.end && b.end < b.start) b.start = b.end;
      S.books.push(b); byTitle.set(norm(title), b); r.books++; if (b.cover) r.covers++;
    }
    for (const ln of String(D.goals || '').split('\n')) {
      if (!ln.trim()) continue;
      const [title, y, kind, target, cur] = ln.split('|').map((x) => (x || '').trim());
      const year = Math.round(num(y));
      if (!title || !year || S.goals.some((g) => g.year === year && norm(g.title) === norm(title))) continue;
      let k = ['manual', 'books', 'hours', 'lessons', 'pages'].includes(kind) ? kind : 'manual', habitId = null;
      if (kind.startsWith('habit:')) { const h = S.habits.find((x) => norm(x.name) === norm(kind.slice(6))); if (h) { k = 'habit'; habitId = h.id; } }
      S.goals.push({ id: uid(), title: title.slice(0, 140), year, kind: k, target: Math.max(1, num(target, 1)), current: Math.max(0, num(cur)), habitId });
      r.goals++;
    }
    const HM = { A: ['Academia', '🏋️', 'green'], E: ['Estudo', '📚', 'sky'], C: ['Cardio', '🏃', 'peach'], L: ['Leitura', '📖', 'lavender'] };
    const hid = {};
    const tokens = String(D.habits || '').split(/\s+/).filter(Boolean);
    if (tokens.length) {
      const first = tokens.map((t) => t.split(':')[0]).filter(isKey).sort()[0];
      for (const [L, [name, emoji, color]] of Object.entries(HM)) {
        let h = S.habits.find((x) => norm(x.name) === norm(name));
        if (!h) { h = { id: uid(), name, emoji, color, link: null, days: [0, 1, 2, 3, 4, 5, 6], archived: false, createdAt: todayKey() }; S.habits.push(h); }
        if (first && first < h.createdAt) h.createdAt = first;
        hid[L] = h.id;
      }
      for (const tok of tokens) {
        const [k, letters] = tok.split(':');
        if (!isKey(k) || !letters) continue;
        const set = new Set(S.log[k] || []), before = set.size;
        for (const ch of letters) if (hid[ch]) set.add(hid[ch]);
        if (set.size > before) { S.log[k] = [...set]; r.days++; }
      }
    }
    S.settings.notionImport = String(D.version || 'sim');
    return r;
  }

  const ui = { habitWeek: 0, hmHabit: '', hmYear: '', bookFilter: 'todos', goalYear: null, lastRoute: '', refocus: null, focusCourse: null, estCat: '', estView: (() => { try { return localStorage.getItem('foco.estView') || 'indice'; } catch (e) { return 'indice'; } })() };

  /* ---------------- tema ---------------- */
  const mql = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  // Temas: cada um tem um modo (claro/escuro) e uma paleta própria.
  const SKINS = {
    grafite: { label: 'Grafite', note: 'escuro suave', mode: 'dark', bar: '#2A2B2F' },
    macchiato: { label: 'Macchiato', note: 'Catppuccin', mode: 'dark', bar: '#1e2030' },
    carvao: { label: 'Carvão', note: 'bem escuro', mode: 'dark', bar: '#0D0D0D' },
    claro: { label: 'Claro', note: 'branco limpo', mode: 'light', bar: '#F7F7F5' },
    papel: { label: 'Papel', note: 'off-white', mode: 'light', bar: '#EFECE6' },
  };
  function resolvedSkin() {
    const t = S.settings.theme;
    if (SKINS[t]) return t;
    return mql && mql.matches ? 'claro' : 'grafite';
  }
  function resolvedTheme() { return SKINS[resolvedSkin()].mode; }
  function applyTheme() {
    const k = resolvedSkin(), el = document.documentElement;
    el.setAttribute('data-theme', SKINS[k].mode); el.setAttribute('data-skin', k);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', SKINS[k].bar);
  }
  if (mql) {
    const onScheme = () => { if (S.settings.theme === 'system') applyTheme(); };
    if (mql.addEventListener) mql.addEventListener('change', onScheme); else if (mql.addListener) mql.addListener(onScheme);
  }

  /* ---------------- regras: hábitos ---------------- */
  const activeHabits = () => S.habits.filter((h) => !h.archived);
  const habitById = (id) => S.habits.find((h) => h.id === id);
  const isDone = (hid, k) => !!(S.log[k] && S.log[k].includes(hid));
  const isScheduled = (h, d) => h.days.includes(d.getDay());
  function setDone(hid, k, val) {
    const set = new Set(S.log[k] || []);
    if (val) set.add(hid); else set.delete(hid);
    if (set.size) S.log[k] = [...set]; else delete S.log[k];
  }
  function earliestKey() {
    let min = todayKey();
    for (const k of Object.keys(S.log)) if (k < min) min = k;
    for (const h of S.habits) if (h.createdAt < min) min = h.createdAt;
    return min;
  }
  function streak(h, floorKey = earliestKey()) {
    let d = today(), n = 0;
    if (!isDone(h.id, dkey(d))) d = addDays(d, -1); // hoje ainda em aberto não quebra a sequência
    for (let i = 0; i < 4000; i++) {
      const k = dkey(d);
      if (k < floorKey) break;
      if (isDone(h.id, k)) n++;
      else if (isScheduled(h, d)) break;
      d = addDays(d, -1);
    }
    return n;
  }
  function rate30(h) {
    const t = today(); let sched = 0, done = 0;
    for (let i = 0; i < 30; i++) {
      const d = addDays(t, -i), k = dkey(d);
      if (k < h.createdAt && !isDone(h.id, k)) continue;
      const dn = isDone(h.id, k);
      if (isScheduled(h, d)) { if (i > 0 || dn) { sched++; if (dn) done++; } }
      else if (dn) { done++; sched++; }
    }
    return sched ? Math.round((done / sched) * 100) : 0;
  }
  function activeStreak() { // dias seguidos com pelo menos 1 hábito feito
    let d = today(), n = 0;
    if (!(S.log[dkey(d)] || []).length) d = addDays(d, -1);
    while ((S.log[dkey(d)] || []).length && n < 4000) { n++; d = addDays(d, -1); }
    return n;
  }
  function dayFraction(d, habitId) {
    const k = dkey(d);
    if (habitId) return isDone(habitId, k) ? 1 : 0;
    const hs = activeHabits();
    const sched = hs.filter((h) => isScheduled(h, d));
    const done = hs.filter((h) => isDone(h.id, k)).length;
    const denom = Math.max(sched.length, 1);
    return hs.length ? Math.min(1, done / denom) : 0;
  }
  function autoCheck(link, k = todayKey()) {
    let changed = [];
    activeHabits().filter((h) => h.link === link).forEach((h) => {
      if (!isDone(h.id, k)) { setDone(h.id, k, true); changed.push(h.name); }
    });
    return changed;
  }

  /* ---------------- regras: estudos, livros, metas ---------------- */
  const courseById = (id) => S.courses.find((c) => c.id === id);
  function courseProgress(c) {
    const total = c.lessons.length, done = c.lessons.filter((l) => l.done).length;
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  const STATUS = { nao: ['Não começou', 'ghost'], andamento: ['Em andamento', 'blue'], pausado: ['Pausado', 'yellow'], feito: ['Concluído', 'green'] };
  function courseStatus(c) {
    if (c.status && c.status !== 'auto') return c.status;
    const p = courseProgress(c);
    if (!p.total || !p.done) return p.total && S.sessions.some((s) => s.courseId === c.id) ? 'andamento' : 'nao';
    return p.done === p.total ? 'feito' : 'andamento';
  }
  const courseMinutes = (id) => S.sessions.filter((s) => s.courseId === id).reduce((a, s) => a + s.minutes, 0);
  const minutesOn = (k) => S.sessions.filter((s) => s.date === k).reduce((a, s) => a + s.minutes, 0);
  function weekMinutes() {
    const ws = dkey(weekStart(today())), we = dkey(addDays(weekStart(today()), 6));
    return S.sessions.filter((s) => s.date >= ws && s.date <= we).reduce((a, s) => a + s.minutes, 0);
  }
  function addSession(minutes, courseId, date = todayKey(), note = '') {
    minutes = clamp(Math.round(minutes), 0, 1440);
    if (minutes < 1) return [];
    S.sessions.push({ id: uid(), date, minutes, courseId: courseId || null, note });
    const c = courseId && courseById(courseId);
    if (c && c.status === 'nao') c.status = 'auto';
    return autoCheck('study', date);
  }

  const bookById = (id) => S.books.find((b) => b.id === id);
  const BOOK_STATUS = { quero: ['Quero ler', 'lavender'], lendo: ['Lendo', 'blue'], lido: ['Lido', 'green'] };
  const bookPct = (b) => b.pagesTotal ? clamp(Math.round((b.pagesRead / b.pagesTotal) * 100), 0, 100) : (b.status === 'lido' ? 100 : 0);
  function bookColor(b) {
    const map = { historia: 'peach', autoajuda: 'red', religiao: 'yellow', vendas: 'blue', marketing: 'mauve', ciencia: 'green' };
    const c = map[norm(b.category)];
    if (c) return c;
    let h = 0; for (const ch of b.title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return COLORS[h % COLORS.length];
  }
  // Mantém status, datas e páginas coerentes
  function reconcileBook(b, prevStatus) {
    if (b.pagesTotal && b.pagesRead > b.pagesTotal) b.pagesRead = b.pagesTotal;
    if (b.status !== 'lido' && b.pagesTotal && b.pagesRead >= b.pagesTotal) b.status = 'lido';
    if (b.status === 'quero' && b.pagesRead > 0) b.status = 'lendo';
    if (b.status === 'lendo' && !b.start) b.start = todayKey();
    if (b.status === 'lido') {
      if (!b.end) b.end = todayKey();
      if (!b.start) b.start = b.end;
      if (b.pagesTotal && prevStatus !== 'lido') b.pagesRead = b.pagesTotal;
    } else if (prevStatus === 'lido') {
      b.end = '';
    }
  }

  const GOAL_KINDS = {
    manual: 'Manual',
    books: 'Livros lidos',
    hours: 'Horas de estudo',
    habit: 'Dias de um hábito',
    lessons: 'Aulas concluídas',
    pages: 'Páginas lidas',
  };
  function goalProgress(g) {
    const y = String(g.year);
    let cur = 0;
    switch (g.kind) {
      case 'books': cur = S.books.filter((b) => b.status === 'lido' && b.end.startsWith(y)).length; break;
      case 'hours': cur = Math.round((S.sessions.filter((s) => s.date.startsWith(y)).reduce((a, s) => a + s.minutes, 0) / 60) * 10) / 10; break;
      case 'habit': cur = Object.entries(S.log).filter(([k, v]) => k.startsWith(y) && v.includes(g.habitId)).length; break;
      case 'lessons': cur = S.courses.reduce((a, c) => a + c.lessons.filter((l) => l.done && (l.doneAt || '').startsWith(y)).length, 0); break;
      case 'pages': cur = S.books.filter((b) => (b.end || '').startsWith(y) || (b.status === 'lendo' && (b.start || '').startsWith(y))).reduce((a, b) => a + b.pagesRead, 0); break;
      default: cur = num(g.current);
    }
    const target = Math.max(1, num(g.target, 1));
    const pct = clamp((cur / target) * 100, 0, 100);
    let pace = null;
    const t = today();
    if (g.year === t.getFullYear()) {
      const start = new Date(g.year, 0, 1), end = new Date(g.year + 1, 0, 1);
      const frac = (t - start + 86400000) / (end - start);
      const expected = target * frac;
      pace = cur >= target ? 'done' : cur >= expected * 0.95 ? 'ok' : 'late';
    } else if (g.year < t.getFullYear()) pace = cur >= target ? 'done' : 'missed';
    else pace = cur >= target ? 'done' : 'future';
    return { cur, target, pct, pace };
  }

  /* ---------------- componentes ---------------- */
  function ring(pct, { size = 52, stroke = 5, color = 'var(--accent)', label = `${Math.round(pct)}%` } = {}) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(pct, 0, 100) / 100);
    return `<div class="ring" style="--size:${size}px;--stroke:${stroke}px;--rc:${color}"><svg viewBox="0 0 ${size} ${size}"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/></svg><span>${label}</span></div>`;
  }
  const bar = (pct, color) => `<div class="progress"${color ? ` style="--pc:${color}"` : ''}><i style="width:${clamp(pct, 0, 100)}%"></i></div>`;
  const chip = (text, color, ic) => `<span class="chip" style="--cc:var(--c-${color})">${ic ? icon(ic) : ''}${esc(text)}</span>`;
  const empty = (ic, title, text, btn = '', big = false) => `<div class="empty${big ? ' big' : ''}"><div class="empty-icon">${icon(ic)}</div><strong>${esc(title)}</strong><span>${esc(text)}</span>${btn}</div>`;
  const stars = (n, id) => `<span class="stars">${[1, 2, 3, 4, 5].map((i) => id
    ? `<button class="star ${i <= n ? 'on' : ''}" data-action="rate-book" data-id="${id}" data-n="${i}" aria-label="${i} estrela${i > 1 ? 's' : ''}">${icon('star')}</button>`
    : `<span class="star ${i <= n ? 'on' : ''}">${icon('star')}</span>`).join('')}</span>`;

  // Capa de livro: imagem real quando existe, senão uma capa desenhada com a cor da categoria
  function bookCoverEl(b, cls = '') {
    return `<div class="book-cover ${cls}${b.cover ? ' has-img' : ''}" style="--bc:var(--c-${bookColor(b)})"><span>${esc(b.title)}</span>${b.cover ? `<img src="${esc(b.cover)}" alt="Capa de ${esc(b.title)}" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ''}</div>`;
  }
  // Faixa do curso: logo/capa sobre um fundo desfocado da própria imagem
  function courseBanner(c, cls = '') {
    return `<div class="course-banner ${cls}${c.cover ? ' has-img' : ''}" style="--cc:var(--c-${c.color})"><span class="cb-mono">${esc(initials(c.name))}</span>${c.cover ? `<img class="cb-bg" src="${esc(c.cover)}" alt="" aria-hidden="true" onerror="this.remove()"><img class="cb-img" src="${esc(c.cover)}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ''}</div>`;
  }
  function lastActivity(c) {
    let last = '';
    for (const l of c.lessons) if (l.doneAt && l.doneAt > last) last = l.doneAt;
    for (const x of S.sessions) if (x.courseId === c.id && x.date > last) last = x.date;
    return last;
  }

  function habitRow(h, k, { off = false } = {}) {
    const d = isDone(h.id, k);
    const s = streak(h);
    return `<div class="habit-row ${d ? 'is-done' : ''} ${off && !d ? 'is-off' : ''}" style="--hc:var(--c-${h.color})">
      <span class="habit-emoji">${esc(h.emoji)}</span>
      <div class="habit-info">
        <div class="habit-name">${esc(h.name)}</div>
        <div class="habit-meta">${s ? `${icon('flame')} ${plural(s, 'dia seguido', 'dias seguidos')}` : (off ? 'Folga hoje' : 'Comece hoje')}${h.link ? ` · ${h.link === 'study' ? 'marca ao estudar' : 'marca ao ler'}` : ''}</div>
      </div>
      <button class="check-btn" style="--hc:var(--c-${h.color})" data-action="toggle-habit" data-id="${h.id}" data-date="${k}" aria-pressed="${d}" aria-label="${d ? 'Desmarcar' : 'Marcar'} ${esc(h.name)}">${icon('check')}</button>
    </div>`;
  }

  function heatmap(weeks, habitId = '', year = '') {
    const t = today(), tk = dkey(t);
    let end = addDays(weekStart(t), 6);
    let start = addDays(end, -(weeks * 7) + 1);
    let inYear = () => true;
    if (year) {
      const y = Number(year);
      start = weekStart(new Date(y, 0, 1)); end = addDays(weekStart(new Date(y, 11, 31)), 6);
      weeks = Math.round(((end - start) / 86400000 + 1) / 7);
      inYear = (d) => d.getFullYear() === y;
    }
    const h = habitId ? habitById(habitId) : null;
    const color = h ? `var(--c-${h.color})` : 'var(--c-green)';
    let cells = '', months = '', lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const first = addDays(start, w * 7);
      if (first.getMonth() !== lastMonth && inYear(first)) {
        if (w < weeks - 1 || lastMonth === -1) months += `<span style="grid-column:${w + 1}">${cap(fmt(first, { month: 'short' }).replace('.', ''))}</span>`;
        lastMonth = first.getMonth();
      }
      for (let d = 0; d < 7; d++) {
        const day = addDays(start, w * 7 + d), k = dkey(day);
        if (!inYear(day)) { cells += `<span class="hm-cell out"></span>`; continue; }
        if (k > tk) { cells += `<span class="hm-cell future"></span>`; continue; }
        const f = dayFraction(day, habitId);
        const lvl = f <= 0 ? 0 : f < 0.34 ? 1 : f < 0.67 ? 2 : f < 1 ? 3 : 4;
        const doneN = habitId ? '' : ` · ${(S.log[k] || []).filter((id) => habitById(id) && !habitById(id).archived).length} feito(s)`;
        const title = `${fmtKey(k, { weekday: 'short', day: 'numeric', month: 'short' })}${habitId ? (f ? ' · feito' : ' · não feito') : doneN}`;
        const cls = `hm-cell l${lvl}${k === tk ? ' today' : ''}`;
        cells += habitId
          ? `<button class="${cls}" data-action="toggle-habit" data-id="${habitId}" data-date="${k}" title="${esc(title)}" aria-label="${esc(title)}"></button>`
          : `<span class="${cls}" title="${esc(title)}"></span>`;
      }
    }
    return `<div class="heatmap" style="--weeks:${weeks};--hmc:${color}">
      <div class="hm-months">${months}</div>
      <div class="hm-body"><div class="hm-days"><span>Seg</span><span></span><span>Qua</span><span></span><span>Sex</span><span></span><span>Dom</span></div><div class="hm-grid">${cells}</div></div>
      <div class="hm-legend">Menos <i class="hm-cell"></i><i class="hm-cell l1"></i><i class="hm-cell l2"></i><i class="hm-cell l3"></i><i class="hm-cell l4"></i> Mais</div>
    </div>`;
  }

  function stat(label, value, ic, color, extra = '') {
    return `<div class="card stat" style="--sc:var(--c-${color})"><div class="stat-icon">${icon(ic)}</div><div style="flex:1;min-width:0"><div class="stat-label">${esc(label)}</div><div class="stat-value">${value}</div>${extra}</div></div>`;
  }

  function goalMini(g) {
    const p = goalProgress(g);
    const color = p.pace === 'late' ? 'var(--c-peach)' : p.pace === 'done' ? 'var(--c-green)' : 'var(--accent)';
    return `<div class="goal-mini"><div class="goal-mini-top"><span>${esc(g.title)}</span><span>${fmtNum(p.cur)} / ${fmtNum(p.target)}</span></div>${bar(p.pct, color)}</div>`;
  }
  const fmtNum = (n) => Number.isInteger(n) ? String(n) : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

  function taskCard(t, { compact = false } = {}) {
    const tk = todayKey();
    const overdue = t.due && t.due < tk && t.status !== 'done';
    const dueToday = t.due === tk && t.status !== 'done';
    const prColor = { alta: 'red', media: 'yellow', baixa: 'teal' }[t.priority];
    const meta = [
      t.due ? `<span class="chip ${overdue ? 'overdue' : dueToday ? 'due-today' : ''}">${icon('calendar')}${overdue ? 'Atrasada · ' : dueToday ? 'Hoje · ' : ''}${esc(fmtKey(t.due))}</span>` : '',
      `<span class="chip" style="--cc:var(--c-${prColor})"><span class="dot"></span>${{ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[t.priority]}</span>`,
      t.tag ? `<span class="chip">${esc(t.tag)}</span>` : '',
    ].join('');
    if (compact) {
      return `<div class="list-item"><button class="check-btn" data-action="complete-task" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="Concluir tarefa" style="width:24px;height:24px;font-size:13px">${icon('check')}</button><div class="grow"><div class="list-title">${esc(t.title)}</div><div class="list-sub">${t.status === 'doing' ? 'Fazendo' : 'A fazer'}${t.due ? ` · ${overdue ? 'atrasada, ' : ''}${esc(fmtKey(t.due))}` : ''}</div></div></div>`;
    }
    const idx = ['todo', 'doing', 'done'].indexOf(t.status);
    return `<article class="task ${t.status === 'done' ? 'is-done' : ''}" draggable="true" data-task="${t.id}">
      <div class="task-top">
        <button class="check-btn" data-action="complete-task" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="${t.status === 'done' ? 'Reabrir' : 'Concluir'} tarefa">${icon('check')}</button>
        <div class="task-title" data-action="edit-task" data-id="${t.id}" role="button" tabindex="0">${esc(t.title)}</div>
      </div>
      <div class="task-meta">${meta}
        <span class="task-move">
          <button class="icon-btn" data-action="move-task" data-id="${t.id}" data-dir="-1" aria-label="Mover para a esquerda" ${idx === 0 ? 'disabled' : ''}>${icon('left')}</button>
          <button class="icon-btn" data-action="move-task" data-id="${t.id}" data-dir="1" aria-label="Mover para a direita" ${idx === 2 ? 'disabled' : ''}>${icon('right')}</button>
        </span>
      </div>
    </article>`;
  }

  /* =========================================================
     Páginas
     ========================================================= */
  function vHoje() {
    const t = today(), k = dkey(t);
    const hs = activeHabits();
    const sched = hs.filter((h) => isScheduled(h, t));
    const off = hs.filter((h) => !isScheduled(h, t));
    const doneN = sched.filter((h) => isDone(h.id, k)).length + off.filter((h) => isDone(h.id, k)).length;
    const totalN = sched.length + off.filter((h) => isDone(h.id, k)).length;
    const week = weekMinutes(), goal = S.settings.weeklyGoal;
    const year = t.getFullYear(), ys = String(year);
    const booksYear = S.books.filter((b) => b.status === 'lido' && b.end.startsWith(ys)).length;
    const bookGoal = S.goals.find((g) => g.kind === 'books' && g.year === year);
    const act = activeStreak();
    const hr = new Date().getHours();
    const greet = hr < 5 ? 'Boa madrugada' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
    const lead = !Object.keys(S.log).length && !S.sessions.length
      ? 'Recomeçar é a parte mais difícil. Marque um hábito hoje e o resto vem.'
      : doneN === totalN && totalN > 0 ? 'Tudo feito por hoje. Excelente trabalho! 🎉'
      : act > 1 ? `Você está há ${act} dias sem falhar. Não quebre a corrente.`
      : `Faltam ${totalN - doneN} ${totalN - doneN === 1 ? 'hábito' : 'hábitos'} hoje. Um de cada vez.`;

    const active = S.courses.filter((c) => courseStatus(c) === 'andamento').sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
    const courses = (active.length ? active : S.courses.filter((c) => courseStatus(c) === 'nao')).slice(0, 3);
    const reading = S.books.filter((b) => b.status === 'lendo').sort((a, b) => (b.start || '').localeCompare(a.start || '')).slice(0, 4);
    const tasks = S.tasks.filter((x) => x.status !== 'done')
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.status === 'doing' ? -1 : 1)).slice(0, 6);
    const goals = S.goals.filter((g) => g.year >= year).sort((a, b) => a.year - b.year);
    const goalsYear = goals.length ? goals[0].year : year;
    const todayBlocks = blocksOn(t);
    const lessonsDone = S.courses.reduce((a, c) => a + c.lessons.filter((l) => l.done).length, 0);
    const hoursYear = S.sessions.filter((x) => x.date.startsWith(ys)).reduce((a, x) => a + x.minutes, 0);
    const booksAll = S.books.filter((b) => b.status === 'lido').length;
    const pct = (a, b) => b ? clamp((a / b) * 100, 0, 100) : 0;
    const lessonsAll = S.courses.reduce((a, c) => a + c.lessons.length, 0);
    const activeN = S.courses.filter((c) => courseStatus(c) === 'andamento').length;
    const mk = k.slice(0, 7);
    const monthMin = S.sessions.filter((x) => x.date.startsWith(mk)).reduce((a, x) => a + x.minutes, 0);
    const monthLessons = S.courses.reduce((a, c) => a + c.lessons.filter((l) => l.done && (l.doneAt || '').startsWith(mk)).length, 0);
    let habSched = 0, habDone = 0;
    for (let d = new Date(t.getFullYear(), t.getMonth(), 1); d <= t; d = addDays(d, 1)) {
      const dk = dkey(d);
      hs.forEach((h) => { if (isScheduled(h, d) && (!h.createdAt || h.createdAt <= dk)) { habSched++; if (isDone(h.id, dk)) habDone++; } });
    }
    const habPct = habSched ? Math.round((habDone / habSched) * 100) : 0;
    let finMonth = null;
    try {
      if (typeof FIN !== 'undefined' && FIN.data && finCfg()) {
        const sum = (a) => a.filter((x) => String(x.data).slice(0, 7) === mk).reduce((q, x) => q + (+x.valor || 0), 0);
        finMonth = sum(FIN.data.despesas || []) + sum(FIN.data.lancamentos || []);
      }
    } catch (e) { finMonth = null; }
    const focusNames = active.slice(0, 3).map((c) => c.name);
    const joinPt = (arr) => arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} e ${arr[arr.length - 1]}`;
    const focusLine = joinPt([...focusNames, 'organização financeira']);
    const doy = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 86400000);
    const wpct = Math.round(pct(week, goal));
    const lpct = lessonsAll ? Math.round((lessonsDone / lessonsAll) * 100) : 0;
    const monthName = fmt(t, { month: 'long' });
    const prop = (emo, label, value) => `<div class="prop"><span class="prop-k"><span class="prop-ico">${emo}</span>${esc(label)}</span><span class="prop-v">${value}</span></div>`;
    const capFirst = (x) => x.charAt(0).toUpperCase() + x.slice(1);

    return `
      <header class="page-head home-head">
        <div><h1>${greet}, ${esc(S.settings.name || 'você')}</h1></div>
      </header>
      <div class="props">
        ${prop('📅', 'Hoje', esc(capFirst(fmt(t, { weekday: 'long', day: 'numeric', month: 'long' }))))}
        ${prop('🎯', 'Foco atual', esc(focusLine))}
        ${prop('⏱️', 'Semana', `<span class="pv-num">${fmtMin(week)}</span>${goal ? `<span class="pv-sub">de ${fmtMin(goal)} · ${wpct}%</span><span class="pv-bar${wpct >= 100 ? ' pos' : ''}"><i style="width:${clamp(wpct, 0, 100)}%"></i></span>` : ''}`)}
        ${prop('🎓', 'Estudos', `<span class="pv-num">${lessonsDone}/${lessonsAll}</span><span class="pv-sub">aulas · ${plural(activeN, 'curso ativo', 'cursos ativos')} · ${lpct}%</span>`)}
        ${prop('🗓️', capFirst(monthName), `<span class="pv-num">${fmtMin(monthMin)}</span><span class="pv-sub">${plural(monthLessons, 'aula', 'aulas')} · hábitos ${habPct}%${finMonth !== null ? ` · gastos ${esc(brl(finMonth))}` : ''}</span>`)}
        ${prop('🔥', 'Sequência', `<span class="pv-num">${plural(act, 'dia', 'dias')}</span><span class="pv-sub">${plural(booksAll, 'livro lido', 'livros lidos')} · ${fmtMin(hoursYear)} em ${year}${bookGoal ? ` · ${booksYear}/${fmtNum(bookGoal.target)} livros no ano` : ''}</span>`)}
      </div>
      <div class="callout"><span class="callout-ico" aria-hidden="true">💡</span><div>${esc(lead)}</div></div>
      <div class="block-btns">
        <a class="btn btn-primary" href="#/foco">${icon('play')}Começar a estudar</a>
        <button class="btn" data-action="new-task">${icon('plus')}Tarefa</button>
        <a class="btn" href="#/caderno">${icon('notebook')}Abrir caderno</a>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="card-head"><h2>${icon('checkCircle')}Hábitos de hoje</h2><a class="link" href="#/habitos">Ver semana ${icon('arrowRight')}</a></div>
          ${hs.length ? `<div class="habit-list">${sched.map((h) => habitRow(h, k)).join('')}
            ${off.length ? `<div class="subhead">De folga hoje</div>${off.map((h) => habitRow(h, k, { off: true })).join('')}` : ''}</div>`
            : empty('checkCircle', 'Nenhum hábito ainda', 'Crie o primeiro hábito para começar a registrar.', `<button class="btn btn-primary" data-action="new-habit">${icon('plus')}Novo hábito</button>`)}
        </section>
        <section class="card">
          <div class="card-head"><h2>${icon('calendar')}Agenda de hoje</h2><a class="link" href="#/agenda">Semana ${icon('arrowRight')}</a></div>
          ${todayBlocks.length ? `<div class="list">${todayBlocks.map((p) => planRow(p)).join('')}</div>`
            : empty('calendar', 'Nada planejado para hoje', 'Monte sua semana de estudos na Agenda.', `<a class="btn btn-sm" href="#/agenda">${icon('calendar')}Abrir agenda</a>`)}
        </section>
      </div>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><h2>${icon('cap')}Continue estudando</h2><a class="link" href="#/estudos">Todos os cursos ${icon('arrowRight')}</a></div>
        ${courses.length ? `<div class="continue-row">${courses.map((c) => {
          const p = courseProgress(c); const next = c.lessons.find((l) => !l.done); const la = lastActivity(c);
          return `<div class="continue-card" style="--cc:var(--c-${c.color})">
            <a href="#/estudos/${encodeURIComponent(c.id)}" class="continue-link">${courseBanner(c, 'sm')}
              <div class="continue-body"><div class="list-title">${esc(c.name)}</div>
              <div class="list-sub">${next ? `Próxima: ${esc(next.title)}` : p.total ? 'Todas as aulas feitas' : 'Adicione as aulas'}</div>
              ${bar(p.pct, `var(--c-${c.color})`)}
              <div class="course-foot"><span>${p.done}/${p.total} aulas</span><span>${la ? `última ${esc(fmtKey(la, { day: 'numeric', month: 'short', year: la.slice(0, 4) === ys ? undefined : '2-digit' }))}` : ''}</span></div></div></a>
            ${next ? `<button class="check-btn" data-action="toggle-lesson" data-course="${c.id}" data-id="${next.id}" aria-pressed="false" aria-label="Concluir próxima aula" title="Concluir próxima aula" style="--hc:var(--c-${c.color})">${icon('check')}</button>` : ''}
          </div>`;
        }).join('')}</div>` : empty('cap', 'Sem cursos ativos', 'Cadastre um curso e suas aulas.', `<button class="btn btn-sm" data-action="new-course">${icon('plus')}Novo curso</button>`)}
      </section>

      <div class="grid-2">
        <section class="card">
          <div class="card-head"><h2>${icon('book')}Lendo agora</h2><a class="link" href="#/livros">Estante ${icon('arrowRight')}</a></div>
          ${reading.length ? `<div class="list">${reading.map((b) => `<div class="list-item reading-item">
              ${bookCoverEl(b, 'xs')}
              <div class="grow"><div class="list-title">${esc(b.title)}</div><div class="list-sub" style="margin-bottom:6px">${b.pagesTotal ? `pág. ${b.pagesRead} de ${b.pagesTotal} · ${bookPct(b)}%` : esc(b.author || 'Sem total de páginas')}</div>${bar(bookPct(b), `var(--c-${bookColor(b)})`)}</div>
              <button class="btn btn-sm" data-action="update-pages" data-id="${b.id}">Atualizar</button></div>`).join('')}</div>`
            : empty('book', 'Nenhum livro em leitura', 'Escolha o próximo livro.', `<button class="btn btn-sm" data-action="new-book">${icon('plus')}Novo livro</button>`)}
        </section>
        <section class="card">
          <div class="card-head"><h2>${icon('kanban')}Próximas tarefas</h2><a class="link" href="#/tarefas">Quadro ${icon('arrowRight')}</a></div>
          ${tasks.length ? `<div class="list">${tasks.map((x) => taskCard(x, { compact: true })).join('')}</div>`
            : empty('kanban', 'Nada pendente', 'Sua lista está limpa.', `<button class="btn btn-sm" data-action="new-task">${icon('plus')}Nova tarefa</button>`)}
        </section>
      </div>

      <section class="card">
        <div class="card-head"><h2>${icon('target')}Metas de ${goalsYear}</h2><a class="link" href="#/metas">Todas as metas ${icon('arrowRight')}</a></div>
        ${goals.length ? `<div class="goals-row">${goals.filter((g) => g.year === goalsYear).map(goalMini).join('')}</div>`
          : empty('target', 'Sem metas', 'Defina o que quer conquistar este ano.', `<button class="btn btn-sm" data-action="new-goal">${icon('plus')}Nova meta</button>`)}
      </section>`;
  }

  function vHabitos() {
    const t = today();
    const ws = addDays(weekStart(t), ui.habitWeek * 7);
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const tk = dkey(t);
    const hs = activeHabits();
    const archived = S.habits.filter((h) => h.archived);
    const floor = earliestKey();
    const label = `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[6], { day: 'numeric', month: 'short' })}`.replace(/\./g, '');
    if (ui.hmHabit && !hs.some((h) => h.id === ui.hmHabit)) ui.hmHabit = '';

    return `
      <header class="page-head">
        <div><p class="eyebrow">Rotina</p><h1>Hábitos</h1><p class="lead">Marque o que fez em cada dia. Dá para preencher dias passados navegando pelas semanas.</p></div>
        <div class="head-actions"><button class="btn btn-primary" data-action="new-habit">${icon('plus')}Novo hábito</button></div>
      </header>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head">
          <h2>${icon('calendar')}Semana</h2>
          <div class="week-nav">
            <button class="icon-btn" data-action="habit-week" data-dir="-1" aria-label="Semana anterior">${icon('left')}</button>
            <span class="week-label">${esc(label)}</span>
            <button class="icon-btn" data-action="habit-week" data-dir="1" aria-label="Próxima semana" ${ui.habitWeek >= 0 ? 'disabled' : ''}>${icon('right')}</button>
            ${ui.habitWeek !== 0 ? `<button class="btn btn-sm" data-action="habit-week" data-dir="0">Hoje</button>` : ''}
          </div>
        </div>
        ${hs.length ? `<div class="htable-wrap"><table class="htable">
          <thead><tr><th>Hábito</th>${days.map((d) => `<th class="${dkey(d) === tk ? 'is-today' : ''}">${WD_SHORT[d.getDay()]}<span class="dnum">${d.getDate()}</span></th>`).join('')}<th>Sequência</th><th>30 dias</th><th></th></tr></thead>
          <tbody>${hs.map((h) => {
            const s = streak(h, floor), r = rate30(h);
            return `<tr>
              <td><div class="habit-row" style="--hc:var(--c-${h.color})"><span class="habit-emoji">${esc(h.emoji)}</span><div class="habit-info"><div class="habit-name">${esc(h.name)}</div><div class="habit-meta">${h.days.length === 7 ? 'Todos os dias' : esc(h.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => WD_SHORT[x]).join(', '))}</div></div></div></td>
              ${days.map((d) => {
                const k = dkey(d), dn = isDone(h.id, k), future = k > tk;
                return `<td><button class="cell-btn ${isScheduled(h, d) ? 'sched' : ''}" style="--hc:var(--c-${h.color})" data-action="toggle-habit" data-id="${h.id}" data-date="${k}" aria-pressed="${dn}" ${future ? 'disabled' : ''} aria-label="${esc(h.name)} em ${esc(fmtKey(k))}" title="${isScheduled(h, d) ? '' : 'Dia de folga (pode marcar mesmo assim)'}">${icon('check')}</button></td>`;
              }).join('')}
              <td class="num-cell">${s ? `${icon('flame')} ${s}` : '–'}</td>
              <td><span class="rate">${bar(r, `var(--c-${h.color})`)}<span class="num-cell" style="font-size:12.5px">${r}%</span></span></td>
              <td><button class="icon-btn" data-action="edit-habit" data-id="${h.id}" aria-label="Editar ${esc(h.name)}">${icon('edit')}</button></td>
            </tr>`;
          }).join('')}</tbody></table></div>`
          : empty('checkCircle', 'Nenhum hábito', 'Crie hábitos como Estudo, Leitura e Academia.', `<button class="btn btn-primary" data-action="new-habit">${icon('plus')}Novo hábito</button>`)}
      </section>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head" style="flex-wrap:wrap">
          <h2>${icon('flame')}Histórico</h2>
          <div class="tabs">
            <button class="tab ${!ui.hmHabit ? 'active' : ''}" data-action="hm-habit" data-id="">Todos</button>
            ${hs.map((h) => `<button class="tab ${ui.hmHabit === h.id ? 'active' : ''}" data-action="hm-habit" data-id="${h.id}">${esc(h.emoji)} ${esc(h.name)}</button>`).join('')}
          </div>
        </div>
        ${(() => {
          const years = [...new Set(Object.keys(S.log).map((k) => k.slice(0, 4)))].sort().reverse();
          if (ui.hmYear && !years.includes(ui.hmYear)) ui.hmYear = '';
          const yearDays = (y) => Object.entries(S.log).filter(([k, v]) => k.startsWith(y) && (ui.hmHabit ? v.includes(ui.hmHabit) : v.length)).length;
          return years.length ? `<div class="year-pills"><button class="pill ${!ui.hmYear ? 'active' : ''}" data-action="hm-year" data-y="">Últimos 6 meses</button>${years.map((y) => `<button class="pill ${ui.hmYear === y ? 'active' : ''}" data-action="hm-year" data-y="${y}">${y}<small>${yearDays(y)} dias</small></button>`).join('')}</div>` : '';
        })()}
        <div class="hm-scroll">${heatmap(26, ui.hmHabit, ui.hmYear)}</div>
        ${ui.hmHabit ? `<p class="hint" style="margin-top:8px">Clique em um quadrado para marcar ou desmarcar aquele dia.</p>` : ''}
      </section>

      ${archived.length ? `<section class="card"><div class="card-head"><h2>${icon('archive')}Arquivados</h2></div><div class="list">${archived.map((h) => `<div class="list-item"><span class="habit-emoji" style="--hc:var(--c-${h.color})">${esc(h.emoji)}</span><div class="grow"><div class="list-title">${esc(h.name)}</div></div><button class="btn btn-sm" data-action="unarchive-habit" data-id="${h.id}">${icon('restore')}Restaurar</button><button class="icon-btn danger" data-action="delete-habit" data-id="${h.id}" aria-label="Apagar">${icon('trash')}</button></div>`).join('')}</div></section>` : ''}`;
  }

  const dotDate = (k) => isKey(k) ? `${k.slice(8, 10)}.${k.slice(5, 7)}.${k.slice(2, 4)}` : '';
  function vEstudos(id) {
    if (id) return vCurso(id);
    const totalLessons = S.courses.reduce((a, c) => a + c.lessons.length, 0);
    const doneLessons = S.courses.reduce((a, c) => a + c.lessons.filter((l) => l.done).length, 0);
    const totalMin = S.sessions.reduce((a, s) => a + s.minutes, 0);
    const order = { andamento: 0, nao: 1, pausado: 2, feito: 3 };
    const list = S.courses.slice().sort((a, b) => order[courseStatus(a)] - order[courseStatus(b)] || lastActivity(b).localeCompare(lastActivity(a)) || a.name.localeCompare(b.name, 'pt-BR'));
    const cats = [...new Set(S.courses.map((c) => c.category || 'Outros'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (ui.estCat && !cats.includes(ui.estCat)) ui.estCat = '';
    const shown = list.filter((c) => !ui.estCat || (c.category || 'Outros') === ui.estCat);
    const recent = shown.flatMap((c) => c.lessons.filter((l) => l.done && l.doneAt).map((l) => ({ l, c })))
      .sort((x, y) => y.l.doneAt.localeCompare(x.l.doneAt)).slice(0, 10);
    return `
      <header class="page-head">
        <div><p class="eyebrow">Aprendizado</p><h1>Estudos</h1><p class="lead">Seus cursos e aulas. O progresso sobe sozinho conforme você marca as aulas.</p></div>
        <div class="head-actions"><a class="btn" href="#/foco">${icon('timer')}Sessão de foco</a><button class="btn btn-primary" data-action="new-course">${icon('plus')}Novo curso</button></div>
      </header>
      ${S.courses.length ? `<section class="stats">
        ${stat('Cursos', String(S.courses.length), 'cap', 'sky')}
        ${stat('Em andamento', String(S.courses.filter((c) => courseStatus(c) === 'andamento').length), 'zap', 'blue')}
        ${stat('Aulas feitas', `${doneLessons}<small>/${totalLessons}</small>`, 'checkCircle', 'green')}
        ${stat('Tempo estudado', fmtMin(totalMin), 'clock', 'peach')}
      </section>
      <div class="toolbar ed-filter">
        <div class="tabs tabs-line" role="tablist" aria-label="Categoria">${['', ...cats].map((k) => `<button class="tab ${ui.estCat === k ? 'active' : ''}" data-action="est-cat" data-k="${esc(k)}">${esc(k || 'Todos')}<span class="count">${k ? S.courses.filter((c) => (c.category || 'Outros') === k).length : S.courses.length}</span></button>`).join('')}</div>
        <div class="seg-mini" role="group" aria-label="Visualização">
          <button class="${ui.estView !== 'capas' ? 'on' : ''}" data-action="est-view" data-v="indice" title="Índice">${icon('list')}<span>Índice</span></button>
          <button class="${ui.estView === 'capas' ? 'on' : ''}" data-action="est-view" data-v="capas" title="Capas">${icon('grid')}<span>Capas</span></button>
        </div>
      </div>
      ${ui.estView === 'capas' ? `<div class="cards">${shown.map((c) => {
        const p = courseProgress(c), st = courseStatus(c), next = c.lessons.find((l) => !l.done);
        return `<article class="card course-card" style="--cc:var(--c-${c.color})" data-action="open-course" data-id="${c.id}" tabindex="0" role="link">
          ${courseBanner(c)}
          <div class="course-top">${c.category ? chip(c.category, c.color) : '<span></span>'}${chip(STATUS[st][0], STATUS[st][1])}</div>
          <h3>${esc(c.name)}</h3>
          ${next ? `<div class="next-lesson">${icon('arrowRight')}<span>${esc(next.title)}</span></div>` : ''}
          <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">${bar(p.pct, `var(--c-${c.color})`)}
          <div class="course-foot"><span>${p.done} de ${plural(p.total, 'aula', 'aulas')}</span><span>${p.pct}%</span></div></div>
        </article>`;
      }).join('')}</div>` : `<section class="ed-index" aria-label="Índice de cursos">
        <div class="ed-ihead mono"><span>Data</span><span>Nº</span><span>Tópico / curso</span><span>Categoria</span><span>Progresso</span><span>Status</span></div>
        ${shown.map((c, i) => {
          const p = courseProgress(c), st = courseStatus(c), next = c.lessons.find((l) => !l.done), la = lastActivity(c);
          return `<a class="ed-row" href="#/estudos/${encodeURIComponent(c.id)}" style="--cc:var(--c-${c.color})">
            <span class="ed-date mono">${la ? esc(dotDate(la)) : '—'}</span>
            <span class="ed-no mono">${pad(i + 1)}</span>
            <span class="ed-topic"><b>${esc(c.name)}</b><small>${next ? `Próxima: ${esc(next.title)}` : p.total ? 'Todas as aulas feitas' : 'Sem aulas ainda'}</small></span>
            <span class="ed-cat">${c.category ? `<span class="tag" style="--cc:var(--c-${c.color})">${esc(c.category)}</span>` : ''}</span>
            <span class="ed-prog"><span class="mono">${pad(p.pct)}%</span><span class="progress"><i style="width:${p.pct}%"></i></span></span>
            <span class="ed-status st-${st}"><i></i>${esc(STATUS[st][0])}</span>
          </a>`;
        }).join('')}
      </section>
      <section class="ed-index ed-notes" aria-label="Últimas aulas">
        <div class="ed-sec-head"><h2>Notas recentes</h2><span class="mono">últimas aulas concluídas</span></div>
        ${recent.length ? recent.map(({ l, c }) => `<a class="ed-row slim" href="#/estudos/${encodeURIComponent(c.id)}" style="--cc:var(--c-${c.color})">
            <span class="ed-date mono">${esc(dotDate(l.doneAt))}</span>
            <span class="ed-topic"><b>${esc(l.title)}</b><small>${esc(c.name)}</small></span>
            <span class="ed-cat">${lessonHasNotes(l) ? `<span class="tag note">${icon('note')}nota</span>` : ''}</span>
            <span class="ed-status st-feito"><i></i>Concluído</span>
          </a>`).join('') : `<p class="hint" style="padding:16px 0">Nenhuma aula concluída nesta categoria.</p>`}
      </section>`}`
      : empty('cap', 'Nenhum curso cadastrado', 'Adicione seus cursos (faculdade, MBA, idiomas…) e as aulas de cada um. Também dá para importar do Notion em Ajustes.', `<button class="btn btn-primary" data-action="new-course">${icon('plus')}Novo curso</button>`, true)}`;
  }

  /* ---------------- anotações das aulas (notion-notas.js + as suas) ---------------- */
  const NOTAS = (window.FOCO_NOTAS && typeof window.FOCO_NOTAS === 'object') ? window.FOCO_NOTAS : { links: {}, notes: {} };
  const lessonNotionId = (l) => { const id = NOTAS.links && NOTAS.links[norm(l.title)]; return /^[0-9a-f]{32}$/.test(id || '') ? id : ''; };
  const lessonImported = (l) => { const id = lessonNotionId(l); return (id && NOTAS.notes && typeof NOTAS.notes[id] === 'string') ? NOTAS.notes[id] : ''; };
  const lessonHasNotes = (l) => !!(String(l.notes || '').trim() || lessonImported(l));
  // Markdown simples -> HTML seguro (tudo passa por esc antes)
  function mdInline(t) {
    return esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  function mdToHtml(md) {
    const lines = String(md || '').replace(/\r/g, '').split('\n');
    const out = []; let list = null, para = [], code = null;
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map(mdInline).join('<br>')}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`</${list}>`); list = null; } };
    for (const raw of lines) {
      if (code !== null) {
        if (/^\s*```/.test(raw)) { out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); code = null; } else code.push(raw);
        continue;
      }
      if (/^\s*```/.test(raw)) { flushPara(); flushList(); code = []; continue; }
      const line = raw.replace(/\s+$/, '');
      let m;
      if (!line.trim()) { flushPara(); flushList(); continue; }
      if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) { flushPara(); flushList(); const n = Math.min(m[1].length + 2, 6); out.push(`<h${n}>${mdInline(m[2])}</h${n}>`); continue; }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) { flushPara(); flushList(); out.push('<hr>'); continue; }
      if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim()))) {
        flushPara(); flushList();
        const src = m[2]; if (/^(anotacoes\/|https:\/\/)/.test(src)) out.push(`<img src="${esc(src)}" alt="${esc(m[1])}" loading="lazy">`);
        continue;
      }
      if ((m = /^>\s?(.*)$/.exec(line))) { flushPara(); flushList(); out.push(`<blockquote>${mdInline(m[1])}</blockquote>`); continue; }
      if ((m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(line))) {
        flushPara(); const kind = /\d/.test(m[2]) ? 'ol' : 'ul';
        if (list !== kind) { flushList(); out.push(`<${kind}>`); list = kind; }
        out.push(`<li${m[1].length >= 2 ? ' class="sub"' : ''}>${mdInline(m[3])}</li>`); continue;
      }
      flushList(); para.push(line.trim());
    }
    if (code !== null) out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    flushPara(); flushList();
    return out.join('');
  }

  function vCurso(id) {
    const c = courseById(id);
    if (!c) return `<a class="back-link" href="#/estudos">${icon('left')}Estudos</a>${empty('cap', 'Curso não encontrado', 'Ele pode ter sido apagado.', '', true)}`;
    const p = courseProgress(c), st = courseStatus(c), mins = courseMinutes(c.id);
    return `
      <a class="back-link" href="#/estudos">${icon('left')}Estudos</a>
      ${c.cover ? courseBanner(c, 'lg') : ''}
      <header class="page-head">
        <div><p class="eyebrow" style="color:var(--c-${c.color})">${esc(c.category || 'Curso')}</p><h1>${esc(c.name)}</h1>
          <p class="lead">${chip(STATUS[st][0], STATUS[st][1])}</p></div>
        <div class="head-actions">
          <button class="btn" data-action="edit-course" data-id="${c.id}">${icon('edit')}Editar</button>
          <button class="btn" data-action="open-notebook" data-id="${c.id}">${icon('notebook')}Caderno</button>
          <button class="btn btn-primary" data-action="study-course" data-id="${c.id}">${icon('play')}Estudar agora</button>
        </div>
      </header>
      <section class="stats">
        ${stat('Progresso', `${p.pct}%`, 'target', c.color, `<div class="stat-bar"><i style="width:${p.pct}%"></i></div>`)}
        ${stat('Aulas', `${p.done}<small>/${p.total}</small>`, 'list', 'blue')}
        ${stat('Tempo estudado', fmtMin(mins), 'clock', 'peach')}
        ${stat('Sessões', String(S.sessions.filter((s) => s.courseId === c.id).length), 'zap', 'teal')}
      </section>
      <div class="grid-2">
        <section class="card">
          <div class="card-head"><h2>${icon('list')}Aulas</h2><button class="btn btn-sm btn-ghost" data-action="bulk-lessons" data-id="${c.id}">${icon('plus')}Várias de uma vez</button></div>
          <form class="lesson-add" data-form="add-lesson" data-id="${c.id}">
            <input class="input" name="title" id="lesson-input" placeholder="Nova aula e Enter" autocomplete="off" maxlength="300">
            <button class="btn" type="submit" aria-label="Adicionar aula">${icon('plus')}</button>
          </form>
          ${c.lessons.length ? `<div>${c.lessons.map((l, i) => `${l.module && (i === 0 || c.lessons[i - 1].module !== l.module) ? `<div class="lesson-module">${esc(l.module)}</div>` : ''}<div class="lesson ${l.done ? 'done' : ''}">
              <span class="lesson-idx">${i + 1}</span>
              <button class="check-btn" style="--hc:var(--c-${c.color})" data-action="toggle-lesson" data-course="${c.id}" data-id="${l.id}" aria-pressed="${l.done}" aria-label="${l.done ? 'Desmarcar' : 'Concluir'} aula">${icon('check')}</button>
              <span class="lesson-title">${esc(l.title)}</span>
              ${l.done && l.doneAt ? `<span class="lesson-date">${esc(fmtKey(l.doneAt))}</span>` : ''}
              <button class="icon-btn lesson-notes-btn${lessonHasNotes(l) ? ' has-notes' : ''}" data-action="lesson-notes" data-course="${c.id}" data-id="${l.id}" aria-label="Anotações da aula" title="${lessonHasNotes(l) ? 'Ver anotações' : (lessonNotionId(l) ? 'Anotações (abrir no Notion)' : 'Escrever anotações')}">${icon('file')}</button>
              <button class="icon-btn" data-action="edit-lesson" data-course="${c.id}" data-id="${l.id}" aria-label="Renomear aula">${icon('edit')}</button>
              <button class="icon-btn danger" data-action="delete-lesson" data-course="${c.id}" data-id="${l.id}" aria-label="Apagar aula">${icon('trash')}</button>
            </div>`).join('')}</div>`
          : empty('list', 'Sem aulas ainda', 'Digite o nome da primeira aula acima, ou cole uma lista em "Várias de uma vez".')}
        </section>
        <section class="card">
          <div class="card-head"><h2>${icon('edit')}Anotações</h2><span class="saved-hint" id="notes-hint"></span></div>
          <textarea class="input notes" data-notes="${c.id}" placeholder="Resumos, links, dúvidas…">${esc(c.notes)}</textarea>
        </section>
      </div>`;
  }

  /* ---------------- timer de foco ---------------- */
  const T = loadTimer();
  function loadTimer() {
    const d = { status: 'idle', mode: 'focus', duration: 25 * 60000, focusDuration: 25 * 60000, startedAt: 0, acc: 0, courseId: null };
    try {
      const t = JSON.parse(localStorage.getItem(TIMER_KEY) || 'null');
      if (t && typeof t === 'object') {
        const out = { ...d, ...t };
        if (!['idle', 'running', 'paused'].includes(out.status)) out.status = 'idle';
        if (!['focus', 'break'].includes(out.mode)) out.mode = 'focus';
        out.duration = clamp(num(out.duration, d.duration), 60000, 6 * 3600000);
        out.focusDuration = clamp(num(out.focusDuration, d.focusDuration), 60000, 6 * 3600000);
        out.acc = Math.max(0, num(out.acc));
        out.startedAt = num(out.startedAt);
        return out;
      }
    } catch (e) {}
    return d;
  }
  const saveTimer = () => { try { localStorage.setItem(TIMER_KEY, JSON.stringify(T)); } catch (e) {} };
  const elapsed = () => T.acc + (T.status === 'running' ? Math.max(0, Date.now() - T.startedAt) : 0);
  const remaining = () => Math.max(0, T.duration - elapsed());

  function timerStart() {
    if (T.status === 'running') return;
    T.startedAt = Date.now(); T.status = 'running';
    if (T.mode === 'focus' && T.courseId && !courseById(T.courseId)) T.courseId = null;
    saveTimer(); unlockAudio(); render();
  }
  function timerPause() {
    if (T.status !== 'running') return;
    T.acc = elapsed(); T.status = 'paused'; saveTimer(); render();
  }
  function timerReset(mode = T.mode) {
    T.status = 'idle'; T.acc = 0; T.startedAt = 0; T.mode = mode;
    T.duration = mode === 'focus' ? T.focusDuration : (T.focusDuration >= 50 * 60000 ? 10 : 5) * 60000;
    saveTimer();
  }
  function timerStop() {
    if (T.status === 'idle') return;
    const mins = Math.floor(elapsed() / 60000);
    if (T.mode === 'focus' && mins >= 1) {
      commit(() => { addSession(mins, T.courseId); });
      toast(`Sessão de ${fmtMin(mins)} registrada`);
    } else if (T.mode === 'focus') toast('Sessão com menos de 1 minuto não foi registrada');
    timerReset('focus'); render();
  }
  function timerFinish() {
    if (T.mode === 'focus') {
      const mins = Math.round(T.duration / 60000);
      addSession(mins, T.courseId); save();
      beep();
      toast(`Sessão de ${fmtMin(mins)} concluída. Hora da pausa!`);
      notify('Sessão concluída', `${fmtMin(mins)} de foco. Faça uma pausa.`);
      timerReset('break');
    } else {
      beep();
      toast('Pausa encerrada. Bora voltar?');
      notify('Pausa encerrada', 'Hora de voltar a estudar.');
      timerReset('focus');
    }
    render();
  }
  let audioCtx = null;
  function unlockAudio() {
    try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {}
  }
  function beep() {
    try {
      unlockAudio(); if (!audioCtx) return;
      [0, 0.22, 0.44].forEach((t, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = [660, 880, 990][i];
        g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.18, audioCtx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.35);
        o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.4);
      });
    } catch (e) {}
  }
  function notify(title, body) {
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(title, { body }); } catch (e) {}
  }

  function vFoco() {
    const t = today(), tk = dkey(t);
    const ws = weekStart(t);
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const mins = days.map((d) => minutesOn(dkey(d)));
    const maxM = Math.max(60, ...mins);
    const week = mins.reduce((a, b) => a + b, 0), goal = S.settings.weeklyGoal;
    const recent = S.sessions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    if (ui.focusCourse && T.status === 'idle') { T.courseId = ui.focusCourse; T.mode = 'focus'; saveTimer(); }
    ui.focusCourse = null;
    const presets = [15, 25, 50, 90];
    const curMin = Math.round(T.focusDuration / 60000);
    const idle = T.status === 'idle';
    const R = 140, C = 2 * Math.PI * R;
    return `
      <header class="page-head">
        <div><p class="eyebrow">Concentração</p><h1>Foco</h1><p class="lead">Escolha o curso, aperte play e estude. Ao terminar, a sessão é registrada e o hábito "Estudo" é marcado sozinho.</p></div>
        <div class="head-actions"><button class="btn" data-action="manual-session">${icon('plus')}Registrar manualmente</button></div>
      </header>
      <div class="focus-grid">
        <section class="card timer-card">
          <div class="tabs mode-switch">
            <button class="tab ${T.mode === 'focus' ? 'active' : ''}" data-action="timer-mode" data-mode="focus" ${idle ? '' : 'disabled'}>Foco</button>
            <button class="tab ${T.mode === 'break' ? 'active' : ''}" data-action="timer-mode" data-mode="break" ${idle ? '' : 'disabled'}>Pausa</button>
          </div>
          <div class="timer-ring ${T.mode === 'break' ? 'break' : ''} ${T.status === 'running' ? 'running' : ''}" id="timer-ring">
            <svg viewBox="0 0 300 300">
              <defs><linearGradient id="tgrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--c-blue)"/><stop offset="1" stop-color="var(--c-teal)"/></linearGradient></defs>
              <circle class="bg" cx="150" cy="150" r="${R}"/>
              <circle class="fg" id="timer-arc" cx="150" cy="150" r="${R}" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - elapsed() / T.duration)).toFixed(2)}"/>
            </svg>
            <div class="timer-center">
              <div class="timer-time" id="timer-time">${fmtClock(remaining())}</div>
              <div class="timer-label">${T.mode === 'break' ? 'Pausa' : T.status === 'paused' ? 'Pausado' : T.status === 'running' ? 'Focando' : 'Pronto'}</div>
            </div>
          </div>
          ${T.mode === 'focus' ? `<div class="presets">${presets.map((m) => `<button class="preset ${curMin === m ? 'active' : ''}" data-action="timer-preset" data-min="${m}" ${idle ? '' : 'disabled'}>${m} min</button>`).join('')}
            <button class="preset ${presets.includes(curMin) ? '' : 'active'}" data-action="timer-custom" ${idle ? '' : 'disabled'}>${presets.includes(curMin) ? 'Outro' : `${curMin} min`}</button></div>
          <select class="select timer-course" data-change="timer-course" aria-label="Curso desta sessão">
            <option value="">Estudo livre (sem curso)</option>
            ${S.courses.filter((c) => courseStatus(c) !== 'feito' || c.id === T.courseId).map((c) => `<option value="${c.id}" ${T.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>` : `<p class="hint">Levante, beba água, alongue. Você mereceu.</p>`}
          <div class="timer-controls">
            ${T.status === 'running'
              ? `<button class="btn big-btn" data-action="timer-pause">${icon('pause')}Pausar</button>`
              : `<button class="btn btn-primary big-btn" data-action="timer-start">${icon('play')}${T.status === 'paused' ? 'Continuar' : 'Começar'}</button>`}
            ${!idle ? `<button class="btn round-btn" data-action="timer-stop" aria-label="${T.mode === 'focus' ? 'Encerrar e registrar' : 'Pular pausa'}" title="${T.mode === 'focus' ? 'Encerrar e registrar' : 'Pular pausa'}">${icon('stop')}</button>` : ''}
          </div>
        </section>
        <div class="stack">
          <section class="card">
            <div class="card-head"><h2>${icon('clock')}Esta semana</h2><span class="card-sub">${fmtMin(week)}${goal ? ` de ${fmtMin(goal)}` : ''}</span></div>
            ${goal ? bar((week / goal) * 100) : ''}
            <div class="bars">${days.map((d, i) => `<div class="bar ${dkey(d) === tk ? 'today' : ''}"><div class="bar-fill" style="height:${Math.max(3, (mins[i] / maxM) * 100)}%" data-v="${mins[i] ? fmtMin(mins[i]) : '0 min'}"></div><span class="bar-label">${WD_SHORT[d.getDay()]}</span></div>`).join('')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h2>${icon('list')}Sessões recentes</h2><span class="card-sub">hoje: ${fmtMin(minutesOn(tk))}</span></div>
            ${recent.length ? `<div class="list">${recent.map((s) => {
              const c = s.courseId && courseById(s.courseId);
              return `<div class="list-item"><span class="dot" style="--cc:var(--c-${c ? c.color : 'ghost'})"></span><div class="grow"><div class="list-title">${esc(c ? c.name : (s.note || 'Estudo livre'))}</div><div class="list-sub">${esc(fmtKey(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))}${c && s.note ? ` · ${esc(s.note)}` : ''}</div></div><span class="num-cell">${fmtMin(s.minutes)}</span><button class="icon-btn danger" data-action="delete-session" data-id="${s.id}" aria-label="Apagar sessão">${icon('trash')}</button></div>`;
            }).join('')}</div>` : empty('timer', 'Nenhuma sessão ainda', 'Sua primeira sessão de foco aparece aqui.')}
          </section>
        </div>
      </div>`;
  }

  function vLivros() {
    const f = ui.bookFilter;
    const counts = { todos: S.books.length, lendo: 0, quero: 0, lido: 0 };
    S.books.forEach((b) => counts[b.status]++);
    const filter = f === 'todos' ? S.books : S.books.filter((b) => b.status === f);
    const order = { lendo: 0, quero: 1, lido: 2 };
    const list = filter.slice().sort((a, b) => order[a.status] - order[b.status] || (b.end || '').localeCompare(a.end || '') || (b.start || '').localeCompare(a.start || '') || a.title.localeCompare(b.title, 'pt-BR'));
    const year = new Date().getFullYear(), ys = String(year);
    const pagesYear = S.books.filter((b) => (b.end || '').startsWith(ys) || b.status === 'lendo').reduce((a, b) => a + b.pagesRead, 0);
    const pagesAll = S.books.reduce((a, b) => a + (b.status === 'quero' ? 0 : b.pagesRead), 0);
    const reading = S.books.filter((b) => b.status === 'lendo').sort((a, b) => (b.start || '').localeCompare(a.start || ''));
    const showSpot = reading.length && (f === 'todos' || f === 'lendo');

    const card = (b) => {
      const pct = bookPct(b);
      return `<article class="book-card is-${b.status}" data-action="edit-book" data-id="${b.id}" tabindex="0" role="button" aria-label="${esc(b.title)}" style="--bc:var(--c-${bookColor(b)})">
        <div class="bc-cover">${bookCoverEl(b)}
          ${b.status === 'lendo' ? `<span class="bc-badge">${pct}%</span><div class="bc-bar"><i style="width:${pct}%"></i></div>` : ''}
          ${b.status === 'lido' ? `<span class="bc-badge ok">${icon('check')}</span>` : ''}
        </div>
        <div class="book-body">
          <h3>${esc(b.title)}</h3>
          <div class="book-author">${esc(b.author || 'Autor desconhecido')}</div>
          <div class="book-meta">${b.status === 'lido' ? `${stars(b.rating, b.id)}${b.end ? `<span>${esc(fmtKey(b.end, { month: 'short', year: 'numeric' }))}</span>` : ''}` : b.status === 'lendo' ? `<span>${b.pagesTotal ? `${b.pagesRead}/${b.pagesTotal} pág.` : `${b.pagesRead} pág.`}</span>` : chip(b.notes && /comprei/i.test(b.notes) ? 'Comprar' : 'Quero ler', 'lavender')}</div>
          ${b.status === 'lendo' ? `<button class="btn btn-sm" data-action="update-pages" data-id="${b.id}">Atualizar página</button>` : ''}
          ${b.status === 'quero' ? `<button class="btn btn-sm" data-action="start-book" data-id="${b.id}">${icon('play')}Começar</button>` : ''}
        </div>
      </article>`;
    };
    let shelf = '';
    if (f === 'lido' || f === 'todos') {
      // Lidos agrupados por ano de término
      const groups = new Map();
      const rest = [];
      for (const b of list) {
        if (b.status !== 'lido') { rest.push(b); continue; }
        const y = b.end ? b.end.slice(0, 4) : 'Sem data';
        if (!groups.has(y)) groups.set(y, []);
        groups.get(y).push(b);
      }
      const restHtml = rest.filter((b) => !(showSpot && b.status === 'lendo'));
      shelf = `${restHtml.length ? `<div class="shelf-group"><div class="shelf-title"><h3>${f === 'todos' ? 'Na fila' : ''}</h3></div><div class="book-grid">${restHtml.map(card).join('')}</div></div>` : ''}
        ${[...groups.entries()].map(([y, bs]) => `<div class="shelf-group"><div class="shelf-title"><h3>${y === 'Sem data' ? 'Lidos sem data' : `Lidos em ${y}`}</h3><span>${plural(bs.length, 'livro', 'livros')} · ${bs.reduce((a, b) => a + b.pagesRead, 0).toLocaleString('pt-BR')} páginas</span></div><div class="book-grid">${bs.map(card).join('')}</div></div>`).join('')}`;
    } else {
      const items = list.filter((b) => !(showSpot && b.status === 'lendo'));
      shelf = items.length ? `<div class="book-grid">${items.map(card).join('')}</div>` : '';
    }

    return `
      <header class="page-head">
        <div><p class="eyebrow">Leitura</p><h1>Estante</h1><p class="lead">Atualize a página em que parou. Quando chegar ao fim, o livro vai para "Lidos" e conta na sua meta.</p></div>
        <div class="head-actions"><button class="btn btn-primary" data-action="new-book">${icon('plus')}Novo livro</button></div>
      </header>
      ${S.books.length ? `
      <section class="stats">
        ${stat('Lendo', String(counts.lendo), 'book', 'blue')}
        ${stat(`Lidos em ${year}`, String(S.books.filter((b) => b.status === 'lido' && b.end.startsWith(ys)).length), 'trophy', 'green')}
        ${stat('Livros lidos (total)', String(counts.lido), 'star', 'yellow')}
        ${stat('Páginas lidas', pagesAll.toLocaleString('pt-BR'), 'file', 'peach', pagesYear ? `<div class="stat-label" style="margin-top:2px">${pagesYear.toLocaleString('pt-BR')} em ${year}</div>` : '')}
      </section>
      ${showSpot ? `<section class="spotlight">
        <div class="spot-row">${reading.map((b) => {
          const pct = bookPct(b), left = b.pagesTotal ? Math.max(0, b.pagesTotal - b.pagesRead) : 0;
          return `<article class="spot-card" style="--bc:var(--c-${bookColor(b)})">
            <div class="spot-glow" aria-hidden="true">${b.cover ? `<img src="${esc(b.cover)}" alt="" onerror="this.remove()">` : ''}</div>
            <div class="book3d">${bookCoverEl(b, 'lg')}</div>
            <div class="spot-body">
              <p class="eyebrow">Lendo agora${b.start ? ` · desde ${esc(fmtKey(b.start, { day: 'numeric', month: 'short', year: 'numeric' }))}` : ''}</p>
              <h2>${esc(b.title)}</h2>
              <div class="book-author">${esc(b.author || 'Autor desconhecido')}</div>
              <div class="spot-pct"><b>${pct}<small>%</small></b><span>${b.pagesTotal ? `pág. ${b.pagesRead} de ${b.pagesTotal}${left ? ` · faltam ${left}` : ''}` : `${b.pagesRead} páginas`}</span></div>
              ${bar(pct, `var(--c-${bookColor(b)})`)}
              <div class="spot-actions"><button class="btn btn-primary btn-sm" data-action="update-pages" data-id="${b.id}">${icon('edit')}Atualizar página</button><button class="btn btn-sm btn-glass" data-action="edit-book" data-id="${b.id}">Detalhes</button></div>
            </div>
          </article>`;
        }).join('')}</div>
      </section>` : ''}
      <div class="toolbar">
        <div class="tabs">${[['todos', 'Todos'], ['lendo', 'Lendo'], ['quero', 'Quero ler'], ['lido', 'Lidos']].map(([k, l]) => `<button class="tab ${f === k ? 'active' : ''}" data-action="book-filter" data-f="${k}">${l}<span class="count">${counts[k]}</span></button>`).join('')}</div>
      </div>
      ${shelf || (showSpot ? '' : empty('book', 'Nada nesta lista', f === 'lendo' ? 'Escolha um livro de "Quero ler" para começar.' : 'Nenhum livro aqui ainda.'))}`
      : empty('book', 'Sua estante está vazia', 'Cadastre os livros que está lendo ou quer ler.', `<button class="btn btn-primary" data-action="new-book">${icon('plus')}Novo livro</button>`, true)}`;
  }

  function vMetas() {
    const nowY = new Date().getFullYear();
    const years = [...new Set([nowY, nowY + 1, ...S.goals.map((g) => g.year)])].sort();
    if (!ui.goalYear || !years.includes(ui.goalYear)) {
      ui.goalYear = S.goals.some((g) => g.year === nowY) ? nowY : (S.goals.find((g) => g.year > nowY) || { year: nowY }).year;
    }
    const goals = S.goals.filter((g) => g.year === ui.goalYear);
    const PACE = { ok: ['No ritmo', 'green'], late: ['Abaixo do ritmo', 'peach'], done: ['Concluída', 'green'], missed: ['Não atingida', 'red'], future: ['Ainda não começou', 'ghost'] };
    return `
      <header class="page-head">
        <div><p class="eyebrow">Direção</p><h1>Metas</h1><p class="lead">Metas automáticas contam sozinhas a partir dos livros, sessões de estudo, aulas e hábitos.</p></div>
        <div class="head-actions"><button class="btn btn-primary" data-action="new-goal">${icon('plus')}Nova meta</button></div>
      </header>
      <div class="toolbar"><div class="tabs">${years.map((y) => `<button class="tab ${ui.goalYear === y ? 'active' : ''}" data-action="goal-year" data-y="${y}">${y}<span class="count">${S.goals.filter((g) => g.year === y).length}</span></button>`).join('')}</div></div>
      ${goals.length ? `<div class="cards">${goals.map((g) => {
        const p = goalProgress(g), pc = PACE[p.pace];
        const h = g.kind === 'habit' ? habitById(g.habitId) : null;
        const color = p.pace === 'late' ? 'var(--c-peach)' : p.pace === 'done' ? 'var(--c-green)' : 'var(--accent)';
        return `<article class="card goal-card">
          <div class="goal-head"><h3>${esc(g.title)}</h3><button class="icon-btn" data-action="edit-goal" data-id="${g.id}" aria-label="Editar meta">${icon('edit')}</button></div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px">
            <div class="goal-num">${fmtNum(p.cur)}<small> / ${fmtNum(p.target)}${g.kind === 'hours' ? ' h' : ''}</small></div>
            ${ring(p.pct, { size: 54, stroke: 5, color })}
          </div>
          ${bar(p.pct, color)}
          <div class="goal-foot"><span>${g.kind === 'manual' ? 'Manual' : `Automática · ${esc(GOAL_KINDS[g.kind])}${h ? ` (${esc(h.name)})` : ''}`}</span>${chip(pc[0], pc[1])}</div>
          ${g.kind === 'manual' ? `<div style="display:flex;gap:6px"><button class="btn btn-sm" data-action="goal-step" data-id="${g.id}" data-n="-1" aria-label="Diminuir">−1</button><button class="btn btn-sm" data-action="goal-step" data-id="${g.id}" data-n="1">+1</button></div>` : ''}
        </article>`;
      }).join('')}</div>`
      : empty('target', `Sem metas para ${ui.goalYear}`, 'Que tal começar com uma meta de leitura ou de horas de estudo?', `<button class="btn btn-primary" data-action="new-goal">${icon('plus')}Nova meta</button>`, true)}`;
  }

  function vTarefas() {
    const cols = [['todo', 'A fazer', 'lavender'], ['doing', 'Fazendo', 'blue'], ['done', 'Feito', 'green']];
    const prio = { alta: 0, media: 1, baixa: 2 };
    const sorted = (st) => S.tasks.filter((t) => t.status === st).sort((a, b) => st === 'done'
      ? (b.doneAt || '').localeCompare(a.doneAt || '') || b.createdAt - a.createdAt
      : (a.due || '9999').localeCompare(b.due || '9999') || prio[a.priority] - prio[b.priority] || a.createdAt - b.createdAt);
    return `
      <header class="page-head">
        <div><p class="eyebrow">Organização</p><h1>Tarefas</h1><p class="lead">Um lugar só para tudo que precisa ser feito. Arraste os cartões entre as colunas.</p></div>
        <div class="head-actions"><button class="btn btn-primary" data-action="new-task">${icon('plus')}Nova tarefa</button></div>
      </header>
      <div class="kanban">${cols.map(([st, label, color]) => {
        const items = sorted(st);
        const shown = st === 'done' ? items.slice(0, 30) : items;
        return `<section class="column" data-drop="${st}">
          <div class="column-head"><span class="dot" style="--cc:var(--c-${color})"></span><h3>${label}</h3><span class="count">${items.length}</span><span class="spacer"></span>
            ${st === 'done' && items.length ? `<button class="btn btn-sm btn-ghost" data-action="clear-done">Limpar</button>` : ''}</div>
          ${st === 'todo' ? `<form class="quick-add" data-form="quick-task"><input class="input" name="title" id="quick-task" placeholder="Adicionar tarefa e Enter" autocomplete="off" maxlength="300"></form>` : ''}
          ${shown.map((t) => taskCard(t)).join('')}
          ${!items.length && st !== 'todo' ? `<div class="empty" style="padding:20px 8px"><span>${st === 'doing' ? 'Arraste algo para cá quando começar.' : 'Tarefas concluídas aparecem aqui.'}</span></div>` : ''}
          ${st === 'done' && items.length > 30 ? `<p class="hint" style="text-align:center">+${items.length - 30} mais antigas</p>` : ''}
        </section>`;
      }).join('')}</div>`;
  }

  /* ---------------- agenda e Google Agenda ---------------- */
  const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'; } catch (e) { return 'America/Sao_Paulo'; } })();
  const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const planById = (id) => S.plan.find((p) => p.id === id);
  function blocksOn(d) {
    const k = dkey(d);
    return S.plan.filter((p) => p.days.includes(d.getDay()) && p.from <= k && (!p.until || p.until >= k)).sort((a, b) => a.start.localeCompare(b.start));
  }
  function firstOccurrence(p) {
    let d = fromKey(p.from); const t = today();
    if (d < t) d = t;
    for (let i = 0; i < 7; i++) { if (p.days.includes(d.getDay())) return d; d = addDays(d, 1); }
    return d;
  }
  const minutesOf = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  function rrule(p) {
    let r = `RRULE:FREQ=WEEKLY;BYDAY=${p.days.slice().sort().map((d) => BYDAY[d]).join(',')}`;
    if (p.until) r += `;UNTIL=${p.until.replace(/-/g, '')}T235959Z`;
    return r;
  }
  function planDetails(p) {
    const c = p.courseId && courseById(p.courseId);
    return `Bloco de estudo${c ? ` · ${c.name}` : ''}. Criado no app Foco.`;
  }
  function gcalLink(p) {
    const ymd = dkey(firstOccurrence(p)).replace(/-/g, '');
    const params = new URLSearchParams({
      action: 'TEMPLATE', text: p.title,
      dates: `${ymd}T${p.start.replace(':', '')}00/${ymd}T${p.end.replace(':', '')}00`,
      ctz: TZ, recur: rrule(p), details: planDetails(p),
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }
  function icsText(blocks) {
    const esc2 = (v) => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const fold = (line) => { const out = []; while (line.length > 73) { out.push(line.slice(0, 73)); line = ' ' + line.slice(73); } out.push(line); return out.join('\r\n'); };
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Foco//Estudos//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    blocks.forEach((p) => {
      const d = dkey(firstOccurrence(p)).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${p.id}@foco.local`, `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${TZ}:${d}T${p.start.replace(':', '')}00`, `DTEND;TZID=${TZ}:${d}T${p.end.replace(':', '')}00`,
        rrule(p), `SUMMARY:${esc2(p.title)}`, `DESCRIPTION:${esc2(planDetails(p))}`, 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  function download(text, name, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const daysLabel = (days) => days.length === 7 ? 'Todos os dias' : days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => WD_SHORT[x]).join(', ');
  function planRow(p) {
    const c = p.courseId && courseById(p.courseId);
    const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    const live = nowMin >= minutesOf(p.start) && nowMin < minutesOf(p.end);
    return `<div class="list-item plan-row ${live ? 'is-live' : ''}" style="--pc:var(--c-${p.color})">
      <span class="plan-time">${p.start}<small>${p.end}</small></span>
      <div class="grow"><div class="list-title">${esc(p.title)}</div><div class="list-sub">${live ? 'Agora' : `${fmtMin(minutesOf(p.end) - minutesOf(p.start))}`}${c && c.name !== p.title ? ` · ${esc(c.name)}` : ''}</div></div>
      ${c ? `<button class="btn btn-sm ${live ? 'btn-primary' : ''}" data-action="study-course" data-id="${c.id}">${icon('play')}Estudar</button>` : ''}
    </div>`;
  }

  function vAgenda() {
    const t = today(), tk = dkey(t);
    const ws = addDays(weekStart(t), (ui.agendaWeek || 0) * 7);
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const wLabel = `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[6], { day: 'numeric', month: 'short' })}`.replace(/\./g, '');
    const weekMin = days.reduce((a, d) => a + blocksOn(d).reduce((x, p) => x + minutesOf(p.end) - minutesOf(p.start), 0), 0);
    const cal = S.settings.calendarId;
    const embed = cal ? `https://calendar.google.com/calendar/embed?${new URLSearchParams({ src: cal, ctz: TZ, mode: 'WEEK', wkst: '2', hl: 'pt_BR', showTitle: '0', showPrint: '0', showCalendars: '0', showTz: '0' }).toString()}` : '';
    return `
      <header class="page-head">
        <div><p class="eyebrow">Planejamento</p><h1>Agenda</h1><p class="lead">Monte sua semana de estudos e mande para o Google Agenda com um clique.</p></div>
        <div class="head-actions">
          ${S.plan.length ? `<button class="btn" data-action="send-all">${icon('upload')}Enviar ao Google Agenda</button>` : ''}
          <button class="btn btn-primary" data-action="new-plan">${icon('plus')}Novo bloco</button>
        </div>
      </header>
      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><h2>${icon('calendar')}Semana de estudos</h2>
          <div class="week-nav"><span class="card-sub">${fmtMin(weekMin)} planejados</span>
            <button class="icon-btn" data-action="agenda-week" data-dir="-1" aria-label="Semana anterior">${icon('left')}</button>
            <span class="week-label">${esc(wLabel)}</span>
            <button class="icon-btn" data-action="agenda-week" data-dir="1" aria-label="Próxima semana">${icon('right')}</button>
            ${ui.agendaWeek ? `<button class="btn btn-sm" data-action="agenda-week" data-dir="0">Hoje</button>` : ''}</div></div>
        <div class="week-plan">${days.map((d) => {
          const bl = blocksOn(d);
          return `<div class="wp-col ${dkey(d) === tk ? 'is-today' : ''}">
            <div class="wp-head"><span>${WD_SHORT[d.getDay()]}</span><b>${d.getDate()}</b></div>
            ${bl.map((p) => `<button class="plan-block" style="--pc:var(--c-${p.color})" data-action="edit-plan" data-id="${p.id}"><span class="pb-time">${p.start}–${p.end}</span><span class="pb-title">${esc(p.title)}</span></button>`).join('')}
            ${bl.length ? '' : `<button class="wp-empty" data-action="new-plan" data-day="${d.getDay()}" aria-label="Adicionar bloco na ${WD_SHORT[d.getDay()]}">${icon('plus')}</button>`}
          </div>`;
        }).join('')}</div>
      </section>
      <section class="card">
        <div class="card-head"><h2>${icon('calendar')}Google Agenda</h2>${cal ? `<div style="display:flex;gap:6px"><a class="btn btn-sm btn-ghost" href="https://calendar.google.com/calendar/r/week" target="_blank" rel="noopener">Abrir no Google ${icon('arrowRight')}</a><button class="btn btn-sm btn-ghost" data-action="set-calendar">Trocar</button></div>` : ''}</div>
        ${cal ? `<div class="gcal-wrap"><iframe class="gcal-frame" src="${esc(embed)}" title="Google Agenda" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
          <p class="hint" style="margin-top:10px">Se aparecer "sem permissão", entre na sua conta Google neste navegador e recarregue a página.</p>`
        : `<form class="gcal-setup" data-form="calendar"><p class="lead" style="margin:0">Para ver sua agenda aqui (MBA, provas, idiomas), informe o e-mail da sua conta Google. Ele fica salvo só neste computador.</p>
            <div class="lesson-add" style="margin:0"><input class="input" type="email" name="title" placeholder="seuemail@gmail.com" autocomplete="email" required><button class="btn btn-primary" type="submit">Conectar</button></div></form>`}
      </section>`;
  }

  function planForm(p, presetDay) {
    const isNew = !p;
    p = p || { title: '', courseId: '', days: presetDay !== undefined ? [presetDay] : [1, 3], start: '19:30', end: '20:30', color: 'blue', from: todayKey(), until: '' };
    openModal({
      title: isNew ? 'Novo bloco de estudo' : 'Editar bloco',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Curso</span><select class="select" name="courseId" id="plan-course"><option value="">Nenhum (bloco livre)</option>${S.courses.map((c) => `<option value="${c.id}" data-color="${c.color}" ${p.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field full"><span>Título na agenda</span><input class="input" name="title" id="plan-title" required maxlength="100" value="${esc(p.title)}" placeholder="Ex.: Inglês, Revisar MBA"></label>
          <div class="field full"><span>Dias</span><div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="days" value="${d}" ${p.days.includes(d) ? 'checked' : ''}><span>${WD_SHORT[d]}</span></label>`).join('')}</div></div>
          <label class="field"><span>Início</span><input class="input" type="time" name="start" value="${p.start}" required></label>
          <label class="field"><span>Fim</span><input class="input" type="time" name="end" value="${p.end}" required></label>
          <label class="field"><span>A partir de</span><input class="input" type="date" name="from" value="${p.from}" required></label>
          <label class="field"><span>Até (opcional)</span><input class="input" type="date" name="until" value="${p.until}"></label>
          <div class="field full"><span>Cor</span>${colorPicker(p.color)}</div>
        </div>`,
      extra: isNew ? '' : `<a class="btn btn-ghost" href="${esc(gcalLink(p))}" target="_blank" rel="noopener">${icon('calendar')}Pôr no Google</a><button type="button" class="btn btn-danger" data-action="delete-plan" data-id="${p.id}">${icon('trash')}Apagar</button>`,
      onOpen: (form) => {
        const sel = $('#plan-course', form), title = $('#plan-title', form);
        sel.addEventListener('change', () => {
          const o = sel.selectedOptions[0];
          if (o && o.value) {
            if (!title.value.trim() || S.courses.some((c) => c.name === title.value.trim())) title.value = o.textContent;
            const r = form.querySelector(`input[name=color][value="${o.dataset.color}"]`); if (r) r.checked = true;
          }
        });
      },
      onSubmit: (fd) => {
        const data = {
          title: String(fd.get('title')).trim().slice(0, 100), courseId: fd.get('courseId') || null,
          days: fd.getAll('days').map(Number), start: String(fd.get('start')), end: String(fd.get('end')),
          from: isKey(fd.get('from')) ? fd.get('from') : todayKey(), until: isKey(fd.get('until')) ? fd.get('until') : '', color: colorOk(fd.get('color')),
        };
        if (!data.title) return false;
        if (!data.days.length) { toast('Escolha pelo menos um dia', { error: true }); return false; }
        if (!/^\d{2}:\d{2}$/.test(data.start) || !/^\d{2}:\d{2}$/.test(data.end) || data.end <= data.start) { toast('O fim precisa ser depois do início', { error: true }); return false; }
        if (data.until && data.until < data.from) { toast('A data final é antes da inicial', { error: true }); return false; }
        commit(() => { if (isNew) S.plan.push({ id: uid(), ...data }); else Object.assign(planById(p.id), data); });
        toast(isNew ? 'Bloco criado. Use "Enviar ao Google Agenda" para levar para lá.' : 'Bloco atualizado');
      },
    });
  }

  function sendAllModal() {
    openModal({
      title: 'Enviar ao Google Agenda',
      wide: true,
      body: `
        <p class="lead" style="margin:0">Cada bloco vira um evento semanal no seu Google Agenda. Clique em "Adicionar" em cada um e salve na tela do Google.</p>
        <div class="list">${S.plan.map((p) => `<div class="list-item"><span class="dot" style="--cc:var(--c-${p.color})"></span><div class="grow"><div class="list-title">${esc(p.title)}</div><div class="list-sub">${esc(daysLabel(p.days))} · ${p.start}–${p.end}</div></div><a class="btn btn-sm" href="${esc(gcalLink(p))}" target="_blank" rel="noopener">${icon('plus')}Adicionar</a></div>`).join('')}</div>
        <div class="settings-section">
          <h4>Ou tudo de uma vez</h4>
          <p class="hint">Baixe o arquivo .ics e importe em Google Agenda › Configurações › Importar e exportar.</p>
          <div class="settings-actions"><button type="button" class="btn btn-sm" data-action="download-ics">${icon('download')}Baixar .ics</button><a class="btn btn-sm btn-ghost" href="https://calendar.google.com/calendar/r/settings/export" target="_blank" rel="noopener">Abrir tela de importação ${icon('arrowRight')}</a></div>
        </div>`,
    });
  }

  /* =========================================================
     Caderno: escrita à mão com caneta ou dedo, folhas que viram
     ========================================================= */
  const PAGE_W = 1000, PAGE_H = 1414, EDGE = 80;
  const PAPERS = { lines: 'Pautado', grid: 'Quadriculado', dots: 'Pontilhado', blank: 'Liso' };
  // Capas: cada estilo é desenhado só com CSS (sem imagens), na cor do caderno
  const NB_AUTO = [
    [/jap|nihon|日本/, 'ondas', 'あ'], [/ingl|english/, 'correio', 'Aa'], [/espanh|spanish|espanol/, 'geo', 'Ñ'],
    [/mba|data|estat|preditiv/, 'noite', 'Σ'], [/python|codigo|program/, 'noite', '{ }'], [/livro|leitura|diario/, 'kraft', '✎'],
  ];
  function nbAuto(n) { const k = norm(n.name); return NB_AUTO.find(([re]) => re.test(k)); }
  function nbStyle(n) {
    if (n.cover && n.cover !== 'auto' && NB_STYLES[n.cover]) return n.cover;
    const a = nbAuto(n); if (a) return a[1];
    const keys = Object.keys(NB_STYLES).filter((k) => k !== 'auto');
    let h = 0; for (const ch of String(n.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return keys[h % keys.length];
  }
  function linkHost(u) { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '')).slice(0, 60); } catch (_) { return u; } }
  function nbGlyph(n) { if (n.glyph) return n.glyph; const a = nbAuto(n); return a ? a[2] : ([...String(n.name).trim()][0] || '✎').toUpperCase(); }
  function nbCoverArt(n, style) {
    const g = esc(nbGlyph(n));
    const extra = {
      ondas: '<span class="nb-sun"></span>',
      correio: `<span class="nb-stamp"><span>${g}</span></span><span class="nb-postmark"></span>`,
      noite: '<span class="nb-moon"></span>',
      kraft: '<span class="nb-stitch"></span>',
      geo: '<span class="nb-shape s1"></span><span class="nb-shape s2"></span><span class="nb-shape s3"></span>',
      marmore: '<span class="nb-tapebind"></span>',
    }[style] || '';
    return `<span class="nb-art" aria-hidden="true"></span>${extra}${style === 'correio' ? '' : `<span class="nb-glyph" aria-hidden="true">${g}</span>`}<span class="nb-spine" aria-hidden="true"></span><span class="nb-elastic" aria-hidden="true"></span>`;
  }
  const PEN_SIZES = [1.8, 3.2, 6];
  const HL_SIZES = [16, 26, 38];
  const ERASER_SIZES = [10, 20, 36];
  const PEN_COLORS = ['ink', 'blue', 'red', 'green', 'mauve'];
  const HL_COLORS = ['yellow', 'green', 'pink', 'sky'];

  // Armazenamento das folhas (IndexedDB, com localStorage de reserva)
  const inkDB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('foco-caderno', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('pages');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    }));
    const lsKey = (id) => `foco.ink.${id}`;
    async function tx(mode, fn) {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('pages', mode);
        const req = fn(t.objectStore('pages'));
        t.oncomplete = () => res(req ? req.result : undefined);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      });
    }
    return {
      async get(id) {
        try { const v = await tx('readonly', (s) => s.get(id)); if (v) return v; } catch (e) {}
        try { return JSON.parse(localStorage.getItem(lsKey(id)) || 'null'); } catch (_) { return null; }
      },
      async set(id, v) {
        try { await tx('readwrite', (s) => s.put(v, id)); }
        catch (e) { try { localStorage.setItem(lsKey(id), JSON.stringify(v)); } catch (_) { toast('Sem espaço para salvar a folha', { error: true }); } }
      },
      async del(id) { try { await tx('readwrite', (s) => s.delete(id)); } catch (e) {} try { localStorage.removeItem(lsKey(id)); } catch (_) {} },
      async keys() {
        let k = [];
        try { k = await tx('readonly', (s) => s.getAllKeys()); } catch (e) {}
        try { Object.keys(localStorage).filter((x) => x.startsWith('foco.ink.')).forEach((x) => k.push(x.slice(9))); } catch (_) {}
        return [...new Set(k.map(String))];
      },
    };
  })();

  const pageCache = new Map(); // pageId -> { strokes: [] }
  async function loadPageData(id) {
    if (pageCache.has(id)) return pageCache.get(id);
    const d = await inkDB.get(id);
    const data = { strokes: Array.isArray(d && d.strokes) ? d.strokes.filter((s) => s && Array.isArray(s.p)) : [] };
    if (!pageCache.has(id)) pageCache.set(id, data);
    return pageCache.get(id);
  }
  const notebookById = (id) => S.notebooks.find((n) => n.id === id);

  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function inkColor(k) { return k === 'ink' ? cssVar('--ink') : cssVar(`--c-${COLORS.includes(k) ? k : 'blue'}`); }
  const pf = (pr) => 0.35 + pr * 1.15;

  function paintPaper(ctx, sc, paper) {
    ctx.fillStyle = cssVar('--paper');
    ctx.fillRect(0, 0, PAGE_W * sc, PAGE_H * sc);
    const line = cssVar('--paper-line');
    ctx.strokeStyle = line; ctx.fillStyle = line; ctx.lineWidth = Math.max(1, 1.2 * sc);
    if (paper === 'lines') {
      ctx.beginPath();
      for (let y = 150; y < PAGE_H - 40; y += 46) { ctx.moveTo(0, y * sc); ctx.lineTo(PAGE_W * sc, y * sc); }
      ctx.stroke();
      ctx.strokeStyle = cssVar('--paper-margin'); ctx.lineWidth = Math.max(1, 1.6 * sc);
      ctx.beginPath(); ctx.moveTo(110 * sc, 0); ctx.lineTo(110 * sc, PAGE_H * sc); ctx.stroke();
    } else if (paper === 'grid') {
      ctx.beginPath();
      for (let x = 50; x < PAGE_W; x += 50) { ctx.moveTo(x * sc, 0); ctx.lineTo(x * sc, PAGE_H * sc); }
      for (let y = 57; y < PAGE_H; y += 50) { ctx.moveTo(0, y * sc); ctx.lineTo(PAGE_W * sc, y * sc); }
      ctx.stroke();
    } else if (paper === 'dots') {
      const r = Math.max(1, 1.8 * sc);
      for (let x = 50; x < PAGE_W; x += 50) for (let y = 57; y < PAGE_H; y += 50) { ctx.beginPath(); ctx.arc(x * sc, y * sc, r, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  function paintStroke(ctx, s, sc, color) {
    const p = s.p; if (!p || p.length < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (s.h) {
      ctx.save(); ctx.globalAlpha = 0.32; ctx.lineWidth = s.w * sc;
      ctx.beginPath(); ctx.moveTo(p[0] * sc, p[1] * sc);
      if (p.length === 3) ctx.lineTo(p[0] * sc + 0.1, p[1] * sc);
      for (let i = 3; i < p.length; i += 3) ctx.lineTo(p[i] * sc, p[i + 1] * sc);
      ctx.stroke(); ctx.restore();
      return;
    }
    if (p.length === 3) { ctx.beginPath(); ctx.arc(p[0] * sc, p[1] * sc, (s.w * sc * pf(p[2])) / 2, 0, Math.PI * 2); ctx.fill(); return; }
    // segmentos suavizados (curva pelos pontos médios), com espessura pela pressão
    let px = p[0], py = p[1];
    for (let i = 3; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1];
      const nx = i + 3 < p.length ? p[i + 3] : x, ny = i + 3 < p.length ? p[i + 4] : y;
      const mx = (x + nx) / 2, my = (y + ny) / 2;
      ctx.lineWidth = s.w * sc * pf((p[i - 1] + p[i + 2]) / 2);
      ctx.beginPath(); ctx.moveTo(px * sc, py * sc); ctx.quadraticCurveTo(x * sc, y * sc, mx * sc, my * sc); ctx.stroke();
      px = mx; py = my;
    }
  }
  function paintPage(canvas, data, paper, sc) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paintPaper(ctx, sc, paper);
    const colors = {};
    for (const s of (data ? data.strokes : [])) paintStroke(ctx, s, sc, colors[s.k] || (colors[s.k] = inkColor(s.k)));
  }

  // Estado do editor
  // As páginas do caderno (n.pages) são LADOS de folha, em ordem: 0 = frente da folha 1, 1 = verso da folha 1, 2 = frente da folha 2...
  // No modo livro aberto, o verso fica à esquerda e a frente da folha seguinte à direita, como num caderno de verdade.
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const NB = {
    id: null, idx: 0, tool: 'pen', color: 'ink', hlColor: 'yellow', size: 1,
    undo: [], redo: [], penOnly: lsGet('foco.penOnly', '0') === '1', view: lsGet('foco.nbView', 'auto'),
    spread: false, zoom: 1, W: 0, H: 0, sc: 1, availW: 0, availH: 0,
    g: null, flip: null, saveT: null, dirty: new Set(), touches: new Map(), pinch: null, tap: null, scroll: null, zoomT: null,
  };
  const curNotebook = () => notebookById(NB.id);
  const curPageId = () => { const n = curNotebook(); return n ? n.pages[NB.idx] : null; };
  const RATIO = PAGE_H / PAGE_W;

  // Lados visíveis agora (-1 = contracapa)
  function nbSides() {
    if (!NB.spread) return [NB.idx];
    const s = Math.floor((NB.idx + 1) / 2);
    return [2 * s - 1, 2 * s];
  }
  const sideName = (i) => `Folha ${Math.floor(i / 2) + 1} · ${i % 2 ? 'verso' : 'frente'}`;
  function nbIndicator() {
    const n = curNotebook(); if (!n) return '';
    const sheets = Math.max(1, Math.ceil(n.pages.length / 2));
    if (NB.spread) {
      const vis = nbSides().filter((i) => i >= 0);
      return `Páginas ${vis.map((i) => i + 1).join('–')} · ${vis.map((i) => (i % 2 ? 'verso' : 'frente')).join(' + ')} · ${plural(sheets, 'folha', 'folhas')}`;
    }
    return `${sideName(NB.idx)} · pág. ${NB.idx + 1} de ${n.pages.length}`;
  }
  function ensureSide(i) {
    const n = curNotebook(); if (!n || i < 0) return null;
    let grew = false;
    while (n.pages.length <= i) { const id = uid(); n.pages.push(id); pageCache.set(id, { strokes: [] }); grew = true; }
    if (grew) save();
    return n.pages[i];
  }
  const sideHasInk = (i) => { const n = curNotebook(); const pid = n && n.pages[i]; const d = pid && pageCache.get(pid); return !!(d && d.strokes.length); };

  function nbToolbar() {
    const colors = NB.tool === 'hl' ? HL_COLORS : PEN_COLORS;
    const activeColor = NB.tool === 'hl' ? NB.hlColor : NB.color;
    return `
      <div class="nb-group">
        ${[['pen', 'edit', 'Caneta'], ['hl', 'highlighter', 'Marca-texto'], ['eraser', 'eraser', 'Borracha']].map(([t, ic, l]) => `<button class="tool ${NB.tool === t ? 'active' : ''}" data-action="nb-tool" data-tool="${t}" aria-label="${l}" title="${l}" aria-pressed="${NB.tool === t}">${icon(ic)}</button>`).join('')}
      </div>
      <div class="nb-group" ${NB.tool === 'eraser' ? 'hidden' : ''}>
        ${colors.map((c) => `<button class="ink-dot ${activeColor === c ? 'active' : ''}" data-action="nb-color" data-c="${c}" style="--ic:${c === 'ink' ? 'var(--ink)' : `var(--c-${c})`}" aria-label="Cor ${c === 'ink' ? 'tinta' : COLOR_NAMES[c] || c}"></button>`).join('')}
      </div>
      <div class="nb-group">
        ${[0, 1, 2].map((s) => `<button class="size-dot ${NB.size === s ? 'active' : ''}" data-action="nb-size" data-s="${s}" aria-label="Espessura ${s + 1}"><i style="width:${[5, 9, 14][s]}px;height:${[5, 9, 14][s]}px"></i></button>`).join('')}
      </div>
      <div class="nb-group">
        <button class="tool" data-action="nb-undo" aria-label="Desfazer" title="Desfazer" id="nb-undo" ${NB.undo.length ? '' : 'disabled'}>${icon('undo')}</button>
        <button class="tool" data-action="nb-redo" aria-label="Refazer" title="Refazer" id="nb-redo" ${NB.redo.length ? '' : 'disabled'}>${icon('redo')}</button>
      </div>
      <div class="nb-group nb-zoom">
        <button class="tool" data-action="nb-zoom" data-z="-1" aria-label="Diminuir zoom" title="Diminuir zoom">${icon('minus')}</button>
        <button class="tool zoom-v mono" data-action="nb-zoom" data-z="0" id="nb-zoom-v" title="Ajustar à tela">${Math.round(NB.zoom * 100)}%</button>
        <button class="tool" data-action="nb-zoom" data-z="1" aria-label="Aumentar zoom" title="Aumentar zoom">${icon('plus')}</button>
      </div>
      <div class="nb-group">
        <button class="tool ${NB.spread ? 'active' : ''}" data-action="nb-view" aria-pressed="${NB.spread}" title="${NB.spread ? 'Ver uma página por vez' : 'Abrir como livro (duas páginas)'}">${icon(NB.spread ? 'bookOpen' : 'page')}<span>${NB.spread ? 'Livro' : 'Página'}</span></button>
        <button class="tool wide ${NB.penOnly ? 'active' : ''}" data-action="nb-penonly" aria-pressed="${NB.penOnly}" title="Ligado: a caneta escreve; o dedo vira a folha, dá zoom (pinça) e move a folha">${icon('edit')}<span>Só caneta</span></button>
      </div>`;
  }
  function nbRefreshBar() { const b = $('#nb-toolbar'); if (b) b.innerHTML = nbToolbar(); }

  function vCaderno(id) {
    if (id) return vCadernoEditor(id);
    const list = S.notebooks.slice().sort((a, b) => b.updatedAt - a.updatedAt);
    return `
      <header class="page-head">
        <div><p class="eyebrow">Escrita à mão</p><h1>Cadernos</h1><p class="lead">Escreva com a caneta do tablet. Deitado, o caderno abre como um livro e você escreve na frente e no verso de cada folha. Pinça com dois dedos para dar zoom.</p></div>
        <div class="head-actions"><button class="btn btn-primary" data-action="new-notebook">${icon('plus')}Novo caderno</button></div>
      </header>
      ${list.length ? `<div class="shelf">${list.map((n) => {
        const c = n.courseId && courseById(n.courseId);
        const st = nbStyle(n);
        return `<div class="nb-item" style="--nc:var(--c-${n.color})"><a class="nb-cover nbs-${st}" href="#/caderno/${encodeURIComponent(n.id)}" style="--nc:var(--c-${n.color})" aria-label="Caderno de ${esc(n.name)}">
          ${nbCoverArt(n, st)}
          <span class="nb-label"><i class="nb-tape" aria-hidden="true"></i><b>${esc(n.name)}</b><small>${esc(c && norm(c.name) !== norm(n.name) ? c.name : PAPERS[n.paper])}</small></span>
          <span class="nb-meta">${plural(Math.max(1, Math.ceil(n.pages.length / 2)), 'folha', 'folhas')}</span>
        </a>${n.link ? `<a class="nb-link" href="${esc(n.link)}" target="_blank" rel="noopener noreferrer" title="${esc(n.link)}">${icon('arrowRight')}<span><b>Aula online</b><small>${esc(linkHost(n.link))}</small></span></a>` : ''}</div>`;
      }).join('')}
      <button class="nb-cover nb-new" data-action="new-notebook">${icon('plus')}<span>Novo caderno</span></button></div>`
      : empty('notebook', 'Nenhum caderno', 'Crie um caderno para cada matéria.', `<button class="btn btn-primary" data-action="new-notebook">${icon('plus')}Novo caderno</button>`, true)}`;
  }

  function vCadernoEditor(id) {
    const n = notebookById(id);
    if (!n) return `<a class="back-link" href="#/caderno">${icon('left')}Cadernos</a>${empty('notebook', 'Caderno não encontrado', 'Ele pode ter sido apagado.', '', true)}`;
    if (NB.id !== id) { NB.id = id; NB.idx = clamp(n.last, 0, n.pages.length - 1); NB.undo = []; NB.redo = []; NB.zoom = 1; NB.scroll = null; }
    NB.idx = clamp(NB.idx, 0, Math.max(0, n.pages.length - 1));
    return `
      <div class="nb-editor" style="--nc:var(--c-${n.color})">
        <div class="nb-top">
          <a class="icon-btn" href="#/caderno" aria-label="Voltar aos cadernos">${icon('left')}</a>
          <div class="nb-name"><b>${esc(n.name)}</b><small id="nb-indicator" class="mono">${esc(nbIndicator())}</small></div>
          <span class="spacer"></span>
          ${n.link ? `<a class="btn btn-sm nb-link-btn" href="${esc(n.link)}" target="_blank" rel="noopener noreferrer" title="${esc(n.link)}">${icon('arrowRight')}<span>Abrir aula</span></a>` : ''}
          <button class="icon-btn" data-action="nb-export" aria-label="Salvar como imagem" title="Salvar como imagem">${icon('image')}</button>
          <button class="icon-btn" data-action="nb-focus" aria-label="Tela cheia" title="Tela cheia">${icon('maximize')}</button>
          <button class="icon-btn" data-action="edit-notebook" data-id="${n.id}" aria-label="Ajustes do caderno" title="Ajustes do caderno">${icon('sliders')}</button>
        </div>
        <div class="nb-toolbar" id="nb-toolbar" role="toolbar" aria-label="Ferramentas">${nbToolbar()}</div>
        <div class="nb-stage" id="nb-stage">
          <button class="nb-arrow left" data-action="nb-prev" aria-label="Voltar a folha">${icon('left')}</button>
          <div class="nb-scroller" id="nb-scroller"><div class="nb-book" id="nb-page"></div></div>
          <button class="nb-arrow right" data-action="nb-next" aria-label="Virar a folha">${icon('right')}</button>
        </div>
        <div class="nb-bottom">
          <button class="btn btn-sm btn-ghost" data-action="nb-delete-page">${icon('trash')}Apagar folha</button>
          <span class="hint">Arraste o canto da folha para virar · pinça para zoom · toque duplo com o dedo aproxima</span>
          <span class="nb-pager"><button class="btn btn-sm" data-action="nb-prev" aria-label="Voltar a folha">${icon('left')}</button><button class="btn btn-sm" data-action="nb-next" aria-label="Virar a folha">Virar${icon('right')}</button></span>
          <button class="btn btn-sm btn-ghost" data-action="nb-insert-page">${icon('plus')}Folha em branco aqui</button>
        </div>
      </div>`;
  }

  // Monta o editor depois de cada render
  function mountNotebook() {
    const n = curNotebook(); const book = $('#nb-page'); if (!n || !book) return;
    layoutNotebook();
    buildSheets();
    const sc = $('#nb-scroller');
    book.addEventListener('pointerdown', onNbDown);
    book.addEventListener('pointermove', onNbMove);
    book.addEventListener('pointerup', onNbUp);
    book.addEventListener('pointercancel', onNbCancel);
    book.addEventListener('lostpointercapture', onNbUp);
    book.addEventListener('contextmenu', (e) => e.preventDefault());
    book.addEventListener('selectstart', (e) => e.preventDefault());
    sc.addEventListener('wheel', onNbWheel, { passive: false });
    sc.addEventListener('scroll', () => { NB.scroll = [sc.scrollLeft, sc.scrollTop]; }, { passive: true });
    if (NB.scroll && NB.zoom > 1) { sc.scrollLeft = NB.scroll[0]; sc.scrollTop = NB.scroll[1]; }
    nbRefreshBar();
  }
  function layoutNotebook() {
    const stage = $('#nb-stage'), book = $('#nb-page'); if (!stage || !book) return;
    const focus = document.body.classList.contains('nb-focus');
    const r = stage.getBoundingClientRect();
    const stageTop = Math.min(r.top + window.scrollY, focus ? 160 : 330);
    const small = window.innerWidth <= 760;
    NB.availH = Math.max(300, window.innerHeight - stageTop - (focus ? 10 : small ? 18 : 64));
    NB.availW = Math.max(240, stage.clientWidth - (small ? 0 : 112));
    const singleW = Math.min(NB.availW, NB.availH / RATIO, 1000);
    const spreadW = Math.min(NB.availW / 2, NB.availH / RATIO, 900);
    const auto = NB.availW >= 600 && spreadW >= Math.max(280, singleW * 0.7);
    NB.spread = NB.availW >= 480 && (NB.view === 'spread' ? true : NB.view === 'single' ? false : auto);
    NB.W = Math.floor(Math.max(220, NB.spread ? spreadW : singleW));
    NB.H = Math.round(NB.W * RATIO);
    setBookSize();
  }
  function setBookSize() {
    const book = $('#nb-page'), sc = $('#nb-scroller'); if (!book || !sc) return;
    const bw = (NB.spread ? 2 : 1) * NB.W;
    book.style.width = `${Math.round(bw * NB.zoom)}px`;
    book.style.height = `${Math.round(NB.H * NB.zoom)}px`;
    sc.style.width = `${Math.round(Math.min(NB.zoom > 1 ? NB.availW : bw, bw * NB.zoom))}px`;
    sc.style.height = `${Math.round(Math.min(NB.zoom > 1 ? NB.availH : NB.H, NB.H * NB.zoom))}px`;
    sc.classList.toggle('zoomed', NB.zoom > 1.001);
    book.classList.toggle('spread', NB.spread);
    const zv = $('#nb-zoom-v'); if (zv) zv.textContent = `${Math.round(NB.zoom * 100)}%`;
  }
  function insideCover(n) {
    const c = n.courseId && courseById(n.courseId);
    return `<div class="nb-inside"><div class="nb-inside-card"><small>Este caderno pertence a</small><b>${esc(S.settings.name || 'mim')}</b><span>${esc(n.name)}${c && norm(c.name) !== norm(n.name) ? ` · ${esc(c.name)}` : ''}</span><em class="mono">${esc(PAPERS[n.paper] || '')} · desde ${esc(fmt(new Date(n.createdAt || Date.now()), { month: 'short', year: 'numeric' }).replace('.', ''))}</em></div></div>`;
  }
  // canvas com no máximo ~6 milhões de pixels (iPad tem limite de memória)
  function canvasScale() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cap = NB.spread ? 2048 : 2600;
    const cw = Math.min(Math.round(NB.W * NB.zoom * dpr), cap);
    return cw / PAGE_W;
  }
  function buildSheets() {
    const book = $('#nb-page'); const n = curNotebook(); if (!book || !n) return;
    const sides = nbSides();
    book.innerHTML = sides.map((i, k) => {
      const pos = NB.spread ? (k ? 'right' : 'left') : 'solo';
      return `<div class="nb-sheet ${pos}${i < 0 ? ' is-cover' : ''}" data-side="${i}">
        ${pos === 'left' ? insideCover(n) : ''}
        <canvas class="nb-main"></canvas><canvas class="nb-live"></canvas>
        <span class="nb-pno mono">${i >= 0 ? `${i + 1}${NB.spread ? '' : ` · ${i % 2 ? 'verso' : 'frente'}`}` : ''}</span>
        ${pos !== 'left' ? '<span class="nb-corner" data-corner="next" aria-hidden="true"></span>' : i >= 0 ? '<span class="nb-corner left" data-corner="prev" aria-hidden="true"></span>' : ''}
      </div>`;
    }).join('') + (NB.spread ? '<i class="nb-gutter" aria-hidden="true"></i>' : '');
    sizeCanvases();
    paintVisible();
    preloadAround();
    const ind = $('#nb-indicator'); if (ind) ind.textContent = nbIndicator();
  }
  function sizeCanvases() {
    NB.sc = canvasScale();
    const w = Math.round(PAGE_W * NB.sc), h = Math.round(PAGE_H * NB.sc);
    $$('#nb-page canvas').forEach((c) => { if (c.width !== w) c.width = w; if (c.height !== h) c.height = h; });
  }
  const sheetOf = (side) => $(`#nb-page .nb-sheet[data-side="${side}"]`);
  function paintSide(side) {
    const n = curNotebook(), el = sheetOf(side); if (!n || !el || side < 0) return;
    const pid = n.pages[side], cv = el.querySelector('.nb-main');
    if (!pid) { paintPage(cv, null, n.paper, NB.sc); return; }
    if (pageCache.has(pid)) paintPage(cv, pageCache.get(pid), n.paper, NB.sc);
    else { paintPage(cv, null, n.paper, NB.sc); loadPageData(pid).then((d) => { const e2 = sheetOf(side); if (e2 && curNotebook() === n) paintPage(e2.querySelector('.nb-main'), d, n.paper, NB.sc); }); }
  }
  function paintVisible() { nbSides().forEach(paintSide); }
  function repaintPid(pid) { const n = curNotebook(); if (!n) return; nbSides().forEach((i) => { if (n.pages[i] === pid) paintSide(i); }); }
  function preloadAround() {
    const n = curNotebook(); if (!n) return;
    const sides = nbSides(); const lo = sides[0] - 2, hi = sides[sides.length - 1] + 2;
    for (let i = Math.max(0, lo); i <= hi; i++) if (n.pages[i]) loadPageData(n.pages[i]);
  }
  let nbResizeT = null;
  window.addEventListener('resize', () => {
    if (!$('#nb-page')) return;
    clearTimeout(nbResizeT);
    nbResizeT = setTimeout(() => { if (!NB.g && !NB.flip && !NB.pinch) mountNotebookRedraw(); }, 140);
  });
  function mountNotebookRedraw() {
    const n = curNotebook(); if (!n || !$('#nb-page')) return;
    layoutNotebook(); buildSheets();
    const zb = $('[data-action=nb-view]'); if (zb && zb.classList.contains('active') !== NB.spread) nbRefreshBar();
  }

  /* ---- zoom ---- */
  function zoomTo(z, cx, cy, quick) {
    const sc = $('#nb-scroller'), book = $('#nb-page'); if (!sc || !book) return;
    z = clamp(z, 1, 4);
    const r = book.getBoundingClientRect();
    if (cx === undefined) { const s = sc.getBoundingClientRect(); cx = s.left + s.width / 2; cy = s.top + s.height / 2; }
    const bx = (cx - r.left) / NB.zoom, by = (cy - r.top) / NB.zoom;
    NB.zoom = z;
    setBookSize();
    const r2 = book.getBoundingClientRect();
    sc.scrollLeft += (r2.left + bx * z) - cx;
    sc.scrollTop += (r2.top + by * z) - cy;
    clearTimeout(NB.zoomT);
    const sharpen = () => { if (!$('#nb-page')) return; const before = NB.sc; sizeCanvases(); if (NB.sc !== before || quick === 'force') paintVisible(); };
    if (quick) NB.zoomT = setTimeout(sharpen, 180); else sharpen();
  }
  function onNbWheel(e) {
    if (!(e.ctrlKey || e.metaKey)) return; // rolagem normal; Ctrl + roda (ou pinça do trackpad) = zoom
    e.preventDefault();
    zoomTo(NB.zoom * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY, true);
  }

  /* ---- toque, caneta e mouse ---- */
  const toLogical = (e, sheet) => { const r = sheet.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * PAGE_W, y: ((e.clientY - r.top) / r.height) * PAGE_H }; };
  const round1 = (v) => Math.round(v * 10) / 10;
  const liveCtx = (cv) => cv._ctx || (cv._ctx = cv.getContext('2d', { desynchronized: true }) || cv.getContext('2d'));
  const tdist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function cancelGesture() {
    const g = NB.g; NB.g = null; if (!g) return;
    if (g.type === 'draw') { const c = g.live; liveCtx(c).clearRect(0, 0, c.width, c.height); }
    if (g.type === 'erase' && g.removed) { const d = pageCache.get(g.pid); if (d) { d.strokes = g.before; repaintPid(g.pid); } }
    if ((g.type === 'swipe' || g.type === 'flip') && NB.flip && !NB.flip.animating) endFlip(false);
  }
  function startPinch() {
    const [a, b] = [...NB.touches.values()];
    NB.pinch = { d0: Math.max(10, tdist(a, b)), z0: NB.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  function onNbDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (e.pointerType === 'touch') NB.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (NB.flip && NB.flip.animating) return;
    if (e.pointerType === 'pen' && !NB.penOnly) {
      NB.penOnly = true; lsSet('foco.penOnly', '1'); nbRefreshBar();
      toast('Caneta detectada: o dedo agora vira a folha e dá zoom');
    }
    // dois dedos: pinça para zoom e mover
    if (e.pointerType === 'touch' && NB.touches.size >= 2) {
      if (NB.g && NB.g.pointer === 'touch') cancelGesture();
      if (!NB.g) startPinch();
      return;
    }
    if (NB.pinch) return;
    // a caneta sempre ganha da palma da mão
    if (NB.g) {
      if (e.pointerType === 'pen' && NB.g.pointer !== 'pen') cancelGesture(); else return;
    }
    const book = $('#nb-page');
    try { book.setPointerCapture(e.pointerId); } catch (_) {}
    const corner = e.target.closest('.nb-corner');
    const sheet = e.target.closest('.nb-sheet');
    if (corner) { NB.g = { type: 'flip', pointer: e.pointerType, id: e.pointerId, x0: e.clientX, y0: e.clientY, edge: corner.dataset.corner, t0: performance.now() }; return; }
    if (e.pointerType === 'touch' && NB.penOnly) {
      const now = performance.now();
      if (NB.tap && now - NB.tap.t < 320 && Math.hypot(e.clientX - NB.tap.x, e.clientY - NB.tap.y) < 40) {
        NB.tap = null; zoomTo(NB.zoom > 1.05 ? 1 : 2, e.clientX, e.clientY, 'force'); return;
      }
      NB.tap = { t: now, x: e.clientX, y: e.clientY };
      NB.g = { type: NB.zoom > 1.001 ? 'pan' : 'swipe', pointer: 'touch', id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, t0: now, dir: null };
      return;
    }
    if (!sheet) return;
    const side = Number(sheet.dataset.side);
    if (side < 0) return; // contracapa
    if (NB.idx !== side) { NB.idx = side; const n = curNotebook(); if (n && n.pages[side]) { n.last = side; } }
    const pid = ensureSide(side);
    if (!pageCache.has(pid)) pageCache.set(pid, { strokes: [] });
    const pt = toLogical(e, sheet);
    const live = sheet.querySelector('.nb-live');
    if (NB.tool === 'eraser') {
      NB.g = { type: 'erase', pointer: e.pointerType, id: e.pointerId, pid, sheet, before: pageCache.get(pid).strokes.slice(), removed: 0 };
      eraseAt(NB.g, pt);
      return;
    }
    const hl = NB.tool === 'hl';
    const pr = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    const s = { k: hl ? NB.hlColor : NB.color, w: (hl ? HL_SIZES : PEN_SIZES)[NB.size], p: [round1(pt.x), round1(pt.y), Math.round(pr * 100) / 100] };
    if (hl) s.h = 1;
    NB.g = { type: 'draw', pointer: e.pointerType, id: e.pointerId, pid, sheet, live, s, color: inkColor(s.k), pen: e.pointerType === 'pen', i: 3, px: s.p[0], py: s.p[1] };
    // um pontinho já aparece no toque
    const ctx = liveCtx(live); ctx.fillStyle = NB.g.color;
    if (!hl) { ctx.beginPath(); ctx.arc(s.p[0] * NB.sc, s.p[1] * NB.sc, Math.max(0.6, (s.w * NB.sc * pf(s.p[2])) / 2), 0, Math.PI * 2); ctx.fill(); }
  }
  function onNbMove(e) {
    if (e.pointerType === 'touch' && NB.touches.has(e.pointerId)) NB.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (NB.pinch) {
      if (NB.touches.size < 2) return;
      e.preventDefault();
      const [a, b] = [...NB.touches.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomTo(NB.pinch.z0 * tdist(a, b) / NB.pinch.d0, mx, my, true);
      const sc = $('#nb-scroller');
      sc.scrollLeft -= mx - NB.pinch.mx; sc.scrollTop -= my - NB.pinch.my;
      NB.pinch.mx = mx; NB.pinch.my = my;
      return;
    }
    const g = NB.g; if (!g || e.pointerId !== g.id) return;
    e.preventDefault();
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    if (g.type === 'pan') {
      const sc = $('#nb-scroller');
      sc.scrollLeft -= e.clientX - g.lx; sc.scrollTop -= e.clientY - g.ly;
      g.lx = e.clientX; g.ly = e.clientY;
      return;
    }
    if (g.type === 'swipe' || g.type === 'flip') {
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (g.type === 'swipe' && !g.dir) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) g.dir = 'h';
        else if (Math.abs(dy) > 10) g.dir = 'v';
        else return;
      }
      if (g.dir === 'v') { window.scrollBy(0, g.ly - e.clientY); g.ly = e.clientY; return; }
      if (!NB.flip) {
        if (Math.abs(dx) < 8) return;
        const dir = dx < 0 ? 'next' : 'prev';
        if (g.edge && g.edge !== dir) return;
        if (!startFlip(dir)) { NB.g = null; return; }
      }
      const width = NB.W * NB.zoom * (NB.flip.spread ? 1.6 : 0.9);
      setFlip(clamp((NB.flip.dir === 'next' ? -dx : dx) / width, 0, 1));
      return;
    }
    if (g.type === 'erase') { for (const ev of evs) eraseAt(g, toLogical(ev, g.sheet)); return; }
    const p = g.s.p;
    for (const ev of evs) {
      const pt = toLogical(ev, g.sheet);
      const lx = p[p.length - 3], ly = p[p.length - 2];
      if ((pt.x - lx) ** 2 + (pt.y - ly) ** 2 < 0.6) continue;
      const pr = g.pen ? (ev.pressure || 0.5) : 0.5;
      p.push(round1(pt.x), round1(pt.y), Math.round(pr * 100) / 100);
    }
    drawLive(g);
  }
  function onNbUp(e) {
    if (e.pointerType === 'touch') NB.touches.delete(e.pointerId);
    if (NB.pinch) { if (NB.touches.size < 2) { NB.pinch = null; zoomTo(NB.zoom, undefined, undefined, 'force'); } return; }
    const g = NB.g; if (!g || e.pointerId !== g.id) return;
    NB.g = null;
    if (g.type === 'pan') return;
    if (g.type === 'swipe' || g.type === 'flip') {
      if (!NB.flip) {
        // toque no canto sem arrastar = vira
        if (g.type === 'flip' && e.type === 'pointerup' && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8) flipBy(g.edge);
        return;
      }
      const fast = performance.now() - g.t0 < 320 && NB.flip.prog > 0.06;
      endFlip(NB.flip.prog > 0.28 || fast);
      return;
    }
    if (g.type === 'erase') {
      if (g.removed) { pushUndo(g.pid, g.before); scheduleInkSave(g.pid); }
      return;
    }
    // finaliza o traço: vai para a camada de baixo
    const live = g.live; liveCtx(live).clearRect(0, 0, live.width, live.height);
    const data = pageCache.get(g.pid); if (!data) return;
    pushUndo(g.pid, data.strokes.slice());
    data.strokes.push(g.s);
    const main = g.sheet.querySelector('.nb-main');
    if (main && main.isConnected) paintStroke(main.getContext('2d'), g.s, NB.sc, g.color); else repaintPid(g.pid);
    scheduleInkSave(g.pid);
  }
  function onNbCancel(e) {
    if (e.pointerType === 'touch') NB.touches.delete(e.pointerId);
    if (NB.pinch && NB.touches.size < 2) { NB.pinch = null; zoomTo(NB.zoom, undefined, undefined, 'force'); return; }
    const g = NB.g; if (!g || e.pointerId !== g.id) return;
    // o sistema cancelou o toque: guarda o que já foi escrito em vez de perder
    if (g.type === 'draw' || g.type === 'erase') { onNbUp(e); return; }
    cancelGesture();
  }
  // desenha só os pedaços novos do traço (mais rápido e sem atraso)
  function drawLive(g) {
    const ctx = liveCtx(g.live), s = g.s, p = s.p, sc = NB.sc;
    if (s.h) { ctx.clearRect(0, 0, g.live.width, g.live.height); paintStroke(ctx, s, sc, g.color); return; }
    ctx.strokeStyle = g.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    while (g.i + 3 < p.length) {
      const i = g.i, x = p[i], y = p[i + 1], mx = (x + p[i + 3]) / 2, my = (y + p[i + 4]) / 2;
      ctx.lineWidth = s.w * sc * pf((p[i - 1] + p[i + 2]) / 2);
      ctx.beginPath(); ctx.moveTo(g.px * sc, g.py * sc); ctx.quadraticCurveTo(x * sc, y * sc, mx * sc, my * sc); ctx.stroke();
      g.px = mx; g.py = my; g.i += 3;
    }
  }
  const currentStrokes = () => (pageCache.get(curPageId()) || { strokes: [] }).strokes;
  function eraseAt(g, pt) {
    const data = pageCache.get(g.pid); if (!data) return;
    const r = ERASER_SIZES[NB.size];
    const keep = data.strokes.filter((s) => {
      const p = s.p, rr = (r + (s.h ? s.w / 2 : 0)) ** 2;
      for (let i = 0; i < p.length; i += 3) {
        if ((p[i] - pt.x) ** 2 + (p[i + 1] - pt.y) ** 2 <= rr) return false;
        if (i + 3 < p.length) {
          const ax = p[i], ay = p[i + 1], bx = p[i + 3], by = p[i + 4];
          const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
          if (l2 > 0) {
            const t = clamp(((pt.x - ax) * (bx - ax) + (pt.y - ay) * (by - ay)) / l2, 0, 1);
            if ((ax + t * (bx - ax) - pt.x) ** 2 + (ay + t * (by - ay) - pt.y) ** 2 <= rr) return false;
          }
        }
      }
      return true;
    });
    if (keep.length !== data.strokes.length) {
      g.removed += data.strokes.length - keep.length;
      data.strokes = keep;
      repaintPid(g.pid);
    }
  }
  function pushUndo(pid, prev) {
    NB.undo.push({ pid, strokes: prev }); if (NB.undo.length > 100) NB.undo.shift();
    NB.redo = [];
    syncUndoButtons();
  }
  function syncUndoButtons() {
    const u = $('#nb-undo'), r = $('#nb-redo');
    if (u) u.disabled = !NB.undo.length; if (r) r.disabled = !NB.redo.length;
  }
  function nbUndoRedo(fromStack, toStack) {
    if (!fromStack.length) return;
    const e = fromStack.pop(); const data = pageCache.get(e.pid); if (!data) return;
    toStack.push({ pid: e.pid, strokes: data.strokes.slice() });
    data.strokes = e.strokes;
    repaintPid(e.pid); syncUndoButtons(); scheduleInkSave(e.pid);
  }
  function scheduleInkSave(pid) {
    if (!pid) return;
    NB.dirty.add(pid);
    clearTimeout(NB.saveT);
    NB.saveT = setTimeout(() => flushInk(), 450);
  }
  async function flushInk() {
    clearTimeout(NB.saveT); NB.saveT = null;
    const ids = [...NB.dirty]; NB.dirty.clear();
    for (const pid of ids) { const data = pageCache.get(pid); if (data) await inkDB.set(pid, { strokes: data.strokes }); }
    if (ids.length) { const n = S.notebooks.find((x) => x.pages.includes(ids[0])); if (n) { n.updatedAt = Date.now(); save(); } }
  }

  /* ---- virar a folha ---- */
  function makeLeaf(host, origin) {
    const leaf = document.createElement('div');
    leaf.className = `nb-leaf from-${origin}`;
    leaf.innerHTML = '<div class="nb-face front"><canvas></canvas><i class="nb-shade"></i></div><div class="nb-face back"><canvas></canvas><i class="nb-shade"></i></div>';
    const [fc, bc] = leaf.querySelectorAll('canvas');
    const ref = host.querySelector('.nb-main');
    fc.width = bc.width = ref.width; fc.height = bc.height = ref.height;
    host.appendChild(leaf);
    return { leaf, fc, bc };
  }
  function paintInto(cv, side) {
    const n = curNotebook(); const pid = n.pages[side];
    paintPage(cv, pid ? pageCache.get(pid) : null, n.paper, NB.sc);
    if (pid && !pageCache.has(pid)) loadPageData(pid).then((d) => { if (cv.isConnected) paintPage(cv, d, n.paper, NB.sc); });
  }
  function startFlip(dir) {
    const n = curNotebook(); if (!n || NB.flip) return false;
    if (NB.saveT) flushInk();
    if (NB.zoom > 1.001) { NB.zoom = 1; setBookSize(); sizeCanvases(); paintVisible(); }
    if (!NB.spread) {
      const solo = sheetOf(NB.idx); if (!solo) return false;
      if (dir === 'prev' && NB.idx === 0) { nudge('left'); return false; }
      if (dir === 'next' && NB.idx >= n.pages.length - 1 && !sideHasInk(NB.idx)) { nudge('right'); toast('Escreva nesta página para abrir a próxima'); return false; }
      const target = NB.idx + (dir === 'next' ? 1 : -1);
      if (dir === 'next') ensureSide(target);
      const { leaf, fc, bc } = makeLeaf(solo, 'left');
      const main = solo.querySelector('.nb-main');
      if (dir === 'next') { fc.getContext('2d').drawImage(main, 0, 0); paintInto(main, target); }
      else paintInto(fc, target);
      paintPage(bc, null, n.paper, NB.sc); bc.parentNode.classList.add('blank');
      NB.flip = { dir, leaf, prog: 0, target, animating: false, spread: false };
      setFlip(0);
      return true;
    }
    const [L, R] = nbSides();
    if (dir === 'next') {
      const written = [L, R].some((i) => i >= 0 && sideHasInk(i));
      if (R + 1 >= n.pages.length && !written) { nudge('right'); toast('Escreva nestas páginas para abrir as próximas'); return false; }
      ensureSide(R); ensureSide(R + 2);
      const right = sheetOf(R); if (!right) return false;
      const { leaf, fc, bc } = makeLeaf(right, 'left');
      fc.getContext('2d').drawImage(right.querySelector('.nb-main'), 0, 0);
      paintInto(bc, R + 1);
      paintInto(right.querySelector('.nb-main'), R + 2);
      const pno = right.querySelector('.nb-pno'); if (pno) pno.textContent = R + 3;
      NB.flip = { dir, leaf, prog: 0, target: R + 1, animating: false, spread: true };
    } else {
      if (L < 0) { nudge('left'); return false; }
      const left = sheetOf(L); if (!left) return false;
      const { leaf, fc, bc } = makeLeaf(left, 'right');
      fc.getContext('2d').drawImage(left.querySelector('.nb-main'), 0, 0);
      paintInto(bc, L - 1);
      if (L - 2 >= 0) paintInto(left.querySelector('.nb-main'), L - 2);
      else left.classList.add('is-cover');
      const pno = left.querySelector('.nb-pno'); if (pno) pno.textContent = L - 2 >= 0 ? L - 1 : '';
      NB.flip = { dir, leaf, prog: 0, target: L - 1, animating: false, spread: true };
    }
    setFlip(0);
    return true;
  }
  function setFlip(prog) {
    const f = NB.flip; if (!f) return;
    f.prog = prog;
    let angle;
    if (!f.spread) angle = f.dir === 'next' ? -prog * 180 : -(1 - prog) * 180;
    else angle = f.dir === 'next' ? -prog * 180 : prog * 180;
    f.leaf.style.transform = `rotateY(${angle}deg)`;
    f.leaf.style.setProperty('--shade', String(Math.sin((Math.abs(angle) * Math.PI) / 180) * 0.38));
    f.leaf.style.setProperty('--curl', String(Math.sin((Math.abs(angle) * Math.PI) / 180)));
  }
  function endFlip(complete) {
    const f = NB.flip; if (!f || f.animating) return;
    f.animating = true;
    f.leaf.classList.add('animating');
    const finalProg = complete ? 1 : 0;
    const dur = 520 * Math.max(0.35, Math.abs(finalProg - f.prog));
    f.leaf.style.transitionDuration = `${dur}ms`;
    requestAnimationFrame(() => requestAnimationFrame(() => setFlip(finalProg)));
    setTimeout(() => finishFlip(complete), dur + 40);
  }
  function finishFlip(complete) {
    const f = NB.flip; if (!f) return;
    const n = curNotebook();
    f.leaf.remove(); NB.flip = null;
    if (!n) return;
    if (complete) {
      ensureSide(f.target);
      NB.idx = f.target; NB.undo = []; NB.redo = []; syncUndoButtons();
      n.last = NB.idx; save();
    }
    buildSheets();
  }
  function flipBy(dir) {
    if (NB.flip || NB.g) return;
    if (startFlip(dir)) { setFlip(0.02); endFlip(true); }
  }
  function nudge(side) {
    const p = $('#nb-page'); if (!p) return;
    p.classList.remove('nudge-left', 'nudge-right'); void p.offsetWidth; p.classList.add(`nudge-${side}`);
  }

  function notebookForm(n) {
    const isNew = !n;
    n = n || { name: '', color: COLORS[(S.notebooks.length + 3) % COLORS.length], courseId: '', paper: 'lines', cover: 'auto', glyph: '', link: '' };
    openModal({
      title: isNew ? 'Novo caderno' : 'Ajustes do caderno',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Nome</span><input class="input" name="name" required maxlength="60" value="${esc(n.name)}" placeholder="Ex.: Inglês, Japonês, MBA"></label>
          <label class="field"><span>Curso (opcional)</span><select class="select" name="courseId"><option value="">Nenhum</option>${S.courses.map((c) => `<option value="${c.id}" ${n.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field"><span>Folha</span><select class="select" name="paper">${Object.entries(PAPERS).map(([k, l]) => `<option value="${k}" ${n.paper === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div class="field full"><span>Cor da capa</span>${colorPicker(n.color)}</div>
          <div class="field full"><span>Estilo da capa</span><div class="nb-styles">${Object.entries(NB_STYLES).map(([k, l]) => `<label class="nb-style-opt" title="${l}"><input type="radio" name="cover" value="${k}" ${(n.cover || 'auto') === k ? 'checked' : ''}><span class="nb-mini nbs-${k}">${k === 'auto' ? icon('spark') : '<span class="nb-art"></span>'}</span><small>${l}</small></label>`).join('')}</div></div>
          <label class="field full"><span>Link de estudo (abre embaixo da capa)</span><input class="input" name="link" type="url" inputmode="url" maxlength="500" value="${esc(n.link || '')}" placeholder="https://..."></label>
          <label class="field"><span>Símbolo da capa</span><input class="input" name="glyph" maxlength="3" value="${esc(n.glyph || '')}" placeholder="Automático (ex.: あ, Aa, Σ)"></label>
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-danger" data-action="delete-notebook" data-id="${n.id}">${icon('trash')}Apagar caderno</button>`,
      onSubmit: (fd) => {
        const data = { name: String(fd.get('name')).trim().slice(0, 60), courseId: fd.get('courseId') || null, paper: PAPERS[fd.get('paper')] ? String(fd.get('paper')) : 'lines', color: colorOk(fd.get('color')),
          link: linkOk(fd.get('link')), cover: NB_STYLES[fd.get('cover')] ? String(fd.get('cover')) : 'auto', glyph: [...String(fd.get('glyph') || '').trim()].slice(0, 3).join('') };
        if (!data.name) return false;
        let newId = null;
        commit(() => {
          if (isNew) { newId = uid(); S.notebooks.push({ id: newId, pages: [uid()], last: 0, createdAt: Date.now(), updatedAt: Date.now(), ...data }); }
          else Object.assign(notebookById(n.id), data);
        });
        if (newId) location.hash = `#/caderno/${encodeURIComponent(newId)}`;
      },
    });
  }

  function exportPagePNG() {
    const n = curNotebook(); if (!n) return;
    const sides = nbSides().filter((i) => i >= 0 && n.pages[i]);
    if (!sides.length) return;
    const sc = 1.6, w = Math.round(PAGE_W * sc), h = Math.round(PAGE_H * sc);
    const c = document.createElement('canvas'); c.width = w * sides.length; c.height = h;
    const ctx = c.getContext('2d');
    sides.forEach((i, k) => {
      const t = document.createElement('canvas'); t.width = w; t.height = h;
      paintPage(t, pageCache.get(n.pages[i]), n.paper, sc);
      ctx.drawImage(t, k * w, 0);
    });
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `${n.name.replace(/[^\wÀ-ſ -]/g, '')}-pag-${sides.map((i) => i + 1).join('-')}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  }
  async function collectInk() {
    const out = {};
    for (const n of S.notebooks) for (const pid of n.pages) {
      const d = pageCache.get(pid) || await inkDB.get(pid);
      if (d && d.strokes && d.strokes.length) out[pid] = { strokes: d.strokes };
    }
    return out;
  }
  async function restoreInk(ink) {
    if (!ink || typeof ink !== 'object') return;
    for (const [pid, d] of Object.entries(ink)) {
      if (d && Array.isArray(d.strokes)) { pageCache.set(pid, { strokes: d.strokes }); await inkDB.set(pid, { strokes: d.strokes }); }
    }
  }
  async function gcInk() {
    try {
      const used = new Set(S.notebooks.flatMap((n) => n.pages));
      for (const k of await inkDB.keys()) if (!used.has(k)) await inkDB.del(k);
    } catch (e) {}
  }


  /* ---------------- viagens ---------------- */
  const TRIP_KEY = 'foco.viagem.saquarema.v3';
  const TRIP_DEF = { km: 627, kml: 14, preco: 6.40, ped: 40, comPed: false, real: '' };
  function tripState() {
    try { return Object.assign({}, TRIP_DEF, JSON.parse(localStorage.getItem(TRIP_KEY) || '{}')); } catch (e) { return Object.assign({}, TRIP_DEF); }
  }
  const brl = (n) => (isFinite(n) ? n : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  function tripCalc(t) {
    const km = +t.km || 0, kml = +t.kml || 1, preco = +t.preco || 0, ped = +t.ped || 0;
    const litros = km / kml, gas = litros * preco;
    const real = parseFloat(String(t.real).replace(',', '.'));
    const usouReal = isFinite(real) && real > 0;
    return { litros, gas, total: gas * 2, tia: ((usouReal ? real : gas) + (t.comPed ? ped : 0)) / 2, usouReal };
  }
  function tripPaint() {
    const box = document.querySelector('.trip-calc'); if (!box) return;
    const t = tripState(), c = tripCalc(t);
    const set = (k, v) => { const el = box.querySelector(`[data-out="${k}"]`); if (el) el.textContent = v; };
    set('litros', `${c.litros.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L`);
    set('gas', brl(c.gas)); set('total', brl(c.total)); set('tia', brl(c.tia));
    set('tia-nota', c.usouReal ? 'Com o valor real gasto na volta' : 'Estimativa: metade da gasolina da volta');
    const sc = (kml) => brl(((+t.km || 0) / kml) * (+t.preco || 0) / 2 + (t.comPed ? (+t.ped || 0) / 2 : 0));
    set('s12', sc(12)); set('s14', sc(14)); set('s16', sc(16));
  }
  document.addEventListener('input', (e) => {
    const el = e.target.closest && e.target.closest('.trip-calc [data-trip]'); if (!el) return;
    const t = tripState();
    t[el.dataset.trip] = el.type === 'checkbox' ? el.checked : el.value;
    localStorage.setItem(TRIP_KEY, JSON.stringify(t));
    tripPaint();
  });
  function vViagens() {
    const t = tripState(), c = tripCalc(t);
    const today = todayKey();
    const status = today < '2026-12-24' ? ['Em breve', 'blue'] : today <= '2026-12-27' ? ['Acontecendo', 'green'] : ['Concluída', 'ghost'];
    const num = (k, label, step, hint) => `<label class="field"><span>${label}</span><input class="input" type="number" inputmode="decimal" step="${step}" min="0" data-trip="${k}" value="${esc(String(t[k]))}">${hint ? `<small>${hint}</small>` : ''}</label>`;
    const row = (a, b) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border)"><span style="color:var(--muted)">${a}</span><strong style="text-align:right">${b}</strong></div>`;
    return `
      <header class="page-head">
        <div><p class="eyebrow">Viagens</p><h1>Natal em Saquarema</h1><p class="lead">De São Paulo (zona leste) até Bacaxá, Saquarema (RJ), de 24 a 27 de dezembro de 2026, de Fastback T200. Na volta, a gasolina é dividida com a tia.</p></div>
        <div class="head-actions">${chip(status[0], status[1])}</div>
      </header>
      <div class="trip-calc">
        <div class="stats">
          ${stat('Distância por trecho', '627<small>km</small>', 'pin', 'blue', '<div class="stat-label" style="margin-top:2px">1.254 km ida e volta</div>')}
          ${stat('Litros por trecho', `<span data-out="litros"></span>`, 'fuel', 'peach')}
          ${stat('Gasolina ida + volta', `<span data-out="total"></span>`, 'car', 'lavender')}
          ${stat('Parte da tia', `<span data-out="tia"></span>`, 'spark', 'green', '<div class="stat-label" style="margin-top:2px" data-out="tia-nota"></div>')}
        </div>
        <div class="grid-2">
          <section class="card">
            <div class="card-head"><h2>${icon('fuel')}Calculadora da gasolina</h2><span class="card-sub">muda na hora</span></div>
            <div class="form-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
              ${num('km', 'Km por trecho', '1', 'SP → Saquarema')}
              ${num('kml', 'Consumo (km/l)', '0.1', 'Inmetro, estrada: 13,9')}
              ${num('preco', 'Gasolina (R$/L)', '0.01', 'ANP nov/2026: SP 6,35 · RJ 6,50')}
              ${num('ped', 'Pedágios da volta (R$)', '0.5', 'estimativa: Dutra + Via Lagos')}
            </div>
            <label style="display:flex;align-items:center;gap:10px;margin-top:14px;font-weight:500"><input type="checkbox" data-trip="comPed" ${t.comPed ? 'checked' : ''}> Dividir os pedágios da volta também</label>
            <label class="field" style="margin-top:14px"><span>Quanto você gastou de verdade na volta (R$)</span><input class="input" type="text" inputmode="decimal" placeholder="Preencha no dia 27 para fechar a conta" data-trip="real" value="${esc(String(t.real))}"><small>Encha o tanque em Saquarema antes de sair, encha de novo em SP e some os abastecimentos.</small></label>
            <div style="margin-top:14px">${row('Gasolina por trecho', '<span data-out="gas"></span>')}</div>
          </section>
          <div class="stack">
            <section class="card">
              <div class="card-head"><h2>${icon('target')}Cenários para a tia</h2><span class="card-sub">metade da volta</span></div>
              ${row('Consumo ruim, 12 km/l', '<span data-out="s12"></span>')}
              ${row('Base, 14 km/l', '<span data-out="s14"></span>')}
              ${row('Consumo bom, 16 km/l', '<span data-out="s16"></span>')}
            </section>
            <section class="card">
              <div class="card-head"><h2>${icon('pin')}Roteiro</h2><span class="card-sub">8h51 por trecho (Google Maps)</span></div>
              ${row('Ida', 'qui, 24/12')}
              ${row('Volta, com a tia', 'dom, 27/12')}
              ${row('Caminho', 'Dutra → Arco Metropolitano → Magé → Itaboraí → Araruama → Saquarema')}
              ${row('Por que esse', 'Não passa pela cidade do Rio nem pela Ponte')}
              ${row('Tanque do carro', '47 L: fica no limite, programe uma parada')}
            </section>
          </div>
        </div>
      </div>`;
  }

  /* ---------------- finanças (ao vivo da planilha) ----------------
     Nada de valores fica no código do site: a tela lê a planilha pelo
     App da Web do Google (Apps Script) com um token guardado só neste aparelho. */
  const FIN_CFG = 'foco.financas.cfg';
  const FIN_CACHE = 'foco.financas.cache';
  const FIN_PAGTOS = ['Crédito Nubank', 'Crédito Santander', 'Crédito Mercado Pago', 'Débito', 'Pix', 'Dinheiro'];
  const FIN_CATS = ['Alimentação', 'Mercado', 'Transporte', 'Carro', 'Casa', 'Saúde', 'Estudos', 'Lazer', 'Compras', 'Contas', 'Outros'];
  const FIN = { data: null, loading: false, erro: '', mes: '', aba: 0, timer: null };
  const finCfg = () => { try { const c = JSON.parse(localStorage.getItem(FIN_CFG) || 'null'); return c && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url) && c.token ? c : null; } catch (e) { return null; } };
  try { FIN.data = JSON.parse(localStorage.getItem(FIN_CACHE) || 'null'); } catch (e) { FIN.data = null; }
  const finMes = (k) => String(k || '').slice(0, 7);
  const finMesNome = (m, longo) => { const [y, mo] = m.split('-').map(Number); return cap(fmt(new Date(y, mo - 1, 1), longo ? { month: 'long', year: 'numeric' } : { month: 'short' }).replace('.', '')) + (longo ? '' : `/${String(y).slice(2)}`); };
  function finConectar(codigo) {
    try {
      const raw = String(codigo || '').trim().replace(/-/g, '+').replace(/_/g, '/');
      const c = JSON.parse(decodeURIComponent(escape(atob(raw))));
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url) || !c.token) throw new Error('código');
      localStorage.setItem(FIN_CFG, JSON.stringify({ url: c.url, token: String(c.token) }));
      return true;
    } catch (e) { return false; }
  }
  function finRedraw() { if (route().page === 'financas') render(); }
  async function finLoad(silent) {
    const c = finCfg(); if (!c || FIN.loading) return;
    FIN.loading = true; FIN.erro = ''; if (!silent) finRedraw();
    try {
      const r = await fetch(`${c.url}?token=${encodeURIComponent(c.token)}&t=${Date.now()}`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.erro === 'token' ? 'O código de conexão não confere.' : 'A planilha respondeu com erro.');
      FIN.data = d; localStorage.setItem(FIN_CACHE, JSON.stringify(d));
    } catch (e) { FIN.erro = e && e.message && !/fetch|JSON/i.test(e.message) ? e.message : 'Sem conexão com a planilha agora.'; }
    FIN.loading = false; finRedraw();
  }
  async function finPost(body) {
    const c = finCfg(); if (!c) return null;
    const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: c.token, ...body }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.erro || 'erro');
    FIN.data = d; localStorage.setItem(FIN_CACHE, JSON.stringify(d));
    return d;
  }
  // mantém ao vivo: a cada 60 s com a tela aberta e ao voltar para o app
  setInterval(() => { if (route().page === 'financas' && !document.hidden && !modal.open) finLoad(true); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && route().page === 'financas') finLoad(true); });

  function finForm() {
    openModal({
      title: 'Lançar gasto',
      body: `<div class="form-grid">
        <label class="field full"><span>O que foi</span><input class="input" name="descricao" required maxlength="200" placeholder="Mercado, gasolina, Ifood…"></label>
        <label class="field"><span>Valor (R$)</span><input class="input" name="valor" required inputmode="decimal" placeholder="0,00"></label>
        <label class="field"><span>Data</span><input class="input" type="date" name="data" value="${todayKey()}" required></label>
        <label class="field"><span>Pagamento</span><select class="select" name="pagamento">${FIN_PAGTOS.map((p) => `<option>${p}</option>`).join('')}</select></label>
        <label class="field"><span>Categoria</span><select class="select" name="categoria">${FIN_CATS.map((p) => `<option>${p}</option>`).join('')}</select></label>
        <label class="field"><span>Parcelas</span><input class="input" name="parcelas" inputmode="numeric" placeholder="à vista"></label>
        <label class="field"><span>Obs</span><input class="input" name="obs" maxlength="300"></label>
      </div><p class="lead" style="margin:12px 0 0;font-size:13px">Vai direto para a aba Lançamentos da planilha.</p>`,
      submit: 'Lançar',
      onSubmit: (fd) => {
        const valor = num(String(fd.get('valor')).replace(/\./g, '').replace('R$', '').trim(), 0);
        if (!(valor > 0)) { toast('Digite um valor válido', { error: true }); return false; }
        const l = { descricao: String(fd.get('descricao')).trim(), valor, data: String(fd.get('data')), pagamento: String(fd.get('pagamento')), categoria: String(fd.get('categoria')), parcelas: String(fd.get('parcelas') || '').trim(), obs: String(fd.get('obs') || '').trim() };
        toast('Lançando na planilha…');
        finPost({ acao: 'lancar', lancamento: l }).then(() => { toast(`${l.descricao}: ${brl(valor)} lançado`); finRedraw(); })
          .catch(() => toast('Não consegui lançar. Tente de novo.', { error: true }));
      },
    });
  }
  function finConnectForm() {
    openModal({
      title: 'Conectar a planilha',
      body: `<label class="field full"><span>Código de conexão</span><textarea class="input" name="codigo" rows="3" required placeholder="Cole aqui o código que o Claude mandou no chat"></textarea><small>Fica salvo só neste aparelho. O site público não guarda nenhum valor.</small></label>`,
      submit: 'Conectar',
      onSubmit: (fd) => {
        if (!finConectar(fd.get('codigo'))) { toast('Código inválido', { error: true }); return false; }
        toast('Planilha conectada'); finLoad();
      },
    });
  }

  function finTabela(linhas) {
    let html = '', head = null;
    const fecha = () => { if (head) { html += '</tbody></table></div>'; head = null; } };
    linhas.forEach((r) => {
      const cells = r.filter((x) => x !== '');
      if (!cells.length) { fecha(); return; }
      if (cells.length === 1) { fecha(); html += `<h3 class="fin-sec">${esc(cells[0])}</h3>`; return; }
      if (!head) { head = r; html += `<div class="fin-table-wrap"><table class="fin-table"><thead><tr>${r.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>`; return; }
      html += `<tr>${head.map((_, i) => { const v = r[i] || ''; const st = /^(done|pago|✅)$/i.test(v) ? 'green' : /^(backlog|pendente)$/i.test(v) ? 'peach' : ''; return `<td>${st ? chip(v, st) : esc(v)}</td>`; }).join('')}</tr>`;
    });
    fecha();
    return html || empty('list', 'Aba vazia', 'Nada nesta aba ainda.');
  }

  /* ---------------- carros (abas Carro_* da planilha) ---------------- */
  const parseBRL = (v) => { const t = String(v || '').replace(/[R$\s ]/g, ''); if (!t || t === '-') return 0; const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return isFinite(n) ? n : 0; };
  const brDate = (v) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v || '').trim()); return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; };
  const toBrDate = (k) => isKey(k) ? `${k.slice(8, 10)}/${k.slice(5, 7)}/${k.slice(0, 4)}` : '';
  const isPaid = (v) => /^(done|pago|paga|ok|quitad[oa]|✅)$/i.test(String(v || '').trim());
  const isCarTab = (a) => /^carro/i.test(a.nome);
  function carParse(aba) {
    const secs = []; let title = '', name = '', cur = null;
    aba.linhas.forEach((r, i) => {
      const cells = r.filter((x) => x !== '');
      if (!cells.length) { cur = null; return; }
      if (cells.length === 1) { if (!name) name = cells[0]; title = cells[0]; cur = null; return; }
      if (!cur) {
        const h = r.map((x) => norm(x));
        const col = (f) => h.findIndex(f);
        cur = { title, head: r, linha: i + 1, cols: { desc: col((x) => x === 'despesa' || x === 'descricao'), valor: col((x) => x === 'valor'), par: col((x) => x === 'par' || x.startsWith('parc')), status: col((x) => x === 'status'), data: col((x) => x.startsWith('dt') || x.startsWith('data') || x.startsWith('venc')) }, rows: [], last: i + 1 };
        secs.push(cur); return;
      }
      const g = (k) => (cur.cols[k] >= 0 ? (r[cur.cols[k]] || '') : '');
      cur.last = i + 1;
      cur.rows.push({ linha: i + 1, desc: g('desc'), valor: parseBRL(g('valor')), par: g('par'), status: g('status'), pago: isPaid(g('status')), data: brDate(g('data')) });
    });
    return { nome: aba.nome, name: name || aba.nome.replace(/^Carro_?/i, ''), secs: secs.filter((s) => s.rows.length && s.cols.status >= 0) };
  }
  const CAR = { i: 0, sec: 0, filtro: 'todas', boost: 0, all: false };
  // Ilustração do carro (SUV cupê, de lado), feita só com SVG
  function carSVG(moving) {
    const wheel = (cx) => `<g class="cw" transform="translate(${cx} 101)"><circle r="26" class="tire"/><circle r="16.5" class="rim"/><g class="spokes">${[0, 72, 144, 216, 288].map((a) => `<path d="M0 -4 L0 -15.5" transform="rotate(${a})"/>`).join('')}</g><circle r="4" class="hub"/></g>`;
    return `<svg class="car-svg${moving ? ' moving' : ''}" viewBox="0 0 370 140" aria-hidden="true">
      <defs>
        <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--car-hi)"/><stop offset=".55" stop-color="var(--car)"/><stop offset="1" stop-color="var(--car-lo)"/></linearGradient>
        <linearGradient id="carGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--glass-hi)"/><stop offset="1" stop-color="var(--glass-lo)"/></linearGradient>
        <linearGradient id="carBeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(255,255,255,.28)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient>
      </defs>
      <ellipse class="car-shadow" cx="186" cy="128" rx="152" ry="6"/>
      <path class="beam" d="M345 79 L372 64 L372 104 Z" fill="url(#carBeam)"/>
      <g class="car-body">
        <path class="body" d="M28 94 L31 70 Q33 58 50 54 L92 44 Q124 30 168 27 L210 27 Q230 28 246 40 L272 58 Q304 62 330 71 Q343 76 344 88 L345 94 Q345 99 338 99 L304 99 A35 35 0 0 0 236 99 L129 99 A35 35 0 0 0 61 99 L35 99 Q28 99 28 94 Z"/>
        <path class="glass" d="M104 48 Q134 36 170 34 L178 34 L178 57 L98 57 Z"/>
        <path class="glass" d="M184 34 L210 34 Q224 35 234 43 L254 57 L184 57 Z"/>
        <path class="trim" d="M96 61 L268 61 M182 33 L182 96 M60 79 L340 81"/>
        <path class="rails" d="M118 29 Q150 22 198 22"/>
        <path class="spoiler" d="M44 56 L74 49"/>
        <rect class="handle" x="150" y="65" width="14" height="2.6" rx="1.3"/><rect class="handle" x="214" y="65" width="14" height="2.6" rx="1.3"/>
        <path class="mirror" d="M251 52 l9 0 l2 6 l-9 0 z"/>
        <path class="head" d="M320 72 Q336 74 343 82 L328 82 Q322 78 316 75 Z"/>
        <path class="tail" d="M31 68 Q38 63 52 61 L50 68 L32 71 Z"/>
        <path class="clad" d="M57 99 A38 38 0 0 1 133 99 M232 99 A38 38 0 0 1 308 99 M133 97.5 L232 97.5 M28 95 L58 95 M308 95 L344 95"/>
      </g>
      ${wheel(95)}${wheel(270)}
    </svg>`;
  }
  function carPanel(aba) {
    const car = carParse(aba);
    if (!car.secs.length) return `<section class="card">${finTabela(aba.linhas)}</section>`;
    const hoje = todayKey();
    const fin = car.secs.find((s) => /parcela|financ/i.test(s.title)) || car.secs[0];
    const rowsF = fin.rows.filter((r) => r.valor || r.data);
    const pagas = rowsF.filter((r) => r.pago), falta = rowsF.filter((r) => !r.pago);
    const soma = (a) => a.reduce((q, r) => q + r.valor, 0);
    const pct = rowsF.length ? (pagas.length / rowsF.length) * 100 : 0;
    const prox = falta.slice().sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999'))[0];
    const fimK = rowsF.reduce((m, r) => (r.data > m ? r.data : m), '');
    const quitado = rowsF.length && !falta.length;
    const atras = car.secs.flatMap((s) => s.rows).filter((r) => !r.pago && r.data && r.data < hoje && r.valor);
    CAR.sec = clamp(CAR.sec, 0, car.secs.length - 1);
    const sec = car.secs[CAR.sec];
    let vis = sec.rows.filter((r) => (r.valor || r.data || r.pago) && (CAR.filtro === 'todas' || (CAR.filtro === 'pagas' ? r.pago : !r.pago)));
    const vazias = sec.rows.filter((r) => !r.valor && !r.data && !r.pago).length;
    let cut = 0;
    if (!CAR.all && vis.length > 14) {
      const k = Math.max(0, vis.findIndex((r) => !r.pago));
      const from = clamp(k - 3, 0, Math.max(0, vis.length - 12));
      cut = vis.length - 12;
      vis.splice(0, from); vis.splice(12);
    }
    const nextRow = sec.rows.filter((r) => !r.pago && (r.valor || r.data)).sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999'))[0];
    const meses = (k) => { if (!k) return ''; const d = fromKey(k), t = today(); const m = (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(); return m <= 0 ? 'este mês' : m === 1 ? 'mês que vem' : `em ${m} meses`; };
    const uniform = new Set(sec.rows.map((r) => r.desc)).size <= 1;
    return `
      <section class="car-hero${quitado ? ' parked' : ''}${CAR.boost > Date.now() ? ' boost' : ''}">
        <div class="car-stage" data-action="car-honk" title="Biiip">
          <div class="car-sky"><i class="sun"></i><div class="city c1"></div><div class="city c2"></div></div>
          <div class="car-speed"><i></i><i></i><i></i><i></i></div>
          <div class="car-wrap">${carSVG(!quitado)}</div>
          <div class="car-road"><i class="lane"></i></div>
          <span class="car-plate mono">${esc(car.name)}</span>
          ${quitado ? '<span class="car-badge mono">QUITADO ✦</span>' : ''}
        </div>
        <div class="car-info">
          <p class="eyebrow">${esc(car.name)}</p>
          <h2 class="car-title">${quitado ? 'Carro quitado.' : `Parcela <b data-count="${pagas.length + 1}">${pagas.length + 1}</b> de ${rowsF.length}`}</h2>
          <div class="car-kv">
            <div><span>Pago</span><b class="mono">${esc(brl(soma(pagas)))}</b></div>
            <div><span>Falta</span><b class="mono">${esc(brl(soma(falta)))}</b></div>
            <div><span>Próxima</span><b class="mono">${prox ? `${esc(dotDate(prox.data))}` : '—'}</b><small>${prox ? `${esc(brl(prox.valor))} · ${esc(meses(prox.data))}` : ''}</small></div>
            <div><span>Quitação</span><b class="mono">${fimK ? esc(fmtKey(fimK, { month: 'short', year: 'numeric' })) : '—'}</b><small>${fimK && !quitado ? esc(meses(fimK)) : ''}</small></div>
          </div>
          <div class="car-route" style="--p:${pct.toFixed(2)}%">
            <div class="cr-line"><i></i></div>
            <span class="cr-car" aria-hidden="true">${icon('car')}</span>
            <div class="cr-labels mono"><span>Início</span><span>${Math.round(pct)}% do caminho</span><span>🏁 Quitado</span></div>
          </div>
          ${atras.length ? `<p class="car-alert">${icon('clock')}${plural(atras.length, 'conta atrasada', 'contas atrasadas')} no carro. Marque como paga quando pagar.</p>` : ''}
        </div>
      </section>
      <section class="card car-table-card">
        <div class="card-head"><h2>${icon('list')}Pagamentos do carro</h2><span class="card-sub">toque em "Pendente" para marcar como pago · grava na planilha</span></div>
        <div class="toolbar">
          <div class="tabs tabs-line">${car.secs.map((s, i) => `<button class="tab ${i === CAR.sec ? 'active' : ''}" data-action="car-sec" data-i="${i}">${esc(cap(s.title.toLowerCase()).replace(/\(.*$/, '').trim())}<span class="count">${s.rows.filter((r) => r.pago).length}/${s.rows.filter((r) => r.valor || r.data || r.pago).length}</span></button>`).join('')}</div>
          <div class="seg-mini">${[['todas', 'Todas'], ['pendentes', 'A pagar'], ['pagas', 'Pagas']].map(([k, l]) => `<button class="${CAR.filtro === k ? 'on' : ''}" data-action="car-filtro" data-k="${k}">${l}</button>`).join('')}</div>
        </div>
        <div class="car-table" role="table">
          <div class="ct-row ct-head mono" role="row"><span>Nº</span><span>${uniform ? 'Vencimento' : 'Despesa'}</span><span class="r">Valor</span><span>Status</span><span></span></div>
          ${vis.length ? vis.map((r) => {
            const late = !r.pago && r.data && r.data < hoje;
            return `<div class="ct-row${r.pago ? ' is-paid' : ''}${late ? ' is-late' : ''}${nextRow && r.linha === nextRow.linha ? ' is-next' : ''}" role="row">
              <span class="mono ct-n">${esc(r.par || '—')}</span>
              <span class="ct-d">${uniform ? `<b class="mono">${r.data ? esc(dotDate(r.data)) : '—'}</b><small>${r.data ? esc(fmtKey(r.data, { weekday: 'short' })) : ''}${nextRow && r.linha === nextRow.linha ? ' · próxima' : late ? ' · atrasada' : ''}</small>` : `<b>${esc(r.desc)}</b><small class="mono">${r.data ? esc(dotDate(r.data)) : 'sem data'}</small>`}</span>
              <span class="mono r ct-v">${r.valor ? esc(brl(r.valor)) : '—'}</span>
              <span><button class="pay-toggle${r.pago ? ' on' : ''}" data-action="car-pay" data-aba="${esc(car.nome)}" data-linha="${r.linha}" data-col="${sec.cols.status + 1}" aria-pressed="${r.pago}"><i></i><span>${r.pago ? 'Pago' : late ? 'Atrasada' : 'Pendente'}</span></button></span>
              <span class="r"><button class="icon-btn" data-action="car-edit" data-aba="${esc(car.nome)}" data-linha="${r.linha}" data-sec="${CAR.sec}" aria-label="Editar">${icon('edit')}</button></span>
            </div>`;
          }).join('') : `<p class="hint" style="padding:18px 4px">Nada aqui com esse filtro.</p>`}
        </div>
        ${cut ? `<button class="ct-more mono" data-action="car-all">Mostrar todas (${cut + 12}) ↓</button>` : CAR.all && sec.rows.length > 14 ? `<button class="ct-more mono" data-action="car-all">Mostrar menos ↑</button>` : ''}
        <div class="car-foot">
          <button class="btn btn-sm" data-action="car-add" data-aba="${esc(car.nome)}">${icon('plus')}Adicionar despesa</button>
          <span class="hint">${vazias ? `${plural(vazias, 'linha vazia', 'linhas vazias')} na planilha escondida${vazias === 1 ? '' : 's'} · ` : ''}Pago = "Done" na planilha</span>
        </div>
      </section>`;
  }
  function carFind(abaNome) { const d = FIN.data; const aba = d && (d.abas || []).find((a) => a.nome === abaNome); return aba ? { aba, car: carParse(aba) } : null; }
  function carSet(abaNome, linha, col, valor) {
    const x = carFind(abaNome); if (!x) return;
    const r = x.aba.linhas[linha - 1]; if (!r) return;
    while (r.length < col) r.push('');
    r[col - 1] = valor;
  }
  async function carSave(body, okMsg) {
    try {
      const d = await finPost(body);
      if (!d.versao || d.versao < 2) { toast('A planilha ainda não aceita edições pelo app. Peça ao Claude para atualizar a ponte.', { error: true, ms: 7000 }); finLoad(true); return false; }
      if (okMsg) toast(okMsg);
      finRedraw(); return true;
    } catch (e) { toast('Não consegui gravar na planilha. Tente de novo.', { error: true }); finLoad(true); return false; }
  }
  function carForm(abaNome, linha, secIdx) {
    const x = carFind(abaNome); if (!x) return;
    const { car } = x;
    const isNew = !linha;
    let sec = car.secs[secIdx] || car.secs[0], row = null;
    if (!isNew) { for (const s of car.secs) { const r = s.rows.find((q) => q.linha === linha); if (r) { sec = s; row = r; break; } } if (!row) return; }
    const sug = isNew ? (() => { const last = sec.rows[sec.rows.length - 1]; return { desc: last ? last.desc : '', par: last && /^\d+$/.test(last.par) ? String(Number(last.par) + 1) : '' }; })() : null;
    openModal({
      title: isNew ? 'Adicionar despesa do carro' : `Editar ${row.par ? `parcela ${row.par}` : 'despesa'}`,
      body: `<div class="form-grid">
        ${isNew ? `<label class="field full"><span>Onde</span><select class="select" name="sec">${car.secs.map((s, i) => `<option value="${i}" ${s === sec ? 'selected' : ''}>${esc(cap(s.title.toLowerCase()))}</option>`).join('')}</select></label>` : ''}
        <label class="field full"><span>Descrição</span><input class="input" name="desc" maxlength="120" value="${esc(isNew ? sug.desc : row.desc)}" placeholder="Gasolina, lavagem, IPVA…"></label>
        <label class="field"><span>Valor (R$)</span><input class="input" name="valor" inputmode="decimal" value="${!isNew && row.valor ? esc(String(row.valor).replace('.', ',')) : ''}" placeholder="0,00"></label>
        <label class="field"><span>Parcela</span><input class="input" name="par" inputmode="numeric" maxlength="10" value="${esc(isNew ? sug.par : row.par)}" placeholder="1"></label>
        <label class="field"><span>Vencimento</span><input class="input" type="date" name="data" value="${esc(isNew ? todayKey() : row.data)}"></label>
        <label class="field"><span>Status</span><select class="select" name="status"><option value="Pendente">Pendente</option><option value="Done" ${!isNew && row.pago ? 'selected' : ''}>Pago</option></select></label>
      </div><p class="lead" style="margin:12px 0 0;font-size:13px">Grava direto na aba ${esc(car.nome)} da planilha.</p>`,
      submit: isNew ? 'Adicionar' : 'Salvar',
      onSubmit: (fd) => {
        const s = isNew ? (car.secs[Number(fd.get('sec'))] || sec) : sec;
        const valor = num(String(fd.get('valor') || '').replace(/\./g, '').replace('R$', '').trim(), 0);
        const parS = String(fd.get('par') || '').trim();
        const vals = { desc: String(fd.get('desc') || '').trim().slice(0, 120), valor: valor || '', par: /^\d+$/.test(parS) ? Number(parS) : parS, status: String(fd.get('status')) === 'Done' ? 'Done' : 'Pendente', data: toBrDate(String(fd.get('data') || '')) };
        if (isNew && !vals.desc) { toast('Escreva a descrição', { error: true }); return false; }
        const byCol = {};
        Object.entries(s.cols).forEach(([k, c]) => { if (c >= 0) byCol[c + 1] = vals[k]; });
        if (isNew) {
          const width = Math.max(...Object.keys(byCol).map(Number));
          const arr = Array.from({ length: width }, (_, i) => (byCol[i + 1] !== undefined ? byCol[i + 1] : ''));
          toast('Gravando na planilha…');
          carSave({ acao: 'inserir', aba: car.nome, apos: s.last, valores: arr }, `${vals.desc} adicionado`);
        } else {
          Object.entries(byCol).forEach(([c, v]) => carSet(car.nome, linha, Number(c), typeof v === 'number' ? String(v) : v));
          finRedraw();
          carSave({ acao: 'linha', aba: car.nome, linha, valores: byCol }, 'Salvo na planilha');
        }
      },
    });
  }

  function vFinancas(id) {
    if (id && id.startsWith('c/')) {
      const ok = finConectar(id.slice(2));
      history.replaceState(null, '', '#/financas');
      setTimeout(() => { toast(ok ? 'Planilha conectada neste aparelho' : 'Link de conexão inválido', { error: !ok }); if (ok) finLoad(); }, 0);
    }
    const c = finCfg();
    const head = (acts) => `<header class="page-head"><div><p class="eyebrow">Finanças</p><h1>Finanças</h1><p class="lead">Ao vivo da planilha ControleFinanceiro2026. Lance um gasto aqui ou mande no chat do Claude.</p></div><div class="head-actions">${acts}</div></header>`;
    if (!c) {
      return head('') + `<section class="card">${empty('lock', 'Conecte sua planilha', 'Os valores não ficam no site público. Abra o link de conexão que o Claude mandou no chat, ou cole o código aqui, uma vez em cada aparelho.', `<button class="btn btn-primary" data-action="fin-connect">${icon('plus')}Colar código</button>`, true)}</section>`;
    }
    if (!FIN.data) {
      if (!FIN.loading && !FIN.erro) setTimeout(() => finLoad(), 0);
      return head('') + `<section class="card">${FIN.erro ? empty('x', 'Não consegui ler a planilha', FIN.erro, `<button class="btn" data-action="fin-refresh">Tentar de novo</button>`, true) : empty('restore', 'Lendo a planilha…', 'Só um instante.', '', true)}</section>`;
    }
    const d = FIN.data, hoje = todayKey(), mesHoje = finMes(hoje);
    const meses = [...new Set([...d.despesas.map((x) => finMes(x.data)), ...d.lancamentos.map((x) => finMes(x.data)), mesHoje])].sort();
    const mes = FIN.mes && meses.includes(FIN.mes) ? FIN.mes : mesHoje;
    const contas = d.despesas.filter((x) => finMes(x.data) === mes);
    const lanc = d.lancamentos.filter((x) => finMes(x.data) === mes).sort((a, b) => b.data.localeCompare(a.data) || b.linha - a.linha);
    const soma = (a) => a.reduce((s, x) => s + (+x.valor || 0), 0);
    const pend = contas.filter((x) => !x.pago);
    const ult12 = meses.filter((m) => m <= mesHoje).slice(-12);
    const totM = ult12.map((m) => soma(d.despesas.filter((x) => finMes(x.data) === m)) + soma(d.lancamentos.filter((x) => finMes(x.data) === m)));
    const max = Math.max(1, ...totM);
    const porCat = {};
    lanc.forEach((x) => { const k = x.categoria || 'Outros'; porCat[k] = (porCat[k] || 0) + x.valor; });
    const porPag = {};
    lanc.forEach((x) => { const k = x.pagamento || '—'; porPag[k] = (porPag[k] || 0) + x.valor; });
    const atual = d.atualizado ? fmt(new Date(d.atualizado), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    const linha = (a, b, sub) => `<div class="fin-row"><div class="grow"><div class="list-title">${a}</div>${sub ? `<div class="list-sub">${sub}</div>` : ''}</div><strong>${b}</strong></div>`;
    const abas = d.abas || [];
    const cars = abas.filter(isCarTab), obras = abas.filter((a2) => !isCarTab(a2));
    const obra = obras[FIN.aba] || obras[0];
    const iMes = meses.indexOf(mes);
    return `<div class="fin-page">` + head(`<span class="card-sub">${FIN.loading ? 'atualizando…' : FIN.erro ? esc(FIN.erro) : `lido às ${esc(atual)}`}</span><button class="btn" data-action="fin-refresh" ${FIN.loading ? 'disabled' : ''}>${icon('restore')}Atualizar</button><button class="btn btn-primary" data-action="fin-new">${icon('plus')}Lançar gasto</button>`) + `
      <div class="toolbar"><div class="tabs">
        <button class="tab" data-action="fin-mes" data-m="${esc(meses[iMes - 1] || '')}" ${iMes <= 0 ? 'disabled' : ''} aria-label="Mês anterior">${icon('left')}</button>
        <button class="tab active">${esc(finMesNome(mes, true))}</button>
        <button class="tab" data-action="fin-mes" data-m="${esc(meses[iMes + 1] || '')}" ${iMes >= meses.length - 1 ? 'disabled' : ''} aria-label="Próximo mês">${icon('right')}</button>
        ${mes !== mesHoje ? `<button class="tab" data-action="fin-mes" data-m="${mesHoje}">Este mês</button>` : ''}
      </div></div>
      <div class="stats">
        ${stat('Contas do mês', brl(soma(contas)), 'file', 'blue', `<div class="stat-label" style="margin-top:2px">${plural(contas.length, 'conta', 'contas')} na aba Despesas</div>`)}
        ${stat('Gastos lançados', brl(soma(lanc)), 'zap', 'peach', `<div class="stat-label" style="margin-top:2px">${plural(lanc.length, 'lançamento', 'lançamentos')}</div>`)}
        ${stat('Falta pagar', brl(soma(pend)), 'clock', pend.length ? 'red' : 'green', `<div class="stat-label" style="margin-top:2px">${pend.length ? plural(pend.length, 'conta sem ✅', 'contas sem ✅') : 'tudo pago'}</div>`)}
      </div>
      <section class="card">
        <div class="card-head"><h2>${icon('calendar')}Últimos 12 meses</h2><span class="card-sub">contas + lançamentos</span></div>
        <div class="fin-bars">${ult12.map((m, i) => `<button class="fin-bar ${m === mes ? 'on' : ''}" data-action="fin-mes" data-m="${m}" title="${esc(finMesNome(m, true))}: ${esc(brl(totM[i]))}"><span class="fin-bar-v">${esc(Math.round(totM[i] / 100) / 10)}k</span><i style="height:${Math.max(3, totM[i] / max * 100)}%"></i><span class="fin-bar-l">${esc(finMesNome(m))}</span></button>`).join('')}</div>
      </section>
      <div class="grid-2">
        <section class="card">
          <div class="card-head"><h2>${icon('zap')}Lançamentos</h2><span class="card-sub">aba Lançamentos</span></div>
          ${lanc.length ? lanc.map((x) => linha(esc(x.desc), brl(x.valor), `${esc(fmtKey(x.data))} · ${esc(x.pagamento || '—')}${x.categoria ? ` · ${esc(x.categoria)}` : ''}${x.parcelas ? ` · ${esc(x.parcelas)}x` : ''}`)).join('') : empty('zap', 'Nada lançado neste mês', 'Use "Lançar gasto" ou mande no chat: "gastei 50 no Nubank no mercado".')}
          ${Object.keys(porCat).length ? `<div class="fin-split">${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><div class="goal-mini-top"><span>${esc(k)}</span><span>${esc(brl(v))}</span></div>${bar(v / soma(lanc) * 100)}</div>`).join('')}</div>` : ''}
          ${Object.keys(porPag).length > 1 ? `<div class="fin-chips">${Object.entries(porPag).map(([k, v]) => chip(`${k}: ${brl(v)}`, 'lavender')).join('')}</div>` : ''}
        </section>
        <section class="card">
          <div class="card-head"><h2>${icon('file')}Contas do mês</h2><span class="card-sub">aba Despesas</span></div>
          ${contas.length ? contas.map((x) => linha(`${x.pago ? '' : `<span class="dot" style="--cc:var(--c-red)"></span> `}${esc(x.desc)}`, brl(x.valor), [x.pago ? 'pago ✅' : 'a pagar', x.parcelas ? `${esc(x.parcelas)} parcelas restantes` : ''].filter(Boolean).join(' · '))).join('') : empty('file', 'Sem contas neste mês', 'A aba Despesas não tem linhas para este mês.')}
        </section>
      </div>
      ${cars.length ? `<div class="car-switch">${cars.length > 1 ? `<div class="tabs tabs-line">${cars.map((x, i) => `<button class="tab ${i === CAR.i ? 'active' : ''}" data-action="car-i" data-i="${i}">${icon('car')}${esc(carParse(x).name)}</button>`).join('')}</div>` : ''}</div>
      ${carPanel(cars[clamp(CAR.i, 0, cars.length - 1)])}` : ''}
      ${obras.length ? `<section class="card">
        <div class="card-head"><h2>${icon('archive')}Obras</h2><span class="card-sub">abas da planilha</span></div>
        <div class="toolbar" style="margin:0 0 12px"><div class="tabs tabs-line">${obras.map((a2, i) => `<button class="tab ${a2 === obra ? 'active' : ''}" data-action="fin-aba" data-i="${i}">${esc(a2.nome)}</button>`).join('')}</div></div>
        ${finTabela(obra.linhas)}
      </section>` : ''}</div>`;
  }

  const VIEWS = { caderno: vCaderno, hoje: vHoje, agenda: vAgenda, habitos: vHabitos, estudos: vEstudos, foco: vFoco, livros: vLivros, metas: vMetas, tarefas: vTarefas, viagens: vViagens, financas: vFinancas };
  const NAV = [['hoje', 'Visão Geral', 'home'], ['estudos', 'Estudos', 'cap'], ['financas', 'Finanças', 'wallet']];
  const NAV2 = [['agenda', 'Agenda', 'calendar'], ['habitos', 'Hábitos', 'checkCircle'], ['caderno', 'Caderno', 'notebook'], ['foco', 'Foco', 'timer'], ['livros', 'Livros', 'book'], ['tarefas', 'Tarefas', 'kanban'], ['metas', 'Metas', 'target'], ['viagens', 'Viagens', 'car']];
  const ROUTES = [...NAV, ...NAV2];
  const WIDE = ['agenda', 'tarefas', 'caderno', 'livros'];

  /* ---------------- logo ---------------- */
  // Visor de foco: anel com mira, um F e o ponto verde (o foco).
  const logoMark = (cls = '') => `<svg class="logo-mark ${cls}" viewBox="0 0 40 40" aria-hidden="true">
    <g class="lm-spin"><circle class="lm-ring" cx="20" cy="20" r="16.5" pathLength="100"/>
    <path class="lm-ticks" d="M20 .8v3.6M20 35.6v3.6M.8 20h3.6M35.6 20h3.6"/></g>
    <path class="lm-f" d="M15 27.5v-15h10.5M15 20h6.2" pathLength="100"/>
    <circle class="lm-halo" cx="26.2" cy="20" r="2.4"/><circle class="lm-dot" cx="26.2" cy="20" r="2.4"/></svg>`;

  /* ---------------- barra lateral em páginas ---------------- */
  const PAGE = {
    hoje: ['🏠', 'Início'], estudos: ['🎓', 'Estudos'], caderno: ['📓', 'Cadernos'], livros: ['📚', 'Livros'], foco: ['⏱️', 'Foco'],
    habitos: ['✅', 'Hábitos'], agenda: ['🗓️', 'Agenda'], tarefas: ['📋', 'Tarefas'], metas: ['🎯', 'Metas'],
    financas: ['💰', 'Finanças'], viagens: ['🧳', 'Viagens'],
  };
  const SB_GROUPS = [['Estudos', ['estudos', 'caderno', 'livros', 'foco']], ['Rotina', ['habitos', 'agenda', 'tarefas', 'metas']], ['Vida', ['financas', 'viagens']]];
  const jsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const jsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const SB = { open: jsGet('foco.sbOpen', { caderno: true }) || {}, collapsed: !!jsGet('foco.sbCollapsed', false) };

  function sbKids(page) {
    if (page === 'estudos') {
      const act = S.courses.filter((c) => courseStatus(c) === 'andamento').sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
      return (act.length ? act : S.courses).slice(0, 6).map((c) => ({ href: `#/estudos/${encodeURIComponent(c.id)}`, id: c.id, label: c.name, mark: `<i class="sb-dot" style="--cc:var(--c-${c.color})"></i>` }));
    }
    if (page === 'caderno') {
      return S.notebooks.map((n) => ({ href: `#/caderno/${encodeURIComponent(n.id)}`, id: n.id, label: n.name, mark: `<i class="sb-glyph" style="--cc:var(--c-${n.color})">${esc(nbGlyph(n))}</i>` }));
    }
    return [];
  }

  function renderSidebar() {
    const side = $('#side'); if (!side) return;
    const r = route();
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const old = $('.sb-scroll', side); const keep = old ? old.scrollTop : 0;
    const row = (p) => {
      const [emo, label] = PAGE[p]; const kids = sbKids(p); const open = !!SB.open[p] && kids.length > 0;
      const on = r.page === p, here = on && !r.id;
      return `<div class="sb-node${open ? ' open' : ''}">
        <div class="sb-line">
          ${kids.length ? `<button class="sb-caret" data-action="sb-tog" data-k="${p}" aria-label="${open ? 'Recolher' : 'Abrir'} ${esc(label)}" aria-expanded="${open}">${icon('chevronRight')}</button>` : '<span class="sb-caret-sp"></span>'}
          <a class="sb-row${here ? ' active' : on ? ' within' : ''}" href="#/${p}"${here ? ' aria-current="page"' : ''}><span class="sb-emo">${emo}</span><span class="sb-t">${esc(label)}</span>${p === 'foco' ? '<span class="nav-timer" id="nav-timer"></span>' : ''}</a>
        </div>
        ${open ? `<div class="sb-kids">${kids.map((k) => { const cur = on && r.id === k.id; return `<a class="sb-row sb-kid${cur ? ' active' : ''}" href="${k.href}"${cur ? ' aria-current="page"' : ''}>${k.mark}<span class="sb-t">${esc(k.label)}</span></a>`; }).join('')}</div>` : ''}
      </div>`;
    };
    const cur = S.settings.theme;
    const sw = (k, label) => `<button class="sw sw-${k}${cur === k ? ' on' : ''}" data-action="set-skin" data-skin="${k}" title="${label}" aria-label="Tema ${label}" aria-pressed="${cur === k}"><i></i></button>`;
    side.innerHTML = `
      <div class="sb-top">
        <a class="sb-ws" href="#/hoje" aria-label="Ir para o Início">${logoMark()}<span class="sb-ws-name"><b>Foco de ${esc(S.settings.name || 'você')}</b><small>minha vida, em páginas</small></span></a>
        <button class="sb-ico sb-hide" data-action="side-toggle" aria-label="Fechar barra lateral" title="Fechar barra lateral">${icon('chevronsLeft')}</button>
      </div>
      <div class="sb-scroll">
        <div class="sb-quick">
          <button class="sb-row" data-action="palette"><span class="sb-emo">${icon('search')}</span><span class="sb-t">Buscar</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd></button>
          <a class="sb-row${r.page === 'hoje' ? ' active' : ''}" href="#/hoje"${r.page === 'hoje' ? ' aria-current="page"' : ''}><span class="sb-emo">🏠</span><span class="sb-t">Início</span></a>
          <button class="sb-row" data-action="settings"><span class="sb-emo">${icon('sliders')}</span><span class="sb-t">Ajustes</span></button>
        </div>
        ${SB_GROUPS.map(([g, ps]) => `<div class="sb-sec"><div class="sb-label">${g}</div>${ps.map(row).join('')}</div>`).join('')}
      </div>
      <div class="sb-foot">
        <div class="sb-label">Tema</div>
        <div class="sb-skins">${Object.entries(SKINS).map(([k, s]) => sw(k, s.label)).join('')}${sw('system', 'Igual ao sistema')}</div>
      </div>`;
    const sc = $('.sb-scroll', side); if (sc) sc.scrollTop = keep;
  }

  function renderCrumbs() {
    const bar = $('#crumbbar'); if (!bar) return;
    const r = route(); const [emo, label] = PAGE[r.page] || PAGE.hoje;
    let sub = '';
    if (r.id && r.page === 'estudos') { const c = S.courses.find((x) => x.id === r.id); if (c) sub = c.name; }
    if (r.id && r.page === 'caderno') { const n = S.notebooks.find((x) => x.id === r.id); if (n) sub = n.name; }
    bar.innerHTML = `
      <button class="sb-ico cb-menu" data-action="side-toggle" aria-label="Abrir barra lateral" title="Abrir barra lateral">${icon('menu')}</button>
      <nav class="crumbs" aria-label="Você está em">
        <a href="#/hoje" class="crumb crumb-ws">${logoMark('xs')}<span>Foco de ${esc(S.settings.name || 'você')}</span></a>
        ${r.page !== 'hoje' ? `<span class="crumb-sep">/</span><a href="#/${r.page}" class="crumb${sub ? '' : ' cur'}">${emo} ${esc(label)}</a>` : ''}
        ${sub ? `<span class="crumb-sep">/</span><span class="crumb cur">${esc(sub)}</span>` : ''}
      </nav>
      <div class="cb-right">
        <span class="cb-date">${esc(fmt(today(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''))}</span>
        <button class="sb-ico" data-action="palette" aria-label="Buscar" title="Buscar">${icon('search')}</button>
        <button class="sb-ico" data-action="toggle-theme" aria-label="Alternar claro e escuro" title="Alternar claro e escuro">${icon(resolvedTheme() === 'dark' ? 'sun' : 'moon')}</button>
      </div>`;
  }

  function placeNavInk() {
    const ink = $('.nav-ink'); if (!ink) return;
    const a = $('.nav-main .nav-item.active');
    if (!a) { ink.style.opacity = '0'; return; }
    ink.style.opacity = '1';
    ink.style.transform = `translateX(${a.offsetLeft}px)`;
    ink.style.width = `${a.offsetWidth}px`;
    const s = $('.tb-index .nav-item.active');
    if (s && s.scrollIntoView && s.parentNode.scrollWidth > s.parentNode.clientWidth) {
      const nav = s.parentNode; nav.scrollTo({ left: s.offsetLeft - nav.clientWidth / 2 + s.offsetWidth / 2, behavior: 'smooth' });
    }
  }
  window.addEventListener('resize', placeNavInk);
  window.addEventListener('scroll', () => {
    const p = $('#tb-progress'); if (!p) return;
    const h = document.documentElement.scrollHeight - innerHeight;
    p.style.transform = `scaleX(${h > 0 ? clamp(scrollY / h, 0, 1) : 0})`;
    document.body.classList.toggle('scrolled', scrollY > 8);
  }, { passive: true });

  /* ---------------- efeitos ---------------- */
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let revealIO = null;
  function fxEnter(root) {
    if (!root) return;
    // entrada em cascata dos blocos da página
    const blocks = [];
    const collect = (el) => [...el.children].forEach((c) => {
      if (c.classList.contains('grid-2') || c.classList.contains('fin-page') || c.classList.contains('stack')) collect(c); else blocks.push(c);
    });
    collect(root);
    if (!reduceMotion() && 'IntersectionObserver' in window && !root.querySelector('.nb-editor')) {
      if (revealIO) revealIO.disconnect();
      revealIO = new IntersectionObserver((ents) => ents.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
      }), { rootMargin: '0px 0px -4% 0px' });
      let k = 0;
      blocks.forEach((el) => {
        const r = el.getBoundingClientRect();
        el.classList.add('reveal');
        el.style.setProperty('--rd', `${r.top < innerHeight ? Math.min(k++, 8) * 70 : 0}ms`);
        revealIO.observe(el);
      });
    }
    // números que sobem
    $$('[data-count]', root).forEach((el) => {
      const to = Number(el.dataset.count); if (!isFinite(to) || reduceMotion()) return;
      const dec = Number(el.dataset.dec || 0), t0 = performance.now(), dur = 1200;
      const fmtN = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      const step = (now) => {
        const q = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - q, 4);
        el.textContent = fmtN(to * e);
        if (q < 1) requestAnimationFrame(step);
      };
      el.textContent = fmtN(0); requestAnimationFrame(step);
    });
    // título que se monta letra a letra
    $$('[data-split]', root).forEach((el) => {
      if (reduceMotion()) return;
      let i = 0;
      const walk = (node) => {
        [...node.childNodes].forEach((c) => {
          if (c.nodeType === 3) {
            const frag = document.createDocumentFragment();
            for (const ch of c.textContent) {
              const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
              s.style.setProperty('--d', `${i++ * 26}ms`); frag.appendChild(s);
            }
            c.replaceWith(frag);
          } else if (c.nodeType === 1) walk(c);
        });
      };
      walk(el); el.classList.add('split');
    });
    // texto que se "decodifica"
    $$('[data-scramble]', root).forEach((el) => {
      if (reduceMotion()) return;
      const final = el.textContent, glyphs = '01/\\_<>#%+*';
      let f = 0;
      const run = () => {
        f++;
        el.textContent = [...final].map((ch, i) => (ch === ' ' || i < f * 1.8 ? ch : glyphs[(i * 7 + f) % glyphs.length])).join('');
        if (f * 1.8 < final.length) setTimeout(run, 26); else el.textContent = final;
      };
      run();
    });
  }
  // luz que segue o cursor nos cartões
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest && e.target.closest('.card, .kpi, .car-stage');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
  function tickClock() {
    const el = $('#tb-clock'); if (!el) return;
    const d = new Date();
    el.textContent = `SP ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  setInterval(tickClock, 1000);

  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [page, ...rest] = h.split('/');
    const ok = ROUTES.some((n) => n[0] === page);
    return { page: ok ? page : 'hoje', id: ok && rest.length ? rest.join('/') : null };
  }
  let lastDay = todayKey();
  function render() {
    const r = route();
    const key = `${r.page}/${r.id || ''}`;
    const navPage = r.page;
    $$('.nav-item[data-route]').forEach((a) => {
      const on = a.dataset.route === navPage;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const changed = key !== ui.lastRoute;
    if (NB.saveT && (r.page !== 'caderno' || r.id !== NB.id)) flushInk();
    if (r.page !== 'caderno' || r.id !== NB.id) { NB.touches.clear(); NB.pinch = null; }
    if (!(r.page === 'caderno' && r.id)) document.body.classList.remove('nb-focus');
    NB.g = null; NB.flip = null;
    const active = document.activeElement;
    const activeId = active && active.id && $('#main').contains(active) ? active.id : null;
    let html;
    try { html = VIEWS[r.page](r.id); }
    catch (e) { console.error(e); html = empty('x', 'Algo deu errado nesta tela', String(e && e.message || e), '', true); }
    const meta = PAGE[r.page];
    const cover = !r.id && meta ? `<div class="pg-cover cv-${r.page}" aria-hidden="true"></div>` : '';
    const hr = new Date().getHours();
    const emo = r.page === 'hoje' ? (hr >= 6 && hr < 18 ? '☀️' : '🌙') : meta && meta[0];
    const pgIcon = !r.id && meta ? `<div class="pg-icon" aria-hidden="true">${emo}</div>` : '';
    $('#main').innerHTML = `${cover}<div class="page page-${r.page}${WIDE.includes(r.page) ? ' wide' : ''}${changed ? ' enter' : ''}${cover ? ' has-cover' : ''}">${pgIcon}${html}</div>`;
    document.body.classList.remove('side-open');
    renderSidebar(); renderCrumbs();
    if (changed) fxEnter($('#main .page'));
    if (r.page === 'viagens') tripPaint();
    if (r.page === 'financas' && changed && finCfg() && FIN.data) setTimeout(() => finLoad(true), 0);
    if (changed) { ui.lastRoute = key; window.scrollTo(0, 0); }
    if (r.page === 'caderno' && r.id && notebookById(r.id)) mountNotebook();
    const focusId = ui.refocus || activeId;
    ui.refocus = null;
    if (focusId) { const el = document.getElementById(focusId); if (el) el.focus({ preventScroll: true }); }
    lastDay = todayKey();
    tick();
  }

  // Atualiza só o relógio, sem redesenhar a página
  function tick() {
    if (T.status === 'running' && elapsed() >= T.duration) { timerFinish(); return; }
    const rem = remaining();
    const timeEl = $('#timer-time');
    if (timeEl) timeEl.textContent = fmtClock(rem);
    const arc = $('#timer-arc');
    if (arc) { const C = 2 * Math.PI * 140; arc.setAttribute('stroke-dashoffset', (C * (1 - clamp(elapsed() / T.duration, 0, 1))).toFixed(2)); }
    const nav = $('#nav-timer');
    if (nav) {
      nav.textContent = T.status === 'idle' ? '' : fmtClock(rem);
      nav.classList.toggle('paused', T.status === 'paused');
    }
    document.title = T.status === 'running' ? `${fmtClock(rem)} · ${T.mode === 'focus' ? 'Foco' : 'Pausa'}` : 'Foco · minha vida';
    if (todayKey() !== lastDay) render(); // virou o dia com o app aberto
  }

  /* ---------------- toasts ---------------- */
  function toast(msg, { action, onAction, error = false, ms = 4200 } = {}) {
    const root = $('#toasts');
    const el = document.createElement('div');
    el.className = `toast${error ? ' error' : ''}`;
    el.innerHTML = `${icon(error ? 'x' : 'check')}<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
    let gone = false;
    const close = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 260); };
    if (action) el.querySelector('button').addEventListener('click', () => { close(); onAction && onAction(); });
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    setTimeout(close, action ? ms + 2000 : ms);
  }

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  let modalDownOnBackdrop = false;
  function openModal({ title, body, submit = 'Salvar', onSubmit, extra = '', danger = false, wide = false, onOpen }) {
    modal.className = `modal${wide ? ' modal-wide' : ''}`;
    modal.innerHTML = `<form class="modal-card" novalidate>
      <header class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close aria-label="Fechar">${icon('x')}</button></header>
      <div class="modal-body">${body}</div>
      <footer class="modal-foot">${extra}<span class="spacer"></span><button type="button" class="btn" data-close>${onSubmit ? 'Cancelar' : 'Fechar'}</button>${onSubmit ? `<button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(submit)}</button>` : ''}</footer>
    </form>`;
    const form = modal.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      // validação simples dos campos obrigatórios
      const bad = $$('[required]', form).find((el) => !String(el.value).trim());
      if (bad) { bad.focus(); bad.style.borderColor = 'var(--c-red)'; return; }
      if (!onSubmit) return closeModal();
      const ok = onSubmit(new FormData(form), form);
      if (ok !== false) closeModal();
    });
    $$('[data-close]', modal).forEach((b) => b.addEventListener('click', closeModal));
    if (!modal.open) modal.showModal();
    onOpen && onOpen(form);
    const first = form.querySelector('.modal-body input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=file]), .modal-body textarea, .modal-body select');
    if (first) setTimeout(() => {
      const a = document.activeElement;
      if (a && a !== modal && a !== form && modal.contains(a) && a.matches('input, textarea, select')) return; // usuário já está digitando
      first.focus(); if (first.select && first.type !== 'date' && first.type !== 'number') first.select();
    }, 30);
  }
  function closeModal() { if (modal.open) modal.close(); modal.innerHTML = ''; }
  modal.addEventListener('mousedown', (e) => { modalDownOnBackdrop = e.target === modal; });
  modal.addEventListener('click', (e) => { if (e.target === modal && modalDownOnBackdrop) closeModal(); });
  modal.addEventListener('close', () => { modal.innerHTML = ''; });
  function confirmModal(title, text, label, onYes) {
    openModal({ title, body: `<p class="lead" style="margin:0">${esc(text)}</p>`, submit: label, danger: true, onSubmit: () => { onYes(); } });
  }

  const colorPicker = (sel) => `<div class="swatches">${COLORS.map((c) => `<label class="swatch" title="${COLOR_NAMES[c]}"><input type="radio" name="color" value="${c}" ${c === sel ? 'checked' : ''} aria-label="${COLOR_NAMES[c]}"><i style="--sw:var(--c-${c})"></i></label>`).join('')}</div>`;

  /* ---------------- formulários ---------------- */
  function habitForm(h) {
    const isNew = !h;
    h = h || { name: '', emoji: '✨', color: COLORS[S.habits.length % COLORS.length], days: [0, 1, 2, 3, 4, 5, 6], link: null };
    const emojis = ['📚', '📖', '🏋️', '🏃', '🧘', '💧', '🥗', '😴', '✍️', '🧠', '🇺🇸', '💻', '🙏', '🎸', '🚭', '💰'];
    openModal({
      title: isNew ? 'Novo hábito' : 'Editar hábito',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Nome</span><input class="input" name="name" required maxlength="80" value="${esc(h.name)}" placeholder="Ex.: Estudar inglês"></label>
          <div class="field full"><span>Emoji</span><input class="input" name="emoji" id="emoji-input" maxlength="8" value="${esc(h.emoji)}" style="width:90px;font-size:20px;text-align:center">
            <div class="emoji-row">${emojis.map((e) => `<button type="button" data-action="pick-emoji" data-e="${e}" aria-label="Usar ${e}">${e}</button>`).join('')}</div></div>
          <div class="field full"><span>Cor</span>${colorPicker(h.color)}</div>
          <div class="field full"><span>Dias da semana</span><div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="days" value="${d}" ${h.days.includes(d) ? 'checked' : ''}><span>${WD_SHORT[d]}</span></label>`).join('')}</div><small>Nos outros dias o hábito fica "de folga" e não quebra a sequência.</small></div>
          <label class="field full"><span>Marcar sozinho quando…</span><select class="select" name="link">
            <option value="">Nunca (marco manualmente)</option>
            <option value="study" ${h.link === 'study' ? 'selected' : ''}>Eu registrar uma sessão de estudo</option>
            <option value="reading" ${h.link === 'reading' ? 'selected' : ''}>Eu atualizar a página de um livro</option>
          </select></label>
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-ghost" data-action="archive-habit" data-id="${h.id}">${icon('archive')}Arquivar</button><button type="button" class="btn btn-danger" data-action="delete-habit" data-id="${h.id}">${icon('trash')}Apagar</button>`,
      onSubmit: (fd) => {
        const days = fd.getAll('days').map(Number);
        const data = { name: String(fd.get('name')).trim().slice(0, 80), emoji: String(fd.get('emoji') || '').trim() || '✅', color: colorOk(fd.get('color')), days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], link: fd.get('link') || null };
        if (!data.name) return false;
        commit(() => {
          if (isNew) S.habits.push({ id: uid(), archived: false, createdAt: todayKey(), ...data });
          else Object.assign(habitById(h.id), data);
        });
        toast(isNew ? 'Hábito criado' : 'Hábito atualizado');
      },
    });
  }

  function courseForm(c) {
    const isNew = !c;
    c = c || { name: '', category: '', color: COLORS[(S.courses.length + 1) % COLORS.length], status: 'auto', cover: '' };
    const cats = [...new Set(['Faculdade', 'MBA', 'Idioma', 'Bootcamp', 'Curso Técnico', 'Marketing', 'Vendas', 'Organização', 'Aulas Avulsas', ...S.courses.map((x) => x.category).filter(Boolean)])];
    openModal({
      title: isNew ? 'Novo curso' : 'Editar curso',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Nome do curso</span><input class="input" name="name" required maxlength="140" value="${esc(c.name)}" placeholder="Ex.: MBA em Gestão"></label>
          <label class="field"><span>Categoria</span><input class="input" name="category" list="cat-list" maxlength="60" value="${esc(c.category)}" placeholder="Faculdade, Idioma…"><datalist id="cat-list">${cats.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
          <label class="field"><span>Status</span><select class="select" name="status">
            <option value="auto" ${c.status === 'auto' ? 'selected' : ''}>Automático (pelas aulas)</option>
            ${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select></label>
          <div class="field full"><span>Cor</span>${colorPicker(c.color)}</div>
          ${coverField(c.cover, courseBanner({ ...c, name: c.name || 'Curso' }, 'sm'))}
          ${isNew ? `<label class="field full"><span>Aulas (opcional, uma por linha)</span><textarea class="input" name="lessons" rows="5" placeholder="Aula 1 - Introdução&#10;Aula 2 - …"></textarea></label>` : ''}
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-danger" data-action="delete-course" data-id="${c.id}">${icon('trash')}Apagar curso</button>`,
      onOpen: (form) => wireCover(form, 720, (v) => courseBanner({ ...c, name: form.querySelector('input[name=name]').value || 'Curso', color: (form.querySelector('input[name=color]:checked') || {}).value || c.color, cover: v }, 'sm')),
      onSubmit: (fd) => {
        const data = { name: String(fd.get('name')).trim().slice(0, 140), category: String(fd.get('category') || '').trim().slice(0, 60), color: colorOk(fd.get('color')), status: String(fd.get('status') || 'auto'), cover: coverOk(String(fd.get('cover') || '')) };
        if (!data.name) return false;
        let newId = null;
        commit(() => {
          if (isNew) {
            newId = uid();
            const lessons = String(fd.get('lessons') || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 1000).map((title) => ({ id: uid(), title: title.slice(0, 300), done: false, doneAt: null }));
            S.courses.push({ id: newId, notes: '', createdAt: todayKey(), lessons, ...data });
          } else Object.assign(courseById(c.id), data);
        });
        toast(isNew ? 'Curso criado' : 'Curso atualizado');
        if (newId) location.hash = `#/estudos/${encodeURIComponent(newId)}`;
      },
    });
  }

  // Lê uma imagem escolhida pelo usuário e reduz para caber no navegador
  function imageToDataURL(file, max = 360) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) { rej(new Error('Escolha um arquivo de imagem')); return; }
      if (file.size > 25 * 1024 * 1024) { rej(new Error('Imagem grande demais')); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * sc)); c.height = Math.max(1, Math.round(img.naturalHeight * sc));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Não consegui abrir essa imagem')); };
      img.src = url;
    });
  }
  const coverField = (value, preview) => `<div class="field full"><span>Capa</span><div class="cover-pick" id="cover-pick">
      <div class="cover-preview" id="cover-preview">${preview}</div>
      <div class="cover-actions">
        <label class="btn btn-sm file-btn">${icon('image')}Escolher imagem<input type="file" accept="image/*" id="cover-file"></label>
        <button type="button" class="btn btn-sm btn-ghost" id="cover-clear" ${value ? '' : 'hidden'}>Remover capa</button>
        <small class="hint">Pode arrastar uma imagem para cá. Ela fica salva no app.</small>
        <input type="hidden" name="cover" value="${esc(value || '')}">
      </div></div></div>`;
  function wireCover(form, max, render) {
    const input = form.querySelector('input[name=cover]'), file = $('#cover-file', form), clear = $('#cover-clear', form), pick = $('#cover-pick', form);
    const set = (v) => { input.value = v; $('#cover-preview', form).innerHTML = render(v); clear.hidden = !v; };
    const use = async (f) => { try { set(await imageToDataURL(f, max)); } catch (e) { toast(e.message, { error: true }); } };
    file.addEventListener('change', () => { use(file.files && file.files[0]); file.value = ''; });
    clear.addEventListener('click', () => set(''));
    pick.addEventListener('dragover', (e) => { e.preventDefault(); pick.classList.add('drag'); });
    pick.addEventListener('dragleave', () => pick.classList.remove('drag'));
    pick.addEventListener('drop', (e) => { e.preventDefault(); pick.classList.remove('drag'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) use(f); });
  }

  function bookForm(b) {
    const isNew = !b;
    b = b || { title: '', author: '', category: '', status: ui.bookFilter === 'lido' ? 'lido' : ui.bookFilter === 'quero' ? 'quero' : 'lendo', pagesRead: 0, pagesTotal: '', start: '', end: '', rating: 0, notes: '', cover: '' };
    const cats = [...new Set(['Autoajuda', 'Ciência', 'História', 'Marketing', 'Religião', 'Vendas', 'Ficção', 'Negócios', ...S.books.map((x) => x.category).filter(Boolean)])];
    openModal({
      title: isNew ? 'Novo livro' : 'Editar livro',
      wide: true,
      body: `
        <div class="form-grid">
          <label class="field full"><span>Título</span><input class="input" name="title" required maxlength="200" value="${esc(b.title)}"></label>
          <label class="field"><span>Autor</span><input class="input" name="author" maxlength="120" value="${esc(b.author)}"></label>
          <label class="field"><span>Categoria</span><input class="input" name="category" list="bcat-list" maxlength="60" value="${esc(b.category)}"><datalist id="bcat-list">${cats.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
          <div class="field full"><span>Status</span><div class="seg">${Object.entries(BOOK_STATUS).map(([k, [l]]) => `<label><input type="radio" name="status" value="${k}" ${b.status === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
          <label class="field"><span>Página atual</span><input class="input" type="number" min="0" inputmode="numeric" name="pagesRead" value="${esc(b.pagesRead || 0)}"></label>
          <label class="field"><span>Total de páginas</span><input class="input" type="number" min="0" inputmode="numeric" name="pagesTotal" value="${esc(b.pagesTotal || '')}"></label>
          <label class="field"><span>Início</span><input class="input" type="date" name="start" value="${esc(b.start)}"></label>
          <label class="field"><span>Término</span><input class="input" type="date" name="end" value="${esc(b.end)}"></label>
          <div class="field full"><span>Nota</span><div class="star-input" id="star-input">${[1, 2, 3, 4, 5].map((i) => `<label class="${i <= b.rating ? 'on' : ''}" data-n="${i}"><input type="radio" name="rating" value="${i}" ${i === b.rating ? 'checked' : ''} aria-label="${i} estrelas">${icon('star')}</label>`).join('')}<input type="radio" name="rating" value="0" ${!b.rating ? 'checked' : ''} hidden></div></div>
          <label class="field full"><span>Anotações</span><textarea class="input" name="notes" rows="3" placeholder="Ideias, citações…">${esc(b.notes)}</textarea></label>
          ${coverField(b.cover, bookCoverEl({ ...b, title: b.title || 'Livro' }, 'sm'))}
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-danger" data-action="delete-book" data-id="${b.id}">${icon('trash')}Apagar</button>`,
      onOpen: (form) => {
        wireCover(form, 420, (v) => bookCoverEl({ ...b, title: form.querySelector('input[name=title]').value || 'Livro', category: form.querySelector('input[name=category]').value, cover: v }, 'sm'));
        const si = $('#star-input', form);
        si.addEventListener('click', (e) => {
          const lab = e.target.closest('label[data-n]'); if (!lab) return;
          e.preventDefault();
          const n = Number(lab.dataset.n), cur = Number((form.querySelector('input[name=rating]:checked') || {}).value || 0);
          const val = n === cur ? 0 : n;
          form.querySelector(`input[name=rating][value="${val}"]`).checked = true;
          $$('label[data-n]', si).forEach((l) => l.classList.toggle('on', Number(l.dataset.n) <= val));
        });
      },
      onSubmit: (fd) => {
        const title = String(fd.get('title')).trim().slice(0, 200);
        if (!title) return false;
        const data = {
          title, author: String(fd.get('author') || '').trim().slice(0, 120), category: String(fd.get('category') || '').trim().slice(0, 60),
          status: String(fd.get('status') || 'quero'), pagesRead: Math.max(0, Math.round(num(fd.get('pagesRead')))), pagesTotal: Math.max(0, Math.round(num(fd.get('pagesTotal')))),
          start: isKey(fd.get('start')) ? fd.get('start') : '', end: isKey(fd.get('end')) ? fd.get('end') : '', rating: clamp(Math.round(num(fd.get('rating'))), 0, 5), notes: String(fd.get('notes') || ''),
          cover: coverOk(String(fd.get('cover') || '')),
        };
        if (data.start && data.end && data.end < data.start) { toast('O término não pode ser antes do início', { error: true }); return false; }
        commit(() => {
          if (isNew) { const nb = { id: uid(), createdAt: todayKey(), ...data }; reconcileBook(nb, data.status === 'lido' ? 'lido' : null); S.books.push(nb); }
          else {
            const ob = bookById(b.id); const prev = ob.status; const prevPages = ob.pagesRead;
            Object.assign(ob, data); reconcileBook(ob, prev);
            if (ob.pagesRead > prevPages) autoCheck('reading');
          }
        });
        toast(isNew ? 'Livro adicionado' : 'Livro atualizado');
      },
    });
  }

  function pagesForm(b) {
    openModal({
      title: 'Atualizar leitura',
      body: `<p class="lead" style="margin:0"><strong style="color:var(--text)">${esc(b.title)}</strong>${b.author ? ` · ${esc(b.author)}` : ''}</p>
        <div class="form-grid">
          <label class="field"><span>Estou na página</span><input class="input" type="number" min="0" inputmode="numeric" name="pagesRead" value="${b.pagesRead}" required></label>
          <label class="field"><span>Total de páginas</span><input class="input" type="number" min="0" inputmode="numeric" name="pagesTotal" value="${b.pagesTotal || ''}"></label>
        </div>
        <div class="emoji-row" style="margin:0">${[10, 20, 30, 50].map((n) => `<button type="button" class="btn btn-sm" style="width:auto;font-size:13px" data-action="pages-plus" data-n="${n}">+${n}</button>`).join('')}</div>`,
      onSubmit: (fd) => {
        const ob = bookById(b.id); if (!ob) return;
        const prev = ob.status, before = ob.pagesRead;
        commit(() => {
          ob.pagesTotal = Math.max(0, Math.round(num(fd.get('pagesTotal'), ob.pagesTotal)));
          ob.pagesRead = Math.max(0, Math.round(num(fd.get('pagesRead'), ob.pagesRead)));
          reconcileBook(ob, prev);
          if (ob.pagesRead > before) autoCheck('reading');
        });
        if (ob.status === 'lido' && prev !== 'lido') toast(`🎉 Você terminou "${ob.title}"!`);
        else toast(ob.pagesRead > before ? `+${ob.pagesRead - before} páginas registradas` : 'Leitura atualizada');
      },
    });
  }

  function goalForm(g) {
    const isNew = !g;
    g = g || { title: '', year: ui.goalYear || new Date().getFullYear(), kind: 'books', target: 12, current: 0, habitId: activeHabits()[0]?.id || null };
    const hs = activeHabits();
    openModal({
      title: isNew ? 'Nova meta' : 'Editar meta',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Meta</span><input class="input" name="title" required maxlength="140" value="${esc(g.title)}" placeholder="Ex.: Ler 12 livros"></label>
          <label class="field"><span>Ano</span><input class="input" type="number" name="year" min="2000" max="2100" value="${g.year}" required></label>
          <label class="field"><span>Como medir</span><select class="select" name="kind" id="goal-kind">${Object.entries(GOAL_KINDS).map(([k, l]) => `<option value="${k}" ${g.kind === k ? 'selected' : ''}>${k === 'manual' ? 'Manual (eu atualizo)' : `Automático · ${l}`}</option>`).join('')}</select></label>
          <label class="field full" id="goal-habit-field"><span>Hábito</span><select class="select" name="habitId">${hs.map((h) => `<option value="${h.id}" ${g.habitId === h.id ? 'selected' : ''}>${esc(h.emoji)} ${esc(h.name)}</option>`).join('') || '<option value="">Crie um hábito primeiro</option>'}</select></label>
          <label class="field"><span>Alvo</span><input class="input" type="number" name="target" min="1" step="any" value="${g.target}" required></label>
          <label class="field" id="goal-current-field"><span>Progresso atual</span><input class="input" type="number" name="current" min="0" step="any" value="${g.current}"></label>
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-danger" data-action="delete-goal" data-id="${g.id}">${icon('trash')}Apagar</button>`,
      onOpen: (form) => {
        const sel = $('#goal-kind', form);
        const sync = () => { $('#goal-habit-field', form).hidden = sel.value !== 'habit'; $('#goal-current-field', form).hidden = sel.value !== 'manual'; };
        sel.addEventListener('change', sync); sync();
      },
      onSubmit: (fd) => {
        const data = {
          title: String(fd.get('title')).trim().slice(0, 140), year: Math.round(num(fd.get('year'), new Date().getFullYear())),
          kind: String(fd.get('kind')), target: Math.max(1, num(fd.get('target'), 1)), current: Math.max(0, num(fd.get('current'))),
          habitId: fd.get('kind') === 'habit' ? (fd.get('habitId') || null) : null,
        };
        if (!data.title) return false;
        if (data.kind === 'habit' && !data.habitId) { toast('Escolha um hábito', { error: true }); return false; }
        commit(() => { if (isNew) S.goals.push({ id: uid(), ...data }); else Object.assign(S.goals.find((x) => x.id === g.id), data); ui.goalYear = data.year; });
        toast(isNew ? 'Meta criada' : 'Meta atualizada');
      },
    });
  }

  function taskForm(t) {
    const isNew = !t;
    t = t || { title: '', due: '', priority: 'media', tag: '', notes: '', status: 'todo' };
    const tags = [...new Set(S.tasks.map((x) => x.tag).filter(Boolean))];
    openModal({
      title: isNew ? 'Nova tarefa' : 'Editar tarefa',
      body: `
        <div class="form-grid">
          <label class="field full"><span>Tarefa</span><input class="input" name="title" required maxlength="300" value="${esc(t.title)}" placeholder="O que precisa ser feito?"></label>
          <label class="field"><span>Prazo</span><input class="input" type="date" name="due" value="${esc(t.due)}"></label>
          <label class="field"><span>Prioridade</span><select class="select" name="priority">${[['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([k, l]) => `<option value="${k}" ${t.priority === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="field"><span>Etiqueta</span><input class="input" name="tag" list="tag-list" maxlength="40" value="${esc(t.tag)}" placeholder="Faculdade, Trabalho…"><datalist id="tag-list">${tags.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
          <label class="field"><span>Coluna</span><select class="select" name="status">${[['todo', 'A fazer'], ['doing', 'Fazendo'], ['done', 'Feito']].map(([k, l]) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="field full"><span>Notas</span><textarea class="input" name="notes" rows="3">${esc(t.notes)}</textarea></label>
        </div>`,
      extra: isNew ? '' : `<button type="button" class="btn btn-danger" data-action="delete-task" data-id="${t.id}">${icon('trash')}Apagar</button>`,
      onSubmit: (fd) => {
        const status = String(fd.get('status'));
        const data = { title: String(fd.get('title')).trim().slice(0, 300), due: isKey(fd.get('due')) ? fd.get('due') : '', priority: String(fd.get('priority')), tag: String(fd.get('tag') || '').trim().slice(0, 40), notes: String(fd.get('notes') || ''), status };
        if (!data.title) return false;
        commit(() => {
          if (isNew) S.tasks.push({ id: uid(), createdAt: Date.now(), doneAt: status === 'done' ? todayKey() : '', ...data });
          else { const ot = S.tasks.find((x) => x.id === t.id); if (ot.status !== 'done' && status === 'done') ot.doneAt = todayKey(); if (status !== 'done') ot.doneAt = ''; Object.assign(ot, data); }
        });
        toast(isNew ? 'Tarefa criada' : 'Tarefa atualizada');
      },
    });
  }

  function manualSessionForm() {
    openModal({
      title: 'Registrar estudo',
      body: `
        <div class="form-grid">
          <label class="field"><span>Minutos</span><input class="input" type="number" name="minutes" min="1" max="1440" value="30" required></label>
          <label class="field"><span>Dia</span><input class="input" type="date" name="date" value="${todayKey()}" max="${todayKey()}" required></label>
          <label class="field full"><span>Curso</span><select class="select" name="courseId"><option value="">Estudo livre</option>${S.courses.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field full"><span>Nota (opcional)</span><input class="input" name="note" maxlength="200" placeholder="O que estudou?"></label>
        </div>`,
      onSubmit: (fd) => {
        const m = Math.round(num(fd.get('minutes'))); const date = String(fd.get('date'));
        if (m < 1 || m > 1440) { toast('Informe entre 1 e 1440 minutos', { error: true }); return false; }
        if (!isKey(date) || date > todayKey()) { toast('Escolha uma data até hoje', { error: true }); return false; }
        commit(() => addSession(m, fd.get('courseId') || null, date, String(fd.get('note') || '').trim()));
        toast(`${fmtMin(m)} registrados`);
      },
    });
  }

  function settingsForm() {
    const s = S.settings;
    openModal({
      title: 'Ajustes',
      wide: true,
      body: `
        <div class="settings-section">
          <h4>Você</h4>
          <div class="form-grid">
            <label class="field"><span>Como te chamo</span><input class="input" name="name" maxlength="40" value="${esc(s.name)}"></label>
            <label class="field"><span>Meta semanal de estudo (horas)</span><input class="input" type="number" name="weeklyGoal" min="0" max="168" step="0.5" value="${Math.round((s.weeklyGoal / 60) * 10) / 10}"></label>
          </div>
        </div>
        <div class="settings-section">
          <h4>Tema</h4>
          <div class="skin-pick">${[...Object.entries(SKINS), ['system', { label: 'Sistema', note: 'segue o aparelho' }]].map(([k, sk]) => `<label class="skin-opt"><input type="radio" name="theme" value="${k}" ${s.theme === k ? 'checked' : ''}><span class="skin-prev sp-${k}"><i></i><b></b><b></b><b></b></span><span class="skin-l"><b>${sk.label}</b><small>${sk.note}</small></span></label>`).join('')}</div>
        </div>
        <div class="settings-section">
          <h4>Notificações</h4>
          <p class="hint">Avisa quando uma sessão de foco termina com o app em segundo plano.</p>
          <div class="settings-actions"><button type="button" class="btn btn-sm" data-action="ask-notify">${icon('zap')}${'Notification' in window && Notification.permission === 'granted' ? 'Notificações ativadas' : 'Ativar notificações'}</button></div>
        </div>
        <div class="settings-section">
          <h4>Seus dados</h4>
          <p class="hint">Tudo fica salvo só neste navegador, neste computador. Exporte um backup de vez em quando. Limpar os dados do navegador apaga o app.</p>
          <div class="settings-actions">
            <button type="button" class="btn btn-sm" data-action="export">${icon('download')}Exportar backup</button>
            <label class="btn btn-sm file-btn">${icon('upload')}Restaurar backup<input type="file" accept=".json,application/json" data-file="import-json"></label>
          </div>
          ${window.FOCO_NOTION ? `<p class="hint">Histórico do Notion ${s.notionImport ? 'já importado' : 'ainda não importado'}. Puxar de novo só acrescenta o que faltar, sem duplicar.</p>
          <div class="settings-actions"><button type="button" class="btn btn-sm" data-action="notion-sync">${icon('restore')}Puxar histórico do Notion</button></div>` : ''}
          <p class="hint">Importar do Notion: no Notion, abra o banco de Livros ou de Cursos, clique em ••• › Exportar › Markdown &amp; CSV, e escolha o arquivo .csv aqui.</p>
          <div class="settings-actions">
            <label class="btn btn-sm file-btn">${icon('book')}CSV de Livros<input type="file" accept=".csv,text/csv" data-file="csv-books"></label>
            <label class="btn btn-sm file-btn">${icon('cap')}CSV de Cursos<input type="file" accept=".csv,text/csv" data-file="csv-courses"></label>
          </div>
        </div>
        <div class="settings-section">
          <h4>Zona de perigo</h4>
          <div class="settings-actions"><button type="button" class="btn btn-sm btn-danger" data-action="reset-all">${icon('trash')}Apagar todos os dados</button></div>
        </div>`,
      onOpen: (form) => {
        $$('input[name=theme]', form).forEach((r) => r.addEventListener('change', () => { S.settings.theme = r.value; save(); applyTheme(); renderSidebar(); renderCrumbs(); }));
      },
      onSubmit: (fd) => {
        commit(() => {
          S.settings.name = String(fd.get('name') || '').trim().slice(0, 40);
          S.settings.weeklyGoal = clamp(Math.round(num(fd.get('weeklyGoal'), 5) * 60), 0, 10080);
          const th = String(fd.get('theme') || 'grafite'); S.settings.theme = SKINS[th] || th === 'system' ? th : 'grafite';
        });
        applyTheme();
        toast('Ajustes salvos');
      },
    });
  }

  /* ---------------- importação ---------------- */
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const rows = []; let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
      } else field += ch;
    }
    row.push(field);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
    if (!rows.length) return [];
    const head = rows[0].map((h) => norm(h));
    return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }
  const MONTHS = { jan: 0, janeiro: 0, january: 0, fev: 1, fevereiro: 1, feb: 1, february: 1, mar: 2, marco: 2, march: 2, abr: 3, abril: 3, apr: 3, april: 3, mai: 4, maio: 4, may: 4, jun: 5, junho: 5, june: 5, jul: 6, julho: 6, july: 6, ago: 7, agosto: 7, aug: 7, august: 7, set: 8, setembro: 8, sep: 8, sept: 8, september: 8, out: 9, outubro: 9, oct: 9, october: 9, nov: 10, novembro: 10, november: 10, dez: 11, dezembro: 11, dec: 11, december: 11 };
  function parseDate(s) {
    s = norm(s).split('→')[0].split(' -> ')[0].trim();
    if (!s) return '';
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
    m = s.match(/^([a-z]+)\.? (\d{1,2}),? (\d{4})/); // December 12, 2026
    if (m && MONTHS[m[1]] !== undefined) return dkey(new Date(+m[3], MONTHS[m[1]], +m[2]));
    m = s.match(/^(\d{1,2}) (?:de )?([a-z]+)\.?,? (?:de )?(\d{4})/); // 12 de dezembro de 2026
    if (m && MONTHS[m[2]] !== undefined) return dkey(new Date(+m[3], MONTHS[m[2]], +m[1]));
    return '';
  }
  const pick = (row, ...keys) => { for (const k of keys) { const v = row[norm(k)]; if (v !== undefined && v !== '') return v; } return ''; };
  function importBooks(rows) {
    const existing = new Set(S.books.map((b) => norm(b.title)));
    let added = 0, skipped = 0;
    for (const r of rows) {
      const title = pick(r, 'Nome do Livro', 'Nome', 'Name', 'Título', 'Titulo', 'Title');
      if (!title) { skipped++; continue; }
      if (existing.has(norm(title))) { skipped++; continue; }
      const read = Math.max(0, Math.round(num(pick(r, 'Páginas Lidas', 'Paginas Lidas'))));
      const total = Math.max(0, Math.round(num(pick(r, 'Páginas Total', 'Paginas Total', 'Páginas', 'Paginas'))));
      const start = parseDate(pick(r, 'Data de Início', 'Data de Inicio', 'Início'));
      const end = parseDate(pick(r, 'Data de Término', 'Data de Termino', 'Término'));
      const rating = (pick(r, 'Nota').match(/⭐/g) || []).length;
      const status = end || (total && read >= total) ? 'lido' : read > 0 || start ? 'lendo' : 'quero';
      const b = { id: uid(), title: title.slice(0, 200), author: pick(r, 'Autor', 'Author').slice(0, 120), category: pick(r, 'Categoria', 'Category').slice(0, 60), status, pagesRead: read, pagesTotal: total, start, end, rating: clamp(rating, 0, 5), notes: pick(r, 'Text', 'Texto', 'Notas'), createdAt: todayKey() };
      if (b.status === 'lido' && !b.end) b.end = b.start || todayKey();
      if (b.status === 'lido' && b.pagesTotal) b.pagesRead = b.pagesTotal;
      S.books.push(b); existing.add(norm(title)); added++;
    }
    return { added, skipped };
  }
  function importCourses(rows) {
    const existing = new Set(S.courses.map((c) => norm(c.name)));
    let added = 0, skipped = 0;
    const stMap = { feito: 'feito', concluido: 'feito', 'em andamento': 'andamento', 'nao comecou': 'nao' };
    for (const r of rows) {
      const name = pick(r, 'Nome do Curso', 'Nome', 'Name', 'Curso');
      if (!name || existing.has(norm(name))) { skipped++; continue; }
      S.courses.push({ id: uid(), name: name.slice(0, 140), category: pick(r, 'Categoria', 'Category').slice(0, 60), color: COLORS[(S.courses.length + 1) % COLORS.length], notes: pick(r, 'Texto', 'Text'), status: stMap[norm(pick(r, 'Status'))] || 'auto', createdAt: todayKey(), lessons: [] });
      existing.add(norm(name)); added++;
    }
    return { added, skipped };
  }
  function readFile(file) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(fr.error); fr.readAsText(file, 'utf-8'); });
  }
  async function handleFile(kind, file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast('Arquivo grande demais', { error: true }); return; }
    let text;
    try { text = await readFile(file); } catch (e) { toast('Não consegui ler o arquivo', { error: true }); return; }
    if (kind === 'import-json') {
      let data;
      try { data = JSON.parse(text); } catch (e) { toast('Esse arquivo não é um backup válido', { error: true }); return; }
      if (!data || typeof data !== 'object' || !('habits' in data || 'courses' in data || 'books' in data)) { toast('Esse arquivo não parece um backup do Foco', { error: true }); return; }
      confirmModal('Restaurar backup?', 'Os dados atuais serão substituídos pelos do arquivo. Você pode desfazer logo em seguida.', 'Restaurar', () => {
        const snap = snapshot();
        S = normalize(data); save(); applyTheme(); render();
        restoreInk(data.ink).then(() => { if ($('#nb-page')) mountNotebookRedraw(); });
        toast('Backup restaurado', { action: 'Desfazer', onAction: () => restore(snap) });
      });
      return;
    }
    const rows = parseCSV(text);
    if (!rows.length) { toast('CSV vazio ou inválido', { error: true }); return; }
    const snap = snapshot();
    let r;
    commit(() => { r = kind === 'csv-books' ? importBooks(rows) : importCourses(rows); });
    closeModal();
    toast(`${plural(r.added, kind === 'csv-books' ? 'livro importado' : 'curso importado', kind === 'csv-books' ? 'livros importados' : 'cursos importados')}${r.skipped ? ` · ${r.skipped} ignorado(s)` : ''}`, r.added ? { action: 'Desfazer', onAction: () => restore(snap) } : {});
    if (r.added) location.hash = kind === 'csv-books' ? '#/livros' : '#/estudos';
    if (kind === 'csv-books') ui.bookFilter = 'todos';
  }
  async function exportData() {
    if (NB.saveT) await flushInk();
    let ink = {};
    try { ink = await collectInk(); } catch (e) {}
    const blob = new Blob([JSON.stringify({ ...S, ink }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `foco-backup-${todayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup exportado');
  }

  /* ---------------- paleta de comandos ---------------- */
  let paletteOpen = false;
  function openPalette() {
    if (paletteOpen) return;
    paletteOpen = true;
    const root = $('#palette-root');
    root.innerHTML = `<div class="palette-scrim"><div class="palette" role="dialog" aria-label="Buscar ou criar"><div class="palette-input">${icon('search')}<input id="palette-input" placeholder="Buscar páginas, cursos, livros, tarefas… ou criar algo" autocomplete="off"><kbd>Esc</kbd></div><div class="palette-list" id="palette-list"></div></div></div>`;
    const input = $('#palette-input'), list = $('#palette-list');
    let items = [], sel = 0;
    const base = [
      ...ROUTES.map(([r, l, i]) => ({ g: 'Ir para', label: l, ic: i, run: () => { location.hash = `#/${r}`; } })),
      { g: 'Criar', label: 'Nova tarefa', ic: 'plus', run: () => taskForm() },
      { g: 'Criar', label: 'Novo hábito', ic: 'plus', run: () => habitForm() },
      { g: 'Criar', label: 'Novo curso', ic: 'plus', run: () => courseForm() },
      { g: 'Criar', label: 'Novo livro', ic: 'plus', run: () => bookForm() },
      { g: 'Criar', label: 'Nova meta', ic: 'plus', run: () => goalForm() },
      ...S.notebooks.map((n) => ({ g: 'Cadernos', label: `Caderno de ${n.name}`, ic: 'notebook', run: () => { location.hash = `#/caderno/${encodeURIComponent(n.id)}`; } })),
      { g: 'Criar', label: 'Novo caderno', ic: 'notebook', run: () => notebookForm() },
      { g: 'Criar', label: 'Novo bloco na agenda', ic: 'calendar', run: () => planForm() },
      { g: 'Ações', label: 'Registrar estudo manualmente', ic: 'clock', run: () => manualSessionForm() },
      { g: 'Ações', label: T.status === 'running' ? 'Pausar foco' : 'Iniciar sessão de foco', ic: 'timer', run: () => { location.hash = '#/foco'; T.status === 'running' ? timerPause() : timerStart(); } },
      { g: 'Ações', label: 'Alternar tema claro/escuro', ic: 'moon', run: () => toggleTheme() },
      { g: 'Ações', label: 'Ajustes e backup', ic: 'sliders', run: () => settingsForm() },
    ];
    const dyn = [
      ...S.courses.map((c) => ({ g: 'Cursos', label: c.name, ic: 'cap', hint: `${courseProgress(c).pct}%`, run: () => { location.hash = `#/estudos/${encodeURIComponent(c.id)}`; } })),
      ...S.books.map((b) => ({ g: 'Livros', label: b.title, ic: 'book', hint: BOOK_STATUS[b.status][0], run: () => bookForm(b) })),
      ...S.tasks.filter((t) => t.status !== 'done').map((t) => ({ g: 'Tarefas', label: t.title, ic: 'kanban', run: () => taskForm(t) })),
      ...activeHabits().map((h) => ({ g: 'Hábitos', label: `${h.emoji} ${h.name}`, ic: 'checkCircle', hint: isDone(h.id, todayKey()) ? 'feito hoje' : 'marcar hoje', run: () => { commit(() => setDone(h.id, todayKey(), !isDone(h.id, todayKey()))); toast(isDone(h.id, todayKey()) ? `${h.name} marcado` : `${h.name} desmarcado`); } })),
    ];
    const draw = () => {
      const q = norm(input.value);
      items = q ? [...base, ...dyn].filter((x) => norm(x.label).includes(q)).slice(0, 40) : base;
      if (q) items.push({ g: 'Criar', label: `Criar tarefa "${input.value.trim()}"`, ic: 'plus', run: () => { const title = input.value.trim().slice(0, 300); commit(() => S.tasks.push({ id: uid(), title, status: 'todo', due: '', priority: 'media', tag: '', notes: '', createdAt: Date.now(), doneAt: '' })); toast('Tarefa criada'); } });
      sel = clamp(sel, 0, Math.max(0, items.length - 1));
      let last = '';
      list.innerHTML = items.length ? items.map((it, i) => {
        const head = it.g !== last ? `<div class="palette-group">${esc(it.g)}</div>` : ''; last = it.g;
        return `${head}<div class="palette-item ${i === sel ? 'active' : ''}" data-i="${i}" role="option" aria-selected="${i === sel}">${icon(it.ic)}<span>${esc(it.label)}</span>${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</div>`;
      }).join('') : `<div class="palette-empty">Nada encontrado</div>`;
      const a = list.querySelector('.palette-item.active'); if (a) a.scrollIntoView({ block: 'nearest' });
    };
    const run = (i) => { const it = items[i]; closePalette(); if (it) setTimeout(it.run, 0); };
    input.addEventListener('input', () => { sel = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
    list.addEventListener('mousemove', (e) => { const it = e.target.closest('.palette-item'); if (it && Number(it.dataset.i) !== sel) { sel = Number(it.dataset.i); $$('.palette-item', list).forEach((x) => x.classList.toggle('active', Number(x.dataset.i) === sel)); } });
    list.addEventListener('click', (e) => { const it = e.target.closest('.palette-item'); if (it) run(Number(it.dataset.i)); });
    root.querySelector('.palette-scrim').addEventListener('mousedown', (e) => { if (e.target.classList.contains('palette-scrim')) closePalette(); });
    draw(); input.focus();
  }
  function closePalette() { paletteOpen = false; $('#palette-root').innerHTML = ''; }

  function toggleTheme() {
    S.settings.theme = resolvedTheme() === 'dark' ? 'claro' : 'grafite';
    save(); applyTheme(); renderSidebar(); renderCrumbs();
    if ($('#nb-page')) mountNotebookRedraw();
  }

  /* ---------------- ações (delegação de eventos) ---------------- */
  const A = {
    palette: () => openPalette(),
    settings: () => settingsForm(),
    'toggle-theme': () => toggleTheme(),
    'side-toggle': () => {
      if (innerWidth <= 900) { document.body.classList.toggle('side-open'); return; }
      SB.collapsed = !SB.collapsed; jsSet('foco.sbCollapsed', SB.collapsed);
      document.documentElement.classList.toggle('side-collapsed', SB.collapsed);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 280);
    },
    'side-close': () => document.body.classList.remove('side-open'),
    'sb-tog': (el) => { const k = el.dataset.k; SB.open[k] = !SB.open[k]; jsSet('foco.sbOpen', SB.open); renderSidebar(); },
    'set-skin': (el) => {
      S.settings.theme = el.dataset.skin; save(); applyTheme(); renderSidebar(); renderCrumbs();
      if ($('#nb-page')) mountNotebookRedraw();
      toast(`Tema ${el.dataset.skin === 'system' ? 'igual ao sistema' : SKINS[el.dataset.skin].label}`, { ms: 1600 });
    },
    'fin-connect': () => finConnectForm(),
    'fin-refresh': () => finLoad(),
    'fin-new': () => (finCfg() ? finForm() : finConnectForm()),
    'fin-mes': (el) => { if (el.dataset.m) { FIN.mes = el.dataset.m; render(); } },
    'fin-aba': (el) => { FIN.aba = Number(el.dataset.i) || 0; render(); },
    'car-i': (el) => { CAR.i = Number(el.dataset.i) || 0; CAR.sec = 0; render(); },
    'car-sec': (el) => { CAR.sec = Number(el.dataset.i) || 0; render(); },
    'car-all': () => { CAR.all = !CAR.all; render(); },
    'car-filtro': (el) => { CAR.filtro = el.dataset.k || 'todas'; render(); },
    'car-honk': () => { const st = $('.car-hero'); if (!st) return; st.classList.remove('honk'); void st.offsetWidth; st.classList.add('honk'); },
    'car-edit': (el) => carForm(el.dataset.aba, Number(el.dataset.linha), Number(el.dataset.sec)),
    'car-add': (el) => carForm(el.dataset.aba, 0, CAR.sec),
    'car-pay': (el) => {
      const aba = el.dataset.aba, linha = Number(el.dataset.linha), col = Number(el.dataset.col);
      if (!aba || !linha || !col) return;
      const pago = el.getAttribute('aria-pressed') !== 'true';
      carSet(aba, linha, col, pago ? 'Done' : 'Pendente');
      if (pago) CAR.boost = Date.now() + 1600;
      finRedraw();
      carSave({ acao: 'linha', aba, linha, valores: { [col]: pago ? 'Done' : 'Pendente' } }, pago ? 'Marcado como pago ✓' : 'Voltou para pendente');
    },
    'est-cat': (el) => { ui.estCat = el.dataset.k || ''; render(); },
    'est-view': (el) => { ui.estView = el.dataset.v === 'capas' ? 'capas' : 'indice'; try { localStorage.setItem('foco.estView', ui.estView); } catch (e) {} render(); },
    'toggle-habit': (el) => {
      const id = el.dataset.id, k = el.dataset.date;
      if (!isKey(k) || k > todayKey()) return;
      const h = habitById(id); if (!h) return;
      const val = !isDone(id, k);
      commit(() => setDone(id, k, val));
      if (val && k === todayKey()) {
        const t = today(); const hs = activeHabits().filter((x) => isScheduled(x, t));
        if (hs.length && hs.every((x) => isDone(x.id, k))) toast('Todos os hábitos de hoje feitos! 🎉');
      }
    },
    'new-habit': () => habitForm(),
    'edit-habit': (el) => { const h = habitById(el.dataset.id); if (h) habitForm(h); },
    'archive-habit': (el) => { closeModal(); withUndo('Hábito arquivado', () => { const h = habitById(el.dataset.id); if (h) h.archived = true; }); },
    'unarchive-habit': (el) => commit(() => { const h = habitById(el.dataset.id); if (h) h.archived = false; }),
    'delete-habit': (el) => {
      const h = habitById(el.dataset.id); if (!h) return;
      closeModal();
      withUndo(`"${h.name}" apagado`, () => {
        S.habits = S.habits.filter((x) => x.id !== h.id);
        for (const k of Object.keys(S.log)) setDone(h.id, k, false);
        S.goals.forEach((g) => { if (g.habitId === h.id) { g.kind = 'manual'; g.habitId = null; } });
      });
    },
    'pick-emoji': (el) => { const i = $('#emoji-input'); if (i) i.value = el.dataset.e; },
    'habit-week': (el) => { const d = Number(el.dataset.dir); ui.habitWeek = d === 0 ? 0 : Math.min(0, ui.habitWeek + d); render(); },
    'hm-habit': (el) => { ui.hmHabit = el.dataset.id; render(); },
    'hm-year': (el) => { ui.hmYear = el.dataset.y || ''; render(); },
    'notion-sync': () => {
      const snap = snapshot();
      let r;
      commit(() => { r = mergeNotion(window.FOCO_NOTION); });
      closeModal();
      const n = r.books + r.lessons + r.days + r.goals + r.courses + r.covers;
      toast(n ? `Notion: +${r.books} livros, +${r.lessons} aulas, +${r.days} dias de hábitos` : 'Já estava tudo aqui. Nada novo para importar.', n ? { action: 'Desfazer', onAction: () => restore(snap), ms: 6500 } : {});
    },

    'new-course': () => courseForm(),
    'edit-course': (el) => { const c = courseById(el.dataset.id); if (c) courseForm(c); },
    'open-course': (el, e) => { if (e.target.closest('button, a, input')) return; location.hash = `#/estudos/${encodeURIComponent(el.dataset.id)}`; },
    'delete-course': (el) => {
      const c = courseById(el.dataset.id); if (!c) return;
      closeModal();
      withUndo(`Curso "${c.name}" apagado`, () => {
        S.courses = S.courses.filter((x) => x.id !== c.id);
        S.sessions.forEach((s) => { if (s.courseId === c.id) s.courseId = null; });
      });
      location.hash = '#/estudos';
    },
    'study-course': (el) => {
      if (T.status !== 'idle' && T.courseId !== el.dataset.id) { toast('Já existe uma sessão em andamento'); location.hash = '#/foco'; return; }
      ui.focusCourse = el.dataset.id; location.hash = '#/foco';
    },
    'toggle-lesson': (el) => {
      const c = courseById(el.dataset.course); if (!c) return;
      const l = c.lessons.find((x) => x.id === el.dataset.id); if (!l) return;
      commit(() => { l.done = !l.done; l.doneAt = l.done ? todayKey() : null; });
      const p = courseProgress(c);
      if (l.done && p.done === p.total) toast(`🎓 Curso "${c.name}" concluído!`);
    },
    'edit-lesson': (el) => {
      const c = courseById(el.dataset.course); const l = c && c.lessons.find((x) => x.id === el.dataset.id); if (!l) return;
      openModal({ title: 'Renomear aula', body: `<label class="field"><span>Título</span><input class="input" name="title" required maxlength="300" value="${esc(l.title)}"></label>`,
        onSubmit: (fd) => { const t = String(fd.get('title')).trim(); if (!t) return false; commit(() => { l.title = t.slice(0, 300); }); } });
    },
    'lesson-notes': (el) => {
      const c = courseById(el.dataset.course); const l = c && c.lessons.find((x) => x.id === el.dataset.id); if (!l) return;
      const nid = lessonNotionId(l), imported = lessonImported(l);
      const notionLink = nid ? `<a class="btn btn-sm" href="https://www.notion.so/${nid}" target="_blank" rel="noopener noreferrer">${icon('arrowRight')}Abrir no Notion</a>` : '';
      const body = `
        ${l.module ? `<p class="eyebrow" style="color:var(--c-${c.color});margin:0 0 6px">${esc(l.module)}</p>` : ''}
        ${imported ? `<div class="md-view">${mdToHtml(imported)}</div>`
          : (nid ? `<p class="hint notes-empty">${icon('file')}As anotações desta aula ainda estão só no Notion. Use o botão abaixo para abrir a página.</p>` : '')}
        <label class="field"><span>${imported ? 'Minhas anotações extras' : 'Minhas anotações'}</span>
          <textarea class="input notes lesson-notes-input" name="notes" rows="${imported ? 4 : 8}" maxlength="50000" placeholder="Resumo, dúvidas, links…">${esc(l.notes || '')}</textarea></label>`;
      openModal({ title: l.title, body, wide: true, extra: notionLink,
        onSubmit: (fd) => { const t = String(fd.get('notes') || ''); commit(() => { l.notes = t.slice(0, 50000); }); toast('Anotações salvas'); } });
    },
    'delete-lesson': (el) => {
      const c = courseById(el.dataset.course); if (!c) return;
      withUndo('Aula apagada', () => { c.lessons = c.lessons.filter((x) => x.id !== el.dataset.id); });
    },
    'bulk-lessons': (el) => {
      const c = courseById(el.dataset.id); if (!c) return;
      openModal({ title: 'Adicionar várias aulas', body: `<label class="field"><span>Uma aula por linha</span><textarea class="input" name="lessons" rows="10" required placeholder="Aula 1 - Introdução&#10;Aula 2 - Conceitos&#10;…"></textarea></label>`, submit: 'Adicionar',
        onSubmit: (fd) => {
          const lines = String(fd.get('lessons')).split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 1000);
          if (!lines.length) return false;
          commit(() => lines.forEach((title) => c.lessons.push({ id: uid(), title: title.slice(0, 300), done: false, doneAt: null })));
          toast(`${plural(lines.length, 'aula adicionada', 'aulas adicionadas')}`);
        } });
    },

    'timer-start': () => timerStart(),
    'timer-pause': () => timerPause(),
    'timer-stop': () => { if (T.mode === 'break') { timerReset('focus'); render(); } else timerStop(); },
    'timer-mode': (el) => { if (T.status !== 'idle') return; timerReset(el.dataset.mode); render(); },
    'timer-preset': (el) => { if (T.status !== 'idle') return; T.focusDuration = Number(el.dataset.min) * 60000; timerReset('focus'); render(); },
    'timer-custom': () => {
      if (T.status !== 'idle') return;
      openModal({ title: 'Duração personalizada', body: `<label class="field"><span>Minutos de foco</span><input class="input" type="number" name="m" min="1" max="360" value="${Math.round(T.focusDuration / 60000)}" required></label>`,
        onSubmit: (fd) => { const m = Math.round(num(fd.get('m'))); if (m < 1 || m > 360) { toast('Entre 1 e 360 minutos', { error: true }); return false; } T.focusDuration = m * 60000; timerReset('focus'); render(); } });
    },
    'manual-session': () => manualSessionForm(),
    'delete-session': (el) => withUndo('Sessão apagada', () => { S.sessions = S.sessions.filter((s) => s.id !== el.dataset.id); }),

    'new-book': () => bookForm(),
    'edit-book': (el, e) => { const btn = e.target.closest('button'); if (btn && btn !== el) return; const b = bookById(el.dataset.id); if (b) bookForm(b); },
    'update-pages': (el) => { const b = bookById(el.dataset.id); if (b) pagesForm(b); },
    'pages-plus': (el) => { const i = modal.querySelector('input[name=pagesRead]'); if (i) { i.value = Math.max(0, Math.round(num(i.value))) + Number(el.dataset.n); } },
    'start-book': (el) => { const b = bookById(el.dataset.id); if (!b) return; commit(() => { b.status = 'lendo'; b.start = b.start || todayKey(); }); ui.bookFilter = 'lendo'; render(); toast(`Boa leitura de "${b.title}"!`); },
    'rate-book': (el) => { const b = bookById(el.dataset.id); if (!b) return; const n = Number(el.dataset.n); commit(() => { b.rating = b.rating === n ? 0 : n; }); },
    'book-filter': (el) => { ui.bookFilter = el.dataset.f; render(); },
    'delete-book': (el) => { const b = bookById(el.dataset.id); if (!b) return; closeModal(); withUndo(`"${b.title}" apagado`, () => { S.books = S.books.filter((x) => x.id !== b.id); }); },

    'new-notebook': () => notebookForm(),
    'edit-notebook': (el) => { const n = notebookById(el.dataset.id); if (n) notebookForm(n); },
    'delete-notebook': (el) => {
      const n = notebookById(el.dataset.id); if (!n) return;
      closeModal();
      withUndo(`Caderno "${n.name}" apagado`, () => { S.notebooks = S.notebooks.filter((x) => x.id !== n.id); });
      location.hash = '#/caderno';
    },
    'open-notebook': (el) => {
      const c = courseById(el.dataset.id); if (!c) return;
      let n = S.notebooks.find((x) => x.courseId === c.id);
      if (!n) { n = { id: uid(), name: c.name, color: c.color, courseId: c.id, paper: 'lines', pages: [uid()], last: 0, createdAt: Date.now(), updatedAt: Date.now() }; S.notebooks.push(n); save(); }
      location.hash = `#/caderno/${encodeURIComponent(n.id)}`;
    },
    'nb-tool': (el) => { NB.tool = el.dataset.tool; nbRefreshBar(); },
    'nb-color': (el) => { if (NB.tool === 'hl') NB.hlColor = el.dataset.c; else NB.color = el.dataset.c; nbRefreshBar(); },
    'nb-size': (el) => { NB.size = Number(el.dataset.s); nbRefreshBar(); },
    'nb-undo': () => nbUndoRedo(NB.undo, NB.redo),
    'nb-redo': () => nbUndoRedo(NB.redo, NB.undo),
    'nb-zoom': (el) => { const d = Number(el.dataset.z); zoomTo(d === 0 ? 1 : NB.zoom * (d > 0 ? 1.25 : 0.8), undefined, undefined, 'force'); },
    'nb-view': () => { NB.view = NB.spread ? 'single' : 'spread'; lsSet('foco.nbView', NB.view); NB.zoom = 1; mountNotebookRedraw(); nbRefreshBar(); toast(NB.spread ? 'Livro aberto: verso à esquerda, frente à direita' : 'Uma página por vez'); },
    'nb-penonly': () => { NB.penOnly = !NB.penOnly; lsSet('foco.penOnly', NB.penOnly ? '1' : '0'); nbRefreshBar(); toast(NB.penOnly ? 'Só caneta: o dedo vira a folha, dá zoom e move' : 'Dedo e caneta escrevem (dois dedos = zoom)'); },
    'nb-prev': () => flipBy('prev'),
    'nb-next': () => flipBy('next'),
    'nb-export': () => exportPagePNG(),
    'nb-focus': () => {
      const on = !document.body.classList.contains('nb-focus');
      document.body.classList.toggle('nb-focus', on);
      try { if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
      setTimeout(mountNotebookRedraw, 120);
    },
    'nb-delete-page': () => {
      const n = curNotebook(); if (!n) return;
      if (NB.saveT) flushInk();
      const first = NB.idx - (NB.idx % 2);
      if (n.pages.length <= 2) {
        const ids = n.pages.slice(0, 2).filter((pid) => { const d = pageCache.get(pid); return d && d.strokes.length; });
        if (!ids.length) return;
        ids.forEach((pid) => { const d = pageCache.get(pid); pushUndo(pid, d.strokes.slice()); d.strokes = []; scheduleInkSave(pid); });
        mountNotebookRedraw(); toast('Folha limpa (frente e verso)');
        return;
      }
      withUndo(`Folha ${first / 2 + 1} apagada (frente e verso)`, () => { n.pages.splice(first, 2); NB.idx = clamp(first, 0, n.pages.length - 1); n.last = NB.idx; NB.undo = []; NB.redo = []; });
    },
    'nb-insert-page': () => {
      const n = curNotebook(); if (!n) return;
      if (NB.saveT) flushInk();
      const at = NB.idx - (NB.idx % 2) + 2;
      const a1 = uid(), a2 = uid(); pageCache.set(a1, { strokes: [] }); pageCache.set(a2, { strokes: [] });
      commit(() => { while (n.pages.length < at) { const x = uid(); pageCache.set(x, { strokes: [] }); n.pages.push(x); } n.pages.splice(at, 0, a1, a2); NB.idx = at; n.last = NB.idx; NB.undo = []; NB.redo = []; });
      toast('Folha em branco inserida');
    },
    'agenda-week': (el) => { const d = Number(el.dataset.dir); ui.agendaWeek = d === 0 ? 0 : clamp((ui.agendaWeek || 0) + d, -52, 52); render(); },
    'new-plan': (el) => planForm(null, el.dataset.day !== undefined ? Number(el.dataset.day) : undefined),
    'edit-plan': (el) => { const p = planById(el.dataset.id); if (p) planForm(p); },
    'delete-plan': (el) => { closeModal(); withUndo('Bloco apagado', () => { S.plan = S.plan.filter((x) => x.id !== el.dataset.id); }); },
    'send-all': () => sendAllModal(),
    'download-ics': () => { download(icsText(S.plan), `foco-plano-estudos-${todayKey()}.ics`, 'text/calendar'); toast('Arquivo .ics baixado'); },
    'set-calendar': () => {
      openModal({ title: 'Google Agenda', body: `<label class="field"><span>E-mail da sua conta Google</span><input class="input" type="email" name="cal" value="${esc(S.settings.calendarId)}" placeholder="seuemail@gmail.com"><small>Deixe vazio para desconectar.</small></label>`,
        onSubmit: (fd) => { commit(() => { S.settings.calendarId = String(fd.get('cal') || '').trim().slice(0, 200); }); } });
    },
    'new-goal': () => goalForm(),
    'edit-goal': (el) => { const g = S.goals.find((x) => x.id === el.dataset.id); if (g) goalForm(g); },
    'delete-goal': (el) => { closeModal(); withUndo('Meta apagada', () => { S.goals = S.goals.filter((x) => x.id !== el.dataset.id); }); },
    'goal-year': (el) => { ui.goalYear = Number(el.dataset.y); render(); },
    'goal-step': (el) => { const g = S.goals.find((x) => x.id === el.dataset.id); if (g) commit(() => { g.current = Math.max(0, num(g.current) + Number(el.dataset.n)); }); },

    'new-task': () => taskForm(),
    'edit-task': (el) => { const t = S.tasks.find((x) => x.id === el.dataset.id); if (t) taskForm(t); },
    'complete-task': (el) => {
      const t = S.tasks.find((x) => x.id === el.dataset.id); if (!t) return;
      commit(() => { if (t.status === 'done') { t.status = 'todo'; t.doneAt = ''; } else { t.status = 'done'; t.doneAt = todayKey(); } });
    },
    'move-task': (el) => {
      const t = S.tasks.find((x) => x.id === el.dataset.id); if (!t) return;
      const order = ['todo', 'doing', 'done'];
      const next = order[clamp(order.indexOf(t.status) + Number(el.dataset.dir), 0, 2)];
      moveTask(t, next);
    },
    'delete-task': (el) => { closeModal(); withUndo('Tarefa apagada', () => { S.tasks = S.tasks.filter((x) => x.id !== el.dataset.id); }); },
    'clear-done': () => withUndo('Concluídas removidas', () => { S.tasks = S.tasks.filter((x) => x.status !== 'done'); }),

    export: () => exportData(),
    'ask-notify': async (el) => {
      if (!('Notification' in window)) { toast('Este navegador não suporta notificações', { error: true }); return; }
      try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notificações ativadas' : 'Notificações não permitidas', { error: p !== 'granted' }); if (p === 'granted') el.lastChild.textContent = 'Notificações ativadas'; } catch (e) {}
    },
    'reset-all': () => {
      confirmModal('Apagar tudo?', 'Todos os hábitos, cursos, livros, metas, tarefas e sessões serão apagados deste navegador. Recomendo exportar um backup antes.', 'Apagar tudo', () => {
        const snap = snapshot();
        S = defaults(); S.habits.forEach((h) => (h.createdAt = todayKey())); if (window.FOCO_NOTION) S.settings.notionImport = String(window.FOCO_NOTION.version || 'sim'); save(); applyTheme(); timerReset('focus'); render();
        toast('Dados apagados', { action: 'Desfazer', onAction: () => restore(snap) });
      });
    },
  };
  function moveTask(t, status) {
    if (!t || t.status === status) return;
    commit(() => { t.status = status; t.doneAt = status === 'done' ? todayKey() : ''; });
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = A[el.dataset.action];
    if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href')) return;
    e.preventDefault();
    fn(el, e);
  });
  // Enter/Espaço em elementos com role=button/link
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); paletteOpen ? closePalette() : (modal.open || openPalette()); return; }
    if (e.key === 'Escape' && paletteOpen) { closePalette(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && $('#nb-page') && !modal.open && !paletteOpen && !e.target.closest('input, textarea, select')) { e.preventDefault(); flipBy(e.key === 'ArrowRight' ? 'next' : 'prev'); return; }
    if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && $('#nb-page') && !e.target.closest('input, textarea')) { e.preventDefault(); e.shiftKey ? nbUndoRedo(NB.redo, NB.undo) : nbUndoRedo(NB.undo, NB.redo); return; }
    if (e.key === 'Escape' && document.body.classList.contains('nb-focus') && !modal.open) { document.body.classList.remove('nb-focus'); setTimeout(mountNotebookRedraw, 80); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-action][tabindex]:not(button)')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.change === 'timer-course') { T.courseId = el.value || null; saveTimer(); }
    if (el.dataset.file) { handleFile(el.dataset.file, el.files && el.files[0]); el.value = ''; }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    const input = f.querySelector('input[name=title]');
    const title = input ? input.value.trim() : '';
    if (f.dataset.form === 'add-lesson') {
      const c = courseById(f.dataset.id); if (!c) return;
      if (!title) { input.focus(); return; }
      const lines = title.split(/\s*\n\s*/).filter(Boolean);
      ui.refocus = 'lesson-input';
      commit(() => lines.forEach((t) => c.lessons.push({ id: uid(), title: t.slice(0, 300), done: false, doneAt: null })));
    }
    if (f.dataset.form === 'calendar') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(title)) { toast('Digite um e-mail válido', { error: true }); input.focus(); return; }
      commit(() => { S.settings.calendarId = title.slice(0, 200); });
      toast('Google Agenda conectado');
    }
    if (f.dataset.form === 'quick-task') {
      if (!title) { input.focus(); return; }
      ui.refocus = 'quick-task';
      commit(() => S.tasks.push({ id: uid(), title: title.slice(0, 300), status: 'todo', due: '', priority: 'media', tag: '', notes: '', createdAt: Date.now(), doneAt: '' }));
    }
  });
  // Anotações do curso: salvam sozinhas, sem redesenhar
  let notesTimer = null;
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.notes) {
      const c = courseById(el.dataset.notes); if (!c) return;
      c.notes = el.value;
      const hint = $('#notes-hint'); if (hint) hint.textContent = 'Salvando…';
      clearTimeout(notesTimer);
      notesTimer = setTimeout(() => { save(); const h = $('#notes-hint'); if (h) h.textContent = 'Salvo'; }, 400);
    }
  });

  // Arrastar e soltar tarefas
  let dragId = null;
  document.addEventListener('dragstart', (e) => {
    const card = e.target.closest && e.target.closest('[data-task]'); if (!card) return;
    dragId = card.dataset.task; card.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; } catch (_) {}
  });
  document.addEventListener('dragend', (e) => {
    const card = e.target.closest && e.target.closest('[data-task]'); if (card) card.classList.remove('dragging');
    $$('.column.drag-over').forEach((c) => c.classList.remove('drag-over')); dragId = null;
  });
  document.addEventListener('dragover', (e) => {
    const col = e.target.closest && e.target.closest('[data-drop]'); if (!col || !dragId) return;
    e.preventDefault();
    $$('.column.drag-over').forEach((c) => c !== col && c.classList.remove('drag-over'));
    col.classList.add('drag-over');
  });
  document.addEventListener('dragleave', (e) => {
    const col = e.target.closest && e.target.closest('[data-drop]');
    if (col && !col.contains(e.relatedTarget)) col.classList.remove('drag-over');
  });
  document.addEventListener('drop', (e) => {
    const col = e.target.closest && e.target.closest('[data-drop]'); if (!col || !dragId) return;
    e.preventDefault();
    const t = S.tasks.find((x) => x.id === dragId);
    dragId = null;
    moveTask(t, col.dataset.drop);
  });

  // Outra aba mudou os dados: recarrega
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY) {
      if (modal.open) return; // não atrapalha um formulário aberto
      S = load(); applyTheme(); render();
    }
    if (e.key === TIMER_KEY) { Object.assign(T, loadTimer()); render(); }
  });
  window.addEventListener('hashchange', () => { closePalette(); if (modal.open) closeModal(); render(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  /* ---------------- início ---------------- */
  applyTheme();
  document.documentElement.classList.toggle('side-collapsed', SB.collapsed);
  try { if (!localStorage.getItem(STORE_KEY)) save(); } catch (e) {}
  if (window.FOCO_NOTION && S.settings.notionImport !== String(window.FOCO_NOTION.version || 'sim')) {
    try {
      const r = mergeNotion(window.FOCO_NOTION); save();
      setTimeout(() => toast(`Histórico do Notion importado: ${r.books} livros, ${r.lessons} aulas e ${r.days} dias de hábitos`, { ms: 7000 }), 500);
    } catch (e) { console.error('Falha ao importar o Notion', e); }
  }
  render();
  setInterval(tick, 500);
  setTimeout(gcInk, 3000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && NB.saveT) flushInk(); });
  window.addEventListener('pagehide', () => { if (NB.saveT) flushInk(); });

  // Exposto só para testes/depuração no console
  window.__foco = { NB, pageCache, inkDB, get state() { return S; }, timer: T, normalize, goalProgress, streak, parseCSV, parseDate, mergeNotion };
})();
