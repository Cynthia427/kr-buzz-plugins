// Native Buzz API v1 plugin: KreativReason Hyperion Delivery Hub v2.
// Combines Buzz-native kind-30315 zero-paste sign-in, live inline Buzz chat
// (outbox.send kind 9 + session.observe), right-side slide-over drawer,
// Video + Screenshot Gallery, and interactive DE/EN UAT Checklists.

const DEFAULT_BASE_URL = "https://hyperion-control-plane-cneo54h3jq-ew.a.run.app";
const STORAGE_KEY = "kr.hyperion.delivery.settings.v2";
const SIGNIN_KIND = 30315;
const SIGNIN_D = "kr.hyperion.delivery.signin";
const KNOWN_AGENT_PUBKEYS = {
  leadtunnel: "34b743d1a6e8020551d387c5d470e59e015387cc65fcfe5f30121e802302815d",
  autopilot: "50c6ce26954abbd6095a3b45c7a9bb3c22ec41e23e11159c3702120eb46e7ef8",
  vivavolt: "bbdc072023fcd24078ec18efacb948bdda8b324f6d44bdd2ff4abbc1dbf05aeb",
};

const CSS = `
.krh-wrap { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; padding: var(--space-panel-inset, 16px); gap: 12px; font-family: inherit; }
.krh-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; border-bottom: 1px solid var(--border, rgba(148,163,184,0.22)); padding-bottom: 10px; }
.krh-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.krh-title-row h1 { margin: 0; font-size: 17px; font-weight: 600; }
.krh-pill { font-size: 12px; padding: 2px 9px; border-radius: 99px; border: 1px solid var(--border, rgba(148,163,184,0.32)); opacity: 0.9; background: transparent; color: inherit; }
.krh-pill.click { cursor: pointer; }
.krh-select { font-size: 12px; padding: 3px 9px; border-radius: 99px; border: 1px solid var(--border, rgba(148,163,184,0.35)); background: rgba(127,127,127,0.12); color: inherit; cursor: pointer; }
.krh-search { border: 1px solid var(--border, rgba(148,163,184,0.32)); border-radius: 99px; padding: 5px 12px; font-size: 12.5px; background: rgba(127,127,127,0.08); color: inherit; width: 190px; }
.krh-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.krh-btn { border: 1px solid var(--border, rgba(148,163,184,0.35)); background: rgba(127,127,127,0.12); color: inherit; padding: 5px 11px; border-radius: 99px; font-size: 12.5px; font-weight: 500; cursor: pointer; }
.krh-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.krh-btn.solid { background: #2563eb; color: #fff; border-color: #2563eb; }
.krh-btn.ok { background: #16a34a; color: #fff; border-color: #16a34a; }
.krh-btn.warn { background: #d97706; color: #fff; border-color: #d97706; }
.krh-btn.sm { padding: 4px 10px; font-size: 12px; }
.krh-board { display: grid; grid-template-columns: repeat(4, minmax(210px, 1fr)); gap: 12px; flex: 1; min-height: 0; overflow: auto; }
@media (max-width: 820px) { .krh-board { grid-template-columns: 1fr; } }
.krh-col { border: 1px solid var(--border, rgba(148,163,184,0.22)); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 240px; }
.krh-col-h { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.78; padding-bottom: 6px; border-bottom: 1px solid var(--border, rgba(148,163,184,0.2)); }
.krh-card { border: 1px solid var(--border, rgba(148,163,184,0.22)); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; cursor: pointer; transition: border-color 0.14s, background 0.14s; }
.krh-card:hover { border-color: rgba(96,165,250,0.65); background: rgba(127,127,127,0.06); }
.krh-card.active { border-color: #3b82f6; background: rgba(59,130,246,0.09); }
.krh-card-top { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.75; }
.krh-card-title { font-size: 13px; font-weight: 500; line-height: 1.38; overflow-wrap: anywhere; word-break: break-word; }
.krh-foot { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; opacity: 0.65; padding-top: 4px; flex-wrap: wrap; gap: 8px; }
.krh-drawer-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.42); z-index: 9998; display: flex; justify-content: flex-end; }
.krh-drawer { width: min(560px, 96vw); height: 100%; background: var(--surface, #181a1f); color: var(--text, #f3f4f6); border-left: 1px solid var(--border, rgba(255,255,255,0.16)); display: flex; flex-direction: column; box-shadow: -16px 0 48px rgba(0,0,0,0.5); }
.krh-d-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--border, rgba(255,255,255,0.12)); }
.krh-d-head h2 { margin: 0; font-size: 15px; font-weight: 600; }
.krh-d-body { flex: 1; overflow-y: auto; padding: 16px 18px; display: flex; flex-direction: column; gap: 16px; }
.krh-sec { display: flex; flex-direction: column; gap: 8px; }
.krh-sec-h { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.7; display: flex; justify-content: space-between; align-items: center; }
.krh-media { position: relative; background: #0b1220; border: 1px solid rgba(148,163,184,0.2); border-radius: 10px; min-height: 200px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #94a3b8; font-size: 12.5px; text-align: center; padding: 10px; }
.krh-media video, .krh-media img { width: 100%; max-height: 300px; object-fit: contain; border-radius: 6px; }
.krh-media img { cursor: zoom-in; }
.krh-expand-btn { position: absolute; top: 8px; right: 8px; background: rgba(15,23,42,0.82); color: #f8fafc; border: 1px solid rgba(255,255,255,0.22); border-radius: 99px; padding: 4px 10px; font-size: 11.5px; font-weight: 500; cursor: pointer; }
.krh-expand-btn:hover { background: rgba(37,99,235,0.9); }
.krh-lb-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.86); backdrop-filter: blur(4px); z-index: 10050; display: flex; align-items: center; justify-content: center; padding: 20px; }
.krh-lb { width: min(1240px, 94vw); max-height: 92vh; background: #0f172a; color: #f8fafc; border: 1px solid rgba(255,255,255,0.18); border-radius: 14px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 28px 80px rgba(0,0,0,0.75); }
.krh-lb-head { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.12); gap: 12px; }
.krh-lb-stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 16px; background: #020617; overflow: auto; }
.krh-lb-stage img, .krh-lb-stage video { max-width: 100%; max-height: 78vh; object-fit: contain; border-radius: 8px; }
.krh-thumbs { display: flex; gap: 8px; flex-wrap: wrap; }
.krh-thumb { width: 58px; height: 40px; object-fit: cover; border-radius: 6px; border: 2px solid transparent; cursor: pointer; opacity: 0.78; }
.krh-thumb.active { border-color: #22c55e; opacity: 1; }
.krh-check-item { display: flex; align-items: flex-start; gap: 10px; padding: 9px 11px; border-radius: 9px; border: 1px solid rgba(148,163,184,0.25); background: rgba(127,127,127,0.07); cursor: pointer; }
.krh-check-item.done { border-color: rgba(34,197,94,0.55); background: rgba(34,197,94,0.1); }
.krh-check-box { width: 18px; height: 18px; border-radius: 5px; border: 1.5px solid rgba(148,163,184,0.6); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; font-size: 12px; }
.krh-check-item.done .krh-check-box { background: #16a34a; border-color: #16a34a; color: #fff; }
.krh-sub-en { font-size: 11.5px; opacity: 0.65; margin-top: 2px; line-height: 1.35; }
.krh-input { width: 100%; border: 1px solid var(--border, rgba(148,163,184,0.35)); border-radius: 8px; padding: 8px 10px; font-family: inherit; font-size: 13px; background: rgba(127,127,127,0.08); color: inherit; box-sizing: border-box; }
.krh-box { border-left: 3px solid #60a5fa; padding: 10px 12px; border-radius: 6px; background: rgba(127,127,127,0.1); white-space: pre-wrap; font-size: 13px; line-height: 1.5; }
.krh-thread { display: flex; flex-direction: column; gap: 8px; }
.krh-msg { padding: 8px 11px; border-radius: 9px; background: rgba(127,127,127,0.12); font-size: 12.5px; line-height: 1.45; white-space: pre-wrap; }
.krh-msg.me { background: rgba(37,99,235,0.2); align-self: flex-end; max-width: 90%; }
.krh-msg-who { font-size: 10.5px; opacity: 0.65; margin-bottom: 3px; }
.krh-settings { display: flex; flex-direction: column; gap: 12px; max-width: 480px; }
`;

