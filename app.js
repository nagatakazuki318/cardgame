"use strict";
const ZONES = { deck: "山札", hand: "手札", battle: "バトルゾーン", mana: "マナゾーン", shield: "シールド", grave: "墓地" };
const CIV = { 火: "#e5534b", 水: "#3b8fe0", 自然: "#3fae55", 光: "#e8c840", 闇: "#6b4f8a" };
const SAMPLE_DECK = `4 火炎のドラゴン兵 / 2 / 火
4 疾風のブレイザー / 3 / 火
4 灼熱ドラゴン王 / 6 / 火
4 深海のスパイ / 2 / 水
4 アクア・サーファー風 / 5 / 水
4 波紋のエンジニア / 3 / 水
4 森の大地ゴーレム / 4 / 自然
4 マナ育ての精霊 / 2 / 自然
4 光の守護者 / 3 / 光
4 闇の暗殺者 / 4 / 闇`;
const CFG = window.CARDGAME_CONFIG;
const $ = s => document.querySelector(s);

// ---------- session ----------
const params = new URLSearchParams(location.search);
let session = { room: null, seat: 0, name: "" };   // room=null → ひとりで練習
let sb = null, channel = null, publishTimer = null;
let opp = null;          // 相手の公開盤面
let oppOnline = false;

function emptyState() { return { cards: {}, zones: { deck: [], hand: [], battle: [], mana: [], shield: [], grave: [] }, log: [] }; }
let state = emptyState();
let undoStack = [];

const saveKey = () => `cardgame:${session.room || "solo"}:${session.seat}`;
function save() {
  try { localStorage.setItem(saveKey(), JSON.stringify(state)); } catch (e) {}
  schedulePublish();
}
function loadLocal() {
  try { const d = JSON.parse(localStorage.getItem(saveKey())); if (d && d.zones) { state = d; return true; } } catch (e) {}
  return false;
}
function snapshot() { undoStack.push(JSON.stringify(state)); if (undoStack.length > 100) undoStack.shift(); }
function undo() { if (!undoStack.length) return; state = JSON.parse(undoStack.pop()); log("（ひとつ前に戻した）"); save(); render(); }
function log(msg) { state.log.unshift({ t: Date.now(), msg }); state.log = state.log.slice(0, 150); }
function zoneOf(id) { return Object.keys(state.zones).find(z => state.zones[z].includes(id)); }
function label(id) { const c = state.cards[id]; return c.faceUp ? `「${c.name}」` : "裏向きのカード"; }
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
function newId() { return "c" + Math.random().toString(36).slice(2, 10); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(toast.tm); toast.tm = setTimeout(() => t.style.display = "none", 2500); }
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

// 山札とシールドは裏向き、それ以外は表向きで置く
function defaultFace(zone) { return !(zone === "deck" || zone === "shield"); }

function moveCard(id, to, { pos = "end", by = "" } = {}) {
  const from = zoneOf(id);
  const arr = state.zones[from];
  arr.splice(arr.indexOf(id), 1);
  const c = state.cards[id];
  const wasPublic = c.faceUp && from !== "hand";
  c.faceUp = defaultFace(to);
  if (to !== "battle" && to !== "mana") c.tapped = false;
  if (pos === "top") state.zones[to].unshift(id); else state.zones[to].push(id);
  const where = to === "deck" ? `山札の${pos === "top" ? "上" : "下"}` : ZONES[to];
  // ログは相手にも見えるので、非公開のカード（手札・裏向き）の名前は出さない
  const isPublic = wasPublic || (c.faceUp && to !== "hand" && to !== "deck");
  const shown = isPublic ? `「${c.name}」` : "カード";
  log(`${by}${ZONES[from]}の${shown}を${where}へ`);
}

function act(fn) { snapshot(); fn(); save(); render(); }

