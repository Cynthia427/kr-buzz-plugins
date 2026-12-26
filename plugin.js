// Native Buzz API v1 plugin: KreativReason Hyperion Delivery Hub v2.
// Combines Buzz-native kind-30315 zero-paste sign-in, live inline Buzz chat
// (outbox.send kind 9 + session.observe), right-side slide-over drawer,
// Video + Screenshot Gallery, and interactive DE/EN UAT Checklists.

const DEFAULT_BASE_URL = "https://hyperion-control-plane-cneo54h3jq-ew.a.run.app";
const PLUGIN_VERSION = "2.5.3";
const LATEST_PLUGIN_URL = "https://raw.githubusercontent.com/Cynthia427/kr-buzz-plugins/main/plugin.js";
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
.krh-projects { display:flex; flex-wrap:wrap; gap:3px; border-radius:12px; padding:3px; background:rgba(127,127,127,.10); }
.krh-projects button { border:0; border-radius:9px; font:inherit; font-size:13px; font-weight:550; padding:7px 12px; background:transparent; color:inherit; cursor:pointer; }
.krh-projects button:hover { background:rgba(127,127,127,.16); }
.krh-projects button[aria-pressed=true] { color:white; background:#245548; box-shadow:0 1px 3px #0002; }
.krh-projects button:focus-visible { outline:2px solid currentColor; outline-offset:3px; }
.krh-projects button:disabled { cursor:wait; }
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
.krh-dot.neutral { background: #94a3b8; }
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
    colLive: "Freigegeben & live",
    questionsBadge: "❓ Fragen",
    reviewQuote: "Angebot prüfen",
    answerQuestions: "Fragen beantworten",
    inProgress: "In Arbeit",
    videoReady: "🎬 Video & Nachweis",
    shotsReady: "📸 Screenshots",
    stagingBadge: "🧪 Staging",
    reviewAndTest: "Prüfen & Testen",
    liveLabel: "Live",
    approvedProd: "Freigegeben · noch nicht live",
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
    sendBackBacklog: "Ja, zur Überarbeitung senden",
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
    noAssistantConfigured: (a) => `@${a} hat keinen konfigurierten Assistenten-Schlüssel in Hyperion.`,
    sendFailed: (a, reason) => `Nachricht an @${a} wurde vom Relay abgelehnt${reason ? ` (${reason})` : ""}.`,
    noReply: (a) => `Noch keine Antwort von @${a} nach 45 s — prüfe den Buzz-Chat oder versuche es erneut.`,
    working: (a, id) => `${a} liest ${id}…`,
    continueInChannel: "Im Channel fortsetzen ↗",
    attachFile: "📎 Datei anhängen",
    unknownClientErr: "Unbekannter Kunde – bitte Client-Slug prüfen (z. B. autopilot)",
    addMedia: "📎 Bilder/Video/PDF hinzufügen",
    dropMediaHint: "Bilder/Videos/PDFs hierher ziehen, aus Zwischenablage einfügen (Strg/Cmd+V) oder Button klicken (PNG/JPG/WebP/GIF/PDF ≤ 10 MB, MP4/MOV/WebM ≤ 20 MB).",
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
    colLive: "Approved & live",
    questionsBadge: "❓ Questions",
    reviewQuote: "Review Quote",
    answerQuestions: "Answer Questions",
    inProgress: "In Progress",
    videoReady: "🎬 Video ready",
    shotsReady: "📸 Screenshots",
    stagingBadge: "🧪 Staging",
    reviewAndTest: "Review & Test",
    liveLabel: "Live",
    approvedProd: "Approved · awaiting release",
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
    sendBackBacklog: "Yes, send for rework",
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
    noAssistantConfigured: (a) => `@${a} has no configured assistant pubkey in Hyperion.`,
    sendFailed: (a, reason) => `Message to @${a} was refused or failed to deliver${reason ? ` (${reason})` : ""}.`,
    noReply: (a) => `No reply from @${a} after 45 s — check Buzz chat or try again.`,
    working: (a, id) => `${a} is reading ${id}…`,
    continueInChannel: "Continue in channel ↗",
    attachFile: "📎 Attach file",
    unknownClientErr: "Unknown client - check the client slug (e.g. autopilot)",
    addMedia: "📎 Add images/video/PDF",
    dropMediaHint: "Drag & drop images/videos/PDFs here, paste screenshots (Ctrl/Cmd+V), or click the button (PNG/JPG/WebP/GIF/PDF ≤ 10 MB, MP4/MOV/WebM ≤ 20 MB).",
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
export const UAT_ALLOWED_DOCUMENT_TYPES = new Set(["application/pdf"]);
const UAT_ALLOWED_EXT_TO_MIME = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

export function validateUatMediaFile(file, opts = {}) {
  const isGerman = Boolean(opts.isGerman);
  const maxImgMb = Number(opts.maxImageMb || 10);
  const maxVidMb = Number(opts.maxVideoMb || 20);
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
        ? `Dateityp nicht erlaubt (${name || rawMime}). Nur PNG, JPG, WebP, GIF, PDF, MP4, MOV oder WebM.`
        : `File type not allowed (${name || rawMime}). Allowed: PNG, JPG, WebP, GIF, PDF, MP4, MOV, or WebM.`,
    };
  }
  const resolvedMime = (
    UAT_ALLOWED_IMAGE_TYPES.has(rawMime)
    || UAT_ALLOWED_VIDEO_TYPES.has(rawMime)
    || UAT_ALLOWED_DOCUMENT_TYPES.has(rawMime)
  )
    ? rawMime
    : (UAT_ALLOWED_EXT_TO_MIME[ext] || "");
  if (!resolvedMime) {
    return {
      ok: false,
      kind: "",
      mime: rawMime,
      error: isGerman
        ? `Dateityp nicht unterstützt (${name || rawMime || "unbekannt"}). Erlaubt: PNG, JPG, WebP, GIF, PDF, MP4, MOV, WebM.`
        : `Unsupported file type (${name || rawMime || "unknown"}). Allowed: PNG, JPG, WebP, GIF, PDF, MP4, MOV, WebM.`,
    };
  }
  const isVideo = UAT_ALLOWED_VIDEO_TYPES.has(resolvedMime);
  const isDocument = UAT_ALLOWED_DOCUMENT_TYPES.has(resolvedMime);
  const kind = isVideo ? "video" : (isDocument ? "document" : "image");
  const maxMb = isVideo ? maxVidMb : maxImgMb;
  const maxBytes = maxMb * 1024 * 1024;
  const size = Number(file.size || 0);
  if (size <= 0) {
    return { ok: false, kind, mime: resolvedMime, error: isGerman ? "Datei ist leer." : "File is empty." };
  }
  if (size > maxBytes) {
    return {
      ok: false,
      kind,
      mime: resolvedMime,
      error: isGerman
        ? `${name || "Datei"} ist zu groß (${(size / (1024 * 1024)).toFixed(1)} MB; Limit ${maxMb} MB).`
        : `${name || "File"} is too large (${(size / (1024 * 1024)).toFixed(1)} MB; limit ${maxMb} MB).`,
    };
  }
  return { ok: true, kind, mime: resolvedMime, error: "" };
}

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof Buffer !== "undefined") return Buffer.from(arr).toString("base64");
  let bin = "";
  for (let i = 0; i < arr.length; i += 1) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

