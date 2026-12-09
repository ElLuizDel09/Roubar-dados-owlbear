/*
 * Rolador: núcleo compartilhado pela página do painel (index.html)
 * e pela página de fundo (background.html).
 *
 * Aqui ficam: canal de broadcast, validação das mensagens recebidas,
 * armazenamento local e o histórico (feed) de rolagens.
 */
(function () {
  'use strict';

  // Nome do canal de broadcast (formato recomendado pela documentação: domínio invertido).
  const CHANNEL = 'io.github.elluizdel09.rolador/roll';
  const KINDS = ['dado', 'atributo', 'pericia', 'resistencia', 'iniciativa', 'geracao'];
  const MODES = ['normal', 'vantagem', 'desvantagem'];
  const FEED_MAX = 30;
  const PREFIX = 'rolador2:';

  /* ---------- localStorage (só deste navegador) ---------- */
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* ignora */ }
    },
  };

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /* ---------- Validação de mensagens recebidas ---------- */
  const str = (v, max) =>
    typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '';
  const int = (v, lo, hi) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.trunc(v))) : null;

  // Devolve uma rolagem limpa ou null se a mensagem for inválida.
  function sanitizeRoll(d) {
    if (!d || typeof d !== 'object' || d.v !== 1) return null;
    const id = str(d.id, 40);
    const kind = KINDS.includes(d.kind) ? d.kind : null;
    const total = int(d.total, -9999, 99999);
    const mod = int(d.mod === undefined ? 0 : d.mod, -999, 999);
    if (!id || !kind || total === null || mod === null) return null;
    const rolls = Array.isArray(d.rolls)
      ? d.rolls.slice(0, 40).map((x) => int(x, 0, 1000)).filter((x) => x !== null)
      : [];
    return {
      v: 1,
      id,
      kind,
      label: str(d.label, 40) || 'Rolagem',
      formula: str(d.formula, 40),
      note: str(d.note, 120),
      rolls,
      sides: int(d.sides, 0, 1000) || 0,
      mod,
      mode: MODES.includes(d.mode) ? d.mode : 'normal',
      total,
      name: str(d.name, 40) || 'Jogador',
      color: typeof d.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(d.color) ? d.color : '#bb99ff',
      ts: Date.now(),      // horário de chegada, no relógio local
      own: false,
      private: false,
    };
  }

  /* ---------- Histórico ---------- */
  function loadFeed() {
    const feed = store.get('feed', []);
    return Array.isArray(feed) ? feed : [];
  }
  // true se a rolagem era nova; false se já estava no histórico (evita duplicar).
  function addToFeed(entry) {
    const feed = loadFeed();
    if (feed.some((e) => e.id === entry.id)) return false;
    feed.unshift(entry);
    store.set('feed', feed.slice(0, FEED_MAX));
    return true;
  }
  function clearFeed() { store.set('feed', []); }

  window.RoladorCore = {
    CHANNEL, KINDS, MODES, FEED_MAX,
    store, uid, sanitizeRoll, loadFeed, addToFeed, clearFeed,
  };
})();
