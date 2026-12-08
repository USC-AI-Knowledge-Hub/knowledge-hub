import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "../components/Icon";
import { Markdown } from "../components/tutor/Markdown";
import { WavyProgress } from "../components/WavyProgress";
import { loadChat, saveChat, type Message } from "../lib/assistant";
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
      <p className="body-s muted">It starts a new chat for this task. Follow up in the box below, for example “make it shorter”.</p>
    </form>
  );
}

/** The standing brief: a few lines about you, added to every chat, so answers fit your work. */
function Brief({ brief, onSave }: { brief: string; onSave: (t: string) => void }) {
  const [draft, setDraft] = useState(brief);
  const [open, setOpen] = useState(false);
  return (
    <details className="as-brief" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="btn text sm state">
        <Icon name="badge" />
        Your standing brief{brief ? " (on)" : ""}
      </summary>
      <div className="as-brief-body">
        <label htmlFor="as-brief" className="body-m">
          A few lines about you that every chat starts from: your role, who you write for, and how you like answers. It stays in this browser.
        </label>
        <textarea
          id="as-brief"
          rows={3}
          maxLength={BRIEF_MAX}
          value={draft}
          placeholder="I'm a second-year public health student and part-time clinic receptionist. Keep answers short and plain, and ask before assuming."
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="as-actions">
          <button
            type="button"
            className="btn tonal sm state"
            onClick={() => {
              onSave(draft);
              setOpen(false);
            }}
          >
            Save brief
          </button>
          <span className="body-s muted">
            {draft.length} / {BRIEF_MAX}
          </span>
        </div>
      </div>
    </details>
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

/** The conversation. */
function Chat({ engine }: { engine: TutorEngine }) {
  const { phase } = engine;
  const [messages, setMessages] = useState<Message[]>(() => loadChat());
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [task, setTask] = useState<AssistantTask | null>(null);
  const [picking, setPicking] = useState(false);
  // The running task's instruction, kept for follow-ups in the same chat.
  const [taskSystem, setTaskSystem] = useState("");
  const [brief, setBrief] = useState(loadBrief);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const { busy } = engine;

  // Save when a question is asked (without the answer still being written) and again when it's done.
  // While an answer streams, `settled` stays null so this doesn't write on every word.
  const latest = useRef(messages);
  latest.current = messages;
  const settled = busy ? null : messages;
  useEffect(() => {
    const m = latest.current;
    saveChat(busy && m.at(-1)?.role === "assistant" ? m.slice(0, -1) : m);
  }, [busy, settled]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  if (phase.name !== "ready") return null;

  const send = async (text: string, fresh?: { system: string }) => {
    const question = text.trim();
    if (!question || busy) return;
    setFailed(null);
    setDraft("");
    // A task starts its own chat, so earlier talk doesn't pull it off course.
    const history = fresh ? [] : messages;
    const system = fresh ? fresh.system : taskSystem;
    if (fresh) setTaskSystem(fresh.system);
    setMessages([...history, { role: "user", content: question }, { role: "assistant", content: "" }]);
    try {
      const result = await engine.generate(
        buildChatMessages(history, question, new Date(), { brief, task: system }),
        (t) => setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: t }]),
        undefined,
        "chat",
      );
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: result.text || (result.stopped ? "Stopped." : "") }]);
    } catch (err) {
      // Dropping the empty answer keeps the question, so it can be asked again.
      setMessages((m) => (m.at(-1)?.role === "assistant" && !m.at(-1)!.content ? m.slice(0, -1) : m));
      setFailed(err instanceof Error && err.name === "CancelledError" ? "Stopped." : "The model couldn't answer that. Try again, or ask something shorter.");
    }
    input.current?.focus();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(draft);
    }
  };

  return (
    <section className="as-chat" aria-label="Conversation">
      <div className="as-bar">
        <p className="label-l as-model-chip">
          <Icon name="psychology" size={20} />
          {phase.model.name}
          <span className="muted"> · {phase.device !== "wasm" ? "on your graphics chip" : "on your processor"}</span>
        </p>
        <div className="as-bar-actions">
          <button
            type="button"
            className="btn text sm state"
            disabled={busy || messages.length === 0}
            onClick={() => {
              setMessages([]);
              setFailed(null);
              setTaskSystem("");
              setTask(null);
              input.current?.focus();
            }}
          >
            <Icon name="add_comment" />
            New chat
          </button>
          <button
            type="button"
            className="btn text sm state"
            disabled={busy}
            onClick={() => {
              setTask(null);
              setPicking(true);
            }}
          >
            <Icon name="task_alt" />
            Tasks
          </button>
          <button type="button" className="btn text sm state" disabled={busy} onClick={() => void engine.remove()} title="Removes the downloaded model so you can pick another">
            <Icon name="swap_horiz" />
            Change model
          </button>
        </div>
      </div>

      <Brief
        brief={brief}
        onSave={(t) => {
          saveBrief(t);
          setBrief(loadBrief());
        }}
      />

      <div className="as-thread" role="log" aria-live="polite" aria-label="Messages">
        {(messages.length === 0 || picking) && !task && (
          <div className="as-empty">
            <p className="title-m">{picking && messages.length ? "Start a task" : "Pick a task, or ask anything below"}</p>
            <p className="body-m muted measure">It runs on your device, so it works offline and nothing you type is sent anywhere.</p>
            <ul className="as-tasks" aria-label="Everyday tasks">
              {ASSISTANT_TASKS.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className="as-task-pick state"
                    onClick={() => {
                      setTask(t);
                      setPicking(false);
                    }}
                  >
                    <Icon name={t.icon} size={24} />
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
            onRun={(text) => {
              const t = task;
              setTask(null);
              void send(text, { system: t.system });
            }}
          />
        )}
        {messages.map((m, i) => {
          const streaming = busy && i === messages.length - 1 && m.role === "assistant";
          return (
            <div key={i} className={`as-msg ${m.role}`}>
              {m.role === "user" ? (
                <p className="body-l as-bubble">{m.content}</p>
              ) : (
                <div className={`as-bubble ${streaming ? "t-streaming" : ""}`} aria-busy={streaming}>
                  {m.content ? <Markdown text={m.content} /> : <p className="body-m muted">Thinking…</p>}
                </div>
              )}
            </div>
          );
        })}
        {failed && (
          <p className="body-m as-error" role="alert">
            {failed}
          </p>
        )}
        <div ref={end} />
      </div>

      <form className="as-composer" onSubmit={onSubmit} hidden={!!task}>
        <label htmlFor="as-input" className="visually-hidden">
          Message the assistant
        </label>
        <textarea
          id="as-input"
          ref={input}
          rows={2}
          value={draft}
          placeholder="Message the assistant"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
        />
        {busy ? (
          <button type="button" className="btn tonal state" onClick={engine.stop}>
            <Icon name="stop_circle" />
            Stop
          </button>
        ) : (
          <button type="submit" className="btn filled state" disabled={!draft.trim()}>
            <Icon name="send" />
            Send
          </button>
        )}
      </form>
      <p className="body-s muted as-foot">Small models can be wrong, so check anything important. It can't look things up or browse.</p>
    </section>
  );
}

/** A general-purpose assistant that runs on the device and works offline. Not tied to the lessons. */
export function Assistant() {
  const engine = useTutorEngine();
  const off = useOffline();
  const choice = useModelChoice();
  const { capability, resume, phase } = engine;

  // A model downloaded earlier loads straight from the browser's copy.
  useEffect(() => {
    if (capability && choice.status === "downloaded") resume();
  }, [capability, choice.status, resume]);

  return (
    <>
      <header className="page-head">
        <h1 className="display-s">Private assistant</h1>
        <p className="body-l muted measure">
          An AI assistant for everyday work that runs on your own device. After a one-time download it works with no internet, and what you type never leaves
          your browser. Pick a task, like drafting an email or turning notes into actions, or ask anything. Save a standing brief so every answer fits your work.
        </p>
        <p className={`as-net label-l ${off.online ? "online" : "offline"}`} role="status">
          <Icon name={off.online ? "wifi" : "wifi_off"} size={20} />
          {off.online ? "You're online" : "You're offline"}
        </p>
      </header>
      {phase.name === "ready" ? <Chat engine={engine} /> : <ModelPicker engine={engine} />}
    </>
  );
}