const I18N = {
  de: {
    assistant: "Assistent",
    search: "Aufgaben suchen (/)",
    refresh: "Aktualisieren",
    loading: "Laden…",
    settings: "Einstellungen",
    colNeeds: "Braucht dich",
    colProg: "In Arbeit",
    colRev: "Bereit zum Testen",
    colLive: "Live",
    questionsBadge: "❓ Fragen",
    reviewQuote: "Angebot prüfen",
    answerQuestions: "Fragen beantworten",
    inProgress: "In Arbeit",
    videoReady: "🎬 Video & Nachweis",
    shotsReady: "📸 Screenshots",
    stagingBadge: "🧪 Staging",
    reviewAndTest: "Prüfen & Testen",
    liveLabel: "Live",
    approvedProd: "Freigegeben für Prod",
    close: "Schließen",
    openStaging: "Staging öffnen ↗",
    checklistHeader: "Test-Checkliste",
    checkedOf: (n, total) => `${n} / ${total} geprüft`,
    approveProd: "✅ Für Produktion freigeben",
    requestChanges: "Änderungen anfragen",
    noProofYet: "Noch kein QA-Video oder Screenshot hinterlegt. Klicke oben auf „Staging öffnen“, um die Änderung live zu prüfen.",
    videoTab: "🎬 Video",
    shotsTab: (n) => `📸 Screenshots (${n})`,
    kickPlaceholder: "Was funktioniert bei diesem Ticket noch nicht?",
    proofPlaceholder: "Optionaler Nachweis-Link (Screenshot-/Video-URL)",
    confirmWith: (a) => `Mit ${a} abgleichen`,
    sendBackBacklog: "Ja, zurück ins Backlog",
    submitUnblock: "Ja, senden & freigeben",
    approveQuote: (eur) => `€${eur} freigeben & starten`,
    emptyCol: "Aktuell keine Einträge.",
    askSec: (a) => `${a} im Buzz-Chat fragen`,
    summarize: "Zusammenfassen",
    followUp: "Nachfragen",
    chatHint: (a) => `Nachrichten erscheinen hier und landen direkt im Buzz-Chat mit ${a}.`,
    sendTo: (a) => `An ${a} senden`,
    cancel: "Abbrechen",
    soloHint: (a) => `Neue Fehler oder Wünsche? Schreib einfach @${a} im Solo-Chat — nur deine Firma sieht dieses Board.`,
    alsoPosted: (a) => `Auch im Buzz-Chat mit ${a} gepostet.`,
    notConnectedChat: (a) => `Tipp: Hinterlege deine Kanal-ID in Einstellungen → Delivery Hub, damit Antworten direkt mit @${a} im Kanal synchronisiert werden.`,
    you: "Du",
  },
  en: {
    assistant: "Assistant",
    search: "Search tasks (/)",
    refresh: "Refresh",
    loading: "Loading…",
    settings: "Settings",
    colNeeds: "Needs You",
    colProg: "In Progress",
    colRev: "Ready for Review",
    colLive: "Live",
    questionsBadge: "❓ Questions",
    reviewQuote: "Review Quote",
    answerQuestions: "Answer Questions",
    inProgress: "In Progress",
    videoReady: "🎬 Video ready",
    shotsReady: "📸 Screenshots",
    stagingBadge: "🧪 Staging",
    reviewAndTest: "Review & Test",
    liveLabel: "Live",
    approvedProd: "Approved for Prod",
    close: "Close",
    openStaging: "Open Staging ↗",
    checklistHeader: "Test Checklist",
    checkedOf: (n, total) => `${n} / ${total} checked`,
    approveProd: "✅ Approve for Production",
    requestChanges: "Request Changes",
    noProofYet: "No QA video or screenshot attached yet. Click Open Staging above to verify live.",
    videoTab: "🎬 Video",
    shotsTab: (n) => `📸 Screenshots (${n})`,
    kickPlaceholder: "What still needs to be fixed on this ticket?",
    proofPlaceholder: "Optional proof link (screenshot/video URL)",
    confirmWith: (a) => `Confirm with ${a}`,
    sendBackBacklog: "Yes, Send Back to Backlog",
    submitUnblock: "Yes, Submit & Unblock",
    approveQuote: (eur) => `Approve €${eur} & Start Work`,
    emptyCol: "Nothing here right now.",
    askSec: (a) => `Ask ${a} in Buzz Chat`,
    summarize: "Summarize",
    followUp: "Follow up",
    chatHint: (a) => `Messages appear here and also land in your live Buzz chat with ${a}.`,
    sendTo: (a) => `Send to ${a}`,
    cancel: "Cancel",
    soloHint: (a) => `New bug or request? Just chat with @${a} in Solo — you only ever see your own company's tasks.`,
    alsoPosted: (a) => `Also posted in your Buzz chat with ${a}.`,
    notConnectedChat: (a) => `Tip: Add your Buzz channel ID in Settings → Delivery Hub to sync replies live with @${a}.`,
    you: "You",
  },
};

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

