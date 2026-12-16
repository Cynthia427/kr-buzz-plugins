// Native Buzz API v1 plugin: KreativReason Hyperion Delivery Hub v2.
// Combines Buzz-native kind-30315 zero-paste sign-in, live inline Buzz chat
// (outbox.send kind 9 + session.observe), right-side slide-over drawer,
// Video + Screenshot Gallery, and interactive DE/EN UAT Checklists.

const DEFAULT_BASE_URL = "https://hyperion-control-plane-cneo54h3jq-ew.a.run.app";
const PLUGIN_VERSION = "2.3.0";
const LATEST_MANIFEST_URL = "https://raw.githubusercontent.com/Cynthia427/kr-buzz-plugins/main/manifest.json";
const STORAGE_KEY = "kr.hyperion.delivery.settings.v2";
const THREAD_ROOTS_KEY = "kr.hyperion.delivery.roots.v1";
const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
const ALLOWED_ATTACHMENT_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".mov", ".pdf"]);
const SIGNIN_KIND = 30315;
const SIGNIN_D = "kr.hyperion.delivery.signin";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBKEY_RE = /^[0-9a-f]{64}$/i;
const ASSISTANT_AVATARS = {
  zeus: "⚡",
  chanel: "✦",
  sol: "☀",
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
.krh-working { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border-radius: 9px; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.3); font-size: 12.5px; }
.krh-working-avatar { width: 22px; height: 22px; border-radius: 99px; background: rgba(59,130,246,0.25); display: inline-flex; align-items: center; justify-content: center; font-size: 12px; animation: krh-pulse 1.4s ease-in-out infinite; flex-shrink: 0; }
.krh-working-dots { display: inline-flex; gap: 3px; margin-left: 2px; }
.krh-working-dot { width: 5px; height: 5px; border-radius: 99px; background: currentColor; opacity: 0.65; animation: krh-bounce 1.2s ease-in-out infinite; }
.krh-working-dot:nth-child(2) { animation-delay: 0.2s; }
.krh-working-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes krh-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.08); opacity: 0.72; } }
@keyframes krh-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: 0.45; } 40% { transform: translateY(-3px); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .krh-working-avatar, .krh-working-dot { animation: none !important; } }
.krh-err-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 11px; border-radius: 9px; background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.35); font-size: 12px; }
.krh-health { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 99px; border: 1px solid var(--border, rgba(148,163,184,0.28)); font-size: 11px; }
.krh-dot { width: 8px; height: 8px; border-radius: 99px; display: inline-block; }
.krh-dot.ok { background: #22c55e; }
.krh-dot.bad { background: #ef4444; }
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
    notConnectedChat: (a) => `Buzz-Relay ist noch nicht bereit — Nachricht an @${a} konnte nicht gesendet werden.`,
    noChannelResolved: "Kein #qa-review-Kanal in dieser Buzz-Community gefunden. Bitte Kanal-Mitgliedschaft aktualisieren.",
    noAssistantResolved: (a) => `@${a} wurde in der Mitgliederliste von #qa-review nicht gefunden.`,
    sendFailed: (a, reason) => `Nachricht an @${a} wurde vom Relay abgelehnt${reason ? ` (${reason})` : ""}.`,
    noReply: (a) => `Noch keine Antwort von @${a} nach 45 s — prüfe den Buzz-Chat oder versuche es erneut.`,
    working: (a, id) => `${a} liest ${id}…`,
    continueInChannel: "Im Channel fortsetzen ↗",
    attachFile: "📎 Datei anhängen",
    unknownClientErr: "Unbekannter Kunde – bitte Client-Slug prüfen (z. B. autopilot)",
    addMedia: "📎 Bilder/Video hinzufügen",
    dropMediaHint: "Bilder/Videos hierher ziehen, aus Zwischenablage einfügen (Strg/Cmd+V) oder Button klicken (PNG/JPG/WebP/GIF ≤ 10 MB, MP4/MOV/WebM ≤ 100 MB).",
    mediaUploading: (pct) => `Wird hochgeladen… ${pct}%`,
    mediaUploaded: "Hochgeladen",
    clientAttachmentsHeader: "Kundenanhänge",
    removeFile: "Entfernen",
    retry: "Erneut versuchen",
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
    notConnectedChat: (a) => `Buzz relay is not ready yet — could not send to @${a}.`,
    noChannelResolved: "No #qa-review channel found in the active Buzz community. Please refresh channel membership.",
    noAssistantResolved: (a) => `@${a} was not found in #qa-review channel members.`,
    sendFailed: (a, reason) => `Message to @${a} was refused or failed to deliver${reason ? ` (${reason})` : ""}.`,
    noReply: (a) => `No reply from @${a} after 45 s — check Buzz chat or try again.`,
    working: (a, id) => `${a} is reading ${id}…`,
    continueInChannel: "Continue in channel ↗",
    attachFile: "📎 Attach file",
    unknownClientErr: "Unknown client - check the client slug (e.g. autopilot)",
    addMedia: "📎 Add images/video",
    dropMediaHint: "Drag & drop images/videos here, paste screenshots (Ctrl/Cmd+V), or click the button (PNG/JPG/WebP/GIF ≤ 10 MB, MP4/MOV/WebM ≤ 100 MB).",
    mediaUploading: (pct) => `Uploading… ${pct}%`,
    mediaUploaded: "Uploaded",
    clientAttachmentsHeader: "Client attachments",
    removeFile: "Remove",
    retry: "Retry",
    you: "You",
  },
};

export const UAT_ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
export const UAT_ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/quicktime", "video/webm"]);
const UAT_ALLOWED_EXT_TO_MIME = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

