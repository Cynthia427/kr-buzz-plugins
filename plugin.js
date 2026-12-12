// Native Buzz API v1 plugin: KreativReason Hyperion Delivery Hub.
// Pure ES module (no build step, no iframe): uses Buzz's injected React, pages,
// settingsCards, navigation, and declared-origin host HTTP client.

const DEFAULT_BASE_URL = "https://hyperion-control-plane-cneo54h3jq-ew.a.run.app";
const STORAGE_KEY = "kr.hyperion.delivery.settings.v1";

const CSS = `
.krh-page { display: flex; flex-direction: column; height: 100%; min-height: 0; padding: var(--space-panel-inset, 16px); gap: 14px; font-family: inherit; }
.krh-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--border, #e5e7eb); padding-bottom: 12px; }
.krh-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.krh-title-row h1 { margin: 0; font-size: 18px; font-weight: 600; }
.krh-pill { font-size: 12px; padding: 2px 8px; border-radius: 99px; border: 1px solid var(--border, #e5e7eb); opacity: 0.85; }
.krh-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.krh-btn { border: 1px solid var(--border, #d1d5db); background: transparent; color: inherit; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 500; cursor: pointer; }
.krh-btn.solid { background: var(--ink, #111827); color: #fff; border-color: var(--ink, #111827); }
.krh-btn.ok { background: #16a34a; color: #fff; border-color: #16a34a; }
.krh-btn.warn { background: #d97706; color: #fff; border-color: #d97706; }
.krh-btn.sm { padding: 4px 10px; font-size: 12px; }
.krh-board { display: grid; grid-template-columns: repeat(4, minmax(220px, 1fr)); gap: 12px; flex: 1; min-height: 0; overflow: auto; }
.krh-col { border: 1px solid var(--border, #e5e7eb); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 260px; }
.krh-col-h { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.7; padding-bottom: 6px; border-bottom: 1px solid var(--border, #e5e7eb); }
.krh-card { border: 1px solid var(--border, #e5e7eb); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.krh-card-top { display: flex; justify-content: space-between; font-size: 11px; opacity: 0.7; }
.krh-card-title { font-size: 13px; font-weight: 500; line-height: 1.35; overflow-wrap: anywhere; word-break: break-word; }
.krh-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.62); backdrop-filter: blur(2px); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px; }
.krh-modal { background: var(--surface, #181a1f); color: var(--text, #f3f4f6); border: 1px solid var(--border, rgba(255,255,255,0.16)); border-radius: 14px; width: min(860px, 95vw); max-height: 88vh; overflow-y: auto; box-shadow: 0 24px 60px rgba(0,0,0,0.55); }
.krh-modal.sm { width: min(560px, 95vw); }
.krh-m-head { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid var(--border, rgba(255,255,255,0.12)); }
.krh-m-head h2 { margin: 0; font-size: 15px; font-weight: 600; color: inherit; }
.krh-m-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; color: inherit; }
.krh-btn { border: 1px solid var(--border, rgba(148,163,184,0.35)); background: rgba(127,127,127,0.12); color: inherit; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 500; cursor: pointer; }
.krh-btn.solid { background: #2563eb; color: #fff; border-color: #2563eb; }
.krh-input { width: 100%; border: 1px solid var(--border, rgba(148,163,184,0.35)); border-radius: 8px; padding: 8px 10px; font-family: inherit; font-size: 13px; background: rgba(127,127,127,0.08); color: inherit; box-sizing: border-box; }
.krh-uat-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px; }
@media (max-width: 760px) { .krh-uat-grid { grid-template-columns: 1fr; } .krh-board { grid-template-columns: 1fr; } }
.krh-media { background: #0f172a; border-radius: 10px; min-height: 220px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #94a3b8; font-size: 13px; }
.krh-media video, .krh-media img { width: 100%; max-height: 360px; object-fit: contain; }
.krh-box { border-left: 3px solid currentColor; padding: 10px 12px; border-radius: 6px; background: rgba(127,127,127,0.08); white-space: pre-wrap; font-size: 13px; line-height: 1.5; }
.krh-input { width: 100%; border: 1px solid var(--border, #d1d5db); border-radius: 8px; padding: 8px 10px; font-family: inherit; font-size: 13px; background: transparent; color: inherit; box-sizing: border-box; }
.krh-settings { display: flex; flex-direction: column; gap: 12px; max-width: 480px; }
`;