// ---------- game ----------
function draw(n = 1) {
  act(() => {
    for (let i = 0; i < n; i++) {
      const id = state.zones.deck[0];
      if (!id) { log("⚠ 山札がありません"); break; }
      moveCard(id, "hand");
    }
  });
}
function parseDeck(text) {
  const list = [];
  for (let line of text.split("\n")) {
    line = line.trim(); if (!line || line.startsWith("#")) continue;
    let count = 1;
    const m = line.match(/^(\d+)\s*[x×]?\s+(.+)$/) || line.match(/^(.+?)\s*[x×]\s*(\d+)$/);
    if (m) { if (/^\d+$/.test(m[1])) { count = +m[1]; line = m[2]; } else { line = m[1]; count = +m[2]; } }
    const [name, cost, civ] = line.split("/").map(s => s.trim());
    for (let i = 0; i < Math.min(count, 60); i++) list.push({ name: name.slice(0, 40), cost: (cost || "").slice(0, 3), civ: civ || "" });
  }
  return list.slice(0, 120);
}
function startGame(text) {
  const list = parseDeck(text);
  if (!list.length) { alert("デッキが空です"); return; }
  try { localStorage.setItem("cardgame:deck", text); } catch (e) {}
  snapshot();
  state = emptyState();
  for (const c of list) { const id = newId(); state.cards[id] = { ...c, id, faceUp: false, tapped: false }; state.zones.deck.push(id); }
  shuffleArr(state.zones.deck);
  log(`ゲーム開始（デッキ${list.length}枚）`);
  for (let i = 0; i < 5 && state.zones.deck.length; i++) moveCard(state.zones.deck[0], "shield");
  for (let i = 0; i < 5 && state.zones.deck.length; i++) moveCard(state.zones.deck[0], "hand");
  save(); render();
}
function turnStart() {
  act(() => {
    [...state.zones.battle, ...state.zones.mana].forEach(id => state.cards[id].tapped = false);
    log("―― ターン開始：全てアンタップ ――");
    const id = state.zones.deck[0];
    if (id) moveCard(id, "hand"); else log("⚠ 山札がありません");
  });
}
const ACTIONS = {
  shuffle: () => act(() => { shuffleArr(state.zones.deck); state.zones.deck.forEach(id => state.cards[id].faceUp = false); log("山札をシャッフル"); }),
  viewDeck: () => openList("me", "deck"),
  revealTop: () => {
    const id = state.zones.deck[0]; if (!id) return;
    act(() => { const c = state.cards[id]; c.faceUp = !c.faceUp; log(c.faceUp ? `山札の上を公開:「${c.name}」` : "山札の上を裏向きに戻した"); });
  },
  untapMana: () => act(() => { state.zones.mana.forEach(id => state.cards[id].tapped = false); log("マナを全てアンタップ"); }),
  breakShield: () => { const id = state.zones.shield[state.zones.shield.length - 1]; if (id) act(() => moveCard(id, "hand")); },
};
function runAct(name) {
  if (name.startsWith("topTo:")) { const id = state.zones.deck[0]; if (id) act(() => moveCard(id, name.split(":")[1])); }
  else ACTIONS[name]?.();
}
function toggleTap(id) {
  const z = zoneOf(id); if (z !== "battle" && z !== "mana") return;
  act(() => { const c = state.cards[id]; c.tapped = !c.tapped; log(`${label(id)}を${c.tapped ? "タップ" : "アンタップ"}`); });
}
function flip(id, by = "") {
  const c = state.cards[id], z = zoneOf(id); c.faceUp = !c.faceUp;
  log(z === "hand" ? `${by}手札のカードの向きを変えた` : `${by}${ZONES[z]}の「${c.name}」を${c.faceUp ? "表" : "裏"}向きに`);
}

