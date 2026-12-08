/**
 * The tutor's model engine, as seen from the page. The real engine drives a
 * module Web Worker running Transformers.js. The mock engine (for offline
 * development and tests: `?tutor=mock` or localStorage["kh-tutor-mock"]="1")
 * fakes the download and streams answers built from the notes it was given.
 */
import { CHAT_GENERATION, GENERATION, stripFiller, stripThink, trimRepetition, type ChatMessage, type Profile } from "./prompt";
import type { FromWorker, ToWorker } from "./protocol";
import { ALL_MODELS, onnxFile, type Device, type TutorModel } from "./registry";

export interface LoadProgress {
  loaded: number;
  total: number;
  file: string;
}

export interface LoadCallbacks {
  onProgress(p: LoadProgress): void;
  onCompiling(): void;
}

export interface GenerateResult {
  text: string;
  tokens: number;
  ms: number;
  stopped: boolean;
}

export interface Engine {
  readonly kind: "real" | "mock";
  load(model: TutorModel, device: Device, cb: LoadCallbacks): Promise<void>;
  /** `profile` "chat" is the offline assistant: its own sampling, and the answer isn't tidied up. */
  generate(messages: ChatMessage[], onText: (text: string) => void, maxNewTokens?: number, profile?: Profile): Promise<GenerateResult>;
  stop(): void;
  /** Cancels a download or load and frees the model. */
  dispose(): void;
}

/**
 * Tests only: localStorage["kh-tutor-short-prompt"]="1" trims every message to a few
 * sentences. Reading a full prompt takes CI's software GPU 11–25 minutes; a short one shows
 * the runtime loads and streams without that wait.
 */
const shortPrompt = () => {
  try {
    return localStorage.getItem("kh-tutor-short-prompt") === "1";
  } catch {
    return false;
  }
};

/** localStorage["kh-tutor-debug"]="1" logs every step of loading and generating to the console. */
const debug = () => {
  try {
    return localStorage.getItem("kh-tutor-debug") === "1";
  } catch {
    return false;
  }
};

export class CancelledError extends Error {
  constructor() {
    super("Cancelled");
    this.name = "CancelledError";
  }
}

/** Transformers.js keeps downloaded files in this Cache Storage cache. */
export const CACHE_NAME = "transformers-cache";

export function fileUrl(model: TutorModel, device: Device): string | null {
  const v = model.variants[device];
  return v?.runtime === "transformers" && v.dtype ? `https://huggingface.co/${v.repo}/resolve/main/onnx/${onnxFile(v.dtype)}` : null;
}

/** Whether the model's weights are already in this browser's cache (no network). */
export async function isCached(model: TutorModel, device: Device): Promise<boolean> {
  try {
    const v = model.variants[device];
    if (!v || typeof caches === "undefined") return false;
    if (v.runtime === "webllm") return await askWorker({ type: "has-cached", mlcId: v.mlcId! });
    const url = fileUrl(model, device);
    if (!url) return false;
    const cache = await caches.open(CACHE_NAME);
    return !!(await cache.match(url));
  } catch {
    return false;
  }
}

/** Runs one cache request in a short-lived model worker and returns its answer. */
function askWorker(msg: Extract<ToWorker, { type: "has-cached" | "remove-cached" }>): Promise<boolean> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "tutor-cache" });
    const done = (cached: boolean) => {
      worker.terminate();
      resolve(cached);
    };
    worker.onmessage = (e: MessageEvent<FromWorker>) => e.data.type === "cache-result" && done(e.data.cached);
    worker.onerror = () => done(false);
    worker.postMessage(msg);
  });
}

/** WebLLM models this browser may have downloaded. */
const webllmIds = () => ALL_MODELS.flatMap((m) => Object.values(m.variants)).flatMap((v) => (v?.runtime === "webllm" && v.mlcId ? [v.mlcId] : []));

/** Deletes every downloaded model, from both runtimes. */
export async function removeDownloadedModels(): Promise<boolean> {
  try {
    if (typeof caches === "undefined") return false;
    const removed = await caches.delete(CACHE_NAME);
    if (await caches.has("webllm/model")) await askWorker({ type: "remove-cached", mlcIds: webllmIds() });
    return removed;
  } catch {
    return false;
  }
}

/**
 * After a WebLLM model loads on WebGPU, the ONNX files an earlier Transformers.js model left
 * behind (up to ~580 MB) are dead weight: the CPU fallback is only used without WebGPU.
 */
export async function removeUnusedOnnxFiles(): Promise<void> {
  try {
    if (typeof caches !== "undefined") await caches.delete(CACHE_NAME);
  } catch {
    /* nothing to clean */
  }
}