export const UAT_CHUNK_BYTES = 512 * 1024; // 512 KiB raw -> ~699 KB base64 JSON, safely below Buzz's 1 MiB host.request cap.

export async function uploadChunkedViaApi(apiCall, slug, linearId, fullBytes, { filename, contentType, clientDigest, onProgress } = {}) {
  const bytes = fullBytes instanceof Uint8Array ? fullBytes : new Uint8Array(fullBytes);
  const totalChunks = Math.max(1, Math.ceil(bytes.length / UAT_CHUNK_BYTES));
  const headerB64 = bytesToBase64(bytes.slice(0, 64));
  const basePath = `/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(linearId)}/upload-chunks`;

  if (onProgress) onProgress(5);
  const { data: initData } = await apiCall(`${basePath}/init`, "POST", {
    filename: filename || "proof",
    content_type: contentType || "",
    size_bytes: bytes.length,
    total_chunks: totalChunks,
    header_b64: headerB64,
    client_digest: clientDigest,
  });
  const uploadId = initData && initData.upload_id;
  if (!uploadId) throw new Error("Chunked upload init returned no upload_id");

  for (let i = 0; i < totalChunks; i += 1) {
    const start = i * UAT_CHUNK_BYTES;
    const end = Math.min(bytes.length, start + UAT_CHUNK_BYTES);
    const chunkB64 = bytesToBase64(bytes.slice(start, end));
    await apiCall(`${basePath}/${encodeURIComponent(uploadId)}`, "POST", {
      chunk_index: i,
      data_b64: chunkB64,
    });
    if (onProgress) onProgress(Math.min(92, 10 + Math.round(((i + 1) / totalChunks) * 82)));
  }

  const { data: doneData } = await apiCall(`${basePath}/${encodeURIComponent(uploadId)}/complete`, "POST", {});
  if (onProgress) onProgress(100);
  return doneData;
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
      };
    }
  } catch {
    // ignore
  }
  return { clientSlug: fallbackSlug, baseUrl: DEFAULT_BASE_URL, portalToken: "", channelId: "" };
}

export function normalizeClientSlug(raw) {
  return String(raw || "").trim().toLowerCase();
}