// ---------- 相手からの操作依頼を自分の盤面に反映 ----------
const OPP_OPS = {
  grave: "墓地へ送る", hand: "手札に戻す", mana: "マナゾーンへ送る", shield: "シールドに加える",
  deckTop: "山札の上へ", deckBottom: "山札の下へ", tap: "タップ", untap: "アンタップ", flip: "表向きにする",
  breakShield: "ブレイクする（相手の手札へ）",
};
function applyRequest(req) {
  const by = `【${opp?.name || "相手"}の操作】`;
  if (req.op === "randomDiscard") {
    const h = state.zones.hand; if (!h.length) return;
    act(() => { const id = h[Math.floor(Math.random() * h.length)]; moveCard(id, "grave", { by }); });
    toast("相手の効果で手札を1枚捨てました"); return;
  }
  const id = req.id; const z = state.cards[id] && zoneOf(id);
  // 相手が触れるのは公開ゾーン（バトル・マナ・シールド・墓地）のカードだけ
  if (!z || !["battle", "mana", "shield", "grave"].includes(z)) return;
  act(() => {
    const c = state.cards[id];
    switch (req.op) {
      case "tap": case "untap":
        if (z === "battle" || z === "mana") { c.tapped = req.op === "tap"; log(`${by}${label(id)}を${c.tapped ? "タップ" : "アンタップ"}`); } break;
      case "flip": flip(id, by); break;
      case "breakShield": case "hand": moveCard(id, "hand", { by }); break;
      case "deckTop": moveCard(id, "deck", { pos: "top", by }); break;
      case "deckBottom": moveCard(id, "deck", { pos: "bottom", by }); break;
      case "grave": case "mana": case "shield": if (z !== req.op) moveCard(id, req.op, { by }); break;
    }
  });
  toast(`相手が${OPP_OPS[req.op] || req.op}を実行しました`);
}
function sendRequest(op, id, text) {
  if (!channel) return;
  channel.send({ type: "broadcast", event: "req", payload: { to: 3 - session.seat, op, id } });
  toast(`${text}を相手の盤面に送りました`);
}

// ---------- 同期（Supabase） ----------
function publicCard(id) {
  const c = state.cards[id];
  return c.faceUp ? { id, name: c.name, cost: c.cost, civ: c.civ, faceUp: true, tapped: c.tapped } : { id, faceUp: false, tapped: c.tapped };
}
function publicBoard() {
  const top = state.zones.deck[0];
  return {
    name: session.name,
    deck: state.zones.deck.length, deckTop: top && state.cards[top].faceUp ? publicCard(top) : null,
    hand: state.zones.hand.length,
    zones: Object.fromEntries(["battle", "mana", "shield", "grave"].map(z => [z, state.zones[z].map(publicCard)])),
    log: state.log.slice(0, 40),
  };
}
function schedulePublish() {
  if (!sb) return;
  clearTimeout(publishTimer);
  publishTimer = setTimeout(async () => {
    const { error } = await sb.from(CFG.table).upsert({ room: session.room, seat: session.seat, board: publicBoard(), updated_at: new Date().toISOString() });
    if (error) { console.error(error); toast("同期に失敗しました: " + error.message); }
  }, 150);
}
async function connect() {
  sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: false } });
  const fetchOpp = async () => {
    const { data } = await sb.from(CFG.table).select("board").eq("room", session.room).eq("seat", 3 - session.seat).maybeSingle();
    if (data) { opp = data.board; render(); }
  };
  fetchOpp();
  channel = sb.channel("cardgame:" + session.room, { config: { presence: { key: String(session.seat) } } })
    .on("postgres_changes", { event: "*", schema: "public", table: CFG.table, filter: `room=eq.${session.room}` }, p => {
      if (p.new && p.new.seat === 3 - session.seat) { opp = p.new.board; render(); }
    })
    .on("broadcast", { event: "req" }, ({ payload }) => { if (payload.to === session.seat) applyRequest(payload); })
    .on("presence", { event: "sync" }, () => {
      oppOnline = !!channel.presenceState()[String(3 - session.seat)];
      renderStatus();
    })
    .on("presence", { event: "join" }, ({ key }) => {
      // 相手が入ってきたら最新の盤面を送り直し、相手の盤面も取り直す
      if (key === String(3 - session.seat)) { schedulePublish(); fetchOpp(); }
    })
    .subscribe(status => {
      if (status === "SUBSCRIBED") { channel.track({ name: session.name }); schedulePublish(); fetchOpp(); }
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") toast("リアルタイム接続に失敗しました");
    });
}
function renderStatus() {
  $("#oppDot").classList.toggle("on", oppOnline);
  $("#oppStatus").textContent = oppOnline ? `${opp?.name || "相手"} 接続中` : "相手を待っています";
}