export function isMockMode(): boolean {
  try {
    const q = new URLSearchParams(location.search).get("tutor");
    if (q === "mock") sessionStorage.setItem("kh-tutor-mock", "1");
    if (q === "real") sessionStorage.removeItem("kh-tutor-mock");
    return q === "mock" || localStorage.getItem("kh-tutor-mock") === "1" || sessionStorage.getItem("kh-tutor-mock") === "1";
  } catch {
    return false;
  }
}

class WorkerEngine implements Engine {
  readonly kind = "real" as const;
  private worker: Worker | null = null;
  private nextId = 1;
  private pendingLoad: { resolve(): void; reject(e: Error): void; cb: LoadCallbacks } | null = null;
  private pendingGen: { id: number; resolve(r: GenerateResult): void; reject(e: Error): void; onText(t: string): void; stopped: boolean; profile: Profile } | null =
    null;

  private send(m: ToWorker) {
    this.worker?.postMessage(m);
  }

  private onMessage = (e: MessageEvent<FromWorker>) => {
    const m = e.data;
    if (m.type === "error") console.error("[tutor] model error:", m.message);
    else if (debug() && m.type !== "text") console.info("[tutor]", m.type === "progress" ? `progress ${m.file} ${Math.round(m.loaded / 1e6)}/${Math.round(m.total / 1e6)} MB` : m.type);
    switch (m.type) {
      case "progress":
        this.pendingLoad?.cb.onProgress(m);
        break;
      case "compiling":
        this.pendingLoad?.cb.onCompiling();
        break;
      case "ready":
        this.pendingLoad?.resolve();
        this.pendingLoad = null;
        break;
      case "text":
        if (this.pendingGen?.id === m.id) {
          // The assistant's text is shown as written: repeated lines are normal in code and lists.
          if (this.pendingGen.profile === "chat") this.pendingGen.onText(stripThink(m.text));
          else {
            const { text, looping } = trimRepetition(stripThink(m.text));
            this.pendingGen.onText(text);
            // A repeated sentence means the model is looping: stop it rather than show the loop.
            if (looping && !this.pendingGen.stopped) this.send({ type: "stop" });
          }
        }
        break;
      case "done":
        if (this.pendingGen?.id === m.id) {
          const g = this.pendingGen;
          this.pendingGen = null;
          const text = g.profile === "chat" ? stripThink(m.text).trim() : stripFiller(trimRepetition(stripThink(m.text)).text.trim());
          g.resolve({ text, tokens: m.tokens, ms: m.ms, stopped: g.stopped });
        }
        break;
      case "error": {
        const err = new Error(m.message);
        if (m.id !== undefined && this.pendingGen?.id === m.id) {
          this.pendingGen.reject(err);
          this.pendingGen = null;
        } else if (this.pendingLoad) {
          this.pendingLoad.reject(err);
          this.pendingLoad = null;
        }
        break;
      }
    }
  };

  load(model: TutorModel, device: Device, cb: LoadCallbacks): Promise<void> {
    const v = model.variants[device];
    if (!v) return Promise.reject(new Error(`${model.name} isn't available on ${device}.`));
    this.dispose();
    this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "tutor-model" });
    this.worker.onmessage = this.onMessage;
    this.worker.onerror = (e) => {
      console.error("[tutor] worker error:", e.message);
      this.pendingLoad?.reject(new Error(e.message || "The model worker stopped."));
      this.pendingLoad = null;
    };
    return new Promise((resolve, reject) => {
      this.pendingLoad = { resolve, reject, cb };
      this.send({ type: "load", variant: v, device, thinking: !!model.thinking });
    });
  }

  generate(messages: ChatMessage[], onText: (text: string) => void, maxNewTokens?: number, profile: Profile = "tutor"): Promise<GenerateResult> {
    if (!this.worker) return Promise.reject(new Error("The model isn't loaded."));
    if (this.pendingGen) return Promise.reject(new Error("The tutor is still answering."));
    const id = this.nextId++;
    const sampling = profile === "chat" ? CHAT_GENERATION : GENERATION;
    return new Promise((resolve, reject) => {
      this.pendingGen = { id, resolve, reject, onText, stopped: false, profile };
      this.send({
        type: "generate",
        id,
        messages: shortPrompt() ? [...new Set([messages[0], messages[messages.length - 1]])].map((m) => ({ ...m, content: m.content.slice(0, 240) })) : messages,
        maxNewTokens: maxNewTokens ?? sampling.maxNewTokens,
        temperature: sampling.temperature,
        topP: sampling.topP,
        repetitionPenalty: sampling.repetitionPenalty,
      });
    });
  }

  stop() {
    if (this.pendingGen) this.pendingGen.stopped = true;
    this.send({ type: "stop" });
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.pendingLoad?.reject(new CancelledError());
    this.pendingLoad = null;
    this.pendingGen?.reject(new CancelledError());
    this.pendingGen = null;
  }
}

