// Native Buzz API v1 plugin: KreativReason Hyperion Delivery Hub.
// Pure ES module (no build step, no iframe): uses Buzz's injected React, pages,
// settingsCards, navigation, and declared-origin host HTTP client.

const DEFAULT_BASE_URL = "https://hyperion-control-plane-cneo54h3jq-ew.a.run.app";
const STORAGE_KEY = "kr.hyperion.delivery.settings.v1";

const CSS = `
.krh-page { display: flex; flex-direction: column; height: 100%; min-height: 0; padding: var(--space-panel-inset, 16px); gap: 14px; font-family: inherit; }
.krh-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--border, rgba(148,163,184,0.22)); padding-bottom: 12px; }
.krh-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.krh-title-row h1 { margin: 0; font-size: 18px; font-weight: 600; }
.krh-pill { font-size: 12px; padding: 2px 9px; border-radius: 99px; border: 1px solid var(--border, rgba(148,163,184,0.32)); opacity: 0.9; background: transparent; color: inherit; }
.krh-pill.click { cursor: pointer; }
.krh-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.krh-btn { border: 1px solid var(--border, rgba(148,163,184,0.35)); background: rgba(127,127,127,0.12); color: inherit; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 500; cursor: pointer; }
.krh-btn.solid { background: #2563eb; color: #fff; border-color: #2563eb; }
.krh-btn.ok { background: #16a34a; color: #fff; border-color: #16a34a; }
.krh-btn.warn { background: #d97706; color: #fff; border-color: #d97706; }
.krh-btn.sm { padding: 4px 10px; font-size: 12px; }
.krh-board { display: grid; grid-template-columns: repeat(4, minmax(220px, 1fr)); gap: 12px; flex: 1; min-height: 0; overflow: auto; }
.krh-col { border: 1px solid var(--border, rgba(148,163,184,0.22)); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 260px; }
.krh-col-h { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.78; padding-bottom: 6px; border-bottom: 1px solid var(--border, rgba(148,163,184,0.2)); }
.krh-card { border: 1px solid var(--border, rgba(148,163,184,0.22)); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.krh-card-top { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.75; }
.krh-card-title { font-size: 13px; font-weight: 500; line-height: 1.38; overflow-wrap: anywhere; word-break: break-word; }
.krh-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(3px); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px; }
.krh-modal { background: var(--surface, #181a1f); color: var(--text, #f3f4f6); border: 1px solid var(--border, rgba(255,255,255,0.16)); border-radius: 14px; width: min(920px, 96vw); max-height: 90vh; overflow-y: auto; box-shadow: 0 24px 60px rgba(0,0,0,0.58); }
.krh-modal.sm { width: min(560px, 95vw); }
.krh-m-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--border, rgba(255,255,255,0.12)); }
.krh-m-head h2 { margin: 0; font-size: 15px; font-weight: 600; color: inherit; }
.krh-m-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 14px; color: inherit; }
.krh-input { width: 100%; border: 1px solid var(--border, rgba(148,163,184,0.35)); border-radius: 8px; padding: 8px 10px; font-family: inherit; font-size: 13px; background: rgba(127,127,127,0.08); color: inherit; box-sizing: border-box; }
.krh-uat-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 18px; align-items: start; }
@media (max-width: 780px) { .krh-uat-grid { grid-template-columns: 1fr; } .krh-board { grid-template-columns: 1fr; } }
.krh-media { background: #0b1220; border: 1px solid rgba(148,163,184,0.2); border-radius: 10px; min-height: 240px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #94a3b8; font-size: 13px; text-align: center; padding: 12px; }
.krh-media video, .krh-media img { width: 100%; max-height: 380px; object-fit: contain; border-radius: 6px; }
.krh-thumbs { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.krh-thumb { width: 64px; height: 44px; object-fit: cover; border-radius: 6px; border: 2px solid transparent; cursor: pointer; opacity: 0.78; }
.krh-thumb.active { border-color: #22c55e; opacity: 1; }
.krh-check-list { display: flex; flex-direction: column; gap: 8px; }
.krh-check-item { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(148,163,184,0.25); background: rgba(127,127,127,0.07); cursor: pointer; transition: border-color 0.15s, background 0.15s; }
.krh-check-item.done { border-color: rgba(34,197,94,0.55); background: rgba(34,197,94,0.1); }
.krh-check-box { width: 18px; height: 18px; border-radius: 5px; border: 1.5px solid rgba(148,163,184,0.6); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; font-size: 12px; }
.krh-check-item.done .krh-check-box { background: #16a34a; border-color: #16a34a; color: #fff; }
.krh-sub-en { font-size: 11.5px; opacity: 0.65; margin-top: 3px; line-height: 1.35; }
.krh-progress { display: flex; justify-content: space-between; align-items: center; font-size: 12px; opacity: 0.8; }
.krh-box { border-left: 3px solid #60a5fa; padding: 10px 12px; border-radius: 6px; background: rgba(127,127,127,0.1); white-space: pre-wrap; font-size: 13px; line-height: 1.5; }
.krh-settings { display: flex; flex-direction: column; gap: 12px; max-width: 480px; }
`;