// ---------- rendering ----------
function cardEl(c, { side = "me", inList = false, pile = null, num = null } = {}) {
  const el = document.createElement("div");
  // 自分の手札・一覧表示では裏向きでも中身が見える（点線枠で裏向きと分かる）
  const showFace = c.faceUp || (side === "me" && inList);
  el.className = "card" + (showFace ? "" : " back") + (!c.faceUp && showFace ? " peek" : "") + (c.tapped && !inList ? " tapped" : "");
  if (showFace) {
    el.innerHTML = `<div class="civ" style="background:${CIV[c.civ] || "#999"}"></div><div class="name"></div>${c.cost ? `<div class="cost"></div>` : ""}`;
    el.querySelector(".name").textContent = c.name;
    if (c.cost) el.querySelector(".cost").textContent = c.cost;
  }
  if (num) { const n = document.createElement("span"); n.className = "shield-num"; n.textContent = num; el.appendChild(n); }
  el.addEventListener("click", e => {
    e.stopPropagation(); hideMenu();
    if (pile) openList(side, pile);
    else if (side === "me") openMenu(c.id, e.clientX, e.clientY);
    else if (c.id) openOppMenu(c, e.clientX, e.clientY);
  });
  if (side === "me" && c.id) {
    el.draggable = true;
    el.addEventListener("dblclick", e => { e.stopPropagation(); hideMenu(); toggleTap(c.id); });
    el.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", c.id); hideMenu(); });
  }
  return el;
}
function zoneCards(side, z) {
  if (side === "me") return state.zones[z].map(id => state.cards[id]);
  if (!opp) return [];
  if (z === "hand") return Array.from({ length: opp.hand }, () => ({ faceUp: false }));
  if (z === "deck") return opp.deck ? [opp.deckTop || { faceUp: false }] : [];
  return opp.zones[z] || [];
}
function render() {
  for (const zoneEl of document.querySelectorAll(".board .zone")) {
    const side = zoneEl.dataset.side, z = zoneEl.dataset.zone;
    const box = zoneEl.querySelector(".cards"); box.innerHTML = "";
    const cards = zoneCards(side, z);
    if (z === "deck" || z === "grave") {
      const total = side === "opp" && z === "deck" ? (opp?.deck || 0) : cards.length;
      if (cards.length) box.appendChild(cardEl(z === "deck" ? cards[0] : cards[cards.length - 1], { side, pile: z }));
      const cnt = document.createElement("div"); cnt.className = "count"; cnt.textContent = total + "枚"; box.appendChild(cnt);
    } else {
      cards.forEach((c, i) => box.appendChild(cardEl(c, { side, num: z === "shield" ? i + 1 : null })));
    }
    const cEl = document.querySelector(`[data-count="${side === "opp" ? "opp-" : ""}${z}"]`);
    if (cEl) {
      if (z === "mana") cEl.textContent = `(${cards.length}枚 / 使用可能 ${cards.filter(c => !c.tapped).length})`;
      else cEl.textContent = `(${cards.length}枚)`;
    }
  }
  $("#oppName").textContent = opp ? `相手：${opp.name || "プレイヤー" + (3 - session.seat)}` : "相手：まだ入室していません";
  $("#myName").textContent = `自分：${session.name || "プレイヤー"}`;
  const logs = state.log.map(l => ({ ...l, mine: true })).concat((opp?.log || []).map(l => ({ ...l, mine: false })))
    .sort((a, b) => b.t - a.t).slice(0, 200);
  $("#log").innerHTML = logs.map(l => `<div class="${l.mine ? "" : "opp-log"}">${l.mine ? "" : "相手: "}${escapeHtml(l.msg)}</div>`).join("");
  if (listOpen) renderList();
  renderStatus();
}