/** Pulls the notes out of a system prompt, for the mock's canned answers. */
function notesOf(messages: ChatMessage[]): string {
  const sys = messages.find((m) => m.role === "system")?.content ?? "";
  const i = sys.indexOf("Notes:\n");
  return i < 0 ? "" : sys.slice(i + 7).replace(/^Lesson “[^”]+”:\s*/m, "").replace(/\n- /g, " ").replace(/Key ideas:/g, "");
}

class MockEngine implements Engine {
  readonly kind = "mock" as const;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private cancel: (() => void) | null = null;
  private current: { stopped: boolean } | null = null;

  load(model: TutorModel, device: Device, cb: LoadCallbacks): Promise<void> {
    this.dispose();
    const total = (model.variants[device]?.mb ?? 300) * 1e6;
    const v = model.variants[device];
    const files = v?.runtime === "webllm" ? ["mlc-chat-config.json", "tokenizer.json", "params_shard_0.bin"] : ["config.json", "tokenizer.json", `onnx/${onnxFile(v?.dtype ?? "q4f16")}`];
    const steps = 30;
    return new Promise((resolve, reject) => {
      let i = 0;
      this.cancel = () => reject(new CancelledError());
      const tick = () => {
        i++;
        // Uneven chunks, like a real download.
        const f = Math.min(1, (i / steps) ** 1.15);
        cb.onProgress({ loaded: Math.round(total * f), total, file: files[Math.min(files.length - 1, Math.floor((i / steps) * files.length))] });
        if (i < steps) this.timer = setTimeout(tick, 60 + ((i * 37) % 70));
        else {
          cb.onCompiling();
          this.timer = setTimeout(() => {
            this.cancel = null;
            resolve();
          }, 400);
        }
      };
      this.timer = setTimeout(tick, 150);
    });
  }

  generate(messages: ChatMessage[], onText: (text: string) => void, _maxNewTokens?: number, profile: Profile = "tutor"): Promise<GenerateResult> {
    const notes = notesOf(messages).replace(/\s+/g, " ").trim();
    const sentences = notes.split(/(?<=[.!?])\s+(?=[A-Z“"])/).filter(Boolean);
    const body = sentences.slice(0, 3).join(" ").trim();
    // The assistant has no notes: the mock answers with a fixed shape that includes the question and how much it remembers.
    const asked = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const remembered = messages.filter((m) => m.role === "user").length - 1;
    // Which extra context reached the system prompt (the assistant's standing brief, a task), so tests can see it.
    const system = messages.find((m) => m.role === "system")?.content ?? "";
    const context = [system.includes("About the user") && "standing brief", /\n\nTask: /.test(system) && "task"].filter(Boolean).join(", ") || "none";
    const answer = profile === "chat"
      ? `Mock reply to: ${asked}\n\n- **Remembered earlier questions:** ${remembered}\n- **Context:** ${context}\n- This is a stand-in for the on-device model.`
      : body
      ? `Here's the short version. ${body}\n\n- **In one line:** ${(sentences[0] ?? "").trim()}\n- Ask a follow-up if any part is unclear.`
      : "My notes don't cover that. Try the **Learn** page, or ask me about tokens, attention or how to prompt well.";
    const words = answer.split(/(?<=\s)/);
    // Same contract as the worker: one answer at a time.
    if (this.current) return Promise.reject(new Error("The tutor is still answering."));
    const run = (this.current = { stopped: false });
    const started = performance.now();
    return new Promise((resolve, reject) => {
      let i = 0;
      let text = "";
      const finish = (stopped: boolean) => {
        this.cancel = null;
        this.current = null;
        resolve({ text: text.trim(), tokens: i, ms: performance.now() - started, stopped });
      };
      this.cancel = () => {
        this.current = null;
        reject(new CancelledError());
      };
      const tick = () => {
        if (run.stopped) return finish(true);
        text += words[i++];
        onText(text);
        if (i < words.length) this.timer = setTimeout(tick, 18 + ((i * 13) % 30));
        else finish(false);
      };
      // Time to first token.
      this.timer = setTimeout(tick, 350);
    });
  }

  stop() {
    if (this.current) this.current.stopped = true;
  }

  dispose() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.cancel?.();
    this.cancel = null;
  }
}

export function createEngine(): Engine {
  return isMockMode() ? new MockEngine() : new WorkerEngine();
}