function detectSlugFromHost() {
  try {
    const host = String((window.location && window.location.hostname) || "").toLowerCase();
    for (const known of ["leadtunnel", "vivavolt", "autopilot", "driveoz"]) {
      if (host.includes(known)) return known;
    }
  } catch {
    // ignore
  }
  return "leadtunnel";
}

function loadSettings() {
  const fallbackSlug = detectSlugFromHost();
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem("kr.hyperion.delivery.settings.v1") || "null");
    if (raw && typeof raw === "object") {
      return {
        clientSlug: String(raw.clientSlug || fallbackSlug).trim() || fallbackSlug,
        baseUrl: String(raw.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, "") || DEFAULT_BASE_URL,
        portalToken: String(raw.portalToken || "").trim(),
        channelId: String(raw.channelId || "").trim(),
        agentPubkey: String(raw.agentPubkey || "").trim().toLowerCase(),
      };
    }
  } catch {
    // ignore
  }
  return { clientSlug: fallbackSlug, baseUrl: DEFAULT_BASE_URL, portalToken: "", channelId: "", agentPubkey: "" };
}

function saveSettings(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function resolveMediaUrl(rawUrl, baseUrl) {
  const u = String(rawUrl || "").trim();
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  if (u.startsWith("/")) return `${baseUrl}${u}`;
  return u;
}

function createAuthApi(host, relay) {
  let sessionTok = null; // { value, until, clients, is_admin }
  let pendingSignIn = null;

  async function rawHttp(url, method, headers, body) {
    if (host && typeof host.request === "function") {
      const resp = await host.request({ url, method, headers, body });
      return { status: resp.status, text: resp.body || "" };
    }
    const resp = await fetch(url, { method, headers, body });
    return { status: resp.status, text: await resp.text() };
  }

  async function waitForRelayReady() {
    if (!relay || typeof relay.snapshot !== "function") return { ok: false, reason: "relay service unavailable" };
    const cur = relay.snapshot();
    if (cur && cur.status === "ready" && cur.session) return { ok: true, snap: cur };
    if (typeof relay.subscribe !== "function") return { ok: false, reason: `relay status=${cur ? cur.status : "none"}` };
    return new Promise((resolve) => {
      let done = false;
      let off = null;
      const finish = (res) => { if (done) return; done = true; clearTimeout(t); if (off) off(); resolve(res); };
      const t = setTimeout(() => {
        const s = relay.snapshot();
        finish({ ok: false, reason: `relay status=${s ? s.status : "none"}` });
      }, 4000);
      off = relay.subscribe(() => {
        const s = relay.snapshot();
        if (s && s.status === "ready" && s.session) finish({ ok: true, snap: s });
      });
    });
  }

  async function buzzAutoSignIn(baseUrl) {
    const ready = await waitForRelayReady();
    if (!ready.ok) return { error: ready.reason };
    const outbox = ready.snap.session.outbox;
    if (!outbox) return { error: "relay outbox missing" };
    if (typeof outbox.supports === "function" && !outbox.supports(SIGNIN_KIND)) {
      return { error: `Buzz outbox does not support kind ${SIGNIN_KIND} signing` };
    }

    const nonce = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const created = Math.floor(Date.now() / 1000);
    const url = `${baseUrl}/v1/portal/session`;

    const matchEvent = (e) => (
      e && e.kind === SIGNIN_KIND && typeof e.sig === "string" && e.sig.length === 128 &&
      Array.isArray(e.tags) && e.tags.some((t) => t[0] === "n" && t[1] === nonce)
    );

    const findSigned = () => {
      for (const op of outbox.snapshot() || []) {
        if (!op) continue;
        if (matchEvent(op.signed)) return op.signed;
        if (matchEvent(op.event)) return op.event;
      }
      return null;
    };

    let wake;
    let timer;
    let offOutbox = null;
    let offSend = null;
    let obsView = null;
    let offObs = null;
    const signedPromise = new Promise((resolve, reject) => {
      wake = resolve;
      timer = setTimeout(() => reject(new Error("Buzz outbox signing timed out")), 9000);
    });
    offOutbox = outbox.subscribe(() => {
      const hit = findSigned();
      if (hit) wake(hit);
    });
    if (typeof outbox.observeSend === "function") {
      try {
        offSend = outbox.observeSend((item) => {
          const cand = (item && (item.signed || item.event)) || item;
          if (matchEvent(cand)) wake(cand);
        });
      } catch { /* ignore */ }
    }
    if (ready.snap.session && typeof ready.snap.session.observe === "function") {
      try {
        obsView = ready.snap.session.observe([{ kinds: [SIGNIN_KIND], "#d": [SIGNIN_D], limit: 10 }]);
        const checkObs = () => {
          const evs = (obsView && obsView.snapshot && obsView.snapshot().events) || [];
          const hit = evs.find(matchEvent);
          if (hit) wake(hit);
        };
        offObs = obsView.subscribe(checkObs);
      } catch { /* ignore */ }
    }
    let ev;
    try {
      outbox.send({
        kind: SIGNIN_KIND,
        content: "",
        tags: [["d", SIGNIN_D], ["u", url], ["method", "POST"], ["n", nonce], ["expiration", String(created + 60)]],
      });
      const early = findSigned();
      if (early) wake(early);
      ev = await signedPromise;
    } finally {
      clearTimeout(timer);
      if (offOutbox) offOutbox();
      if (offSend) offSend();
      if (offObs) offObs();
      if (obsView && typeof obsView.dispose === "function") { try { obsView.dispose(); } catch { /* ignore */ } }
    }

    const r = await rawHttp(url, "POST", { "content-type": "application/json" }, JSON.stringify({ event: ev }));
    if (r.status !== 200) return { error: `portal/session HTTP ${r.status}: ${r.text.slice(0, 120)}` };
    const body = JSON.parse(r.text || "{}");
    if (!body || typeof body.token !== "string") return { error: "portal/session returned no token" };
    return {
      value: body.token,
      until: Date.now() + Math.max(30, (body.expiresIn || 600) - 30) * 1000,
      clients: body.clients || [],
      is_admin: Boolean(body.is_admin),
    };
  }

  let lastSignInErr = "";

  async function ensureToken(baseUrl, manualToken) {
    if (manualToken) return { token: manualToken, meta: sessionTok };
    if (sessionTok && sessionTok.until > Date.now()) return { token: sessionTok.value, meta: sessionTok };
    pendingSignIn = pendingSignIn || buzzAutoSignIn(baseUrl)
      .then((res) => {
        if (res && res.value) {
          sessionTok = res;
          lastSignInErr = "";
          return res;
        }
        lastSignInErr = (res && res.error) || "auto-signin failed";
        return null;
      })
      .catch((e) => { lastSignInErr = String(e && e.message ? e.message : e); return null; })
      .finally(() => { pendingSignIn = null; });
    const res = await pendingSignIn;
    return { token: res ? res.value : "", meta: res };
  }

  async function call(path, method = "GET", bodyObj = null) {
    const { baseUrl, portalToken } = loadSettings();
    const { token, meta } = await ensureToken(baseUrl, portalToken);
    const headers = {};
    if (bodyObj) headers["content-type"] = "application/json";
    if (token) headers["x-portal-token"] = token;
    const body = bodyObj ? JSON.stringify(bodyObj) : undefined;
    const r = await rawHttp(`${baseUrl}${path}`, method, headers, body);
    if (r.status === 401) {
      sessionTok = null;
      const hint = lastSignInErr ? ` (Buzz auto-sign-in: ${lastSignInErr})` : "";
      throw new Error(`Sign in with a registered Buzz identity, or paste your Client Portal Key in Settings → Plugins → Delivery Hub.${hint}`);
    }
    if (r.status < 200 || r.status >= 300) {
      throw new Error(`Hyperion API ${r.status}`);
    }
    return { data: JSON.parse(r.text || "{}"), meta };
  }

  function resolveChannelId(rawInput) {
    const clean = String(rawInput || "").trim().replace(/^#/, "");
    if (/^[0-9a-f-]{32,40}$/i.test(clean)) return clean;
    try {
      const snap = relay && relay.snapshot && relay.snapshot();
      const s = snap && snap.session;
      const chList = (s && s.channels && typeof s.channels.snapshot === "function" && s.channels.snapshot()) || [];
      const arr = Array.isArray(chList) ? chList : Object.values(chList || {});
      const wanted = clean.toLowerCase() || "qa-review";
      const hit = arr.find((c) => c && String(c.name || "").toLowerCase() === wanted)
        || arr.find((c) => c && String(c.name || "").toLowerCase().includes("qa"));
      if (hit && hit.id) return String(hit.id);
    } catch { /* ignore */ }
    return clean;
  }

  function sendBuzzChat(channelId, text, ticketId, agentPubkey) {
    try {
      const resolvedCh = resolveChannelId(channelId);
      if (!relay || !resolvedCh || !text.trim()) return { ok: false };
      const snap = relay.snapshot();
      if (!snap || snap.status !== "ready" || !snap.session || !snap.session.outbox) return { ok: false };
      const outbox = snap.session.outbox;
      if (typeof outbox.supports !== "function" || !outbox.supports(9)) return { ok: false };
      const createdAt = Math.floor(Date.now() / 1000);
      const tags = [["h", resolvedCh], ["t", ticketId]];
      if (agentPubkey && /^[0-9a-f]{64}$/.test(agentPubkey)) tags.push(["p", agentPubkey]);
      const id = outbox.send({ kind: 9, content: text.trim(), tags });
      return { ok: true, id, channelId: resolvedCh, createdAt };
    } catch {
      return { ok: false };
    }
  }

  function watchBuzzReply(sent, ticketId, agentPubkey, onReply) {
    if (!relay || !sent || !sent.ok || !agentPubkey || !/^[0-9a-f]{64}$/.test(agentPubkey)) return () => {};
    let view = null;
    let off = null;
    let poll = null;
    let timer = null;
    let done = false;
    const stop = () => {
      done = true;
      if (poll) clearInterval(poll);
      if (timer) clearTimeout(timer);
      if (off) off();
      if (view && typeof view.dispose === "function") { try { view.dispose(); } catch { /* ignore */ } }
    };
    try {
      const snap = relay.snapshot();
      const s = snap && snap.session;
      if (!s || typeof s.observe !== "function") return stop;
      if (s.channels && typeof s.channels.ensure === "function") s.channels.ensure(sent.channelId);
      const since = sent.createdAt - 120;
      view = s.observe([{ kinds: [9], "#h": [sent.channelId], authors: [agentPubkey], since, limit: 30 }]);
      const check = () => {
        if (done) return;
        const events = (view.snapshot() && view.snapshot().events) || [];
        const hit = events
          .filter((e) => e && e.kind === 9 && e.pubkey === agentPubkey && e.created_at >= since && typeof e.content === "string" && e.content.trim())
          .filter((e) => (e.tags || []).some((t) => (t[0] === "e" && t[1] === sent.id) || (t[0] === "t" && t[1] === ticketId)) || e.content.includes(ticketId))
          .sort((a, b) => a.created_at - b.created_at)[0];
        if (hit) {
          stop();
          onReply(hit.content);
        }
      };
      off = view.subscribe(check);
      poll = setInterval(() => { try { view.refresh && view.refresh(); } catch { /* ignore */ } check(); }, 3000);
      timer = setTimeout(() => { stop(); onReply(null); }, 45000);
    } catch {
      return stop;
    }
    return stop;
  }

  return { call, sendBuzzChat, watchBuzzReply };
}

export const inject = ["react", "pages", "settingsCards", "navigation", "host", "relay"];

export function apply(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  const api = createAuthApi(ctx.host, ctx.relay);

  ctx.effect(() => {
    const style = document.createElement("style");
    style.dataset.krHyperionDelivery = "";
    style.textContent = CSS;
    document.head.append(style);
    return () => style.remove();
  });

  const openSettings = () => {
    if (ctx.navigation && typeof ctx.navigation.open === "function") {
      ctx.navigation.open({
        version: 1,
        kind: "settings",
        section: "kreativreason.hyperion-delivery/settings",
      }).catch(() => {});
    }
  };

  function BlobVideo({ src, autoPlay, style }) {
    const [blobUrl, setBlobUrl] = React.useState("");
    const [vErr, setVErr] = React.useState("");
    React.useEffect(() => {
      let alive = true;
      let created = "";
      setBlobUrl("");
      setVErr("");
      (async () => {
        try {
          let bytes;
          let ctype = "video/mp4";
          if (ctx.host && typeof ctx.host.requestBytes === "function") {
            const resp = await ctx.host.requestBytes({ url: src, maxBytes: 16000000, timeoutMs: 30000 });
            if (resp.status < 200 || resp.status >= 300) throw new Error(`HTTP ${resp.status}`);
            bytes = resp.body;
            const hMap = resp.headers || {};
            ctype = hMap["content-type"] || hMap["Content-Type"] || "video/mp4";
          } else {
            const resp = await fetch(src);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            ctype = resp.headers.get("content-type") || "video/mp4";
            bytes = new Uint8Array(await resp.arrayBuffer());
          }
          created = URL.createObjectURL(new Blob([bytes], { type: ctype }));
          if (alive) setBlobUrl(created);
        } catch (e) {
          if (alive) setVErr(String(e && e.message ? e.message : e));
        }
      })();
      return () => {
        alive = false;
        if (created) { try { URL.revokeObjectURL(created); } catch { /* ignore */ } }
      };
    }, [src]);

    if (vErr) {
      return h("div", { style: { padding: "12px", textAlign: "center" } },
        h("div", { style: { marginBottom: "8px", opacity: 0.8 } }, `Video load error: ${vErr}`),
        h("a", { className: "krh-btn sm", href: src, target: "_blank", style: { textDecoration: "none" } }, "Open Video ↗"),
      );
    }
    if (!blobUrl) {
      return h("div", { style: { padding: "24px", opacity: 0.75 } }, "Loading video…");
    }
    return h("video", { key: blobUrl, controls: true, autoPlay: Boolean(autoPlay), playsInline: true, src: blobUrl, style: style || { width: "100%", maxHeight: "300px", background: "#000" } });
  }

  function DeliveryBoardPage() {
    const initial = loadSettings();
    const [activeSlug, setActiveSlug] = React.useState(initial.clientSlug);
    const [allowedClients, setAllowedClients] = React.useState([]);
    const [board, setBoard] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [err, setErr] = React.useState("");
    const [query, setQuery] = React.useState("");
    const [selected, setSelected] = React.useState(null); // { colKey, item }
    const [checkedSteps, setCheckedSteps] = React.useState({});
    const [mediaTab, setMediaTab] = React.useState("video");
    const [activeShot, setActiveShot] = React.useState(0);
    const [showKick, setShowKick] = React.useState(false);
    const [kickReason, setKickReason] = React.useState("");
    const [proofLink, setProofLink] = React.useState("");
    const [answers, setAnswers] = React.useState({});
    const [restate, setRestate] = React.useState("");
    const [langOverride, setLangOverride] = React.useState("");
    const [chatOpen, setChatOpen] = React.useState(false);
    const [chatDraft, setChatDraft] = React.useState("");
    const [threads, setThreads] = React.useState({});
    const [lightbox, setLightbox] = React.useState(null); // { kind: 'video'|'shots', videoUrl, shots, idx, title }
    const searchRef = React.useRef(null);

    const refresh = React.useCallback(async (slugOverride) => {
      const targetSlug = slugOverride || activeSlug || loadSettings().clientSlug;
      setLoading(true);
      setErr("");
      try {
        const { data, meta } = await api.call(`/v1/portal/${encodeURIComponent(targetSlug)}/board`);
        setBoard(data);
        if (meta && Array.isArray(meta.clients) && meta.clients.length) {
          setAllowedClients(meta.clients);
        }
      } catch (e) {
        setErr(String(e && e.message ? e.message : e));
      } finally {
        setLoading(false);
      }
    }, [activeSlug]);

    React.useEffect(() => { refresh(activeSlug); }, [activeSlug, refresh]);

    React.useEffect(() => {
      const onKey = (e) => {
        if (e.key === "Escape") {
          setLightbox((cur) => {
            if (cur) return null;
            setSelected(null);
            return null;
          });
        }
        if (e.key === "/" && document.activeElement && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
          e.preventDefault();
          if (searchRef.current) searchRef.current.focus();
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, []);

    const settings = loadSettings();
    const slug = (board && board.client) || activeSlug;
    const assistant = (board && board.assistant) || "Assistant";
    const serverLocale = (board && board.buzz_locale) || "en";
    const effectiveMode = langOverride || serverLocale;
    const isGerman = effectiveMode === "de_en" || effectiveMode === "de";
    const showEnSub = effectiveMode === "de_en";
    const t = isGerman ? I18N.de : I18N.en;

    const rawCols = (board && board.columns) || { needs_you: [], in_progress: [], ready_for_review: [], live: [] };
    const q = query.trim().toLowerCase();
    const filterList = (list) => !q ? list : list.filter((it) => `${it.linear_id} ${it.title}`.toLowerCase().includes(q));
    const cols = {
      needs_you: filterList(rawCols.needs_you || []),
      in_progress: filterList(rawCols.in_progress || []),
      ready_for_review: filterList(rawCols.ready_for_review || []),
      live: filterList(rawCols.live || []),
    };

    const cycleLang = () => {
      if (serverLocale !== "de_en") return;
      const order = ["de_en", "de", "en"];
      setLangOverride(order[(order.indexOf(effectiveMode) + 1) % order.length]);
    };

    const closeDrawer = () => {
      setSelected(null);
      setShowKick(false);
      setKickReason("");
      setProofLink("");
      setAnswers({});
      setRestate("");
      setChatOpen(false);
      setChatDraft("");
    };

    const openDrawer = (colKey, item) => {
      const proof = item.proof || {};
      const hasVid = Boolean(proof.video_url);
      const shots = Array.isArray(proof.screenshots) && proof.screenshots.length
        ? proof.screenshots
        : (proof.screenshot_url ? [proof.screenshot_url] : []);
      setCheckedSteps({});
      setActiveShot(0);
      setMediaTab(hasVid ? "video" : (shots.length ? "shots" : "video"));
      setShowKick(false);
      setKickReason("");
      setProofLink("");
      setAnswers({});
      setRestate("");
      setChatOpen(false);
      setChatDraft("");
      setSelected({ colKey, item });
    };

    function appendThread(ticketId, msg) {
      setThreads((prev) => ({ ...prev, [ticketId]: [...(prev[ticketId] || []), msg] }));
    }

    function sendLiveMention(item, text, isSummarize) {
      const langName = isGerman ? "German (with a brief English translation)" : "English";
      const prompt = isSummarize
        ? `@${assistant} summarize ${item.linear_id} (${item.title}). Please answer in ${langName}.`
        : `@${assistant} ${text} (${item.linear_id}). Please answer in ${langName}.`;
      const effectiveAgentPk = settings.agentPubkey || KNOWN_AGENT_PUBKEYS[slug] || "";
      appendThread(item.linear_id, { me: true, text: isSummarize ? t.summarize : text });
      const sent = api.sendBuzzChat(settings.channelId || "qa-review", prompt, item.linear_id, effectiveAgentPk);
      if (!sent.ok) {
        appendThread(item.linear_id, { note: true, text: t.notConnectedChat(assistant) });
        return;
      }
      appendThread(item.linear_id, { note: true, text: t.alsoPosted(assistant) });
      api.watchBuzzReply(sent, item.linear_id, effectiveAgentPk, (replyText) => {
        if (replyText) appendThread(item.linear_id, { me: false, text: replyText });
      });
    }

    async function doAnswer(item, confirm) {
      const qs = item.questions || ["Answer"];
      const list = qs.map((_, i) => (answers[i] || "").trim() ? `Q${i + 1}: ${answers[i].trim()}` : "").filter(Boolean);
      if (!list.length) return;
      const { data } = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/answer`, "POST", {
        answers: list,
        proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
        confirm,
      });
      if (!confirm) { setRestate(data.confirmation_text || ""); return; }
      closeDrawer();
      refresh(slug);
    }

    async function doQuoteApprove(item) {
      await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/approve-quote`, "POST", {
        approved_by: "Client (Buzz)",
      });
      closeDrawer();
      refresh(slug);
    }

    async function doUat(item, verdict, confirm) {
      const { data } = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/uat`, "POST", {
        verdict,
        reason: kickReason.trim(),
        proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
        confirm,
      });
      if (verdict === "request_changes" && !confirm) { setRestate(data.confirmation_text || ""); return; }
      closeDrawer();
      refresh(slug);
    }

    function renderRichBox(text) {
      const lines = String(text || "").split("\n");
      return h("div", { className: "krh-box" },
        ...lines.map((line, idx) => {
          if (line.trim() === "---") return h("hr", { key: idx, style: { border: 0, borderTop: "1px solid rgba(148,163,184,0.28)", margin: "8px 0" } });
          const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
            seg.startsWith("**") && seg.endsWith("**") ? h("strong", { key: j }, seg.slice(2, -2)) : seg
          );
          return h("div", { key: idx, style: { minHeight: line.trim() ? "auto" : "6px" } }, ...parts);
        })
      );
    }

    function renderDrawer() {
      if (!selected) return null;
      const { colKey, item: it } = selected;
      const proof = it.proof || {};
      const vidUrl = resolveMediaUrl(proof.video_url, settings.baseUrl);
      const shots = (Array.isArray(proof.screenshots) && proof.screenshots.length
        ? proof.screenshots
        : (proof.screenshot_url ? [proof.screenshot_url] : [])
      ).map((u) => resolveMediaUrl(u, settings.baseUrl)).filter(Boolean);
      const steps = (Array.isArray(it.checklist) && it.checklist.length) ? it.checklist : [];
      const doneCount = steps.reduce((acc, _, idx) => acc + (checkedSteps[idx] ? 1 : 0), 0);
      const threadMsgs = threads[it.linear_id] || [];

      return h("div", { className: "krh-drawer-bg", onClick: (e) => e.target === e.currentTarget && closeDrawer() },
        h("aside", { className: "krh-drawer" },
          h("div", { className: "krh-d-head" },
            h("h2", null, it.linear_id),
            h("div", { className: "krh-actions" },
              (colKey === "ready_for_review" && board && board.staging_url)
                ? h("a", { className: "krh-btn sm", href: board.staging_url, target: "_blank", style: { textDecoration: "none" } }, t.openStaging)
                : null,
              h("button", { className: "krh-btn sm", onClick: closeDrawer }, t.close),
            ),
          ),
          h("div", { className: "krh-d-body" },
            h("div", { style: { fontSize: "15px", fontWeight: 600, lineHeight: 1.4 } }, it.title),

            // 1. Visual Proof & Interactive UAT Checklist (for Ready for Review)
            colKey === "ready_for_review" ? h("div", { className: "krh-sec" },
              (vidUrl && shots.length) ? h("div", { className: "krh-actions" },
                h("button", { className: `krh-btn sm ${mediaTab === "video" ? "solid" : ""}`, onClick: () => setMediaTab("video") }, t.videoTab),
                h("button", { className: `krh-btn sm ${mediaTab === "shots" ? "solid" : ""}`, onClick: () => setMediaTab("shots") }, t.shotsTab(shots.length)),
              ) : null,
              h("div", { className: "krh-media" },
                (mediaTab === "video" && vidUrl)
                  ? h(React.Fragment, null,
                      h(BlobVideo, { key: vidUrl, src: vidUrl, autoPlay: false, style: { width: "100%", maxHeight: "300px", background: "#000" } }),
                      h("button", {
                        className: "krh-expand-btn",
                        onClick: () => setLightbox({ kind: "video", videoUrl: vidUrl, shots, idx: activeShot, title: `${it.linear_id} — ${it.title}` }),
                      }, isGerman ? "⤢ Groß ansehen" : "⤢ Expand"),
                    )
                  : shots.length
                    ? h(React.Fragment, null,
                        h("img", {
                          src: shots[activeShot] || shots[0],
                          alt: `${it.linear_id} screenshot`,
                          title: isGerman ? "Klicken zum Vergrößern" : "Click to enlarge",
                          onClick: () => setLightbox({ kind: "shots", videoUrl: vidUrl, shots, idx: activeShot, title: `${it.linear_id} — ${it.title}` }),
                        }),
                        h("button", {
                          className: "krh-expand-btn",
                          onClick: () => setLightbox({ kind: "shots", videoUrl: vidUrl, shots, idx: activeShot, title: `${it.linear_id} — ${it.title}` }),
                        }, isGerman ? "⤢ Groß ansehen" : "⤢ Expand"),
                      )
                    : h("div", { style: { maxWidth: "300px", lineHeight: 1.5 } }, t.noProofYet),
              ),
              (shots.length > 1 && (mediaTab === "shots" || !vidUrl)) ? h("div", { className: "krh-thumbs" },
                ...shots.map((src, idx) => h("img", {
                  key: idx,
                  src,
                  className: `krh-thumb ${idx === activeShot ? "active" : ""}`,
                  onClick: () => setActiveShot(idx),
                })),
              ) : null,
              steps.length ? h("div", { className: "krh-sec", style: { marginTop: "6px" } },
                h("div", { className: "krh-sec-h" }, h("span", null, t.checklistHeader), h("span", null, t.checkedOf(doneCount, steps.length))),
                ...steps.map((step, idx) => {
                  const isDone = Boolean(checkedSteps[idx]);
                  const primary = isGerman ? (step.de || step.en) : (step.en || step.de);
                  const secondary = (showEnSub && step.en && step.en !== primary) ? step.en : "";
                  return h("div", {
                    key: idx,
                    className: `krh-check-item ${isDone ? "done" : ""}`,
                    onClick: () => setCheckedSteps({ ...checkedSteps, [idx]: !isDone }),
                  },
                    h("div", { className: "krh-check-box" }, isDone ? "✓" : ""),
                    h("div", { style: { flex: 1, fontSize: "13px", lineHeight: 1.4 } },
                      h("div", null, `${idx + 1}. ${primary}`),
                      secondary ? h("div", { className: "krh-sub-en" }, `EN: ${secondary}`) : null,
                    ),
                  );
                }),
              ) : null,
              h("div", { className: "krh-actions", style: { marginTop: "6px" } },
                h("button", { className: "krh-btn ok", onClick: () => doUat(it, "approve", true) }, t.approveProd),
                h("button", { className: "krh-btn warn", onClick: () => setShowKick(!showKick) }, t.requestChanges),
              ),
              showKick ? h("div", { className: "krh-sec", style: { borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "10px" } },
                h("textarea", { className: "krh-input", rows: 3, placeholder: t.kickPlaceholder, value: kickReason, onChange: (e) => setKickReason(e.target.value) }),
                h("input", { className: "krh-input", placeholder: t.proofPlaceholder, value: proofLink, onChange: (e) => setProofLink(e.target.value) }),
                restate ? renderRichBox(restate) : null,
                h("div", { className: "krh-actions" },
                  h("button", { className: "krh-btn solid sm", onClick: () => doUat(it, "request_changes", false) }, t.confirmWith(assistant)),
                  restate ? h("button", { className: "krh-btn warn sm", onClick: () => doUat(it, "request_changes", true) }, t.sendBackBacklog) : null,
                ),
              ) : null,
            ) : null,

            // 2. Needs You: Questions or Quote
            (colKey === "needs_you" && it.kind === "quote") ? h("div", { className: "krh-sec" },
              renderRichBox(it.quote_message || `€${Number(it.billing_eur || 0).toFixed(0)}`),
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn ok", onClick: () => doQuoteApprove(it) }, t.approveQuote(Number(it.billing_eur || 0).toFixed(0))),
              ),
            ) : null,

            (colKey === "needs_you" && it.kind !== "quote") ? h("div", { className: "krh-sec" },
              ...(it.questions || ["Please share your clarification:"]).map((qText, i) => h("div", { key: i },
                h("label", { style: { display: "block", fontSize: "13px", marginBottom: "4px" } }, `${i + 1}. ${qText}`),
                h("textarea", { className: "krh-input", rows: 2, value: answers[i] || "", onChange: (e) => setAnswers({ ...answers, [i]: e.target.value }) }),
              )),
              h("input", { className: "krh-input", placeholder: t.proofPlaceholder, value: proofLink, onChange: (e) => setProofLink(e.target.value) }),
              restate ? renderRichBox(restate) : null,
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn solid", onClick: () => doAnswer(it, false) }, t.confirmWith(assistant)),
                restate ? h("button", { className: "krh-btn ok", onClick: () => doAnswer(it, true) }, t.submitUnblock) : null,
              ),
            ) : null,

            // 3. Live Buzz Chat with @Zeus / @Chanel / @Sol (on EVERY ticket!)
            h("div", { className: "krh-sec", style: { borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "12px" } },
              h("div", { className: "krh-sec-h" }, h("span", null, t.askSec(assistant))),
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn sm", onClick: () => sendLiveMention(it, "", true) }, t.summarize),
                h("button", { className: "krh-btn sm", onClick: () => setChatOpen(!chatOpen) }, t.followUp),
              ),
              h("div", { style: { fontSize: "11.5px", opacity: 0.65 } }, t.chatHint(assistant)),
              chatOpen ? h("div", { className: "krh-sec" },
                h("textarea", {
                  className: "krh-input", rows: 2, value: chatDraft,
                  placeholder: `${it.linear_id}: …`,
                  onChange: (e) => setChatDraft(e.target.value),
                }),
                h("div", { className: "krh-actions" },
                  h("button", {
                    className: "krh-btn solid sm",
                    onClick: () => { if (!chatDraft.trim()) return; sendLiveMention(it, chatDraft.trim(), false); setChatDraft(""); setChatOpen(false); },
                  }, t.sendTo(assistant)),
                  h("button", { className: "krh-btn sm", onClick: () => setChatOpen(false) }, t.cancel),
                ),
              ) : null,
              threadMsgs.length ? h("div", { className: "krh-thread" },
                ...threadMsgs.map((m, idx) => m.note
                  ? h("div", { key: idx, style: { fontSize: "11.5px", opacity: 0.65 } }, m.text)
                  : h("div", { key: idx, className: `krh-msg ${m.me ? "me" : ""}` },
                      h("div", { className: "krh-msg-who" }, m.me ? t.you : assistant),
                      m.text,
                    )),
              ) : null,
            ),
          ),
        ),
      );
    }

    const langBadgeText = effectiveMode === "de_en" ? "DE + EN" : (effectiveMode === "de" ? "DE" : "EN");

    return h("section", { className: "krh-wrap" },
      h("header", { className: "krh-head" },
        h("div", { className: "krh-title-row" },
          h("h1", null, (board && board.display_name) || "Delivery Hub"),
          allowedClients.length > 1 ? h("select", {
            className: "krh-select",
            value: activeSlug,
            onChange: (e) => setActiveSlug(e.target.value),
          }, ...allowedClients.map((c) => h("option", { key: c.slug, value: c.slug }, c.display_name))) : null,
          h("span", { className: "krh-pill" }, `${t.assistant}: ${assistant}`),
          h("button", {
            className: `krh-pill ${serverLocale === "de_en" ? "click" : ""}`,
            onClick: cycleLang,
            title: serverLocale === "de_en" ? "Switch DE+EN / DE / EN" : "English",
          }, langBadgeText),
        ),
        h("div", { className: "krh-actions" },
          h("input", {
            ref: searchRef,
            className: "krh-search",
            placeholder: t.search,
            value: query,
            onChange: (e) => setQuery(e.target.value),
          }),
          h("button", { className: "krh-btn sm", onClick: () => refresh(slug) }, loading ? t.loading : t.refresh),
          h("button", { className: "krh-btn sm", onClick: openSettings }, t.settings),
        ),
      ),
      err ? h("div", { className: "krh-box" }, err) : null,
      h("div", { className: "krh-board" },
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colNeeds), h("span", null, String(cols.needs_you.length))),
          ...cols.needs_you.map((it) => h("div", {
            key: it.linear_id,
            className: `krh-card ${selected && selected.item.linear_id === it.linear_id ? "active" : ""}`,
            onClick: () => openDrawer("needs_you", it),
          },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.kind === "quote" ? `💰 €${Number(it.billing_eur || 0).toFixed(0)}` : t.questionsBadge)),
            h("div", { className: "krh-card-title" }, it.title),
          )),
          !cols.needs_you.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colProg), h("span", null, String(cols.in_progress.length))),
          ...cols.in_progress.map((it) => h("div", {
            key: it.linear_id,
            className: `krh-card ${selected && selected.item.linear_id === it.linear_id ? "active" : ""}`,
            onClick: () => openDrawer("in_progress", it),
          },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, t.inProgress)),
            h("div", { className: "krh-card-title" }, it.title),
          )),
          !cols.in_progress.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colRev), h("span", null, String(cols.ready_for_review.length))),
          ...cols.ready_for_review.map((it) => {
            const p = it.proof || {};
            const badge = p.video_url ? t.videoReady : ((p.screenshots && p.screenshots.length) || p.screenshot_url ? t.shotsReady : t.stagingBadge);
            return h("div", {
              key: it.linear_id,
              className: `krh-card ${selected && selected.item.linear_id === it.linear_id ? "active" : ""}`,
              onClick: () => openDrawer("ready_for_review", it),
            },
              h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, badge)),
              h("div", { className: "krh-card-title" }, it.title),
            );
          }),
          !cols.ready_for_review.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colLive), h("span", null, String(cols.live.length))),
          ...cols.live.map((it) => h("div", {
            key: it.linear_id,
            className: `krh-card ${selected && selected.item.linear_id === it.linear_id ? "active" : ""}`,
            onClick: () => openDrawer("live", it),
          },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.status_label === "Live" ? t.liveLabel : t.approvedProd)),
            h("div", { className: "krh-card-title" }, it.title),
          )),
          !cols.live.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
      ),
      h("footer", { className: "krh-foot" },
        h("span", null, t.soloHint(assistant)),
        h("span", null, "/ search · Esc close"),
      ),
      renderDrawer(),
      lightbox ? h("div", { className: "krh-lb-bg", onClick: (e) => e.target === e.currentTarget && setLightbox(null) },
        h("div", { className: "krh-lb" },
          h("div", { className: "krh-lb-head" },
            h("div", { style: { fontSize: "13.5px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, lightbox.title),
            h("div", { className: "krh-actions" },
              (lightbox.videoUrl && lightbox.shots && lightbox.shots.length) ? h("button", {
                className: `krh-btn sm ${lightbox.kind === "video" ? "solid" : ""}`,
                onClick: () => setLightbox({ ...lightbox, kind: lightbox.kind === "video" ? "shots" : "video" }),
              }, lightbox.kind === "video" ? t.shotsTab(lightbox.shots.length) : t.videoTab) : null,
              (lightbox.kind === "shots" && lightbox.shots.length > 1) ? h(React.Fragment, null,
                h("button", {
                  className: "krh-btn sm",
                  onClick: () => setLightbox({ ...lightbox, idx: (lightbox.idx - 1 + lightbox.shots.length) % lightbox.shots.length }),
                }, "←"),
                h("span", { style: { fontSize: "12px", opacity: 0.8 } }, `${lightbox.idx + 1} / ${lightbox.shots.length}`),
                h("button", {
                  className: "krh-btn sm",
                  onClick: () => setLightbox({ ...lightbox, idx: (lightbox.idx + 1) % lightbox.shots.length }),
                }, "→"),
              ) : null,
              h("button", { className: "krh-btn sm", onClick: () => setLightbox(null) }, t.close),
            ),
          ),
          h("div", { className: "krh-lb-stage" },
            lightbox.kind === "video" && lightbox.videoUrl
              ? h(BlobVideo, { key: lightbox.videoUrl, src: lightbox.videoUrl, autoPlay: true, style: { width: "100%", maxHeight: "78vh", background: "#000" } })
              : h("img", { src: lightbox.shots[lightbox.idx] || lightbox.shots[0], alt: lightbox.title }),
          ),
        ),
      ) : null,
    );
  }

  function SettingsCard() {
    const initial = loadSettings();
    const [clientSlug, setClientSlug] = React.useState(initial.clientSlug);
    const [portalToken, setPortalToken] = React.useState(initial.portalToken || "");
    const [channelId, setChannelId] = React.useState(initial.channelId || "");
    const [agentPubkey, setAgentPubkey] = React.useState(initial.agentPubkey || "");
    const [baseUrl, setBaseUrl] = React.useState(initial.baseUrl);
    const [saved, setSaved] = React.useState(false);

    return h("div", { className: "krh-settings" },
      h("p", null, "Buzz signs you in automatically using your Buzz identity. You only need a Portal Key below if your Buzz ID isn't registered yet."),
      h("label", null, "Client slug (e.g. leadtunnel, vivavolt, autopilot, driveoz)",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: clientSlug, onChange: (e) => { setClientSlug(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Fallback Portal Access Key (optional — from Mission Control → Fleet → Manage)",
        h("input", { className: "krh-input", type: "password", placeholder: "krp_... (optional)", style: { marginTop: "4px" }, value: portalToken, onChange: (e) => { setPortalToken(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Buzz Channel ID for live @Assistant replies (optional)",
        h("input", { className: "krh-input", placeholder: "e.g. #qa-review channel ID", style: { marginTop: "4px" }, value: channelId, onChange: (e) => { setChannelId(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Assistant Buzz Pubkey (64-char hex, optional)",
        h("input", { className: "krh-input", placeholder: "64-char hex pubkey of @Zeus / @Chanel / @Sol", style: { marginTop: "4px" }, value: agentPubkey, onChange: (e) => { setAgentPubkey(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Hyperion Control Plane URL",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: baseUrl, onChange: (e) => { setBaseUrl(e.target.value); setSaved(false); } }),
      ),
      h("div", { className: "krh-actions" },
        h("button", {
          className: "krh-btn solid sm",
          onClick: () => {
            saveSettings({
              clientSlug: clientSlug.trim() || "leadtunnel",
              portalToken: portalToken.trim(),
              channelId: channelId.trim(),
              agentPubkey: agentPubkey.trim().toLowerCase(),
              baseUrl: baseUrl.trim().replace(/\/+$/, "") || DEFAULT_BASE_URL,
            });
            setSaved(true);
          },
        }, "Save"),
        saved ? h("span", { style: { fontSize: "12px", color: "#16a34a" } }, "✅ Saved") : null,
      ),
    );
  }

  ctx.pages.register({
    id: "board",
    title: "Delivery Hub",
    primary: true,
    layout: "workspace",
    component: DeliveryBoardPage,
  });

  ctx.settingsCards.register({
    id: "settings",
    title: "Delivery Hub",
    group: "Plugins",
    component: SettingsCard,
  });
}