// ---------- menus ----------
const menu = $("#menu");
function menuBuilder(titleText) {
  menu.innerHTML = "";
  const title = document.createElement("div"); title.className = "title"; title.textContent = titleText; menu.appendChild(title);
  return {
    add(text, fn, cls) { const b = document.createElement("button"); b.textContent = text; if (cls) b.className = cls;
      b.onclick = e => { e.stopPropagation(); hideMenu(); fn(); }; menu.appendChild(b); },
    sep() { const s = document.createElement("div"); s.className = "sep"; menu.appendChild(s); },
  };
}
function showMenuAt(x, y) {
  menu.style.display = "flex";
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
}
function openMenu(id, x, y) {
  const c = state.cards[id]; const z = zoneOf(id);
  const m = menuBuilder(`${c.name}（${ZONES[z]}）`);
  m.add(c.faceUp ? "🔄 裏向きにする" : "🔄 表向きにする", () => act(() => flip(id)));
  if (z === "battle" || z === "mana") m.add(c.tapped ? "↩ アンタップ" : "↪ タップ", () => toggleTap(id));
  m.sep();
  const dests = [["hand", "✋ 手札へ"], ["battle", "⚔ バトルゾーンへ"], ["mana", "💎 マナゾーンへ"], ["shield", "🛡 シールドへ"], ["grave", "🪦 墓地へ"]];
  for (const [d, t] of dests) if (d !== z) m.add(t, () => act(() => moveCard(id, d)), d === "grave" ? "danger" : "");
  m.add("📚 山札の上へ", () => act(() => moveCard(id, "deck", { pos: "top" })));
  m.add("📚 山札の下へ", () => act(() => moveCard(id, "deck", { pos: "bottom" })));
  showMenuAt(x, y);
}
function openOppMenu(c, x, y) {
  if (!opp) return;
  const z = Object.keys(opp.zones).find(k => opp.zones[k].some(o => o.id === c.id));
  if (!z) return;
  const name = c.faceUp ? c.name : "裏向きのカード";
  const m = menuBuilder(`相手の${name}（${ZONES[z]}）`);
  const ops = {
    battle: ["grave", "hand", "mana", "shield", "deckBottom", "deckTop", c.tapped ? "untap" : "tap"],
    mana: ["grave", "hand", c.tapped ? "untap" : "tap"],
    shield: ["breakShield", "grave", "flip"],
    grave: ["hand", "mana", "deckBottom"],
  }[z] || [];
  const labels = { ...OPP_OPS, grave: "🪦 破壊（墓地へ）", hand: "✋ 手札に戻す（バウンス）", breakShield: "💥 ブレイク（相手の手札へ）", mana: "💎 マナ送り", shield: "🛡 シールド送り" };
  for (const op of ops) m.add(labels[op], () => sendRequest(op, c.id, `「${labels[op].replace(/^\S+ /, "")}」`), op === "grave" || op === "breakShield" ? "danger" : "");
  showMenuAt(x, y);
}
function hideMenu() { menu.style.display = "none"; }
document.addEventListener("click", hideMenu);

// ---------- drag & drop ----------
for (const zoneEl of document.querySelectorAll('.board .zone[data-side="me"]')) {
  zoneEl.addEventListener("dragover", e => { e.preventDefault(); zoneEl.classList.add("drag-over"); });
  zoneEl.addEventListener("dragleave", () => zoneEl.classList.remove("drag-over"));
  zoneEl.addEventListener("drop", e => {
    e.preventDefault(); zoneEl.classList.remove("drag-over");
    const id = e.dataTransfer.getData("text/plain"); const to = zoneEl.dataset.zone;
    if (!state.cards[id] || zoneOf(id) === to) return;
    act(() => moveCard(id, to, { pos: to === "deck" ? "top" : "end" }));
  });
}
for (const zoneEl of document.querySelectorAll(".board .zone.pile")) {
  zoneEl.addEventListener("click", () => {
    if (zoneEl.dataset.side === "opp" && zoneEl.dataset.zone === "deck") return; // 相手の山札は見られない
    openList(zoneEl.dataset.side, zoneEl.dataset.zone);
  });
}