function detectSlugFromHost() {
  try {
    const host = String(window.location && window.location.hostname || "").toLowerCase();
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
      };
    }
  } catch {
    // ignore storage errors
  }
  return { clientSlug: fallbackSlug, baseUrl: DEFAULT_BASE_URL };
}

function saveSettings(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function createApi(host) {
  async function call(path, method = "GET", bodyObj = null) {
    const { baseUrl } = loadSettings();
    const url = `${baseUrl}${path}`;
    const headers = bodyObj ? { "content-type": "application/json" } : {};
    const body = bodyObj ? JSON.stringify(bodyObj) : undefined;
    if (host && typeof host.request === "function") {
      const resp = await host.request({ url, method, headers, body });
      if (resp.status < 200 || resp.status >= 300) {
        throw new Error(`Hyperion API ${resp.status}`);
      }
      return JSON.parse(resp.body || "{}");
    }
    const resp = await fetch(url, { method, headers, body });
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
    const [modal, setModal] = React.useState(null); // { type: 'questions'|'quote'|'uat'|'assistant', item?, mode?, prefill? }
    const [formText, setFormText] = React.useState("");
    const [proofLink, setProofLink] = React.useState("");
    const [answers, setAnswers] = React.useState({});
    const [restate, setRestate] = React.useState("");
    const [howtoOut, setHowtoOut] = React.useState("");
    const [showKick, setShowKick] = React.useState(false);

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
    };

    const slug = (board && board.client) || loadSettings().clientSlug;
    const assistant = (board && board.assistant) || "Assistant";
    const cols = (board && board.columns) || { needs_you: [], in_progress: [], ready_for_review: [], live: [] };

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

    function renderModal() {
      if (!modal) return null;
      if (modal.type === "questions") {
        const it = modal.item;
        const qs = (it.questions && it.questions.length) ? it.questions : ["Please share your clarification:"];
        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal sm" },
            h("div", { className: "krh-m-head" },
              h("h2", null, `❓ Answer Questions — ${it.linear_id}`),
              h("button", { className: "krh-btn sm", onClick: closeModal }, "Close"),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { style: { fontWeight: 500 } }, it.title),
              ...qs.map((q, i) => h("div", { key: i },
                h("label", { style: { display: "block", fontSize: "13px", marginBottom: "4px" } }, `${i + 1}. ${q}`),
                h("textarea", {
                  className: "krh-input", rows: 2, value: answers[i] || "",
                  onChange: (e) => setAnswers({ ...answers, [i]: e.target.value }),
                }),
              )),
              h("input", {
                className: "krh-input", placeholder: "Optional proof link (screenshot/video URL)",
                value: proofLink, onChange: (e) => setProofLink(e.target.value),
              }),
              restate ? renderRichBox(restate) : null,
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn solid", onClick: () => doAnswer(it, false) }, `Confirm with ${assistant}`),
                restate ? h("button", { className: "krh-btn ok", onClick: () => doAnswer(it, true) }, "Yes, Submit & Unblock") : null,
              ),
            ),
          ),
        );
      }
      if (modal.type === "quote") {
        const it = modal.item;
        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal sm" },
            h("div", { className: "krh-m-head" },
              h("h2", null, `💰 Quote Approval — ${it.linear_id}`),
              h("button", { className: "krh-btn sm", onClick: closeModal }, "Close"),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { style: { fontWeight: 600 } }, it.title),
              renderRichBox(it.quote_message || `Estimated price: €${Number(it.billing_eur || 0).toFixed(0)}`),
              h("div", { className: "krh-actions" },
                h("button", { className: "krh-btn ok", onClick: () => doQuoteApprove(it) }, `Approve €${Number(it.billing_eur || 0).toFixed(0)} & Start Work`),
                h("button", { className: "krh-btn", onClick: closeModal }, "Not Now"),
              ),
            ),
          ),
        );
      }
      if (modal.type === "uat") {
        const it = modal.item;
        const proof = it.proof || {};
        return h("div", { className: "krh-backdrop", onClick: (e) => e.target === e.currentTarget && closeModal() },
          h("div", { className: "krh-modal" },
            h("div", { className: "krh-m-head" },
              h("h2", null, `🧪 Review & Test — ${it.linear_id}`),
              h("div", { className: "krh-actions" },
                board && board.staging_url ? h("a", { className: "krh-btn sm", href: board.staging_url, target: "_blank", style: { textDecoration: "none" } }, "Open Staging ↗") : null,
                h("button", { className: "krh-btn sm", onClick: closeModal }, "Close"),
              ),
            ),
            h("div", { className: "krh-m-body" },
              h("div", { className: "krh-uat-grid" },
                h("div", null,
                  h("div", { className: "krh-media" },
                    proof.video_url
                      ? h("video", { controls: true, playsInline: true, src: proof.video_url })
                      : proof.screenshot_url
                        ? h("img", { src: proof.screenshot_url, alt: "Verification screenshot" })
                        : "No verification video attached yet.",
                  ),
                ),
                h("div", { style: { display: "flex", flexDirection: "column", gap: "10px" } },
                  h("div", { style: { fontWeight: 600 } }, it.title),
                  renderRichBox(it.uat_guide || "Please test on Staging."),
                  h("div", { className: "krh-actions" },
                    h("button", { className: "krh-btn ok", onClick: () => doUat(it, "approve", true) }, "✅ Approve for Production"),
                    h("button", { className: "krh-btn warn", onClick: () => setShowKick(true) }, "Request Changes"),
                    h("button", {
                      className: "krh-btn",
                      onClick: () => { closeModal(); setFormText(`Found while testing ${it.linear_id}: `); setModal({ type: "assistant", mode: "intake" }); },
                    }, "+ Separate Bug"),
                  ),
                  showKick ? h("div", { style: { display: "flex", flexDirection: "column", gap: "8px", borderTop: "1px solid var(--border, #e5e7eb)", paddingTop: "10px" } },
                    h("textarea", { className: "krh-input", rows: 3, placeholder: "What still needs to be fixed on this ticket?", value: formText, onChange: (e) => setFormText(e.target.value) }),
                    h("input", { className: "krh-input", placeholder: "Proof link (screenshot/video URL)", value: proofLink, onChange: (e) => setProofLink(e.target.value) }),
                    restate ? renderRichBox(restate) : null,
                    h("div", { className: "krh-actions" },
                      h("button", { className: "krh-btn solid sm", onClick: () => doUat(it, "request_changes", false) }, `Confirm with ${assistant}`),
                      restate ? h("button", { className: "krh-btn warn sm", onClick: () => doUat(it, "request_changes", true) }, "Yes, Send Back to Backlog") : null,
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
            h("h2", null, `💬 Ask ${assistant}`),
            h("button", { className: "krh-btn sm", onClick: closeModal }, "Close"),
          ),
          h("div", { className: "krh-m-body" },
            h("div", { className: "krh-actions" },
              h("button", { className: `krh-btn sm ${!isHowTo ? "solid" : ""}`, onClick: () => { setRestate(""); setHowtoOut(""); setModal({ type: "assistant", mode: "intake" }); } }, "Report Bug / Request Change"),
              h("button", { className: `krh-btn sm ${isHowTo ? "solid" : ""}`, onClick: () => { setRestate(""); setHowtoOut(""); setModal({ type: "assistant", mode: "howto" }); } }, "How-To Guide"),
            ),
            h("textarea", {
              className: "krh-input", rows: 3, value: formText,
              placeholder: isHowTo ? "Ask how to do something in the app…" : "Describe the bug or change you need…",
              onChange: (e) => setFormText(e.target.value),
            }),
            !isHowTo ? h("input", { className: "krh-input", placeholder: "Optional proof link (screenshot/video URL)", value: proofLink, onChange: (e) => setProofLink(e.target.value) }) : null,
            restate ? h("div", { className: "krh-box" }, restate) : null,
            howtoOut ? renderRichBox(howtoOut) : null,
            isHowTo
              ? h("button", { className: "krh-btn solid", onClick: doHowTo }, "Get Step-by-Step Guide")
              : h("div", { className: "krh-actions" },
                  h("button", { className: "krh-btn solid", onClick: () => doIntake(false) }, `Confirm in ${assistant}'s Own Words`),
                  restate ? h("button", { className: "krh-btn ok", onClick: () => doIntake(true) }, "Yes, Create Ticket") : null,
                ),
          ),
        ),
      );
    }

    return h("section", { className: "krh-page" },
      h("header", { className: "krh-head" },
        h("div", { className: "krh-title-row" },
          h("h1", null, (board && board.display_name) || "Delivery Hub"),
          h("span", { className: "krh-pill" }, `Assistant: ${assistant}`),
          h("span", { className: "krh-pill" }, board && board.buzz_locale === "de_en" ? "DE + EN" : "EN"),
        ),
        h("div", { className: "krh-actions" },
          h("button", { className: "krh-btn solid", onClick: () => setModal({ type: "assistant", mode: "intake" }) }, `+ New Request / Ask ${assistant}`),
          h("button", { className: "krh-btn", onClick: refresh }, loading ? "Loading…" : "Refresh"),
          h("button", { className: "krh-btn", onClick: openSettings }, "Settings"),
        ),
      ),
      err ? h("div", { className: "krh-box" }, `Could not load Delivery Hub: ${err}`) : null,
      h("div", { className: "krh-board" },
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, "Needs You"), h("span", null, String(cols.needs_you.length))),
          ...cols.needs_you.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.kind === "quote" ? `💰 €${Number(it.billing_eur || 0).toFixed(0)}` : "❓ Questions")),
            h("div", { className: "krh-card-title" }, it.title),
            h("button", {
              className: `krh-btn sm ${it.kind === "quote" ? "warn" : "solid"}`,
              onClick: () => setModal({ type: it.kind === "quote" ? "quote" : "questions", item: it }),
            }, it.kind === "quote" ? "Review Quote" : "Answer Questions"),
          )),
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, "In Progress"), h("span", null, String(cols.in_progress.length))),
          ...cols.in_progress.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, "In Progress")),
            h("div", { className: "krh-card-title" }, it.title),
          )),
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, "Ready for Your Review"), h("span", null, String(cols.ready_for_review.length))),
          ...cols.ready_for_review.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.proof && it.proof.video_url ? "🎬 Video" : "🧪 Staging")),
            h("div", { className: "krh-card-title" }, it.title),
            h("button", { className: "krh-btn ok sm", onClick: () => setModal({ type: "uat", item: it }) }, "Review & Test"),
          )),
        ),
        h("div", { className: "krh-col" },
          h("div", { className: "krh-col-h" }, h("span", null, "Live"), h("span", null, String(cols.live.length))),
          ...cols.live.map((it) => h("div", { key: it.linear_id, className: "krh-card" },
            h("div", { className: "krh-card-top" }, h("span", null, it.linear_id), h("span", null, it.status_label || "Live")),
            h("div", { className: "krh-card-title" }, it.title),
          )),
        ),
      ),
      renderModal(),
    );
  }

  function SettingsCard() {
    const initial = loadSettings();
    const [clientSlug, setClientSlug] = React.useState(initial.clientSlug);
    const [baseUrl, setBaseUrl] = React.useState(initial.baseUrl);
    const [saved, setSaved] = React.useState(false);

    return h("div", { className: "krh-settings" },
      h("p", null, "Connect this Buzz community to your KreativReason Hyperion Delivery Hub."),
      h("label", null, "Client slug (e.g. leadtunnel, vivavolt, autopilot, driveoz)",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: clientSlug, onChange: (e) => { setClientSlug(e.target.value); setSaved(false); } }),
      ),
      h("label", null, "Hyperion Control Plane URL",
        h("input", { className: "krh-input", style: { marginTop: "4px" }, value: baseUrl, onChange: (e) => { setBaseUrl(e.target.value); setSaved(false); } }),
      ),
      h("div", { className: "krh-actions" },
        h("button", {
          className: "krh-btn solid sm",
          onClick: () => { saveSettings({ clientSlug: clientSlug.trim() || "leadtunnel", baseUrl: baseUrl.trim().replace(/\/+$/, "") || DEFAULT_BASE_URL }); setSaved(true); },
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
