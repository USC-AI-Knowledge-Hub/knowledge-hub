import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "../components/Icon";
import { Markdown } from "../components/tutor/Markdown";
import { WavyProgress } from "../components/WavyProgress";
import {
  ATTACH_FILE_MAX,
  ATTACH_TYPES,
  NAME_MAX,
  THEMES,
  attachmentBlock,
  byPinThenDate,
  chatToMarkdown,
  fileNameFor,
  greeting,
  groupOf,
  loadChats,
  loadPrefs,
  newChat,
  saveChats,
  savePrefs,
  titleFor,
  type Chat,
  type Prefs,
} from "../lib/assistant";
import { ASSISTANT_TASKS, BRIEF_MAX, MATERIAL_MAX, loadBrief, ready, saveBrief, type AssistantTask } from "../lib/assistantTasks";
import { useOffline } from "../lib/offline";
import { buildChatMessages } from "../lib/tutor/prompt";
import { assistantModelsFor, mbLabel, sizeTier, type Device, type SizeTier } from "../lib/tutor/registry";
import { FIT_NOTE, bestFit, fitFor, smallerThan } from "../lib/tutor/fit";
import { useModelChoice } from "../lib/tutor/storage";
import { useTutorEngine, type TutorEngine } from "../lib/tutor/useEngine";
import "../styles/assistant.css";
import "../styles/tutor.css";

const TIERS: { tier: SizeTier; title: string; blurb: string }[] = [
  { tier: "compact", title: "Compact", blurb: "Small downloads that start fast. Good for quick questions and simple writing." },
  { tier: "standard", title: "Standard", blurb: "Noticeably better answers. Needs a laptop or desktop with a real graphics chip." },
  { tier: "large", title: "Large", blurb: "The closest to a full assistant that runs in a browser. Big download, and it needs a recent graphics chip with plenty of memory." },
];