// ---------- list modal (山札・墓地) ----------
let listOpen = null; // { side, zone }
const listModal = $("#listModal");
function openList(side, z) {
  if (side === "opp" && z === "deck") return;
  listOpen = { side, zone: z }; listModal.classList.add("open"); renderList();
}
function renderList() {
  const { side, zone } = listOpen;
  const cards = side === "me" ? state.zones[zone].map(id => state.cards[id]) : (opp?.zones[zone] || []);
  $("#listTitle").textContent = `${side === "opp" ? "相手の" : ""}${ZONES[zone]}（${cards.length}枚）${zone === "deck" ? " ― 左が一番上" : " ― 右が最新"}`;
  const box = $("#listCards"); box.innerHTML = "";
  cards.forEach(c => box.appendChild(cardEl(c, { side, inList: true })));
}
$("#btnCloseList").onclick = () => {
  listModal.classList.remove("open");
  if (listOpen?.side === "me" && listOpen.zone === "deck") {
    act(() => { shuffleArr(state.zones.deck); state.zones.deck.forEach(id => state.cards[id].faceUp = false); log("山札を見たのでシャッフル"); });
  }
  listOpen = null;
};

// ---------- setup / lobby ----------
const setupModal = $("#setupModal"), deckText = $("#deckText");
function updateCount() { $("#deckCount").textContent = `合計 ${parseDeck(deckText.value).length} 枚`; }
function openSetup() {
  let t = null; try { t = localStorage.getItem("cardgame:deck"); } catch (e) {}
  deckText.value = t || SAMPLE_DECK; updateCount(); setupModal.classList.add("open");
}
$("#btnSetup").onclick = openSetup;
deckText.addEventListener("input", updateCount);
$("#btnCancelSetup").onclick = () => setupModal.classList.remove("open");
$("#btnStart").onclick = () => { setupModal.classList.remove("open"); startGame(deckText.value); };
$("#btnTurn").onclick = turnStart;
$("#btnDraw").onclick = () => draw(1);
$("#btnUndo").onclick = undo;
document.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); runAct(b.dataset.act); }));
document.querySelectorAll("[data-oppact]").forEach(b => b.addEventListener("click", e => {
  e.stopPropagation(); if (opp?.hand) sendRequest("randomDiscard", null, "「ランダムに1枚捨てさせる」");
}));
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.target.closest("textarea,input")) { e.preventDefault(); undo(); } });

$("#btnInvite").onclick = async () => {
  const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(session.room)}&seat=${3 - session.seat}`;
  try { await navigator.clipboard.writeText(url); toast("招待リンクをコピーしました"); } catch (e) { prompt("このリンクを相手に送ってください", url); }
};
$("#btnLeave").onclick = () => { location.href = location.pathname; };

function enter(room, seat, name) {
  session = { room, seat, name: name || `プレイヤー${seat || ""}` };
  try { localStorage.setItem("cardgame:name", session.name); } catch (e) {}
  $("#lobbyModal").classList.remove("open");
  $("#oppArea").classList.toggle("hidden", !room);
  $("#roomInfo").classList.toggle("hidden", !room);
  if (room) {
    $("#roomLabel").textContent = `ルーム: ${room} / プレイヤー${seat}`;
    history.replaceState(null, "", `?room=${encodeURIComponent(room)}&seat=${seat}`);
    connect();
  }
  if (!loadLocal()) startGame((() => { try { return localStorage.getItem("cardgame:deck"); } catch (e) { return null; } })() || SAMPLE_DECK);
  else { render(); schedulePublish(); }
}
function validRoom(r) { return /^[A-Za-z0-9_-]{1,40}$/.test(r); }

(function init() {
  let name = ""; try { name = localStorage.getItem("cardgame:name") || ""; } catch (e) {}
  const room = params.get("room"), seat = +params.get("seat");
  $("#inName").value = name;
  $("#inRoom").value = room || Math.random().toString(36).slice(2, 8);
  if (room && validRoom(room) && (seat === 1 || seat === 2)) {
    if (name) return enter(room, seat, name);
    // 招待リンクから来た場合は名前だけ聞く
    $("#inRoom").value = room;
  }
  $("#roomInfo").classList.add("hidden");
  $("#lobbyModal").classList.add("open");
  document.querySelectorAll("#lobbyModal [data-seat]").forEach(b => b.onclick = () => {
    const r = $("#inRoom").value.trim();
    if (!validRoom(r)) { $("#lobbyError").textContent = "ルームコードは英数字・-・_ で40文字までにしてください"; return; }
    enter(r, +b.dataset.seat, $("#inName").value.trim());
  });
  $("#btnSolo").onclick = () => enter(null, 0, $("#inName").value.trim());
})();