export function validateUatMediaFile(file, opts = {}) {
  const isGerman = Boolean(opts.isGerman);
  const maxImgMb = Number(opts.maxImageMb || 10);
  const maxVidMb = Number(opts.maxVideoMb || 100);
  if (!file) return { ok: false, kind: "", mime: "", error: isGerman ? "Keine Datei gewählt." : "No file selected." };
  const name = String(file.name || "");
  const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  const rawMime = String(file.type || "").split(";")[0].trim().toLowerCase();
  if (rawMime === "image/svg+xml" || rawMime === "text/html" || ext === "svg" || ext === "html" || ext === "htm" || ext === "exe" || ext === "sh") {
    return {
      ok: false,
      kind: "",
      mime: rawMime,
      error: isGerman
        ? `Dateityp nicht erlaubt (${name || rawMime}). Nur PNG, JPG, WebP, GIF, MP4, MOV oder WebM.`
        : `File type not allowed (${name || rawMime}). Allowed: PNG, JPG, WebP, GIF, MP4, MOV, or WebM.`,
    };
  }
  const resolvedMime = (UAT_ALLOWED_IMAGE_TYPES.has(rawMime) || UAT_ALLOWED_VIDEO_TYPES.has(rawMime))
    ? rawMime
    : (UAT_ALLOWED_EXT_TO_MIME[ext] || "");
  if (!resolvedMime) {
    return {
      ok: false,
      kind: "",
      mime: rawMime,
      error: isGerman
        ? `Dateityp nicht unterstützt (${name || rawMime || "unbekannt"}). Erlaubt: PNG, JPG, WebP, GIF, MP4, MOV, WebM.`
        : `Unsupported file type (${name || rawMime || "unknown"}). Allowed: PNG, JPG, WebP, GIF, MP4, MOV, WebM.`,
    };
  }
  const isVideo = UAT_ALLOWED_VIDEO_TYPES.has(resolvedMime);
  const maxMb = isVideo ? maxVidMb : maxImgMb;
  const maxBytes = maxMb * 1024 * 1024;
  const size = Number(file.size || 0);
  if (size <= 0) {
    return { ok: false, kind: isVideo ? "video" : "image", mime: resolvedMime, error: isGerman ? "Datei ist leer." : "File is empty." };
  }
  if (size > maxBytes) {
    return {
      ok: false,
      kind: isVideo ? "video" : "image",
      mime: resolvedMime,
      error: isGerman
        ? `${name || "Datei"} ist zu groß (${(size / (1024 * 1024)).toFixed(1)} MB; Limit ${maxMb} MB).`
        : `${name || "File"} is too large (${(size / (1024 * 1024)).toFixed(1)} MB; limit ${maxMb} MB).`,
    };
  }
  return { ok: true, kind: isVideo ? "video" : "image", mime: resolvedMime, error: "" };
}

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof Buffer !== "undefined") return Buffer.from(arr).toString("base64");
  let bin = "";
  for (let i = 0; i < arr.length; i += 1) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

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
  return "";
}