export function formatReviewError(err, de) {
  // The server detail can include private project data. Only translate known reasons.
  const reason = err && err.detail || "";
  if (reason === "Evidence link unavailable") {
    return de ? "Dieser Link konnte nicht übernommen werden. Bitte lade die Datei hier hoch oder verwende einen zugänglichen HTTPS-Link."
      : "We couldn’t save that link. Upload the file here or use an accessible HTTPS link.";
  }
  if (err && err.status === 409) {
    if (reason === "Staging checks not confirmed") {
      return de ? "Die aktuelle Testversion ist noch nicht bestätigt. Bitte versuche es später erneut. Deine Eingaben bleiben hier erhalten."
        : "The latest staging checks haven’t passed yet. Try again later. Your entries are still here.";
    }
    if (/original change on staging|no MR recorded|not merged into/i.test(reason)) {
      return de ? "Wir konnten diese Änderung auf Staging noch nicht bestätigen. Bitte schick uns die Ticketnummer im Chat. Deine Eingaben bleiben hier erhalten."
        : "We couldn’t verify this change on staging. Please send us the ticket number in chat. Your entries are still here.";
    }
    if (/on hold/i.test(reason)) {
      return de ? "Die Freigabe ist pausiert. Bitte frag uns im Chat nach diesem Ticket."
        : "Approval is on hold. Please ask us about this ticket in chat.";
    }
    if (/being saved/i.test(reason)) {
      return de ? "Eine Rückmeldung wird gerade gespeichert. Bitte warte kurz und aktualisiere das Board."
        : "Another review is being saved. Wait a moment and refresh the board.";
    }
    return de ? "Der Status hat sich geändert. Aktualisiere das Board und prüfe das Ticket erneut."
      : "This ticket has changed. Refresh the board and check its status before trying again.";
  }
  if (err && [401, 403].includes(err.status)) {
    return de ? "Bitte melde dich erneut bei Buzz an." : "Please sign in to Buzz again.";
  }
  return de ? "Wir konnten die Rückmeldung nicht bestätigen. Deine Eingaben sind noch hier. Bitte prüfe den Status und versuche es erneut."
    : "We couldn’t confirm your review. Your entries are still here. Check the status and try again.";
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

// HYP-508: Single-owner pinned assistant identity. Hyperion's /v1/portal/{slug}/board
// supplies the verified 64-char hex pubkey; never fall back to name lookup in relay snapshots.
export function resolvePinnedAssistantPubkey(boardAssistantPubkey) {
  const pk = String(boardAssistantPubkey || "").trim().toLowerCase();
  return PUBKEY_RE.test(pk) ? pk : "";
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

export function dispatchLiveMention({
  api,
  channelIdSetting,
  boardAssistantPubkey,
  assistant,
  prompt,
  ticketId,
  opts = {},
  t,
}) {
  const resolvedCh = api.resolveChannelId(channelIdSetting);
  const effectiveAgentPk = resolvePinnedAssistantPubkey(boardAssistantPubkey);
  if (!resolvedCh) {
    return { ok: false, errorText: t.noChannelResolved, effectiveAgentPk: "" };
  }
  if (!effectiveAgentPk) {
    return { ok: false, errorText: t.noAssistantConfigured(assistant), effectiveAgentPk: "" };
  }
  const sent = api.sendBuzzChat(resolvedCh, prompt, ticketId, effectiveAgentPk, opts);
  if (!sent.ok) {
    const errorText = sent.errorCode === "no_channel"
      ? t.noChannelResolved
      : (sent.errorCode === "relay_not_ready" ? t.notConnectedChat(assistant) : t.sendFailed(assistant, sent.reason));
    return { ok: false, errorText, effectiveAgentPk };
  }
  return { ok: true, sent, effectiveAgentPk };
}

export async function readRecording(host, url) {
  // A complete film can exceed Buzz's single-response limit. Buzz's Tauri `plugin_host_request_bytes`
  // command accepts ONLY `{ url, maxBytes, timeoutMs }` (rejects `headers`), so pass the byte range via `&range=`.
  const chunks = [];
  let offset = 0;
  let total = 0;
  let type = "video/webm";
  const sep = url.includes("?") ? "&" : "?";
  do {
    const end = offset + 7999999;
    const resp = await host.requestBytes({
      url: `${url}${sep}range=bytes=${offset}-${end}`, maxBytes: 16000000, timeoutMs: 30000,
    });
    const headers = resp.headers || {};
    type = headers["content-type"] || headers["Content-Type"] || type;
    const part = new Uint8Array(resp.body);
    if (!offset && resp.status === 200 && part.length) return new Blob([part], { type });
    const match = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(headers["content-range"] || headers["Content-Range"] || "");
    if (resp.status !== 206 || !match || +match[1] !== offset || !part.length ||
        +match[2] !== offset + part.length - 1 || +match[2] > end || +match[2] >= +match[3] ||
        (total && total !== +match[3]) || +match[3] > 100 * 1024 * 1024 || chunks.length >= 32) {
      throw new Error("Recording unavailable or incomplete");
    }
    total = +match[3];
    offset += part.length;
    chunks.push(part);
  } while (offset < total);
  return new Blob(chunks, { type });
}

const KR_SLOT = "kr-board";
export function adminBoards(meta) {
  if (meta?.is_admin !== true || !Array.isArray(meta.clients)) return [];
  return meta.clients.filter((c, i, all) => c?.slug && c.display_name &&
    all.findIndex(x => x?.slug === c.slug) === i);
}

function viewerScope(relay) {
  const snap = relay?.snapshot?.();
  return JSON.stringify([snap?.status, snap?.viewer, snap?.origin, snap?.communityId, snap?.generation]);
}

function matchesDynamicTenantHost(host, board) {
  const slug = String(board?.slug || "").trim().toLowerCase();
  const h = String(host || "").trim().toLowerCase();
  if (!slug || !h) return false;
  const known = board?.delivery_communities;
  const hasKnown = Boolean(known && Object.keys(known).length);
  const chost = String(board?.community_host || "").trim().toLowerCase();
  if (!hasKnown && h === chost) return true;
  if (!h.startsWith(`${slug}.`)) return false;
  const seeds = [chost, ...Object.keys(known || {}).map(k => String(k || "").trim().toLowerCase())].filter(Boolean);
  for (const seed of seeds) {
    if (!seed.startsWith(`${slug}.`)) continue;
    const rest = seed.slice(slug.length + 1).split(".").filter(Boolean);
    if (rest.length >= 3) {
      const orgDomain = rest.slice(-2).join(".");
      if (
        h === `${slug}.hyperion.${orgDomain}` ||
        h === `${slug}.buzz.${orgDomain}` ||
        h === `${slug}.staging.buzz.${orgDomain}`
      ) {
        return true;
      }
    }
  }
  return false;
}

export function clientForCommunity(relay, boards) {
  try {
    const snap = relay.snapshot();
    const host = new URL(snap.origin).hostname.toLowerCase();
    const matches = boards.filter(board => {
      const known = board.delivery_communities;
      if (known && Object.hasOwn(known, host)) {
        return Boolean(known[host]) && (!snap.communityId || snap.communityId === known[host]);
      }
      return matchesDynamicTenantHost(host, board);
    });
    return matches.length === 1 ? matches[0] : null;
  } catch { return null; }
}

function choiceKey(relay) {
  const { viewer, origin, communityId } = relay.snapshot();
  if (!viewer || !origin) throw accessError();
  return "kr.hyperion.delivery.board.v3:" + JSON.stringify([viewer, origin, communityId]);
}

export function rememberBoard(relay, slug) {
  try { window.localStorage.setItem(choiceKey(relay), slug); } catch { /* Optional preference */ }
}

export function boardChatAllowed(relay, boards, slug) {
  return Boolean(slug && clientForCommunity(relay, boards)?.slug === slug);
}

function accessError() {
  return Object.assign(new Error("Board access changed. Reopen Delivery Hub with the connected Buzz account."), { status: 401 });
}

export function createAuthApi(host, relay) {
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

    const verifier = toHex(crypto.getRandomValues(new Uint8Array(32)));
    const nonce = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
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

    const r = await rawHttp(url, "POST", { "content-type": "application/json" }, JSON.stringify({ event: ev, verifier }));
    if (r.status !== 200) return { error: `portal/session HTTP ${r.status}: ${r.text.slice(0, 120)}` };
    const body = JSON.parse(r.text || "{}");
    if (!body || typeof body.token !== "string") return { error: "portal/session returned no token" };
    return {
      value: body.token,
      until: Date.now() + Math.max(30, (body.expiresIn || 600) - 30) * 1000,
      clients: body.clients || [],
      is_admin: false,
    };
  }

  let lastSignInErr = "";

  const scope = viewerScope(relay);
  const assertCurrent = () => {
    if (scope !== viewerScope(relay)) throw accessError();
  };

  async function connectDevice(viewer) {
    const result = await host.request({
      url: DEFAULT_BASE_URL + "/v1/portal/kr-login/session", method: "POST",
      secretSlot: KR_SLOT, headers: { "content-type": "application/json" },
      body: JSON.stringify({ viewer }),
    });
    if (result.status !== 200) throw accessError();
    const meta = JSON.parse(result.body);
    const clients = adminBoards(meta);
    if (!clients.length || !meta.token?.startsWith("krs_")) throw accessError();
    return {
      is_admin: true, clients, value: meta.token, device: true,
      until: Date.now() + Math.max(0, Math.min(600, Number(meta.expiresIn)) - 30) * 1000,
    };
  }

  async function ensureToken(baseUrl, manualToken, target = "") {
    assertCurrent();
    const snap = relay?.snapshot?.();
    let slot = "missing";
    if (baseUrl === DEFAULT_BASE_URL && host?.secrets?.status) {
      try { slot = await host.secrets.status(KR_SLOT); } catch { throw accessError(); }
    }
    assertCurrent();
    if (!["saved", "missing"].includes(slot)) throw accessError();
    const device = slot === "saved";
    if (device && (snap?.status !== "ready" || !PUBKEY_RE.test(snap.viewer))) throw accessError();
    if (!device && manualToken) {
      sessionTok = null;
      if (target && target !== loadSettings().clientSlug) throw accessError();
      return { token: manualToken, meta: null };
    }
    const identity = JSON.stringify([baseUrl, device]);
    if (sessionTok?.identity !== identity || !(sessionTok.until > Date.now())) {
      sessionTok = null;
      if (pendingSignIn?.identity !== identity) {
        const promise = device ? connectDevice(snap.viewer) : buzzAutoSignIn(baseUrl)
          .catch(e => ({ error: String(e?.message || e) }));
        pendingSignIn = { identity, promise };
      }
      const pending = pendingSignIn;
      let res;
      try {
        res = await pending.promise;
      } finally {
        if (pendingSignIn === pending) pendingSignIn = null;
      }
      assertCurrent();
      if (!res?.value) {
        lastSignInErr = res?.error || "auto-signin failed";
        return { token: "", meta: null };
      }
      lastSignInErr = "";
      sessionTok = { ...res, identity };
    }
    const { value, clients, is_admin } = sessionTok;
    if (target && !clients.some(c => c.slug === target)) throw accessError();
    return { token: value, meta: { clients, is_admin } };
  }

  async function call(path, method = "GET", bodyObj = null) {
    const { baseUrl, portalToken } = loadSettings();
    const { token, meta } = await ensureToken(baseUrl, portalToken, path.split("/")[3]);
    assertCurrent();
    const headers = {};
    if (bodyObj) headers["content-type"] = "application/json";
    if (token) headers["x-portal-token"] = token;
    const body = bodyObj ? JSON.stringify(bodyObj) : undefined;
    const r = await rawHttp(`${baseUrl}${path}`, method, headers, body);
    assertCurrent();
    if (r.status === 401) {
      sessionTok = null;
      const hint = lastSignInErr ? ` (Buzz auto-sign-in: ${lastSignInErr})` : "";
      throw Object.assign(new Error(`Sign in with a registered Buzz identity, or paste your Client Portal Key in Settings → Plugins → Delivery Hub.${hint}`), { status: 401 });
    }
    if (r.status < 200 || r.status >= 300) {
      let detail = "";
      try { detail = JSON.parse(r.text).detail; } catch { /* non-JSON upstream */ }
      throw Object.assign(new Error(`Hyperion API ${r.status}`), {
        status: r.status, detail: typeof detail === "string" ? detail : "",
      });
    }
    return { data: JSON.parse(r.text || "{}"), meta };
  }

  function resolveChannelId(rawInput) {
    return resolveChannelIdFromRelay(relay, rawInput);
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
    const { token } = await ensureToken(baseUrl, portalToken, slug);
    assertCurrent();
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
    if (!relay || !sent || !sent.ok || !agentPubkey || !PUBKEY_RE.test(agentPubkey)) {
      onReply(null, "not_connected");
      return () => {};
    }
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
    const { meta } = await ensureToken(baseUrl, portalToken);
    const clients = meta?.is_admin ? adminBoards(meta) : meta?.clients;
    if (!clients?.length) return clientSlug;
    if (meta.is_admin) {
      let saved;
      try { saved = window.localStorage.getItem(choiceKey(relay)); } catch { /* Optional preference */ }
      if (clients.some(c => c.slug === saved)) return saved;
    }
    const match = clientForCommunity(relay, clients);
    return match?.slug || clients.find(c => c.slug === clientSlug)?.slug || clients[0].slug;
  }

  return {
    call,
    resolveInitialSlug,
    resolveChannelId,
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
    // Renewed signatures for an unchanged recording must not interrupt playback.
    const asset = src.includes("/media?url=") ? src.split("&exp=")[0] : src;
    const [blobUrl, setBlobUrl] = React.useState("");
    const [fallbackMode, setFallbackMode] = React.useState(""); // "" | "direct" | "failed"
    const [vErr, setVErr] = React.useState("");
    React.useEffect(() => {
      let alive = true;
      let created = "";
      setBlobUrl("");
      setFallbackMode("");
      setVErr("");
      (async () => {
        try {
          let recording;
          if (ctx.host && typeof ctx.host.requestBytes === "function") {
            recording = await readRecording(ctx.host, src);
          } else {
            const resp = await fetch(src);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            recording = await resp.blob();
          }
          if (!alive) return;
          created = URL.createObjectURL(recording);
          if (alive) setBlobUrl(created);
        } catch (e) {
          if (alive) {
            setVErr(String(e && e.message ? e.message : e));
            setFallbackMode("direct");
          }
        }
      })();
      return () => {
        alive = false;
        if (created) { try { URL.revokeObjectURL(created); } catch { /* ignore */ } }
      };
    }, [asset]);

    if (fallbackMode === "direct" && !blobUrl) {
      return h("video", {
        key: `direct:${asset}`,
        controls: true,
        autoPlay: Boolean(autoPlay),
        playsInline: true,
        src,
        style: style || { width: "100%", maxHeight: "300px", background: "#000" },
        onError: () => setFallbackMode("failed"),
      });
    }
    if (fallbackMode === "failed" || (vErr && !blobUrl)) {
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
    const [scope, setScope] = React.useState(() => viewerScope(ctx.relay));
    React.useEffect(() => {
      const update = () => setScope(viewerScope(ctx.relay));
      const stop = ctx.relay?.subscribe?.(update);
      update();
      return () => stop?.();
    }, []);
    return h(BoardSession, { key: scope });
  }

  function BoardSession() {
    const [api] = React.useState(() => createAuthApi(ctx.host, ctx.relay));
    const [slug, changeBoard] = React.useState("");
    return h(ClientBoard, { key: slug, api, chosen: slug, changeBoard });
  }

  function ClientBoard({ api, chosen, changeBoard }) {
    const [activeSlug, setActiveSlug] = React.useState(chosen);
    const mounted = React.useRef(true);
    React.useEffect(() => {
      mounted.current = true;
      return () => { mounted.current = false; };
    }, []);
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
    const [actionErr, setActionErr] = React.useState("");
    const [actionSubmitting, setActionSubmitting] = React.useState(false);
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
          const r = await fetch(LATEST_PLUGIN_URL, { cache: "no-store" });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          // Buzz rejects a version field in manifest.json. Read the mirror as text only.
          const version = /^const PLUGIN_VERSION = "(\d+\.\d+\.\d+)";/m.exec(await r.text());
          const v = version && version[1];
          if (alive) setLatestVersion(v ? { state: "ok", version: v, error: "" } : { state: "error", version: "", error: "mirror version unavailable" });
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

    const refreshId = React.useRef(0);
    const refresh = React.useCallback(async (slugOverride, ticketId = "") => {
      if (!mounted.current) return;
      const current = ++refreshId.current;
      setLoading(true);
      setErr("");
      try {
        let targetSlug = slugOverride || activeSlug;
        if (!targetSlug) {
          targetSlug = await api.resolveInitialSlug();
          if (current !== refreshId.current) return;
          if (targetSlug) { setActiveSlug(targetSlug); return; }
        }
        if (!targetSlug) {
          throw new Error("Sign in with a registered Buzz identity or set your client slug in Settings → Delivery Hub.");
        }
        const query = ticketId ? "?recordings_for=" + encodeURIComponent(ticketId) : "";
        const { data, meta } = await api.call(`/v1/portal/${encodeURIComponent(targetSlug)}/board${query}`);
        if (current !== refreshId.current || data.client !== targetSlug) return;
        setBoard(data);
        setSelected((prev) => {
          if (!prev || prev.client !== targetSlug) return null;
          const item = (data.columns[prev.colKey] || []).find((card) => card.linear_id === prev.item.linear_id);
          return item ? { ...prev, item } : null;
        });
        setAllowedClients(adminBoards(meta));
      } catch (e) {
        const isDe = (typeof navigator !== "undefined" && String(navigator.language || "").toLowerCase().startsWith("de"));
        if (current === refreshId.current) {
          if (e?.status === 401 || e?.status === 403) {
            setBoard(null);
            setAllowedClients([]);
            setSelected(null);
            setLightbox(null);
          }
          setErr(formatPortalError(e, isDe));
        }
      } finally {
        if (current === refreshId.current) setLoading(false);
      }
    }, [activeSlug]);

    React.useEffect(() => { refresh(activeSlug); }, [activeSlug, refresh]);

    const selectedId = selected?.item.linear_id || "";
    const hasVideo = Boolean(selected?.item.proof?.video_url);
    React.useEffect(() => {
      if (hasVideo) setMediaTab("video");
    }, [selectedId, hasVideo]);
    React.useEffect(() => {
      const update = () => refresh(activeSlug, selectedId);
      window.addEventListener("focus", update);
      const timer = setInterval(() => {
        if (!document.hidden) update();
      }, 60000);
      return () => { window.removeEventListener("focus", update); clearInterval(timer); };
    }, [activeSlug, selectedId, refresh]);

    const settings = loadSettings();
    const slug = (board && board.client) || activeSlug;
    const chatBoards = allowedClients.length ? allowedClients : (board ? [{ slug: board.client, community_host: board.community_host, delivery_communities: board.delivery_communities }] : []);
    const chatEnabled = boardChatAllowed(ctx.relay, chatBoards, slug);
    const channelSetting = slug === settings.clientSlug ? settings.channelId : "";

    React.useEffect(() => {
      if (!selected || !selected.item || !selected.item.linear_id) return () => {};
      const ticketId = selected.item.linear_id;
      if (!chatEnabled) return () => {};
      const chId = api.resolveChannelId(channelSetting);
      if (!chId) return () => {};
      const knownRoot = loadThreadRoots()[ticketId] || "";
      return api.observeTicketThread(chId, ticketId, knownRoot, (state) => {
        setRelayThreads((prev) => ({ ...prev, [ticketId]: state }));
      });
    }, [selected, chatEnabled, channelSetting]);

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
      setActionErr("");
      setActionSubmitting(false);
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
      setActionErr("");
      setActionSubmitting(false);
      setAnswers({});
      setRestate("");
      setChatOpen(false);
      setChatDraft("");
      setSelected({ colKey, item, client: slug });
      if (colKey === "ready_for_review" || colKey === "live") refresh(slug, item.linear_id);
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
      const chId = chatEnabled ? api.resolveChannelId(channelSetting) : "";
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
      if (!mounted.current || !boardChatAllowed(ctx.relay, chatBoards, slug)) return false;
      const retryReq = () => sendLiveMention(item, text, isSummarize, opts);
      if (activeWatchersRef.current[item.linear_id]) {
        try { activeWatchersRef.current[item.linear_id](); } catch { /* ignore */ }
        delete activeWatchersRef.current[item.linear_id];
      }
      const langName = isGerman ? "German" : "English";
      const prompt = isSummarize
        ? `@${assistant} summarize ${item.linear_id} (${item.title}). Please answer in ${langName}.`
        : `@${assistant} ${text} (${item.linear_id}). Please answer in ${langName}.`;
      const rt = relayThreads[item.linear_id] || {};
      const rootEventId = rt.rootId || loadThreadRoots()[item.linear_id] || "";
      const lastEv = Array.isArray(rt.events) && rt.events.length ? rt.events[rt.events.length - 1] : null;
      const dispatched = dispatchLiveMention({
        api,
        channelIdSetting: channelSetting,
        boardAssistantPubkey: board && board.assistant_pubkey,
        assistant,
        prompt,
        ticketId: item.linear_id,
        opts: {
          rootEventId,
          replyToEventId: lastEv ? lastEv.id : "",
          attachmentUrl: opts.attachmentUrl || "",
        },
        t,
      });
      if (!dispatched.ok) {
        finishWorking(item.linear_id, { error: true, text: dispatched.errorText, retry: retryReq });
        return false;
      }
      const { sent, effectiveAgentPk } = dispatched;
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
          finishWorking(item.linear_id, { error: true, text: effectiveAgentPk ? t.notConnectedChat(assistant) : t.noAssistantConfigured(assistant), retry: retryReq });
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
      setActionSubmitting(true);
      setActionErr("");
      try {
        const { data } = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/answer`, "POST", {
          answers: list,
          proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
          confirm,
        });
        if (!confirm) { setRestate(data.confirmation_text || ""); return; }
        closeDrawer();
        refresh(slug);
      } catch (e) {
        setActionErr(String(e && e.message ? e.message : e));
      } finally {
        setActionSubmitting(false);
      }
    }

    async function doQuoteApprove(item) {
      setActionSubmitting(true);
      setActionErr("");
      try {
        await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/approve-quote`, "POST", {
          approved_by: "Client (Buzz)",
        });
        closeDrawer();
        refresh(slug);
      } catch (e) {
        setActionErr(String(e && e.message ? e.message : e));
      } finally {
        setActionSubmitting(false);
      }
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
        const resolvedName = file.name || (check.kind === "video" ? "video.mp4" : (check.kind === "document" ? "document.pdf" : "screenshot.png"));
        setRestate("");
        setUatFiles((prev) => [...prev, {
          id: entryId,
          name: resolvedName,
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
          patchEntry({ progress: 5 });
          const fullBytes = new Uint8Array(await file.arrayBuffer());
          const hashBuf = await crypto.subtle.digest("SHA-256", fullBytes);
          const clientDigest = toHex(new Uint8Array(hashBuf));
          const doneData = await uploadChunkedViaApi(api.call, slug, item.linear_id, fullBytes, {
            filename: resolvedName,
            contentType: check.mime,
            clientDigest,
            onProgress: (pct) => patchEntry({ progress: pct }),
          });
          patchEntry({ status: "done", progress: 100, assetUrl: doneData.asset_url });
        } catch (e) {
          const msg = String(e && e.message ? e.message : e);
          patchEntry({ status: "error", error: msg });
          setUatUploadErr(msg);
        }
      }
      if (uatFileInputRef.current) uatFileInputRef.current.value = "";
    }

    function removeUatFile(entryId) {
      setRestate("");
      setUatFiles((prev) => prev.filter((f) => f.id !== entryId));
    }

    async function doUat(item, verdict, confirm) {
      setActionSubmitting(true);
      setActionErr("");
      try {
        const uploadedUrls = uatFiles.filter((f) => f.status === "done" && f.assetUrl).map((f) => f.assetUrl);
        const allProofUrls = [...uploadedUrls, ...(proofLink.trim() ? [proofLink.trim()] : [])];
        const { data } = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/uat`, "POST", {
          verdict,
          reason: kickReason.trim(),
          proof_urls: allProofUrls,
          confirm,
        });
        if (verdict === "request_changes" && !confirm) {
          if (data.status !== "confirm_required" || !data.confirmation_text) throw new Error("Missing confirmation");
          setRestate(data.confirmation_text);
          return;
        }
        const expected = verdict === "approve" ? ["approved_for_prod"] : ["changes_requested", "escalated_to_cynthia"];
        if (!expected.includes(data.status) || data.linear_id !== item.linear_id) throw new Error("Review unconfirmed");
        closeDrawer();
        refresh(slug);
      } catch (e) {
        setActionErr(formatReviewError(e, isGerman));
      } finally {
        setActionSubmitting(false);
      }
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
      const clips = [
        ["before", proof.before_url, isGerman ? "Vorher" : "Before"],
        ["video", proof.video_url, proof.before_url ? (isGerman ? "Nachher" : "After") : t.videoTab],
        ["staging", proof.staging_url, "Staging"],
      ].filter(([, url]) => Boolean(url));
      const activeClip = clips.find(([tab]) => tab === mediaTab) || clips.find(([tab]) => tab === "video") || clips[0];
      const vidUrl = resolveMediaUrl(activeClip?.[1], settings.baseUrl);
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
            (colKey === "ready_for_review" || (colKey === "live" && (vidUrl || shots.length))) ? h("div", { className: "krh-sec" },
              (clips.length > 1 || (vidUrl && shots.length)) ? h("div", { className: "krh-actions" },
                ...clips.map(([tab, , label]) => h("button", {
                  key: tab, className: `krh-btn sm ${mediaTab !== "shots" && activeClip[0] === tab ? "solid" : ""}`,
                  onClick: () => setMediaTab(tab),
                }, label)),
                shots.length ? h("button", { className: `krh-btn sm ${mediaTab === "shots" ? "solid" : ""}`, onClick: () => setMediaTab("shots") }, t.shotsTab(shots.length)) : null,
              ) : null,
              h("div", { className: "krh-media" },
                ((mediaTab !== "shots" || !shots.length) && vidUrl)
                  ? h(React.Fragment, null,
                      h(BlobVideo, { key: it.linear_id, src: vidUrl, autoPlay: false, style: { width: "100%", maxHeight: "300px", background: "#000" } }),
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
            ) : null,
            colKey === "ready_for_review" ? h("div", { className: "krh-sec" },
              (Array.isArray(it.client_attachments) && it.client_attachments.length) ? h("div", { className: "krh-sec", style: { marginTop: "6px" } },
                h("div", { className: "krh-sec-h" }, h("span", null, t.clientAttachmentsHeader)),
                h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
                  ...it.client_attachments.map((att, idx) => {
                    const resolved = resolveMediaUrl(att.url, settings.baseUrl);
                    const isVid = String(att.content_type || "").startsWith("video/");
                    const isPdf = String(att.content_type || "").toLowerCase() === "application/pdf" || /\.pdf$/i.test(String(att.filename || ""));
                    if (isVid) {
                      return h("a", { key: idx, href: resolved, target: "_blank", rel: "noopener noreferrer", className: "krh-btn sm", style: { textDecoration: "none" } }, `🎬 ${att.filename || "Video"}`);
                    }
                    if (isPdf) {
                      return h("a", { key: idx, href: resolved, target: "_blank", rel: "noopener noreferrer", className: "krh-btn sm", style: { textDecoration: "none" } }, `📄 ${att.filename || "PDF"}`);
                    }
                    return h("a", { key: idx, href: resolved, target: "_blank", rel: "noopener noreferrer" },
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
                  accept: "image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf,video/mp4,video/quicktime,video/webm",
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
                      : h("span", null, f.kind === "video" ? "🎬" : (f.kind === "document" ? "📄" : "🖼")),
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
                  onChange: (e) => { setRestate(""); setProofLink(e.target.value); },
                }),
              ),
              actionErr ? h("div", { className: "krh-err-row", style: { marginTop: "6px" } }, h("span", null, actionErr)) : null,
              h("div", { className: "krh-actions", style: { marginTop: "6px" } },
                h("button", {
                  className: "krh-btn ok",
                  disabled: actionSubmitting || uatFiles.some((f) => f.status !== "done"),
                  onClick: () => doUat(it, "approve", true),
                }, t.approveProd),
                h("button", { className: "krh-btn warn", disabled: actionSubmitting, onClick: () => setShowKick(!showKick) }, t.requestChanges),
              ),
              showKick ? h("div", { className: "krh-sec", style: { borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "10px" } },
                h("textarea", { className: "krh-input", rows: 3, placeholder: t.kickPlaceholder, value: kickReason, onChange: (e) => { setRestate(""); setKickReason(e.target.value); } }),
                restate ? renderRichBox(restate) : null,
                h("div", { className: "krh-actions" },
                  h("button", {
                    className: "krh-btn solid sm",
                    disabled: actionSubmitting || uatFiles.some((f) => f.status !== "done"),
                    onClick: () => doUat(it, "request_changes", false),
                  }, t.confirmWith(assistant)),
                  restate ? h("button", {
                    className: "krh-btn warn sm",
                    disabled: actionSubmitting || uatFiles.some((f) => f.status !== "done"),
                    onClick: () => doUat(it, "request_changes", true),
                  }, t.sendBackBacklog) : null,
                ),
              ) : null,
            ) : null,

            // 2. Needs You: Questions or Quote
            (colKey === "needs_you" && it.kind === "quote") ? h("div", { className: "krh-sec" },
              renderRichBox(it.quote_message || `€${Number(it.billing_eur || 0).toFixed(0)}`),
              actionErr ? h("div", { className: "krh-err-row", style: { marginTop: "6px" } }, h("span", null, actionErr)) : null,
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn ok", disabled: actionSubmitting, onClick: () => doQuoteApprove(it) }, t.approveQuote(Number(it.billing_eur || 0).toFixed(0))),
              ),
            ) : null,

            (colKey === "needs_you" && it.kind !== "quote") ? h("div", { className: "krh-sec" },
              ...(it.questions || ["Please share your clarification:"]).map((qText, i) => h("div", { key: i },
                h("label", { style: { display: "block", fontSize: "13px", marginBottom: "4px" } }, `${i + 1}. ${qText}`),
                h("textarea", { className: "krh-input", rows: 2, value: answers[i] || "", onChange: (e) => setAnswers({ ...answers, [i]: e.target.value }) }),
              )),
              h("input", { className: "krh-input", placeholder: t.proofPlaceholder, value: proofLink, onChange: (e) => setProofLink(e.target.value) }),
              restate ? renderRichBox(restate) : null,
              actionErr ? h("div", { className: "krh-err-row", style: { marginTop: "6px" } }, h("span", null, actionErr)) : null,
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn solid", disabled: actionSubmitting, onClick: () => doAnswer(it, false) }, t.confirmWith(assistant)),
                restate ? h("button", { className: "krh-btn ok", disabled: actionSubmitting, onClick: () => doAnswer(it, true) }, t.submitUnblock) : null,
              ),
            ) : null,

            // 3. Live Buzz Chat with @Zeus / @Chanel / @Sol (on EVERY ticket!)
            (() => {
              if (!chatEnabled) return h("div", { className: "krh-sec" }, isGerman
                ? "Öffne für den Chat die Buzz-Community von " + board.display_name + "."
                : "Open the " + board.display_name + " community in Buzz to use chat.");
              const chId = chatEnabled ? api.resolveChannelId(channelSetting) : "";
              const agentPk = resolvePinnedAssistantPubkey(board && board.assistant_pubkey);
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
    const healthChannelId = chatEnabled ? api.resolveChannelId(channelSetting) : "";
    const healthAgentPk = resolvePinnedAssistantPubkey(board && board.assistant_pubkey);
    const versionOk = latestVersion.state === "ok" && latestVersion.version === PLUGIN_VERSION;
    const versionTip = latestVersion.state === "ok"
      ? (versionOk ? `Plugin v${PLUGIN_VERSION} (up to date)` : `Update available: installed v${PLUGIN_VERSION}, latest v${latestVersion.version}`)
      : (latestVersion.state === "loading" ? `Checking plugin v${PLUGIN_VERSION}…` : `Plugin v${PLUGIN_VERSION} (could not check latest: ${latestVersion.error})`);
    const healthChecks = [
      { ok: versionOk, tone: versionOk ? "ok" : "bad", label: "v", tip: versionTip },
      {
        ok: Boolean(healthChannelId),
        tone: healthChannelId ? "ok" : (!chatEnabled ? "neutral" : "bad"),
        label: "ch",
        tip: healthChannelId ? `Channel resolved (${healthChannelId.slice(0, 8)}…)` : !chatEnabled ? (isGerman ? "Öffne zum Chatten die passende Buzz-Community." : "Open this client’s Buzz community to chat.") : t.noChannelResolved,
      },
      { ok: Boolean(healthAgentPk), tone: healthAgentPk ? "ok" : "bad", label: "ai", tip: healthAgentPk ? `Assistant @${assistant} pinned (${healthAgentPk.slice(0, 8)}…)` : t.noAssistantConfigured(assistant) },
      { ok: Boolean(board) && !err, tone: (Boolean(board) && !err) ? "ok" : "bad", label: "cp", tip: (board && !err) ? "Control plane reachable" : (err || "Control plane unreachable") },
    ];

    return h("section", { className: "krh-wrap" },
      h("header", { className: "krh-head" },
        h("div", { className: "krh-title-row" },
          allowedClients.length > 1
            ? h("div", { className: "krh-projects", role: "group", "aria-label": isGerman ? "Kunde wechseln" : "Switch client" },
              ...allowedClients.map(c => h("button", {
                key: c.slug, type: "button", "aria-pressed": activeSlug === c.slug,
                disabled: actionSubmitting || chatUploading || uatFiles.some(file => file.status === "uploading"),
                onClick: () => { rememberBoard(ctx.relay, c.slug); if (c.slug !== activeSlug) changeBoard(c.slug); },
              }, c.slug === "vivavolt" ? "VivaVolt" : c.display_name)))
            : h("h1", null, (board && board.display_name) || "Delivery Hub"),
          h("span", { className: "krh-pill" }, `${t.assistant}: ${assistant}`),
          h("span", { className: "krh-health", title: healthChecks.map((c) => c.tip).join(" · ") },
            ...healthChecks.map((c) => h("span", { key: c.label, className: `krh-dot ${c.tone || (c.ok ? "ok" : "bad")}`, title: c.tip })),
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
        chatEnabled ? h("span", null, t.soloHint(assistant)) : null,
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
    const [baseUrl, setBaseUrl] = React.useState(initial.baseUrl);
    const [saved, setSaved] = React.useState(false);

    return h("div", { className: "krh-settings" },
      h("p", null, "Keep your client slug and portal key together. If your board is already connected, you can leave these settings unchanged."),
      h("label", null, "Client slug",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: clientSlug, onChange: (e) => { setClientSlug(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Fallback Portal Access Key (optional — from Mission Control → Fleet → Manage)",
        h("input", { className: "krh-input", type: "password", placeholder: "krp_... (optional)", style: { marginTop: "4px" }, value: portalToken, onChange: (e) => { setPortalToken(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Buzz Channel ID for live @Assistant replies (optional)",
        h("input", { className: "krh-input", placeholder: "e.g. #qa-review channel ID", style: { marginTop: "4px" }, value: channelId, onChange: (e) => { setChannelId(e.target.value); setSaved(false); } }),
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