/** A task's short form. Its answers become a clear brief for the model. */
function TaskForm({ task, onRun, onCancel, disabled }: { task: AssistantTask; onRun: (text: string) => void; onCancel: () => void; disabled: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(task.fields.filter((f) => f.options).map((f) => [f.id, f.options![0]])));
  const set = (id: string, v: string) => setValues((x) => ({ ...x, [id]: v }));
  return (
    <form
      className="as-task card outlined"
      aria-label={task.label}
      onSubmit={(e) => {
        e.preventDefault();
        if (ready(task, values)) onRun(task.build(values));
      }}
    >
      <div className="as-task-head">
        <h2 className="title-m">
          <Icon name={task.icon} size={22} />
          {task.label}
        </h2>
        <button type="button" className="icon-btn state" aria-label="Close this task" onClick={onCancel}>
          <Icon name="close" />
        </button>
      </div>
      {task.fields.map((f) => {
        const id = `as-f-${task.id}-${f.id}`;
        const v = values[f.id] ?? "";
        return (
          <div key={f.id} className="as-field">
            <label htmlFor={id} className="label-l">
              {f.label}
              {f.required || f.kind === "select" ? "" : " (optional)"}
            </label>
            {f.kind === "area" ? (
              <>
                <textarea id={id} rows={5} maxLength={MATERIAL_MAX} placeholder={f.placeholder} value={v} onChange={(e) => set(f.id, e.target.value)} />
                <span className="body-s muted as-count">
                  {v.length} / {MATERIAL_MAX} characters
                </span>
              </>
            ) : f.kind === "select" ? (
              <select id={id} value={v} onChange={(e) => set(f.id, e.target.value)}>
                {f.options!.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input id={id} type="text" maxLength={200} placeholder={f.placeholder} value={v} onChange={(e) => set(f.id, e.target.value)} />
            )}
          </div>
        );
      })}
      <div className="as-actions">
        <button type="submit" className="btn filled state" disabled={disabled || !ready(task, values)}>
          <Icon name="play_arrow" />
          Start
        </button>
        <button type="button" className="btn text state" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <p className="body-s muted">It starts a new chat for this task. Follow up in the message box, for example “make it shorter”.</p>
    </form>
  );
}

const gb = (mb: number) => `${(mb / 1000).toFixed(1)} GB`;
const mbOf = (bytes: number) => Math.round(bytes / 1e6);

/** Picking, downloading and loading a model. */
function ModelPicker({ engine }: { engine: TutorEngine }) {
  const { phase, capability } = engine;
  const choice = useModelChoice();
  const [device, setDevice] = useState<Device>(capability?.device ?? "webgpu");
  const [pick, setPick] = useState(engine.suggested);
  const [wasmOk, setWasmOk] = useState(false);

  useEffect(() => {
    if (capability) setDevice(capability.device);
  }, [capability]);

  const options = useMemo(() => assistantModelsFor(device), [device]);
  if (!capability) return <p className="body-m muted">Checking what this device can run…</p>;

  const busy = phase.name === "loading" || phase.name === "compiling";
  const noGpu = capability.device === "wasm";
  const selected = options.find((m) => m.id === pick) ?? options.find((m) => m.recommended) ?? options[0];
  const sel = selected?.variants[device];
  const selFit = fitFor(sel, capability);
  const best = noGpu ? null : bestFit(options, device, capability);
  const noRoom = !!(sel && capability.storageFreeMb !== null && sel.mb * 1.15 > capability.storageFreeMb);
  const smaller = phase.name === "error" ? smallerThan(phase.model, options, phase.device) : null;

  if (busy) {
    const pct = phase.name === "loading" ? phase.loaded / Math.max(1, phase.total) : 1;
    return (
      <section className="as-card card outlined" aria-label="Download progress">
        <h2 className="title-l">{phase.fromCache ? "Loading the model" : "Downloading the model"}</h2>
        <p className="title-m">{phase.model.name}</p>
        <WavyProgress value={pct} label="Download progress" />
        <p className="body-m">
          {phase.name === "compiling" ? (
            "Preparing it for your device. This takes a few seconds the first time."
          ) : (
            <>
              <strong>{mbOf(phase.loaded)} MB</strong> of {mbOf(phase.total)} MB
            </>
          )}
        </p>
        <p className="body-s muted">
          {phase.fromCache ? "Reading the copy saved in your browser. Nothing is downloaded." : "It's saved in your browser, so this happens once. Keep this tab open."}
        </p>
        <div className="as-actions">
          <button type="button" className="btn outlined sm state" onClick={engine.cancel}>
            Cancel
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="as-picker" aria-labelledby="as-pick">
      <h2 id="as-pick" className="headline-s">
        Choose a model
      </h2>
      <p className="body-m muted measure">
        The model is the assistant's brain. It downloads once, is saved in your browser, and runs on your device. Bigger models answer better but take longer to
        download and need more memory.
      </p>

      {phase.name === "off" && phase.missing && (
        <p className="as-alert body-m" role="alert">
          <Icon name="warning" />
          <span>The model you downloaded earlier isn't on this device any more. Your browser may have cleared it. Download it again to continue.</span>
        </p>
      )}
      {phase.name === "error" && (
        <p className="as-alert error body-m" role="alert">
          <Icon name="error" />
          <span>{phase.message}</span>
          {smaller && (
            <button type="button" className="btn tonal sm state" onClick={() => engine.download(smaller.id, phase.device)}>
              Try {smaller.name} ({mbLabel(smaller.variants[phase.device]!.mb)})
            </button>
          )}
        </p>
      )}
      {noGpu && (
        <p className="as-alert body-m">
          <Icon name="memory" />
          <span>
            <strong>{capability.reason}</strong> The smallest model can still run on your processor, but it's slow and much less capable.
          </span>
        </p>
      )}
      {capability.metered && (
        <p className="as-alert body-m">
          <Icon name="signal_cellular_alt" />
          <span>You seem to be on mobile data or Data Saver. Wait for Wi-Fi before downloading.</span>
        </p>
      )}

      {TIERS.map(({ tier, title, blurb }) => {
        const inTier = options.filter((m) => sizeTier(m.variants[device]!.mb) === tier);
        if (!inTier.length) return null;
        return (
          <fieldset key={tier} className="as-tier">
            <legend className="title-m">{title}</legend>
            <p className="body-s muted">{blurb}</p>
            {inTier.map((m) => {
              const v = m.variants[device]!;
              return (
                <label key={m.id} className={`as-model state ${selected?.id === m.id ? "picked" : ""}`}>
                  <input type="radio" name="assistant-model" checked={selected?.id === m.id} onChange={() => setPick(m.id)} />
                  <span className="as-model-body">
                    <span className="as-model-name">
                      <span className="title-s">{m.name}</span>
                      {m.recommended && !noGpu && <span className="as-tag label-m">Recommended</span>}
                      {best === m.id && <span className="as-tag label-m">Best fit for this device</span>}
                      {choice.status === "downloaded" && choice.model === m.id && <span className="as-tag label-m">On this device</span>}
                    </span>
                    <span className="body-s muted">{m.blurb}</span>
                    {v.vramMb && device !== "wasm" && <span className="body-s muted">Needs about {gb(v.vramMb)} of memory on your graphics chip.</span>}
                    {(() => {
                      const f = fitFor(v, capability);
                      return f === "tight" || f === "heavy" ? <span className={`body-s as-fit ${f}`}>{FIT_NOTE[f]}</span> : null;
                    })()}
                  </span>
                  <span className="label-l as-size">{mbLabel(v.mb)}</span>
                </label>
              );
            })}
          </fieldset>
        );
      })}

      {(selFit === "tight" || selFit === "heavy") && selected && (
        <p className="as-alert body-m">
          <Icon name="warning" />
          <span>
            This device reports {capability.memoryGb === 8 ? "8 GB or more" : `${capability.memoryGb} GB`} of memory, and {selected.name}{" "}
            {selFit === "heavy" ? "probably won't load, or will slow other apps a lot" : "may be slow or slow other apps"}. A smaller model is safer.
          </span>
        </p>
      )}
      {noRoom && selected && (
        <p className="as-alert body-m">
          <Icon name="storage" />
          <span>
            This browser says it has about {gb(capability.storageFreeMb!)} of space left for this site, and the download is {mbLabel(sel!.mb)}. Free some
            space or pick a smaller model.
          </span>
        </p>
      )}
      {noGpu && (
        <label className="as-consent body-m">
          <input type="checkbox" checked={wasmOk} onChange={(e) => setWasmOk(e.target.checked)} />
          <span>I understand it will be slow on this device.</span>
        </label>
      )}
      <div className="as-actions">
        <button
          type="button"
          className="btn filled state"
          disabled={!selected || (noGpu && !wasmOk)}
          onClick={() => selected && engine.download(selected.id, device)}
        >
          <Icon name="download" />
          Download {selected ? mbLabel(sel?.mb ?? 0) : ""}
        </button>
      </div>
    </section>
  );
}


const CURRENT_KEY = "kh-assistant-current";
const readCurrent = () => {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
};
const writeCurrent = (id: string | null) => {
  try {
    if (id) localStorage.setItem(CURRENT_KEY, id);
    else localStorage.removeItem(CURRENT_KEY);
  } catch {
    /* Remembered for this visit only. */
  }
};

/** The typewriter theme's face, fetched the first time someone picks it. */
function useTypewriterFont(on: boolean) {
  useEffect(() => {
    if (!on || document.getElementById("as-typewriter-font")) return;
    const link = document.createElement("link");
    link.id = "as-typewriter-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&display=swap";
    document.head.append(link);
  }, [on]);
}

/** Personalize: your name, a theme, how answers appear, and the standing brief every chat starts from. */
function Personalize({
  prefs,
  brief,
  onSave,
  onClose,
  onClearAll,
  hasChats,
}: {
  prefs: Prefs;
  brief: string;
  onSave: (p: Prefs, brief: string) => void;
  onClose: () => void;
  onClearAll: () => void;
  hasChats: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [p, setP] = useState(prefs);
  const [b, setB] = useState(brief);
  const [clearing, setClearing] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="as-dialog" aria-labelledby="as-pers-h" onClose={onClose} onCancel={onClose}>
      <form
        method="dialog"
        className="as-pers"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(p, b);
        }}
      >
        <div className="as-pers-head">
          <h2 id="as-pers-h" className="headline-s">
            Make it yours
          </h2>
          <button type="button" className="icon-btn state" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <div className="as-field">
          <label htmlFor="as-name" className="label-l">
            What should it call you? (optional)
          </label>
          <input id="as-name" type="text" maxLength={NAME_MAX} autoComplete="given-name" value={p.name} placeholder="Your first name" onChange={(e) => setP({ ...p, name: e.target.value })} />
        </div>

        <fieldset className="as-themes">
          <legend className="label-l">Theme</legend>
          {THEMES.map((t) => (
            <label key={t.id} className={`as-theme-pick ${p.theme === t.id ? "picked" : ""}`}>
              <input type="radio" name="as-theme" checked={p.theme === t.id} onChange={() => setP({ ...p, theme: t.id })} />
              <span className={`as-swatch as-theme-${t.id}`} aria-hidden="true">
                <span className="as-swatch-side" />
                <span className="as-swatch-main">
                  <span className="as-swatch-user" />
                  <span className="as-swatch-line" />
                  <span className="as-swatch-line short" />
                </span>
              </span>
              <span className="title-s">{t.name}</span>
              <span className="body-s muted">{t.blurb}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="as-answers">
          <legend className="label-l">Answers appear</legend>
          <label className="as-radio">
            <input type="radio" name="as-answers" checked={p.answers === "live"} onChange={() => setP({ ...p, answers: "live" })} />
            <span>
              <span className="title-s">As they're written</span>
              <span className="body-s muted">Watch the answer arrive word by word.</span>
            </span>
          </label>
          <label className="as-radio">
            <input type="radio" name="as-answers" checked={p.answers === "whole"} onChange={() => setP({ ...p, answers: "whole" })} />
            <span>
              <span className="title-s">All at once, when ready</span>
              <span className="body-s muted">Calmer to read: a short wait, then the whole answer.</span>
            </span>
          </label>
        </fieldset>

        <div className="as-field">
          <label htmlFor="as-brief" className="label-l">
            Your standing brief
          </label>
          <p className="body-s muted" id="as-brief-help">
            A few lines about you that every chat starts from: your major or role, who you write for, and how you like answers. It stays in this browser.
          </p>
          <textarea
            id="as-brief"
            rows={3}
            maxLength={BRIEF_MAX}
            aria-describedby="as-brief-help"
            value={b}
            placeholder="I'm a second-year public health student and part-time clinic receptionist. Keep answers short and plain, and ask before assuming."
            onChange={(e) => setB(e.target.value)}
          />
          <span className="body-s muted as-count">
            {b.length} / {BRIEF_MAX}
          </span>
        </div>

        <div className="as-pers-foot">
          {hasChats &&
            (clearing ? (
              <span className="as-confirm body-s">
                Delete every chat?
                <button type="button" className="btn text sm state danger" onClick={() => (onClearAll(), setClearing(false))}>
                  Delete all
                </button>
                <button type="button" className="btn text sm state" onClick={() => setClearing(false)}>
                  Keep
                </button>
              </span>
            ) : (
              <button type="button" className="btn text sm state danger" onClick={() => setClearing(true)}>
                <Icon name="delete_sweep" />
                Delete all chats
              </button>
            ))}
          <span className="spacer" />
          <button type="button" className="btn outlined state" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn filled state">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** One chat in the list: open it, rename it or delete it. */
function ChatItem({
  chat,
  current,
  onOpen,
  onRename,
  onDelete,
  onPin,
}: {
  chat: Chat;
  current: boolean;
  onOpen: () => void;
  onRename: (t: string) => void;
  onDelete: () => void;
  onPin: () => void;
}) {
  const [mode, setMode] = useState<"idle" | "rename" | "delete">("idle");
  const [title, setTitle] = useState(chat.title);
  if (mode === "rename")
    return (
      <form
        className="as-item editing"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onRename(title.trim());
          setMode("idle");
        }}
      >
        <label htmlFor={`as-rename-${chat.id}`} className="visually-hidden">
          Rename chat
        </label>
        <input id={`as-rename-${chat.id}`} autoFocus maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => setMode("idle")} onKeyDown={(e) => e.key === "Escape" && setMode("idle")} />
      </form>
    );
  return (
    <div className={`as-item ${current ? "current" : ""}`}>
      <button type="button" className="as-item-open" aria-current={current ? "true" : undefined} onClick={onOpen}>
        {chat.pinned && <Icon name="keep" size={14} className="as-pin-mark" filled />}
        <span className="as-item-title">{chat.title}</span>
      </button>
      {mode === "delete" ? (
        <span className="as-item-confirm">
          <button type="button" className="as-mini danger" onClick={onDelete}>
            Delete
          </button>
          <button type="button" className="as-mini" onClick={() => setMode("idle")}>
            Keep
          </button>
        </span>
      ) : (
        <span className="as-item-tools">
          <button type="button" className="as-mini icon" aria-label={`${chat.pinned ? "Unpin" : "Pin"} “${chat.title}”`} aria-pressed={!!chat.pinned} onClick={onPin}>
            <Icon name={chat.pinned ? "keep_off" : "keep"} size={16} />
          </button>
          <button
            type="button"
            className="as-mini icon"
            aria-label={`Rename “${chat.title}”`}
            onClick={() => {
              setTitle(chat.title);
              setMode("rename");
            }}
          >
            <Icon name="edit" size={16} />
          </button>
          <button type="button" className="as-mini icon" aria-label={`Delete “${chat.title}”`} onClick={() => setMode("delete")}>
            <Icon name="delete" size={16} />
          </button>
        </span>
      )}
    </div>
  );
}

const copy = (text: string) => navigator.clipboard?.writeText(text).catch(() => undefined);

/** A question as written, with any attached file shown by its name. */
function UserText({ text }: { text: string }) {
  const names = [...text.matchAll(/From the file (.+?):\n"""[\s\S]*?"""/g)].map((m) => m[1]);
  const rest = text.replace(/From the file .+?:\n"""[\s\S]*?"""/g, "").trim();
  return (
    <div className="as-bubble">
      {names.map((n) => (
        <span key={n} className="as-file in-bubble">
          <Icon name="description" size={16} />
          {n}
        </span>
      ))}
      {rest && <p>{rest}</p>}
    </div>
  );
}

/** Saves a chat as a Markdown file through the browser's own download. Nothing is uploaded. */
function download(chat: Chat) {
  const url = URL.createObjectURL(new Blob([chatToMarkdown(chat)], { type: "text/markdown;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileNameFor(chat) });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const NEW_CHAT_KEYS = isMac ? "⌘⇧O" : "Ctrl+Shift+O";

/** A general-purpose assistant that runs on the device and works offline. Not tied to the lessons. */
export function Assistant() {
  const engine = useTutorEngine();
  const off = useOffline();
  const choice = useModelChoice();
  const { capability, resume, phase, busy } = engine;
  const ready = phase.name === "ready";

  const [chats, setChats] = useState<Chat[]>(loadChats);
  const [draft, setDraftChat] = useState<Chat>(() => newChat());
  const [currentId, setCurrentId] = useState<string | null>(() => {
    // A link can open a particular chat ("Back to the chat" on the home page).
    const asked = new URLSearchParams(window.location.search).get("chat");
    if (asked && chats.some((c) => c.id === asked)) return asked;
    const saved = readCurrent();
    return saved && chats.some((c) => c.id === saved) ? saved : null;
  });
  const current = chats.find((c) => c.id === currentId) ?? draft;
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [brief, setBrief] = useState(loadBrief);
  const [personalizing, setPersonalizing] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [task, setTask] = useState<AssistantTask | null>(null);
  const [picking, setPicking] = useState(false);
  const [setup, setSetup] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  useTypewriterFont(prefs.theme === "typewriter");

  // A model downloaded earlier loads straight from the browser's copy.
  useEffect(() => {
    if (capability && choice.status === "downloaded") resume();
  }, [capability, choice.status, resume]);
  useEffect(() => writeCurrent(currentId), [currentId]);
  useEffect(() => {
    if (ready) setSetup(false);
  }, [ready]);

  // Save when nothing is being written, so a streaming answer doesn't write to storage on every word.
  const latest = useRef(chats);
  latest.current = chats;
  const settled = busy ? null : chats;
  useEffect(() => {
    if (settled) saveChats(latest.current);
  }, [settled]);

  /* ── Scrolling: follow new text only while you're at the bottom. ── */
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [away, setAway] = useState(false);
  const toBottom = useCallback(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    stick.current = true;
    setAway(false);
  }, []);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
    stick.current = near;
    setAway(!near);
  };
  useLayoutEffect(() => {
    if (stick.current) {
      const el = scroller.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [current.messages, failed]);
  useLayoutEffect(() => {
    toBottom();
  }, [currentId, toBottom]);

  const input = useRef<HTMLTextAreaElement>(null);
  // The box grows with what you type, up to a limit.
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text]);

  const fileInput = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const [files, setFiles] = useState<{ name: string; block: string }[]>([]);
  /** Reads a text file in the browser and adds it to the message being written. */
  const attach = async (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    if (file.size > ATTACH_FILE_MAX) {
      setNote(`${file.name} is too big to read here. Paste the part you need instead.`);
      return;
    }
    const raw = await file.text().catch(() => null);
    if (raw === null || /\u0000/.test(raw.slice(0, 2000))) {
      setNote(`${file.name} isn't a text file. Try a .txt, .md, .csv or code file.`);
      return;
    }
    const { block, cut } = attachmentBlock(file.name, raw);
    // One file at a time: the model's window is small.
    setFiles([{ name: file.name, block }]);
    setNote(cut ? `Added the start of ${file.name}. Small models can only read about ${(2400).toLocaleString()} characters at once.` : `Added ${file.name} to your message.`);
    input.current?.focus();
  };

  const update = (id: string, f: (c: Chat) => Chat) => setChats((list) => list.map((c) => (c.id === id ? f(c) : c)));

  const openChat = (id: string | null) => {
    setCurrentId(id);
    setTask(null);
    setPicking(false);
    setFailed(null);
    setSideOpen(false);
    if (!id) setDraftChat(newChat());
    if (ready) input.current?.focus();
  };

  // Shortcuts: Ctrl/⌘+Shift+O starts a chat, "/" jumps to the message box, Escape closes the chat list.
  const openRef = useRef(openChat);
  openRef.current = openChat;
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        openRef.current(null);
      } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        input.current?.focus();
      } else if (e.key === "Escape") setSideOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /** Ask `question` in `base`, after `history`, and write the answer into that chat as it arrives. */
  const run = async (base: Chat, history: Chat["messages"], question: string) => {
    setFailed(null);
    setPicking(false);
    stick.current = true;
    const now = Date.now();
    const asked = [...history, { role: "user" as const, content: question }];
    const chat: Chat = { ...base, messages: [...asked, { role: "assistant", content: "" }], updated: now, title: base.named || history.length ? base.title : titleFor(asked) };
    const id = chat.id;
    setChats((list) => [chat, ...list.filter((c) => c.id !== id)]);
    setCurrentId(id);
    const write = (content: string) => update(id, (c) => ({ ...c, messages: [...c.messages.slice(0, -1), { role: "assistant", content }] }));
    try {
      const result = await engine.generate(buildChatMessages(history, question, new Date(), { brief, task: chat.task ?? "" }), write, undefined, "chat");
      write(result.text || (result.stopped ? "Stopped." : ""));
    } catch (err) {
      // Dropping the empty answer keeps the question, so it can be asked again.
      update(id, (c) => ({ ...c, messages: c.messages.at(-1)?.role === "assistant" && !c.messages.at(-1)!.content ? c.messages.slice(0, -1) : c.messages }));
      setFailed(err instanceof Error && err.name === "CancelledError" ? "Stopped." : "The model couldn't answer that. Try again, or ask something shorter.");
    }
    input.current?.focus();
  };

  const send = (raw: string, fresh?: { system: string; label: string }) => {
    const typed = raw.trim();
    const question = fresh ? typed : [...files.map((f) => f.block), typed].filter(Boolean).join("\n\n");
    if (!question || busy || !ready) return;
    setText("");
    setNote(null);
    if (!fresh) setFiles([]);
    // A task starts its own chat, so earlier talk doesn't pull it off course.
    const base: Chat = fresh ? { ...newChat(), task: fresh.system, title: fresh.label, named: true } : current;
    void run(base, base.messages, question);
  };

  /** Ask the last question again, replacing its answer. */
  const retry = () => {
    const msgs = current.messages;
    const lastQ = msgs.map((m) => m.role).lastIndexOf("user");
    if (lastQ < 0 || busy || !ready) return;
    void run(current, msgs.slice(0, lastQ), msgs[lastQ].content);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(text);
    }
  };

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = q ? chats.filter((c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q))) : chats;
    const out = new Map<string, Chat[]>();
    for (const c of [...shown].sort(byPinThenDate)) {
      const g = c.pinned ? "Pinned" : groupOf(c.updated);
      out.set(g, [...(out.get(g) ?? []), c]);
    }
    return [...out];
  }, [chats, query]);

  const showSetup = !ready && (setup || current.messages.length === 0);
  const empty = current.messages.length === 0;
  const lastAnswer = current.messages.length - 1;
  const theme = THEMES.find((t) => t.id === prefs.theme)!;

  return (
    <>
      <header className="page-head as-head">
        <div>
          <h1 className="display-s">Private assistant</h1>
          <p className="body-l muted measure">
            An AI assistant that runs on your own device. After a one-time download it works with no internet, and what you type never leaves your browser.
          </p>
        </div>
        <p className={`as-net label-m ${off.online ? "online" : "offline"}`} role="status">
          <Icon name={off.online ? "wifi" : "wifi_off"} size={16} />
          {off.online ? "You're online" : "You're offline"}
        </p>
      </header>

      <div className={`as-app as-theme-${prefs.theme} ${sideOpen ? "side-open" : ""}`} data-answers={prefs.answers}>
        <aside className="as-side" aria-label="Chats">
          <button type="button" className="as-new state" onClick={() => openChat(null)} aria-keyshortcuts="Control+Shift+O Meta+Shift+O" title={`New chat (${NEW_CHAT_KEYS})`}>
            <Icon name="edit_square" size={20} />
            New chat
            <kbd className="as-kbd">{NEW_CHAT_KEYS}</kbd>
          </button>
          {chats.length > 0 && (
            <div className="as-search">
              <Icon name="search" size={18} />
              <label htmlFor="as-find" className="visually-hidden">
                Search your chats
              </label>
              <input id="as-find" type="search" placeholder="Search your chats" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          )}
          <nav className="as-list" aria-label="Your chats">
            {chats.length === 0 && <p className="body-s as-side-note">Your chats appear here. They're saved in this browser only.</p>}
            {query && groups.length === 0 && <p className="body-s as-side-note">No chat matches “{query}”.</p>}
            {groups.map(([label, list]) => (
              <section key={label} className="as-group">
                <h3 className="as-group-h">{label}</h3>
                {list.map((c) => (
                  <ChatItem
                    key={c.id}
                    chat={c}
                    current={c.id === currentId}
                    onOpen={() => openChat(c.id)}
                    onRename={(title) => update(c.id, (x) => ({ ...x, title, named: true }))}
                    onPin={() => update(c.id, (x) => ({ ...x, pinned: !x.pinned }))}
                    onDelete={() => {
                      setChats((l) => l.filter((x) => x.id !== c.id));
                      if (c.id === currentId) openChat(null);
                    }}
                  />
                ))}
              </section>
            ))}
          </nav>
          <div className="as-side-foot">
            {ready ? (
              <>
                <p className="as-model-chip body-s">
                  <Icon name="memory" size={18} />
                  <span>
                    <span className="label-l">{phase.model.name}</span>
                    <span className="muted"> {phase.device !== "wasm" ? "on your graphics chip" : "on your processor"}</span>
                  </span>
                </p>
                <button type="button" className="as-mini" disabled={busy} onClick={() => void engine.remove()} title="Removes the downloaded model so you can pick another">
                  <Icon name="swap_horiz" size={16} />
                  Change model
                </button>
              </>
            ) : (
              <button type="button" className="as-mini" onClick={() => (setSetup(true), setSideOpen(false))}>
                <Icon name="download" size={16} />
                Choose a model
              </button>
            )}
          </div>
        </aside>
        <button type="button" className="as-scrim" aria-label="Close the chat list" tabIndex={-1} onClick={() => setSideOpen(false)} />

        <section className="as-main" aria-label="Conversation">
          <div className="as-top">
            <button type="button" className="as-mini icon as-menu" aria-label="Show your chats" aria-expanded={sideOpen} onClick={() => setSideOpen((o) => !o)}>
              <Icon name="menu" size={20} />
            </button>
            <h2 className="as-title">{showSetup ? "Set up your assistant" : current.messages.length ? current.title : "New chat"}</h2>
            <div className="as-top-actions">
              {ready && (
                <button
                  type="button"
                  className="as-mini"
                  disabled={busy}
                  onClick={() => {
                    setTask(null);
                    setPicking(true);
                    toBottom();
                  }}
                >
                  <Icon name="task_alt" size={16} />
                  Tasks
                </button>
              )}
              {current.messages.length > 0 && !showSetup && (
                <button type="button" className="as-mini" disabled={busy} onClick={() => download(current)} title="Save this chat as a Markdown file">
                  <Icon name="download" size={16} />
                  Download
                </button>
              )}
              <button type="button" className="as-mini" onClick={() => setPersonalizing(true)} title={`Theme: ${theme.name}`}>
                <Icon name="palette" size={16} />
                Personalize
              </button>
            </div>
          </div>

          <div className="as-scroll" ref={scroller} onScroll={onScroll}>
            <div className="as-thread" role="log" aria-live="polite" aria-label="Messages">
              {showSetup ? (
                <div className="as-setup">
                  <ModelPicker engine={engine} />
                </div>
              ) : (
                <>
                  {!ready && current.messages.length > 0 && (
                    <p className="as-banner body-m">
                      <Icon name="info" size={20} />
                      <span>You can read this chat. To keep chatting, load a model.</span>
                      <button type="button" className="as-mini" onClick={() => setSetup(true)}>
                        Choose a model
                      </button>
                    </p>
                  )}
                  {(empty || picking) && !task && (
                    <div className="as-welcome">
                      {empty && (
                        <>
                          <p className="as-hello">
                            {greeting()}
                            {prefs.name ? `, ${prefs.name}` : ""}.
                          </p>
                          <p className="as-hello-sub">What can I help with?</p>
                        </>
                      )}
                      <p className="body-m muted">{picking && !empty ? "Start a task. It opens in a new chat." : "Pick a task, or ask anything below"}</p>
                      <ul className="as-tasks" aria-label="Everyday tasks">
                        {ASSISTANT_TASKS.map((t) => (
                          <li key={t.id}>
                            <button
                              type="button"
                              className="as-task-pick"
                              onClick={() => {
                                setTask(t);
                                setPicking(false);
                              }}
                            >
                              <Icon name={t.icon} size={22} />
                              <span className="title-s">{t.label}</span>
                              <span className="body-s muted">{t.blurb}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {task && (
                    <TaskForm
                      key={task.id}
                      task={task}
                      disabled={busy}
                      onCancel={() => setTask(null)}
                      onRun={(t) => {
                        const tk = task;
                        setTask(null);
                        send(t, { system: tk.system, label: tk.label });
                      }}
                    />
                  )}
                  {current.messages.map((m, i) => {
                    const streaming = busy && i === lastAnswer && m.role === "assistant" && current.id === currentId;
                    const hold = streaming && prefs.answers === "whole";
                    return m.role === "user" ? (
                      <div key={i} className="as-msg user">
                        <UserText text={m.content} />
                      </div>
                    ) : (
                      <div key={i} className="as-msg assistant">
                        <span className="as-avatar" aria-hidden="true">
                          <Icon name="auto_awesome" size={16} />
                        </span>
                        <div className="as-answer">
                          <div className={`as-text ${streaming && !hold ? "streaming" : ""}`} aria-busy={streaming}>
                            {!m.content || hold ? (
                              <p className="as-thinking">
                                <span className="as-dots" aria-hidden="true">
                                  <i />
                                  <i />
                                  <i />
                                </span>
                                {m.content ? `Writing… ${m.content.split(/\s+/).length} words so far` : "Thinking…"}
                              </p>
                            ) : (
                              <Markdown text={m.content} />
                            )}
                          </div>
                          {!streaming && m.content && (
                            <div className="as-msg-tools">
                              <button
                                type="button"
                                className="as-mini"
                                onClick={() => {
                                  void copy(m.content);
                                  setCopied(i);
                                  setTimeout(() => setCopied((c) => (c === i ? null : c)), 1600);
                                }}
                              >
                                <Icon name={copied === i ? "check" : "content_copy"} size={15} />
                                {copied === i ? "Copied" : "Copy"}
                              </button>
                              {i === lastAnswer && ready && (
                                <button type="button" className="as-mini" disabled={busy} onClick={retry}>
                                  <Icon name="refresh" size={15} />
                                  Try again
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {failed && (
                    <p className="body-m as-error" role="alert">
                      {failed}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          {away && !showSetup && (
            <button type="button" className="as-jump" onClick={toBottom}>
              <Icon name="arrow_downward" size={16} />
              Latest
            </button>
          )}

          {note && (
            <p className="as-note body-s" role="status">
              <Icon name="attach_file" size={16} />
              {note}
              <button type="button" className="as-mini icon" aria-label="Dismiss" onClick={() => setNote(null)}>
                <Icon name="close" size={14} />
              </button>
            </p>
          )}
          <form className="as-composer" onSubmit={onSubmit} hidden={!!task || showSetup}>
            <input ref={fileInput} type="file" accept={ATTACH_TYPES} hidden aria-label="Attach a text file" onChange={(e) => void attach(e.target.files?.[0])} />
            <button type="button" className="as-attach" aria-label="Attach a text file" title="Attach a text file: notes, an essay draft, a CSV or code" disabled={!ready || busy} onClick={() => fileInput.current?.click()}>
              <Icon name="attach_file" size={20} />
            </button>
            <label htmlFor="as-input" className="visually-hidden">
              Message the assistant
            </label>
            <div className="as-compose-body">
              {files.length > 0 && (
                <ul className="as-files" aria-label="Attached files">
                  {files.map((f) => (
                    <li key={f.name} className="as-file">
                      <Icon name="description" size={16} />
                      {f.name}
                      <button type="button" className="as-mini icon" aria-label={`Remove ${f.name}`} onClick={() => (setFiles([]), setNote(null))}>
                        <Icon name="close" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            <textarea
              id="as-input"
              ref={input}
              rows={1}
              value={text}
              disabled={!ready}
              placeholder={ready ? `Message the assistant${prefs.name ? `, ${prefs.name}` : ""}…` : "Load a model to chat"}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
            />
            </div>
            {busy ? (
              <button type="button" className="as-send stop" onClick={engine.stop}>
                <Icon name="stop" size={20} />
                Stop
              </button>
            ) : (
              <button type="submit" className="as-send" disabled={!ready || (!text.trim() && !files.length)}>
                <Icon name="arrow_upward" size={20} />
                Send
              </button>
            )}
          </form>
          <p className="as-foot body-s" hidden={showSetup}>
            Runs on your device. Small models can be wrong, so check anything important. It can't browse the web.
          </p>
        </section>
      </div>

      {personalizing && (
        <Personalize
          prefs={prefs}
          brief={brief}
          hasChats={chats.length > 0}
          onClose={() => setPersonalizing(false)}
          onClearAll={() => {
            setChats([]);
            openChat(null);
          }}
          onSave={(p, b) => {
            const next = { ...p, name: p.name.trim().slice(0, NAME_MAX) };
            savePrefs(next);
            setPrefs(next);
            saveBrief(b);
            setBrief(loadBrief());
            setPersonalizing(false);
          }}
        />
      )}
    </>
  );
}
