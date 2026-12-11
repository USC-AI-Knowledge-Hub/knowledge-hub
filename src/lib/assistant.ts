import type { ChatMessage } from "./tutor/prompt";

/**
 * The private assistant's chats and preferences, kept in this browser only so they're still there when
 * someone comes back offline. They stay on the device like everything else the assistant does.
 */
const KEY = "kh-assistant-chats";
/** The single conversation saved before there were several chats; read once and moved into a chat. */
const OLD_KEY = "kh-assistant-chat";
const PREFS_KEY = "kh-assistant-prefs";

/** Enough for a long session; the model only ever sees the recent part (CHAT_LIMITS in prompt.ts). */
export const MAX_SAVED_MESSAGES = 60;
export const MAX_SAVED_CHARS = 120_000;
/** How many chats are kept, and their combined size, so the browser's storage never fills up. */
export const MAX_CHATS = 40;
export const MAX_TOTAL_CHARS = 1_000_000;
const TITLE_MAX = 60;

export type Message = Exclude<ChatMessage, { role: "system" }> & { role: "user" | "assistant" };

export interface Chat {
  id: string;
  title: string;
  /** Milliseconds since 1970, for sorting and the "Today" / "Earlier" groups. */
  created: number;
  updated: number;
  messages: Message[];
  /** The instruction of the task the chat started from, kept so follow-ups stay on it. */
  task?: string;
  /** Set when someone renamed the chat, so a new first question doesn't replace their title. */
  named?: boolean;
  /** Pinned chats stay at the top of the list and are never dropped to save space. */
  pinned?: boolean;
}

export function trimSaved(messages: Message[]): Message[] {
  let out = messages.slice(-MAX_SAVED_MESSAGES);
  const size = () => out.reduce((n, m) => n + m.content.length, 0);
  while (out.length > 1 && size() > MAX_SAVED_CHARS) out = out.slice(1);
  // Start on a question, so the saved chat reads from the top.
  while (out.length && out[0].role !== "user") out = out.slice(1);
  return out;
}

const isMessage = (m: unknown): m is Message =>
  !!m &&
  typeof m === "object" &&
  ((m as Message).role === "user" || (m as Message).role === "assistant") &&
  typeof (m as Message).content === "string" &&
  (m as Message).content.trim() !== "";

const cleanMessages = (raw: unknown): Message[] => (Array.isArray(raw) ? trimSaved(raw.filter(isMessage).map(({ role, content }) => ({ role, content }))) : []);

/** A chat's title: its first question, on one line and cut at a word. */
export function titleFor(messages: Message[], fallback = "New chat"): string {
  const raw = messages.find((m) => m.role === "user")?.content ?? "";
  // An attached file isn't the question: title by what was typed, or by the file's name.
  const files = [...raw.matchAll(/From the file (.+?):\n"""[\s\S]*?"""/g)].map((m) => m[1]);
  const first = raw.replace(/From the file .+?:\n"""[\s\S]*?"""/g, " ").replace(/\s+/g, " ").trim() || (files.length ? `About ${files[0]}` : "");
  if (!first) return fallback;
  if (first.length <= TITLE_MAX) return first;
  const cut = first.slice(0, TITLE_MAX);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 20 ? cut.lastIndexOf(" ") : TITLE_MAX).trim()}…`;
}

let counter = 0;
export const newId = () => `c${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function newChat(now = Date.now()): Chat {
  return { id: newId(), title: "New chat", created: now, updated: now, messages: [] };
}

function cleanChat(raw: unknown): Chat | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Partial<Chat>;
  const messages = cleanMessages(c.messages);
  if (typeof c.id !== "string" || !/^[\w-]{1,40}$/.test(c.id) || !messages.length) return null;
  const updated = Number.isFinite(c.updated) ? Number(c.updated) : 0;
  return {
    id: c.id,
    title: typeof c.title === "string" && c.title.trim() ? c.title.trim().slice(0, 120) : titleFor(messages),
    created: Number.isFinite(c.created) ? Number(c.created) : updated,
    updated,
    messages,
    ...(typeof c.task === "string" && c.task ? { task: c.task.slice(0, 4000) } : {}),
    ...(c.named ? { named: true } : {}),
    ...(c.pinned ? { pinned: true } : {}),
  };
}

/** Pinned first, then newest first. */
export const byPinThenDate = (a: Chat, b: Chat) => Number(!!b.pinned) - Number(!!a.pinned) || b.updated - a.updated;

/** At most MAX_CHATS within MAX_TOTAL_CHARS, dropping the oldest unpinned chats first. */
export function pruneChats(chats: Chat[]): Chat[] {
  const size = (c: Chat) => c.messages.reduce((n, m) => n + m.content.length, 0);
  const byAge = [...chats].sort((a, b) => b.updated - a.updated);
  const keep = new Set(byAge);
  let total = byAge.reduce((n, c) => n + size(c), 0);
  // Drop the oldest unpinned chats first; pinned ones only if they alone are too many or too big.
  const dropOrder = [...byAge.filter((c) => !c.pinned).reverse(), ...byAge.filter((c) => c.pinned).reverse()];
  for (const c of dropOrder) {
    if (keep.size <= 1 || (keep.size <= MAX_CHATS && total <= MAX_TOTAL_CHARS)) break;
    keep.delete(c);
    total -= size(c);
  }
  return byAge.filter((c) => keep.has(c)).sort(byPinThenDate);
}