const I18N = {
  de: {
    assistant: "Assistent",
    newReq: (a) => `+ Neue Anfrage / Frag ${a}`,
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
    uatTitle: (id) => `🧪 Prüfen & Testen — ${id}`,
    checklistHeader: "Test-Checkliste",
    checkedOf: (n, total) => `${n} / ${total} geprüft`,
    approveProd: "✅ Für Produktion freigeben",
    requestChanges: "Änderungen anfragen",
    separateBug: "+ Separaten Fehler melden",
    noProofYet: "Noch kein QA-Video oder Screenshot hinterlegt. Klicke oben auf „Staging öffnen“, um die Änderung direkt zu prüfen.",
    videoTab: "🎬 Video",
    shotsTab: (n) => `📸 Screenshots (${n})`,
    kickPlaceholder: "Was funktioniert bei diesem Ticket noch nicht?",
    proofPlaceholder: "Optionaler Nachweis-Link (Screenshot-/Video-URL)",
    confirmWith: (a) => `Mit ${a} abgleichen`,
    sendBackBacklog: "Ja, zurück ins Backlog",
    questionsTitle: (id) => `❓ Fragen beantworten — ${id}`,
    submitUnblock: "Ja, senden & freigeben",
    quoteTitle: (id) => `💰 Kostenfreigabe — ${id}`,
    approveQuote: (eur) => `€${eur} freigeben & starten`,
    notNow: "Später",
    askTitle: (a) => `💬 Frag ${a}`,
    tabIntake: "Fehler / Änderung melden",
    tabHowto: "Kurzanleitung (How-To)",
    intakePlaceholder: "Beschreibe kurz den Fehler oder die gewünschte Änderung…",
    howtoPlaceholder: "Wie mache ich … in der App?",
    getGuide: "Schritt-für-Schritt-Anleitung erstellen",
    confirmOwnWords: (a) => `In ${a}s eigenen Worten prüfen`,
    createTicket: "Ja, Ticket erstellen",
    emptyCol: "Aktuell keine Einträge.",
  },
  en: {
    assistant: "Assistant",
    newReq: (a) => `+ New Request / Ask ${a}`,
    refresh: "Refresh",
    loading: "Loading…",
    settings: "Settings",
    colNeeds: "Needs You",
    colProg: "In Progress",
    colRev: "Ready for Your Review",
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
    uatTitle: (id) => `🧪 Review & Test — ${id}`,
    checklistHeader: "Test Checklist",
    checkedOf: (n, total) => `${n} / ${total} checked`,
    approveProd: "✅ Approve for Production",
    requestChanges: "Request Changes",
    separateBug: "+ Separate Bug",
    noProofYet: "No QA video or screenshot attached yet. Click Open Staging above to verify the change live.",
    videoTab: "🎬 Video",
    shotsTab: (n) => `📸 Screenshots (${n})`,
    kickPlaceholder: "What still needs to be fixed on this ticket?",
    proofPlaceholder: "Optional proof link (screenshot/video URL)",
    confirmWith: (a) => `Confirm with ${a}`,
    sendBackBacklog: "Yes, Send Back to Backlog",
    questionsTitle: (id) => `❓ Answer Questions — ${id}`,
    submitUnblock: "Yes, Submit & Unblock",
    quoteTitle: (id) => `💰 Quote Approval — ${id}`,
    approveQuote: (eur) => `Approve €${eur} & Start Work`,
    notNow: "Not Now",
    askTitle: (a) => `💬 Ask ${a}`,
    tabIntake: "Report Bug / Request Change",
    tabHowto: "How-To Guide",
    intakePlaceholder: "Describe the bug or change you need…",
    howtoPlaceholder: "Ask how to do something in the app…",
    getGuide: "Get Step-by-Step Guide",
    confirmOwnWords: (a) => `Confirm in ${a}'s Own Words`,
    createTicket: "Yes, Create Ticket",
    emptyCol: "Nothing here right now.",
  },
};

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
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        clientSlug: String(raw.clientSlug || fallbackSlug).trim() || fallbackSlug,
        baseUrl: String(raw.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, "") || DEFAULT_BASE_URL,
        portalToken: String(raw.portalToken || "").trim(),
      };
    }
  } catch {
    // ignore
  }
  return { clientSlug: fallbackSlug, baseUrl: DEFAULT_BASE_URL, portalToken: "" };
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