function loadSettings() {
  const fallbackSlug = detectSlugFromHost();
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem("kr.hyperion.delivery.settings.v1") || "null");
    if (raw && typeof raw === "object") {
      return {
        clientSlug: normalizeClientSlug(raw.clientSlug || fallbackSlug) || fallbackSlug,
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

export function normalizeClientSlug(raw) {
  return String(raw || "").trim().toLowerCase();
}

export function formatPortalError(err, isGerman) {
  const msg = String(err && err.message ? err.message : err || "");
  if (/unknown client/i.test(msg)) {
    return isGerman ? I18N.de.unknownClientErr : I18N.en.unknownClientErr;
  }
  return msg;
}

function saveSettings(next) {
  try {
    const normalized = next && typeof next === "object"
      ? { ...next, clientSlug: normalizeClientSlug(next.clientSlug) }
      : next;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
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

export function getSessionChannels(relay) {
  try {
    const snap = relay && typeof relay.snapshot === "function" ? relay.snapshot() : null;
    const s = snap && snap.session;
    const ch = s && s.channels;
    if (!ch) return [];
    let raw = null;
    if (typeof ch.list === "function") {
      raw = ch.list();
    } else if (typeof ch.snapshot === "function") {
      raw = ch.snapshot();
    }
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (Array.isArray(raw.channels)) return raw.channels.filter(Boolean);
    return Object.values(raw).filter(Boolean);
  } catch {
    return [];
  }
}

export function resolveChannelIdFromRelay(relay, rawInput) {
  const channels = getSessionChannels(relay);
  const validChannels = channels.filter((c) => c && typeof c.id === "string" && UUID_RE.test(c.id.trim()));
  if (!validChannels.length) return "";
  const clean = String(rawInput || "").trim().replace(/^#/, "");
  if (UUID_RE.test(clean)) {
    const exactId = validChannels.find((c) => c.id.trim().toLowerCase() === clean.toLowerCase());
    if (exactId) return exactId.id.trim();
  }
  const exactQa = validChannels.find((c) => String(c.name || "").trim().toLowerCase() === "qa-review");
  return exactQa ? exactQa.id.trim() : "";
}

export function resolveAgentPubkeyFromRelay(relay, channelId, assistantName, configuredPubkey) {
  const cleanCfg = String(configuredPubkey || "").trim().toLowerCase();
  const channels = getSessionChannels(relay);
  const ch = channels.find((c) => c && String(c.id || "").trim().toLowerCase() === String(channelId || "").trim().toLowerCase()) || null;
  const wanted = String(assistantName || "").trim().toLowerCase();

  let profiles = null;
  let sessionAgents = [];
  try {
    const snap = relay && typeof relay.snapshot === "function" ? relay.snapshot() : null;
    const s = snap && snap.session;
    if (s && s.profiles) {
      profiles = typeof s.profiles.snapshot === "function" ? s.profiles.snapshot() : s.profiles;
    }
    if (s && s.agents) {
      const rawAgents =
        typeof s.agents.list === "function"
          ? s.agents.list()
          : (typeof s.agents.snapshot === "function" ? s.agents.snapshot() : s.agents);
      if (Array.isArray(rawAgents)) sessionAgents = rawAgents;
      else if (rawAgents && Array.isArray(rawAgents.agents)) sessionAgents = rawAgents.agents;
      else if (rawAgents && Array.isArray(rawAgents.items)) sessionAgents = rawAgents.items;
      else if (rawAgents && typeof rawAgents === "object") sessionAgents = Object.values(rawAgents);
    }
  } catch { /* ignore */ }

  // Collect People + Agents from the channel (Buzz separates `members` and `agents` on channels,
  // and Public channels may expose agents via `ch.agents`, `ch.agentPubkeys`, or `session.agents`).
  const candidateSources = [
    ch && ch.members,
    ch && ch.memberPubkeys,
    ch && ch.agents,
    ch && ch.agentPubkeys,
    ch && ch.participants,
    ch && ch.owners,
    ch && ch.admins,
    sessionAgents,
  ];
  const membersRaw = [];
  for (const src of candidateSources) {
    if (Array.isArray(src)) membersRaw.push(...src);
  }

  // When a pubkey is explicitly configured, NEVER fall back to name matching (impostor protection).
  if (cleanCfg) {
    if (!PUBKEY_RE.test(cleanCfg)) return "";
    const inMembers = membersRaw.some((m) => {
      const pk = typeof m === "string" ? m : (m && (m.pubkey || m.id || ""));
      return String(pk).trim().toLowerCase() === cleanCfg;
    });
    if (inMembers) return cleanCfg;
    if (profiles && typeof profiles === "object") {
      const hasProfile = Object.keys(profiles).some((k) => String(k).trim().toLowerCase() === cleanCfg);
      if (hasProfile) return cleanCfg;
    }
    return "";
  }

  const matchesWanted = (prof) => {
    if (!prof || typeof prof !== "object") return false;
    const names = [
      prof.displayName,
      prof.display_name,
      prof.name,
      prof.handle,
      prof.nip05,
    ].map((v) => String(v || "").trim().toLowerCase()).filter(Boolean);
    return Boolean(wanted && names.some((n) => n === wanted || n.startsWith(`${wanted}@`)));
  };

  for (const m of membersRaw) {
    const pk = String(typeof m === "string" ? m : (m && (m.pubkey || m.id || ""))).trim().toLowerCase();
    if (!PUBKEY_RE.test(pk)) continue;
    const prof = (typeof m === "object" && m) || (profiles && profiles[pk]) || null;
    if (matchesWanted(prof)) return pk;
  }

  // Fallback for public channels where Buzz omits agent entries from channel snapshots but caches profiles
  if (profiles && typeof profiles === "object") {
    for (const [rawPk, prof] of Object.entries(profiles)) {
      const pk = String(rawPk || "").trim().toLowerCase();
      if (!PUBKEY_RE.test(pk)) continue;
      if (matchesWanted(prof)) return pk;
    }
  }
  return "";
}

export function extractOutboxEntryStatus(snapshot, eventId) {
  if (!snapshot || !eventId) return null;
  let entries = [];
  if (Array.isArray(snapshot)) entries = snapshot;
  else if (Array.isArray(snapshot.entries)) entries = snapshot.entries;
  else if (Array.isArray(snapshot.items)) entries = snapshot.items;
  else if (snapshot.byId && snapshot.byId[eventId]) entries = [snapshot.byId[eventId]];
  else if (typeof snapshot === "object") entries = Object.values(snapshot).filter((v) => v && typeof v === "object");

  const entry = entries.find((e) => e && (e.id === eventId || e.eventId === eventId || (e.event && e.event.id === eventId)));
  if (!entry) return null;
  const rawStatus = String(entry.status || entry.state || entry.delivery || "").trim().toLowerCase();
  const reason = String(entry.error || entry.reason || entry.refusalReason || "").trim();
  if (entry.refused === true || rawStatus === "refused" || rawStatus === "failed" || rawStatus === "rejected" || rawStatus === "error") {
    return { status: "failed", reason: reason || rawStatus || "refused" };
  }
  if (rawStatus === "accepted" || rawStatus === "seen" || rawStatus === "ok" || rawStatus === "delivered") {
    return { status: "accepted", reason: "" };
  }
  return { status: "pending", reason: "" };
}

export function watchOutboxDelivery(relay, eventId, onStatus) {
  if (!relay || !eventId) return () => {};
  let off = null;
  let done = false;
  const stop = () => {
    done = true;
    if (typeof off === "function") {
      try { off(); } catch { /* ignore */ }
    }
  };
  try {
    const snap = typeof relay.snapshot === "function" ? relay.snapshot() : null;
    const outbox = snap && snap.session && snap.session.outbox;
    if (!outbox) return stop;
    const inspect = () => {
      if (done) return;
      const osnap = typeof outbox.snapshot === "function" ? outbox.snapshot() : null;
      const res = extractOutboxEntryStatus(osnap, eventId);
      if (!res || res.status === "pending") return;
      stop();
      onStatus(res.status, res.reason);
    };
    if (typeof outbox.subscribe === "function") {
      off = outbox.subscribe(inspect);
    }
    inspect();
  } catch {
    return stop;
  }
  return stop;
}

export function validateAttachmentFile(file) {
  if (!file) return { ok: false, reason: "No file selected." };
  const size = Number(file.size || 0);
  if (size <= 0 || size > MAX_ATTACHMENT_BYTES) {
    return { ok: false, reason: "File must be between 1 byte and 25 MB." };
  }
  const type = String(file.type || "").split(";")[0].trim().toLowerCase();
  const name = String(file.name || "").trim().toLowerCase();
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot) : "";
  if (type === "image/svg+xml" || ext === ".svg") {
    return { ok: false, reason: "SVG files are not allowed." };
  }
  const typeOk = type === "application/pdf" || type.startsWith("image/") || type.startsWith("video/");
  const extOk = ALLOWED_ATTACHMENT_EXTS.has(ext);
  if (!(typeOk || (!type && extOk) || (type === "application/octet-stream" && extOk))) {
    return { ok: false, reason: "Only images, video, and PDF files are allowed." };
  }
  return { ok: true, reason: "" };
}

export function buildThreadTags(channelId, ticketId, agentPubkey, rootEventId = "", replyToEventId = "", attachmentUrl = "") {
  const tags = [["h", channelId], ["t", ticketId]];
  if (agentPubkey && PUBKEY_RE.test(agentPubkey)) tags.push(["p", agentPubkey]);
  if (rootEventId) {
    tags.push(["e", rootEventId, "", "root"]);
    if (replyToEventId && replyToEventId !== rootEventId) {
      tags.push(["e", replyToEventId, "", "reply"]);
    }
  }
  if (attachmentUrl) {
    tags.push(["r", attachmentUrl]);
  }
  return tags;
}

export function extractTicketThreadEvents(events, ticketId, knownRootId = "") {
  const list = (Array.isArray(events) ? events : [])
    .filter((e) => e && e.kind === 9 && typeof e.content === "string" && e.content.trim());
  const byId = new Map();
  for (const e of list) {
    if (e.id) byId.set(e.id, e);
  }
  const sorted = Array.from(byId.values()).sort((a, b) => (a.created_at || 0) - (b.created_at || 0));

  let rootId = String(knownRootId || "").trim();
  if (!rootId) {
    const firstTagged = sorted.find((e) =>
      (e.tags || []).some((tg) => tg[0] === "t" && String(tg[1] || "").toUpperCase() === String(ticketId || "").toUpperCase())
    );
    if (firstTagged) {
      const eRoot = (firstTagged.tags || []).find((tg) => tg[0] === "e" && tg[3] === "root")
        || (firstTagged.tags || []).find((tg) => tg[0] === "e");
      rootId = (eRoot && eRoot[1]) ? String(eRoot[1]) : String(firstTagged.id || "");
    }
  }

  const threadIds = new Set(rootId ? [rootId] : []);
  const matched = [];
  for (const e of sorted) {
    const tags = e.tags || [];
    const hasT = tags.some((tg) => tg[0] === "t" && String(tg[1] || "").toUpperCase() === String(ticketId || "").toUpperCase());
    const refsThread = tags.some((tg) => tg[0] === "e" && threadIds.has(tg[1]));
    if ((rootId && e.id === rootId) || refsThread || (!rootId && hasT) || (hasT && !tags.some((tg) => tg[0] === "e"))) {
      matched.push(e);
      if (e.id) threadIds.add(e.id);
    }
  }
  return { rootId, events: matched };
}

function loadThreadRoots() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(THREAD_ROOTS_KEY) || "{}");
    return (raw && typeof raw === "object") ? raw : {};
  } catch {
    return {};
  }
}

function saveThreadRoot(ticketId, rootId) {
  if (!ticketId || !rootId) return;
  try {
    const cur = loadThreadRoots();
    if (cur[ticketId] === rootId) return;
    cur[ticketId] = rootId;
    window.localStorage.setItem(THREAD_ROOTS_KEY, JSON.stringify(cur));
  } catch { /* ignore */ }
}

export function upsertWorkingMessage(list, ticketId, assistant, text) {
  const cleaned = (Array.isArray(list) ? list : []).filter((m) => !m || !m.working);
  return [...cleaned, { working: true, ticketId, assistant, text }];
}

export function clearWorkingMessage(list) {
  return (Array.isArray(list) ? list : []).filter((m) => !m || !m.working);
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
    return resolveChannelIdFromRelay(relay, rawInput);
  }

  function resolveAgentPubkey(channelId, assistantName, configuredPubkey) {
    return resolveAgentPubkeyFromRelay(relay, channelId, assistantName, configuredPubkey);
  }

  function sendBuzzChat(channelId, text, ticketId, agentPubkey, opts = {}) {
    try {
      if (!relay || typeof relay.snapshot !== "function") return { ok: false, errorCode: "relay_not_ready" };
      const snap = relay.snapshot();
      if (!snap || snap.status !== "ready" || !snap.session || !snap.session.outbox) {
        return { ok: false, errorCode: "relay_not_ready" };
      }
      const resolvedCh = resolveChannelId(channelId);
      if (!resolvedCh) return { ok: false, errorCode: "no_channel" };
      if (!text.trim()) return { ok: false, errorCode: "empty_text" };
      const outbox = snap.session.outbox;
      if (typeof outbox.supports !== "function" || !outbox.supports(9)) {
        return { ok: false, errorCode: "relay_not_ready" };
      }
      const createdAt = Math.floor(Date.now() / 1000);
      const tags = buildThreadTags(
        resolvedCh,
        ticketId,
        agentPubkey,
        opts.rootEventId || "",
        opts.replyToEventId || "",
        opts.attachmentUrl || "",
      );
      const id = outbox.send({ kind: 9, content: text.trim(), tags });
      if (!id) return { ok: false, errorCode: "send_failed" };
      return { ok: true, id, channelId: resolvedCh, createdAt, rootEventId: opts.rootEventId || id };
    } catch (e) {
      return { ok: false, errorCode: "send_failed", reason: String(e && e.message ? e.message : e) };
    }
  }

  function observeTicketThread(channelId, ticketId, knownRootId, onUpdate) {
    if (!relay || !channelId || !ticketId) return () => {};
    let view = null;
    let off = null;
    let poll = null;
    const stop = () => {
      if (poll) clearInterval(poll);
      if (off) off();
      if (view && typeof view.dispose === "function") { try { view.dispose(); } catch { /* ignore */ } }
    };
    try {
      const snap = relay.snapshot();
      const s = snap && snap.session;
      if (!s || typeof s.observe !== "function") return stop;
      if (s.channels && typeof s.channels.ensure === "function") s.channels.ensure(channelId);
      view = s.observe([{ kinds: [9], "#h": [channelId], limit: 100 }]);
      const sync = () => {
        const rawEvents = (view.snapshot() && view.snapshot().events) || [];
        const { rootId, events } = extractTicketThreadEvents(rawEvents, ticketId, knownRootId);
        if (rootId) saveThreadRoot(ticketId, rootId);
        onUpdate({ rootId, events });
      };
      off = view.subscribe(sync);
      poll = setInterval(() => { try { view.refresh && view.refresh(); } catch { /* ignore */ } sync(); }, 4000);
      sync();
    } catch {
      return stop;
    }
    return stop;
  }

  async function uploadClientFile(slug, file) {
    const check = validateAttachmentFile(file);
    if (!check.ok) throw new Error(check.reason);
    const { baseUrl, portalToken } = loadSettings();
    const { token } = await ensureToken(baseUrl, portalToken);
    const headers = {
      "content-type": file.type || "application/octet-stream",
      "x-filename": file.name || "attachment",
    };
    if (token) headers["x-portal-token"] = token;
    const resp = await fetch(`${baseUrl}/v1/portal/${encodeURIComponent(slug)}/upload`, {
      method: "POST",
      headers,
      body: file,
    });
    if (!resp.ok) {
      let detail = `Upload failed (${resp.status})`;
      try { const j = await resp.json(); if (j && j.detail) detail = String(j.detail); } catch { /* ignore */ }
      throw new Error(detail);
    }
    return resp.json();
  }

  function watchBuzzReply(sent, ticketId, agentPubkey, onReply) {
    if (!relay || !sent || !sent.ok) {
      onReply(null, "not_connected");
      return () => {};
    }
    const validAgentPk = agentPubkey && PUBKEY_RE.test(agentPubkey) ? agentPubkey.toLowerCase() : "";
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
      if (!s || typeof s.observe !== "function") { onReply(null, "not_connected"); return stop; }
      if (s.channels && typeof s.channels.ensure === "function") s.channels.ensure(sent.channelId);
      const since = sent.createdAt - 120;
      const myPubkey = String(s.pubkey || (s.identity && s.identity.pubkey) || sent.pubkey || "").trim().toLowerCase();
      const filter = { kinds: [9], "#h": [sent.channelId], since, limit: 30 };
      if (validAgentPk) filter.authors = [validAgentPk];
      view = s.observe([filter]);
      const check = () => {
        if (done) return;
        const events = (view.snapshot() && view.snapshot().events) || [];
        const hit = events
          .filter((e) => {
            if (!e || e.kind !== 9 || e.id === sent.id || e.created_at < since) return false;
            if (typeof e.content !== "string" || !e.content.trim()) return false;
            const epk = String(e.pubkey || "").trim().toLowerCase();
            if (validAgentPk) return epk === validAgentPk;
            return !myPubkey || epk !== myPubkey;
          })
          .filter((e) => (e.tags || []).some((t) => (t[0] === "e" && t[1] === sent.id) || (t[0] === "t" && t[1] === ticketId)) || e.content.includes(ticketId))
          .sort((a, b) => a.created_at - b.created_at)[0];
        if (hit) {
          stop();
          onReply(hit.content, "replied");
        }
      };
      off = view.subscribe(check);
      poll = setInterval(() => { try { view.refresh && view.refresh(); } catch { /* ignore */ } check(); }, 3000);
      timer = setTimeout(() => { stop(); onReply(null, "timeout"); }, 45000);
    } catch {
      onReply(null, "not_connected");
      return stop;
    }
    return stop;
  }

  async function resolveInitialSlug() {
    const { baseUrl, portalToken, clientSlug } = loadSettings();
    if (clientSlug) return clientSlug;
    const { meta } = await ensureToken(baseUrl, portalToken);
    if (meta && Array.isArray(meta.clients) && meta.clients.length && meta.clients[0].slug) {
      return String(meta.clients[0].slug);
    }
    return "";
  }

  return {
    call,
    resolveInitialSlug,
    resolveChannelId,
    resolveAgentPubkey,
    sendBuzzChat,
    observeTicketThread,
    uploadClientFile,
    watchBuzzReply,
    watchOutbox: (eventId, onStatus) => watchOutboxDelivery(relay, eventId, onStatus),
  };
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
    const [uatFiles, setUatFiles] = React.useState([]); // { id, name, kind, size, previewUrl, progress, status, assetUrl, error }
    const [uatDragging, setUatDragging] = React.useState(false);
    const [uatUploadErr, setUatUploadErr] = React.useState("");
    const [answers, setAnswers] = React.useState({});
    const [restate, setRestate] = React.useState("");
    const [langOverride, setLangOverride] = React.useState("");
    const [chatOpen, setChatOpen] = React.useState(false);
    const [chatDraft, setChatDraft] = React.useState("");
    const [chatFileErr, setChatFileErr] = React.useState("");
    const [chatUploading, setChatUploading] = React.useState(false);
    const [threads, setThreads] = React.useState({}); // transient UI status (working/error/note)
    const [relayThreads, setRelayThreads] = React.useState({}); // { [ticketId]: { rootId, events } }
    const [latestVersion, setLatestVersion] = React.useState({ state: "loading", version: "", error: "" });
    const [lightbox, setLightbox] = React.useState(null); // { kind: 'video'|'shots', videoUrl, shots, idx, title }

    React.useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const r = await fetch(LATEST_MANIFEST_URL, { cache: "no-store" });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const data = await r.json();
          const v = String((data && data.version) || "").trim();
          if (alive) setLatestVersion(v ? { state: "ok", version: v, error: "" } : { state: "error", version: "", error: "mirror manifest missing version" });
        } catch (e) {
          if (alive) setLatestVersion({ state: "error", version: "", error: String(e && e.message ? e.message : e) });
        }
      })();
      return () => { alive = false; };
    }, []);
    const searchRef = React.useRef(null);
    const fileInputRef = React.useRef(null);
    const uatFileInputRef = React.useRef(null);
    const activeWatchersRef = React.useRef({});

    React.useEffect(() => () => {
      for (const stopFn of Object.values(activeWatchersRef.current || {})) {
        try { stopFn(); } catch { /* ignore */ }
      }
    }, []);

    const refresh = React.useCallback(async (slugOverride) => {
      setLoading(true);
      setErr("");
      try {
        let targetSlug = slugOverride || activeSlug || loadSettings().clientSlug;
        if (!targetSlug) {
          targetSlug = await api.resolveInitialSlug();
          if (targetSlug) setActiveSlug(targetSlug);
        }
        if (!targetSlug) {
          throw new Error("Sign in with a registered Buzz identity or set your client slug in Settings → Delivery Hub.");
        }
        const { data, meta } = await api.call(`/v1/portal/${encodeURIComponent(targetSlug)}/board`);
        setBoard(data);
        if (meta && Array.isArray(meta.clients) && meta.clients.length) {
          setAllowedClients(meta.clients);
        }
      } catch (e) {
        const isDe = (typeof navigator !== "undefined" && String(navigator.language || "").toLowerCase().startsWith("de"));
        setErr(formatPortalError(e, isDe));
      } finally {
        setLoading(false);
      }
    }, [activeSlug]);

    React.useEffect(() => { refresh(activeSlug); }, [activeSlug, refresh]);

    React.useEffect(() => {
      if (!selected || !selected.item || !selected.item.linear_id) return () => {};
      const ticketId = selected.item.linear_id;
      const chId = api.resolveChannelId(loadSettings().channelId);
      if (!chId) return () => {};
      const knownRoot = loadThreadRoots()[ticketId] || "";
      return api.observeTicketThread(chId, ticketId, knownRoot, (state) => {
        setRelayThreads((prev) => ({ ...prev, [ticketId]: state }));
      });
    }, [selected]);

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
      setUatFiles([]);
      setUatDragging(false);
      setUatUploadErr("");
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
      setUatFiles([]);
      setUatDragging(false);
      setUatUploadErr("");
      setAnswers({});
      setRestate("");
      setChatOpen(false);
      setChatDraft("");
      setSelected({ colKey, item });
    };

    function appendThread(ticketId, msg) {
      setThreads((prev) => ({ ...prev, [ticketId]: [...(prev[ticketId] || []), msg] }));
    }

    function setWorking(ticketId, label) {
      setThreads((prev) => ({
        ...prev,
        [ticketId]: upsertWorkingMessage(prev[ticketId], ticketId, assistant, label),
      }));
    }

    function finishWorking(ticketId, nextMsg) {
      setThreads((prev) => {
        const base = clearWorkingMessage(prev[ticketId]);
        return { ...prev, [ticketId]: nextMsg ? [...base, nextMsg] : base };
      });
    }

    function openThreadInBuzz(ticketId) {
      const chId = api.resolveChannelId(settings.channelId);
      const rt = relayThreads[ticketId] || {};
      const rootId = rt.rootId || loadThreadRoots()[ticketId] || "";
      if (ctx.navigation && typeof ctx.navigation.open === "function" && chId) {
        ctx.navigation.open({
          version: 1,
          kind: "channel",
          channelId: chId,
          ...(rootId ? { threadId: rootId, eventId: rootId } : {}),
        }).catch(() => {});
      }
    }

    async function handleChatFileUpload(item, file) {
      setChatFileErr("");
      const check = validateAttachmentFile(file);
      if (!check.ok) {
        setChatFileErr(check.reason);
        return;
      }
      setChatUploading(true);
      try {
        const up = await api.uploadClientFile(slug, file);
        const url = up && up.url ? String(up.url) : "";
        if (!url) throw new Error("Upload succeeded without URL.");
        const caption = chatDraft.trim();
        const msgText = caption ? `${caption}\n${url}` : `${file.name}: ${url}`;
        const ok = sendLiveMention(item, msgText, false, { attachmentUrl: url });
        if (ok) {
          setChatDraft("");
          setChatOpen(false);
        }
      } catch (e) {
        setChatFileErr(String(e && e.message ? e.message : e));
      } finally {
        setChatUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    }

    function sendLiveMention(item, text, isSummarize, opts = {}) {
      const retryReq = () => sendLiveMention(item, text, isSummarize, opts);
      if (activeWatchersRef.current[item.linear_id]) {
        try { activeWatchersRef.current[item.linear_id](); } catch { /* ignore */ }
        delete activeWatchersRef.current[item.linear_id];
      }
      const langName = isGerman ? "German (with a brief English translation)" : "English";
      const prompt = isSummarize
        ? `@${assistant} summarize ${item.linear_id} (${item.title}). Please answer in ${langName}.`
        : `@${assistant} ${text} (${item.linear_id}). Please answer in ${langName}.`;
      const resolvedCh = api.resolveChannelId(settings.channelId);
      const effectiveAgentPk = api.resolveAgentPubkey(resolvedCh, assistant, settings.agentPubkey);
      if (!resolvedCh) {
        finishWorking(item.linear_id, { error: true, text: t.noChannelResolved, retry: retryReq });
        return false;
      }
      const rt = relayThreads[item.linear_id] || {};
      const rootEventId = rt.rootId || loadThreadRoots()[item.linear_id] || "";
      const lastEv = Array.isArray(rt.events) && rt.events.length ? rt.events[rt.events.length - 1] : null;
      const sent = api.sendBuzzChat(resolvedCh, prompt, item.linear_id, effectiveAgentPk, {
        rootEventId,
        replyToEventId: lastEv ? lastEv.id : "",
        attachmentUrl: opts.attachmentUrl || "",
      });
      if (!sent.ok) {
        const errMsg = sent.errorCode === "no_channel"
          ? t.noChannelResolved
          : (sent.errorCode === "relay_not_ready" ? t.notConnectedChat(assistant) : t.sendFailed(assistant, sent.reason));
        finishWorking(item.linear_id, { error: true, text: errMsg, retry: retryReq });
        return false;
      }
      if (sent.rootEventId) saveThreadRoot(item.linear_id, sent.rootEventId);
      setWorking(item.linear_id, t.working(assistant, item.linear_id));
      let stopOutbox = () => {};
      let stopReply = () => {};
      const cleanup = () => {
        try { stopOutbox(); } catch { /* ignore */ }
        try { stopReply(); } catch { /* ignore */ }
        delete activeWatchersRef.current[item.linear_id];
      };
      activeWatchersRef.current[item.linear_id] = cleanup;

      stopOutbox = api.watchOutbox(sent.id, (status, reason) => {
        if (status === "accepted") {
          appendThread(item.linear_id, { note: true, text: t.alsoPosted(assistant) });
        } else if (status === "failed") {
          cleanup();
          if (!isSummarize && text) setChatDraft(text);
          finishWorking(item.linear_id, { error: true, text: t.sendFailed(assistant, reason), retry: retryReq });
        }
      });

      stopReply = api.watchBuzzReply(sent, item.linear_id, effectiveAgentPk, (replyText, reason) => {
        cleanup();
        if (replyText) {
          finishWorking(item.linear_id, null);
        } else if (reason === "not_connected") {
          finishWorking(item.linear_id, { error: true, text: t.notConnectedChat(assistant), retry: retryReq });
        } else {
          finishWorking(item.linear_id, { error: true, text: t.noReply(assistant), retry: retryReq });
        }
      });
      return true;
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

    async function putFileWithProgress(uploadUrl, uploadHeaders, file, onProgress) {
      if (typeof XMLHttpRequest !== "undefined") {
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", uploadUrl, true);
          for (const [k, v] of Object.entries(uploadHeaders || {})) {
            if (String(k).toLowerCase() !== "host" && String(k).toLowerCase() !== "content-length") {
              xhr.setRequestHeader(k, String(v));
            }
          }
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable && ev.total > 0) {
              onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              onProgress(100);
              resolve();
            } else {
              reject(new Error(`Storage PUT failed (${xhr.status})`));
            }
          };
          xhr.onerror = () => reject(new Error("Storage PUT network error"));
          xhr.send(file);
        });
      }
      const r = await fetch(uploadUrl, { method: "PUT", headers: uploadHeaders || {}, body: file });
      if (!r.ok) throw new Error(`Storage PUT failed (${r.status})`);
      onProgress(100);
    }

    async function handleUatFilesSelected(item, fileList) {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      setUatUploadErr("");
      for (const file of files) {
        const check = validateUatMediaFile(file, { isGerman });
        if (!check.ok) {
          setUatUploadErr(check.error);
          continue;
        }
        const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const previewUrl = (check.kind === "image" && typeof URL !== "undefined" && URL.createObjectURL)
          ? URL.createObjectURL(file)
          : "";
        setUatFiles((prev) => [...prev, {
          id: entryId,
          name: file.name || (check.kind === "video" ? "video.mp4" : "screenshot.png"),
          kind: check.kind,
          size: file.size || 0,
          previewUrl,
          progress: 5,
          status: "uploading",
          assetUrl: "",
          error: "",
        }]);
        const patchEntry = (patch) => {
          setUatFiles((prev) => prev.map((f) => (f.id === entryId ? { ...f, ...patch } : f)));
        };
        try {
          const headBuf = await file.slice(0, 64).arrayBuffer();
          const headerB64 = bytesToBase64(new Uint8Array(headBuf));
          // Hash at most 4 MiB (first 2 MiB + last 2 MiB + size) so 100 MiB videos are never loaded into RAM.
          const CHUNK = 2 * 1024 * 1024;
          let digestInput;
          if ((file.size || 0) <= CHUNK * 2) {
            digestInput = new Uint8Array(await file.arrayBuffer());
          } else {
            const first = new Uint8Array(await file.slice(0, CHUNK).arrayBuffer());
            const last = new Uint8Array(await file.slice(file.size - CHUNK, file.size).arrayBuffer());
            const sizeBytes = new TextEncoder().encode(`:${file.size}`);
            digestInput = new Uint8Array(first.length + last.length + sizeBytes.length);
            digestInput.set(first, 0);
            digestInput.set(last, first.length);
            digestInput.set(sizeBytes, first.length + last.length);
          }
          const hashBuf = await crypto.subtle.digest("SHA-256", digestInput);
          const clientDigest = toHex(new Uint8Array(hashBuf));

          const { data: initData } = await api.call(
            `/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/upload-url`,
            "POST",
            {
              filename: file.name || (check.kind === "video" ? "video.mp4" : "screenshot.png"),
              content_type: check.mime,
              size_bytes: file.size,
              header_b64: headerB64,
            },
          );
          await putFileWithProgress(initData.upload_url, initData.upload_headers, file, (pct) => patchEntry({ progress: pct }));
          const { data: doneData } = await api.call(
            `/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/upload-complete`,
            "POST",
            {
              asset_url: initData.asset_url,
              content_type: initData.content_type || check.mime,
              size_bytes: file.size,
              client_digest: clientDigest,
              filename: file.name || "",
            },
          );
          patchEntry({ status: "done", progress: 100, assetUrl: doneData.asset_url || initData.asset_url });
        } catch (e) {
          const msg = String(e && e.message ? e.message : e);
          patchEntry({ status: "error", error: msg });
          setUatUploadErr(msg);
        }
      }
      if (uatFileInputRef.current) uatFileInputRef.current.value = "";
    }

    function removeUatFile(entryId) {
      setUatFiles((prev) => prev.filter((f) => f.id !== entryId));
    }

    async function doUat(item, verdict, confirm) {
      const uploadedUrls = uatFiles.filter((f) => f.status === "done" && f.assetUrl).map((f) => f.assetUrl);
      const allProofUrls = [...uploadedUrls, ...(proofLink.trim() ? [proofLink.trim()] : [])];
      const { data } = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/uat`, "POST", {
        verdict,
        reason: kickReason.trim(),
        proof_urls: allProofUrls,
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
              (Array.isArray(it.client_attachments) && it.client_attachments.length) ? h("div", { className: "krh-sec", style: { marginTop: "6px" } },
                h("div", { className: "krh-sec-h" }, h("span", null, t.clientAttachmentsHeader)),
                h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
                  ...it.client_attachments.map((att, idx) => {
                    const resolved = resolveMediaUrl(att.url, settings.baseUrl);
                    const isVid = String(att.content_type || "").startsWith("video/");
                    return isVid
                      ? h("a", { key: idx, href: resolved, target: "_blank", className: "krh-btn sm", style: { textDecoration: "none" } }, `🎬 ${att.filename || "Video"}`)
                      : h("a", { key: idx, href: resolved, target: "_blank" },
                          h("img", { src: resolved, alt: att.filename || "attachment", className: "krh-thumb" }),
                        );
                  }),
                ),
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
              h("div", {
                className: "krh-sec",
                style: {
                  border: `1.5px dashed ${uatDragging ? "#7c3aed" : "rgba(148,163,184,0.38)"}`,
                  borderRadius: "8px",
                  padding: "10px",
                  marginTop: "6px",
                  background: uatDragging ? "rgba(124,58,237,0.08)" : "transparent",
                },
                onDragOver: (e) => { e.preventDefault(); setUatDragging(true); },
                onDragLeave: () => setUatDragging(false),
                onDrop: (e) => {
                  e.preventDefault();
                  setUatDragging(false);
                  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
                    handleUatFilesSelected(it, e.dataTransfer.files);
                  }
                },
                onPaste: (e) => {
                  const files = e.clipboardData && e.clipboardData.files;
                  if (files && files.length) {
                    e.preventDefault();
                    handleUatFilesSelected(it, files);
                  }
                },
              },
                h("input", {
                  ref: uatFileInputRef,
                  type: "file",
                  multiple: true,
                  accept: "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/quicktime,video/webm",
                  style: { display: "none" },
                  onChange: (e) => { if (e.target.files && e.target.files.length) handleUatFilesSelected(it, e.target.files); },
                }),
                h("div", { className: "krh-actions", style: { alignItems: "center" } },
                  h("button", {
                    type: "button",
                    className: "krh-btn sm",
                    onClick: () => uatFileInputRef.current && uatFileInputRef.current.click(),
                  }, t.addMedia),
                  h("span", { style: { fontSize: "11.5px", opacity: 0.7 } }, t.dropMediaHint),
                ),
                uatUploadErr ? h("div", { className: "krh-err-row", style: { marginTop: "6px" } }, h("span", null, uatUploadErr)) : null,
                uatFiles.length ? h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" } },
                  ...uatFiles.map((f) => h("div", {
                    key: f.id,
                    style: {
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      border: "1px solid rgba(148,163,184,0.3)",
                      fontSize: "12px",
                      maxWidth: "240px",
                    },
                  },
                    f.previewUrl
                      ? h("img", { src: f.previewUrl, alt: f.name, style: { width: "32px", height: "32px", objectFit: "cover", borderRadius: "4px" } })
                      : h("span", null, f.kind === "video" ? "🎬" : "🖼"),
                    h("div", { style: { minWidth: 0, flex: 1 } },
                      h("div", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, f.name),
                      h("div", { style: { fontSize: "10.5px", opacity: 0.7 } },
                        f.status === "uploading"
                          ? t.mediaUploading(f.progress)
                          : (f.status === "error" ? (f.error || "Error") : `${t.mediaUploaded} (${(f.size / (1024 * 1024)).toFixed(1)} MB)`),
                      ),
                    ),
                    h("button", {
                      type: "button",
                      className: "krh-btn sm",
                      title: t.removeFile,
                      style: { padding: "2px 6px" },
                      onClick: () => removeUatFile(f.id),
                    }, "×"),
                  )),
                ) : null,
                h("input", {
                  className: "krh-input",
                  style: { marginTop: "6px" },
                  placeholder: t.proofPlaceholder,
                  value: proofLink,
                  onChange: (e) => setProofLink(e.target.value),
                }),
              ),
              h("div", { className: "krh-actions", style: { marginTop: "6px" } },
                h("button", {
                  className: "krh-btn ok",
                  disabled: uatFiles.some((f) => f.status === "uploading"),
                  onClick: () => doUat(it, "approve", true),
                }, t.approveProd),
                h("button", { className: "krh-btn warn", onClick: () => setShowKick(!showKick) }, t.requestChanges),
              ),
              showKick ? h("div", { className: "krh-sec", style: { borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "10px" } },
                h("textarea", { className: "krh-input", rows: 3, placeholder: t.kickPlaceholder, value: kickReason, onChange: (e) => setKickReason(e.target.value) }),
                restate ? renderRichBox(restate) : null,
                h("div", { className: "krh-actions" },
                  h("button", {
                    className: "krh-btn solid sm",
                    disabled: uatFiles.some((f) => f.status === "uploading"),
                    onClick: () => doUat(it, "request_changes", false),
                  }, t.confirmWith(assistant)),
                  restate ? h("button", {
                    className: "krh-btn warn sm",
                    disabled: uatFiles.some((f) => f.status === "uploading"),
                    onClick: () => doUat(it, "request_changes", true),
                  }, t.sendBackBacklog) : null,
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
            (() => {
              const chId = api.resolveChannelId(settings.channelId);
              const agentPk = api.resolveAgentPubkey(chId, assistant, settings.agentPubkey);
              const rt = relayThreads[it.linear_id] || { rootId: "", events: [] };
              const liveMsgs = (rt.events || []).map((ev) => ({
                id: ev.id,
                me: !agentPk || String(ev.pubkey || "").toLowerCase() !== agentPk.toLowerCase(),
                text: ev.content,
              }));
              const combinedMsgs = [...liveMsgs, ...threadMsgs];
              return h("div", { className: "krh-sec", style: { borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "12px" } },
                h("div", { className: "krh-sec-h" },
                  h("span", null, t.askSec(assistant)),
                  chId ? h("button", { className: "krh-btn sm", onClick: () => openThreadInBuzz(it.linear_id) }, t.continueInChannel) : null,
                ),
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
                  chatFileErr ? h("div", { className: "krh-err-row" }, h("span", null, chatFileErr)) : null,
                  h("input", {
                    ref: fileInputRef,
                    type: "file",
                    accept: "image/*,video/*,application/pdf",
                    style: { display: "none" },
                    onChange: (e) => { const f = e.target.files && e.target.files[0]; if (f) handleChatFileUpload(it, f); },
                  }),
                  h("div", { className: "krh-actions" },
                    h("button", {
                      className: "krh-btn solid sm",
                      disabled: chatUploading,
                      onClick: () => {
                        if (!chatDraft.trim()) return;
                        const ok = sendLiveMention(it, chatDraft.trim(), false);
                        if (ok) { setChatDraft(""); setChatOpen(false); }
                      },
                    }, t.sendTo(assistant)),
                    h("button", {
                      className: "krh-btn sm",
                      disabled: chatUploading,
                      onClick: () => fileInputRef.current && fileInputRef.current.click(),
                    }, chatUploading ? t.loading : t.attachFile),
                    h("button", { className: "krh-btn sm", onClick: () => { setChatOpen(false); setChatFileErr(""); } }, t.cancel),
                  ),
                ) : null,
                combinedMsgs.length ? h("div", { className: "krh-thread" },
                  ...combinedMsgs.map((m, idx) => {
                    if (m.working) {
                      const avatar = ASSISTANT_AVATARS[String(m.assistant || assistant).toLowerCase()] || "🤖";
                      return h("div", { key: `w-${idx}`, className: "krh-working" },
                        h("span", { className: "krh-working-avatar", "aria-hidden": "true" }, avatar),
                        h("span", null, m.text),
                        h("span", { className: "krh-working-dots", "aria-hidden": "true" },
                          h("span", { className: "krh-working-dot" }),
                          h("span", { className: "krh-working-dot" }),
                          h("span", { className: "krh-working-dot" }),
                        ),
                      );
                    }
                    if (m.error) {
                      return h("div", { key: `e-${idx}`, className: "krh-err-row" },
                        h("span", null, m.text),
                        m.retry ? h("button", { className: "krh-btn sm", onClick: m.retry }, t.retry) : null,
                      );
                    }
                    if (m.note) {
                      return h("div", { key: `n-${idx}`, style: { fontSize: "11.5px", opacity: 0.65 } }, m.text);
                    }
                    return h("div", { key: m.id || idx, className: `krh-msg ${m.me ? "me" : ""}` },
                      h("div", { className: "krh-msg-who" }, m.me ? t.you : assistant),
                      m.text,
                    );
                  }),
                ) : null,
              );
            })(),
          ),
        ),
      );
    }

    const langBadgeText = effectiveMode === "de_en" ? "DE + EN" : (effectiveMode === "de" ? "DE" : "EN");
    const healthChannelId = api.resolveChannelId(settings.channelId);
    const healthAgentPk = api.resolveAgentPubkey(healthChannelId, assistant, settings.agentPubkey);
    const versionOk = latestVersion.state === "ok" && latestVersion.version === PLUGIN_VERSION;
    const versionTip = latestVersion.state === "ok"
      ? (versionOk ? `Plugin v${PLUGIN_VERSION} (up to date)` : `Update available: installed v${PLUGIN_VERSION}, latest v${latestVersion.version}`)
      : (latestVersion.state === "loading" ? `Checking plugin v${PLUGIN_VERSION}…` : `Plugin v${PLUGIN_VERSION} (could not check latest: ${latestVersion.error})`);
    const healthChecks = [
      { ok: versionOk, label: "v", tip: versionTip },
      { ok: Boolean(healthChannelId), label: "ch", tip: healthChannelId ? `Channel resolved (${healthChannelId.slice(0, 8)}…)` : t.noChannelResolved },
      { ok: Boolean(healthAgentPk), label: "ai", tip: healthAgentPk ? `Assistant @${assistant} reachable` : t.noAssistantResolved(assistant) },
      { ok: Boolean(board) && !err, label: "cp", tip: (board && !err) ? "Control plane reachable" : (err || "Control plane unreachable") },
    ];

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
          h("span", { className: "krh-health", title: healthChecks.map((c) => c.tip).join(" · ") },
            ...healthChecks.map((c) => h("span", { key: c.label, className: `krh-dot ${c.ok ? "ok" : "bad"}`, title: c.tip })),
          ),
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
      err ? h("div", { className: "krh-err-row" },
        h("span", null, err),
        h("button", { className: "krh-btn sm", onClick: () => refresh(slug) }, t.retry),
      ) : null,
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
              clientSlug: normalizeClientSlug(clientSlug),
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
