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
  const first = messages.find((m) => m.role === "user")?.content.replace(/\s+/g, " ").trim();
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
  };
}

/** Newest first, at most MAX_CHATS, and dropping the oldest until they fit MAX_TOTAL_CHARS. */
export function pruneChats(chats: Chat[]): Chat[] {
  const out = [...chats].sort((a, b) => b.updated - a.updated).slice(0, MAX_CHATS);
  const size = (c: Chat) => c.messages.reduce((n, m) => n + m.content.length, 0);
  let total = out.reduce((n, c) => n + size(c), 0);
  while (out.length > 1 && total > MAX_TOTAL_CHARS) total -= size(out.pop()!);
  return out;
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