/** The saved chats, newest first. A conversation saved by the older one-chat assistant becomes the first chat. */
export function loadChats(): Chat[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    const chats = (Array.isArray(raw) ? raw : []).map(cleanChat).filter((c): c is Chat => !!c);
    const old = cleanMessages(JSON.parse(localStorage.getItem(OLD_KEY) ?? "[]"));
    if (old.length) {
      const now = Date.now();
      chats.push({ ...newChat(now), title: titleFor(old), messages: old });
      localStorage.removeItem(OLD_KEY);
      saveChats(chats);
    }
    return pruneChats(chats);
  } catch {
    return [];
  }
}

/** Saves the chats that have messages. An empty chat is a draft and isn't kept. */
export function saveChats(chats: Chat[]) {
  try {
    const kept = pruneChats(chats.filter((c) => c.messages.length).map((c) => ({ ...c, messages: trimSaved(c.messages) })));
    if (kept.length) localStorage.setItem(KEY, JSON.stringify(kept));
    else localStorage.removeItem(KEY);
  } catch {
    /* Private mode or full storage: the chats last for this visit only. */
  }
}

/** Groups for the chat list, by when a chat was last used. */
export function groupOf(updated: number, now = Date.now()): "Today" | "Yesterday" | "Previous 7 days" | "Older" {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  const start = day.getTime();
  if (updated >= start) return "Today";
  if (updated >= start - 86_400_000) return "Yesterday";
  if (updated >= start - 7 * 86_400_000) return "Previous 7 days";
  return "Older";
}

/** A chat as a Markdown file, for keeping or sharing outside the browser. */
export function chatToMarkdown(chat: Chat, now = new Date()): string {
  const date = now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const turns = chat.messages.map((m) => `**${m.role === "user" ? "You" : "Assistant"}:**\n\n${m.content.trim()}`);
  return `# ${chat.title}\n\n_Saved ${date} from the USC AI Knowledge Hub private assistant. It ran on your device; small models can be wrong, so check anything important._\n\n${turns.join("\n\n---\n\n")}\n`;
}

/** A safe file name for a chat: "study-plan-for-midterms.md". */
export function fileNameFor(chat: Chat): string {
  const slug = chat.title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "chat"}.md`;
}

/** Text files someone can attach to a message, read in the browser and never uploaded. */
export const ATTACH_TYPES = ".txt,.md,.markdown,.csv,.tsv,.json,.html,.xml,.yaml,.yml,.py,.js,.ts,.java,.c,.cpp,.r,.sql,.tex";
/** The most of a file added to a message: the model's window is small (see MATERIAL_MAX in assistantTasks.ts). */
export const ATTACH_MAX = 2400;
/** Files bigger than this aren't read at all. */
export const ATTACH_FILE_MAX = 2_000_000;

/** A file's text as a block to add to a message, cut to ATTACH_MAX characters. */
export function attachmentBlock(name: string, text: string): { block: string; cut: boolean } {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
  const cut = clean.length > ATTACH_MAX;
  const body = cut ? `${clean.slice(0, ATTACH_MAX).replace(/\s+\S*$/, "")}\n[…cut to fit]` : clean;
  return { block: `From the file ${name}:\n"""\n${body}\n"""`, cut };
}

/* ── Preferences ────────────────────────────────────────────────────────── */

export const THEMES = [
  { id: "doheny", name: "Doheny", blurb: "Quiet paper and serif type, like the reading room." },
  { id: "cardinal", name: "Cardinal and gold", blurb: "School colors, for game-day energy." },
  { id: "typewriter", name: "Typewriter", blurb: "Monospace ink on paper, typed out key by key." },
  { id: "leavey", name: "Leavey late night", blurb: "A dark, warm theme for the 2 a.m. study session." },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export interface Prefs {
  theme: ThemeId;
  /** "live" shows an answer as it's written; "whole" waits and shows it when it's done. */
  answers: "live" | "whole";
  /** What the assistant greets you as. Optional. */
  name: string;
}

export const DEFAULT_PREFS: Prefs = { theme: "doheny", answers: "live", name: "" };
export const NAME_MAX = 40;

export function loadPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<Prefs>;
    return {
      theme: THEMES.some((t) => t.id === raw.theme) ? (raw.theme as ThemeId) : DEFAULT_PREFS.theme,
      answers: raw.answers === "whole" ? "whole" : "live",
      name: typeof raw.name === "string" ? raw.name.trim().slice(0, NAME_MAX) : "",
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* The choice lasts for this visit only. */
  }
}

/** "Good morning", "Good afternoon" or "Good evening", by the visitor's clock. */
export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