function createApi(host) {
  async function call(path, method = "GET", bodyObj = null) {
    const { baseUrl, portalToken } = loadSettings();
    const url = `${baseUrl}${path}`;
    const headers = {};
    if (bodyObj) headers["content-type"] = "application/json";
    if (portalToken) headers["x-portal-token"] = portalToken;
    const body = bodyObj ? JSON.stringify(bodyObj) : undefined;
    if (host && typeof host.request === "function") {
      const resp = await host.request({ url, method, headers, body });
      if (resp.status === 401) {
        throw new Error("Portal Access Key required — open Settings → Plugins → Delivery Hub and paste your client key.");
      }
      if (resp.status < 200 || resp.status >= 300) {
        throw new Error(`Hyperion API ${resp.status}`);
      }
      return JSON.parse(resp.body || "{}");
    }
    const resp = await fetch(url, { method, headers, body });
    if (resp.status === 401) {
      throw new Error("Portal Access Key required — open Settings → Plugins → Delivery Hub and paste your client key.");
    }
    if (!resp.ok) throw new Error(`Hyperion API ${resp.status}`);
    return resp.json();
  }
  return { call };
}

export const inject = ["react", "pages", "settingsCards", "navigation", "host"];

export function apply(ctx) {
  const React = ctx.react;
  const h = React.createElement;
  const api = createApi(ctx.host);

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

  function DeliveryBoardPage() {
    const [board, setBoard] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [err, setErr] = React.useState("");
    const [modal, setModal] = React.useState(null);
    const [formText, setFormText] = React.useState("");
    const [proofLink, setProofLink] = React.useState("");
    const [answers, setAnswers] = React.useState({});
    const [restate, setRestate] = React.useState("");
    const [howtoOut, setHowtoOut] = React.useState("");
    const [showKick, setShowKick] = React.useState(false);
    const [checkedSteps, setCheckedSteps] = React.useState({});
    const [mediaTab, setMediaTab] = React.useState("video"); // "video" | "shots"
    const [activeShot, setActiveShot] = React.useState(0);
    const [langOverride, setLangOverride] = React.useState(""); // "" | "de_en" | "de" | "en"

    const refresh = React.useCallback(async () => {
      const { clientSlug } = loadSettings();
      setLoading(true);
      setErr("");
      try {
        const data = await api.call(`/v1/portal/${encodeURIComponent(clientSlug)}/board`);
        setBoard(data);
      } catch (e) {
        setErr(String(e && e.message ? e.message : e));
      } finally {
        setLoading(false);
      }
    }, []);

    React.useEffect(() => { refresh(); }, [refresh]);

    const closeModal = () => {
      setModal(null);
      setFormText("");
      setProofLink("");
      setAnswers({});
      setRestate("");
      setHowtoOut("");
      setShowKick(false);
      setCheckedSteps({});
      setMediaTab("video");
      setActiveShot(0);
    };

    const settings = loadSettings();
    const slug = (board && board.client) || settings.clientSlug;
    const assistant = (board && board.assistant) || "Assistant";
    const cols = (board && board.columns) || { needs_you: [], in_progress: [], ready_for_review: [], live: [] };
    const serverLocale = (board && board.buzz_locale) || "en";
    const effectiveMode = langOverride || serverLocale; // "de_en" | "de" | "en"
    const isGerman = effectiveMode === "de_en" || effectiveMode === "de";
    const showEnSub = effectiveMode === "de_en";
    const t = isGerman ? I18N.de : I18N.en;

    const cycleLang = () => {
      if (serverLocale !== "de_en") return;
      const order = ["de_en", "de", "en"];
      const idx = order.indexOf(effectiveMode);
      setLangOverride(order[(idx + 1) % order.length]);
    };

    function renderRichBox(text) {
      const lines = String(text || "").split("\n");
      return h("div", { className: "krh-box" },
        ...lines.map((line, idx) => {
          if (line.trim() === "---") return h("hr", { key: idx, style: { border: 0, borderTop: "1px solid rgba(148,163,184,0.28)", margin: "10px 0" } });
          const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
            seg.startsWith("**") && seg.endsWith("**")
              ? h("strong", { key: j }, seg.slice(2, -2))
              : seg
          );
          return h("div", { key: idx, style: { minHeight: line.trim() ? "auto" : "8px" } }, ...parts);
        })
      );
    }

    async function doAnswer(item, confirm) {
      const qs = item.questions || ["Answer"];
      const list = qs.map((_, i) => (answers[i] || "").trim() ? `Q${i + 1}: ${answers[i].trim()}` : "").filter(Boolean);
      if (!list.length) return;
      const res = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/answer`, "POST", {
        answers: list,
        proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
        confirm,
      });
      if (!confirm) { setRestate(res.confirmation_text || ""); return; }
      closeModal();
      refresh();
    }

    async function doQuoteApprove(item) {
      await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/approve-quote`, "POST", {
        approved_by: "Client (Buzz Plugin)",
      });
      closeModal();
      refresh();
    }

    async function doUat(item, verdict, confirm) {
      const res = await api.call(`/v1/portal/${encodeURIComponent(slug)}/tickets/${encodeURIComponent(item.linear_id)}/uat`, "POST", {
        verdict,
        reason: formText.trim(),
        proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
        confirm,
      });
      if (verdict === "request_changes" && !confirm) { setRestate(res.confirmation_text || ""); return; }
      closeModal();
      refresh();
    }

    async function doIntake(confirm) {
      if (!formText.trim()) return;
      const res = await api.call(`/v1/portal/${encodeURIComponent(slug)}/intake`, "POST", {
        message: formText.trim(),
        proof_urls: proofLink.trim() ? [proofLink.trim()] : [],
        confirm,
      });
      if (!confirm) { setRestate(res.confirmation_text || ""); return; }
      closeModal();
      refresh();
    }

    async function doHowTo() {
      if (!formText.trim()) return;
      const res = await api.call(`/v1/portal/${encodeURIComponent(slug)}/howto`, "POST", { question: formText.trim() });
      setHowtoOut(res.guide_text || "");
    }

    function openUatModal(it) {
      const proof = it.proof || {};
      const hasVid = Boolean(proof.video_url);
      const shots = Array.isArray(proof.screenshots) && proof.screenshots.length
        ? proof.screenshots
        : (proof.screenshot_url ? [proof.screenshot_url] : []);
      setCheckedSteps({});
      setActiveShot(0);
      setMediaTab(hasVid ? "video" : (shots.length ? "shots" : "video"));
      setModal({ type: "uat", item: it });
    }

    function renderModal() {
      if (!modal) return null;
      if (modal.type === "questions") {
        const it = modal.item;
        const qs = (it.questions && it.questions.length) ? it.questions : ["Please share your clarification:"];
        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal sm" },
            h("div", { className: "krh-m-head" },
              h("h2", null, t.questionsTitle(it.linear_id)),
              h("button", { className: "krh-btn sm", onClick: closeModal }, t.close),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { style: { fontWeight: 600 } }, it.title),
              ...qs.map((q, i) => h("div", { key: i },
                h("label", { style: { display: "block", fontSize: "13px", marginBottom: "4px" } }, `${i + 1}. ${q}`),
                h("textarea", {
                  className: "krh-input", rows: 2, value: answers[i] || "",
                  onChange: (e) => setAnswers({ ...answers, [i]: e.target.value }),
                }),
              )),
              h("input", {
                className: "krh-input", placeholder: t.proofPlaceholder,
                value: proofLink, onChange: (e) => setProofLink(e.target.value),
              }),
              restate ? renderRichBox(restate) : null,
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn solid", onClick: () => doAnswer(it, false) }, t.confirmWith(assistant)),
                restate ? h("button", { className: "krh-btn ok", onClick: () => doAnswer(it, true) }, t.submitUnblock) : null,
              ),
            ),
          ),
        );
      }
      if (modal.type === "quote") {
        const it = modal.item;
        const eur = Number(it.billing_eur || 0).toFixed(0);
        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal sm" },
            h("div", { className: "krh-m-head" },
              h("h2", null, t.quoteTitle(it.linear_id)),
              h("button", { className: "krh-btn sm", onClick: closeModal }, t.close),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { style: { fontWeight: 600 } }, it.title),
              renderRichBox(it.quote_message || `€${eur}`),
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn ok", onClick: () => doQuoteApprove(it) }, t.approveQuote(eur)),
                h("button", { className: "krh-btn", onClick: closeModal }, t.notNow),
              ),
            ),
          ),
        );
      }
      if (modal.type === "uat") {
        const it = modal.item;
        const proof = it.proof || {};
        const vidUrl = resolveMediaUrl(proof.video_url, settings.baseUrl);
        const shots = (Array.isArray(proof.screenshots) && proof.screenshots.length
          ? proof.screenshots
          : (proof.screenshot_url ? [proof.screenshot_url] : [])
        ).map((u) => resolveMediaUrl(u, settings.baseUrl)).filter(Boolean);

        const steps = (Array.isArray(it.checklist) && it.checklist.length)
          ? it.checklist
          : [
              { de: "Staging öffnen und die Änderung prüfen.", en: "Open Staging and verify the change." },
              { de: "Freigeben oder Änderungen anfragen.", en: "Approve for Production or Request Changes." },
            ];
        const doneCount = steps.reduce((acc, _, idx) => acc + (checkedSteps[idx] ? 1 : 0), 0);

        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal" },
            h("div", { className: "krh-m-head" },
              h("h2", null, t.uatTitle(it.linear_id)),
              h("div", { className: "krh-actions" },
                board && board.staging_url ? h("a", { className: "krh-btn sm", href: board.staging_url, target: "_blank", style: { textDecoration: "none" } }, t.openStaging) : null,
                h("button", { className: "krh-btn sm", onClick: closeModal }, t.close),
              ),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { style: { fontWeight: 600, fontSize: "15px" } }, it.title),
              h("div", { className: "krh-uat-grid" },
                // Left column: Video + Screenshot gallery
                h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                  (vidUrl && shots.length) ? h("div", { className: "krh-actions" },
                    h("button", { className: `krh-btn sm ${mediaTab === "video" ? "solid" : ""}`, onClick: () => setMediaTab("video") }, t.videoTab),
                    h("button", { className: `krh-btn sm ${mediaTab === "shots" ? "solid" : ""}`, onClick: () => setMediaTab("shots") }, t.shotsTab(shots.length)),
                  ) : null,
                  h("div", { className: "krh-media" },
                    (mediaTab === "video" && vidUrl)
                      ? h("video", { controls: true, playsInline: true, src: vidUrl })
                      : shots.length
                        ? h("img", { src: shots[activeShot] || shots[0], alt: `${it.linear_id} screenshot` })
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
                  proof.summary ? h("div", { style: { fontSize: "12px", opacity: 0.75, lineHeight: 1.45 } }, proof.summary) : null,
                ),
                // Right column: Interactive Checklist + Decisions
                h("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
                  h("div", { className: "krh-progress" },
                    h("strong", null, t.checklistHeader),
                    h("span", null, t.checkedOf(doneCount, steps.length)),
                  ),
                  h("div", { className: "krh-check-list" },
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
                  ),
                  h("div", { className: "krh-actions" },
                    h("button", { className: "krh-btn ok", onClick: () => doUat(it, "approve", true) }, t.approveProd),
                    h("button", { className: "krh-btn warn", onClick: () => setShowKick(!showKick) }, t.requestChanges),
                    h("button", {
                      className: "krh-btn",
                      onClick: () => { closeModal(); setFormText(`Found while testing ${it.linear_id}: `); setModal({ type: "assistant", mode: "intake" }); },
                    }, t.separateBug),
                  ),
                  showKick ? h("div", { style: { display: "flex", flexDirection: "column", gap: "8px", borderTop: "1px solid rgba(148,163,184,0.22)", paddingTop: "10px" } },
                    h("textarea", { className: "krh-input", rows: 3, placeholder: t.kickPlaceholder, value: formText, onChange: (e) => setFormText(e.target.value) }),
                    h("input", { className: "krh-input", placeholder: t.proofPlaceholder, value: proofLink, onChange: (e) => setProofLink(e.target.value) }),
                    restate ? renderRichBox(restate) : null,
                    h("div", { className: "krh-actions" },
                      h("button", { className: "krh-btn solid sm", onClick: () => doUat(it, "request_changes", false) }, t.confirmWith(assistant)),
                      restate ? h("button", { className: "krh-btn warn sm", onClick: () => doUat(it, "request_changes", true) }, t.sendBackBacklog) : null,
                    ),
                  ) : null,
                ),
              ),
            ),
          ),
        );
      }
      // Assistant modal: Intake (in-your-own-words) or How-To Guide
      const isHowTo = modal.mode === "howto";
      return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
        h("div", { className: "krh-modal sm" },
          h("div", { className: "krh-m-head" },
            h("h2", null, t.askTitle(assistant)),
            h("button", { className: "krh-btn sm", onClick: closeModal }, t.close),
          ),
          h("div", { className: "krh-m-body" },
            h("div", { className: "krh-actions" },
              h("button", { className: `krh-btn sm ${!isHowTo ? "solid" : ""}`, onClick: () => { setRestate(""); setHowtoOut(""); setModal({ type: "assistant", mode: "intake" }); } }, t.tabIntake),
              h("button", { className: `krh-btn sm ${isHowTo ? "solid" : ""}`, onClick: () => { setRestate(""); setHowtoOut(""); setModal({ type: "assistant", mode: "howto" }); } }, t.tabHowto),
            ),
            h("textarea", {
              className: "krh-input", rows: 3, value: formText,
              placeholder: isHowTo ? t.howtoPlaceholder : t.intakePlaceholder,
              onChange: (e) => setFormText(e.target.value),
            }),
            !isHowTo ? h("input", { className: "krh-input", placeholder: t.proofPlaceholder, value: proofLink, onChange: (e) => setProofLink(e.target.value) }) : null,
            restate ? renderRichBox(restate) : null,
            howtoOut ? renderRichBox(howtoOut) : null,
            isHowTo
              ? h("button", { className: "krh-btn solid", onClick: doHowTo }, t.getGuide)
              : h("div", { className: "krh-actions" },
                  h("button", { className: "krh-btn solid", onClick: () => doIntake(false) }, t.confirmOwnWords(assistant)),
                  restate ? h("button", { className: "krh-btn ok", onClick: () => doIntake(true) }, t.createTicket) : null,
                ),
          ),
        ),
      );
    }

    const langBadgeText = effectiveMode === "de_en" ? "DE + EN" : (effectiveMode === "de" ? "DE" : "EN");

    return h("section", { className: "krh-page" },
      h("header", { className: "krh-head" },
        h("div", { className: "krh-title-row" },
          h("h1", null, (board && board.display_name) || "Delivery Hub"),
          h("span", { className: "krh-pill" }, `${t.assistant}: ${assistant}`),
          h("button", {
            className: `krh-pill ${serverLocale === "de_en" ? "click" : ""}`,
            onClick: cycleLang,
            title: serverLocale === "de_en" ? "Switch DE+EN / DE / EN" : "English",
          }, langBadgeText),
        ),
        h("div", { className: "krh-actions" },
          h("button", { className: "krh-btn solid", onClick: () => setModal({ type: "assistant", mode: "intake" }) }, t.newReq(assistant)),
          h("button", { className: "krh-btn", onClick: refresh }, loading ? t.loading : t.refresh),
          h("button", { className: "krh-btn", onClick: openSettings }, t.settings),
        ),
      ),
      err ? h("div", { className: "krh-box" }, err) : null,
      h("div", { className: "krh-board" },
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colNeeds), h("span", null, String(cols.needs_you.length))),
          ...cols.needs_you.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.kind === "quote" ? `💰 €${Number(it.billing_eur || 0).toFixed(0)}` : t.questionsBadge)),
            h("div", { className: "krh-card-title" }, it.title),
            h("button", {
              className: `krh-btn sm ${it.kind === "quote" ? "warn" : "solid"}`,
              onClick: () => setModal({ type: it.kind === "quote" ? "quote" : "questions", item: it }),
            }, it.kind === "quote" ? t.reviewQuote : t.answerQuestions),
          )),
          !cols.needs_you.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colProg), h("span", null, String(cols.in_progress.length))),
          ...cols.in_progress.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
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
            return h("div", { key: it.linear_id, className: "krh-card" },
              h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, badge)),
              h("div", { className: "krh-card-title" }, it.title),
              h("button", { className: "krh-btn ok sm", onClick: () => openUatModal(it) }, t.reviewAndTest),
            );
          }),
          !cols.ready_for_review.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, t.colLive), h("span", null, String(cols.live.length))),
          ...cols.live.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.status_label === "Live" ? t.liveLabel : t.approvedProd)),
            h("div", { className: "krh-card-title" }, it.title),
          )),
          !cols.live.length ? h("div", { style: { fontSize: "12px", opacity: 0.6, padding: "6px 0" } }, t.emptyCol) : null,
        ),
      ),
      renderModal(),
    );
  }

  function SettingsCard() {
    const initial = loadSettings();
    const [clientSlug, setClientSlug] = React.useState(initial.clientSlug);
    const [portalToken, setPortalToken] = React.useState(initial.portalToken || "");
    const [baseUrl, setBaseUrl] = React.useState(initial.baseUrl);
    const [saved, setSaved] = React.useState(false);

    return h("div", { className: "krh-settings" },
      h("p", null, "Connect this Buzz community to your KreativReason Hyperion Delivery Hub."),
      h("label", null, "Client slug (e.g. leadtunnel, vivavolt, autopilot, driveoz)",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: clientSlug, onChange: (e) => { setClientSlug(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Client Portal Access Key (from Mission Control → Manage)",
        h("input", { className: "krh-input", type: "password", placeholder: "krp_...", style: { marginTop: "4px" }, value: portalToken, onChange: (e) => { setPortalToken(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Hyperion Control Plane URL",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: baseUrl, onChange: (e) => { setBaseUrl(e.target.value); setSaved(false); } }),
      ),
      h("div", { className: "krh-actions" },
        h("button", {
          className: "krh-btn solid sm",
          onClick: () => { saveSettings({ clientSlug: clientSlug.trim() || "leadtunnel", portalToken: portalToken.trim(), baseUrl: baseUrl.trim().replace(/\/+$/, "") || DEFAULT_BASE_URL }); setSaved(true); },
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
