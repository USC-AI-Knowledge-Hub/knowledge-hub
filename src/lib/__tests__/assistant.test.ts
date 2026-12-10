import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_CHATS,
  MAX_SAVED_CHARS,
  MAX_SAVED_MESSAGES,
  MAX_TOTAL_CHARS,
  greeting,
  groupOf,
  loadChats,
  loadPrefs,
  newChat,
  pruneChats,
  saveChats,
  savePrefs,
  titleFor,
  trimSaved,
  type Chat,
  type Message,
} from "../assistant";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

const msg = (i: number, size = 10): Message => ({ role: i % 2 ? "assistant" : "user", content: `m${i} ${"x".repeat(size)}` });
const chat = (i: number, messages: Message[] = [msg(0), msg(1)]): Chat => ({ ...newChat(1000 + i), id: `c${i}`, title: `Chat ${i}`, messages });

describe("saved chats", () => {
  it("round-trips several chats, newest first, with a task's instruction", () => {
    const a = { ...chat(1), task: "Summarize." };
    const b = chat(2);
    saveChats([a, b]);
    expect(loadChats()).toEqual([b, a]);
  });

  it("doesn't keep an empty chat, and clears storage when none are left", () => {
    saveChats([chat(1, [])]);
    expect(store.size).toBe(0);
    saveChats([chat(1)]);
    saveChats([]);
    expect(store.size).toBe(0);
  });

  it("moves the older single conversation into a chat", () => {
    store.set("kh-assistant-chat", JSON.stringify([msg(0), msg(1)]));
    const chats = loadChats();
    expect(chats).toHaveLength(1);
    expect(chats[0].messages).toEqual([msg(0), msg(1)]);
    expect(chats[0].title).toBe(msg(0).content);
    expect(store.has("kh-assistant-chat")).toBe(false);
    expect(loadChats()).toHaveLength(1);
  });

  it("keeps only the recent messages of a chat, starting on a question", () => {
    const many = Array.from({ length: MAX_SAVED_MESSAGES + 5 }, (_, i) => msg(i));
    const kept = trimSaved(many);
    expect(kept.length).toBeLessThanOrEqual(MAX_SAVED_MESSAGES);
    expect(kept[0].role).toBe("user");
    expect(kept.at(-1)).toEqual(many.at(-1));
    const big = Array.from({ length: 20 }, (_, i) => msg(i, 20_000));
    expect(trimSaved(big).reduce((n, m) => n + m.content.length, 0)).toBeLessThanOrEqual(MAX_SAVED_CHARS);
  });

  it("keeps the number of chats and their total size bounded, dropping the oldest", () => {
    const many = Array.from({ length: MAX_CHATS + 5 }, (_, i) => chat(i));
    const kept = pruneChats(many);
    expect(kept).toHaveLength(MAX_CHATS);
    expect(kept[0].id).toBe(`c${MAX_CHATS + 4}`);
    const big = Array.from({ length: 30 }, (_, i) => chat(i, [msg(0, 50_000), msg(1, 50_000)]));
    const fit = pruneChats(big);
    expect(fit.reduce((n, c) => n + c.messages.reduce((s, m) => s + m.content.length, 0), 0)).toBeLessThanOrEqual(MAX_TOTAL_CHARS);
    expect(fit[0].id).toBe("c29");
  });

  it("survives corrupt or hand-edited storage", () => {
    store.set("kh-assistant-chats", "{not json");
    expect(loadChats()).toEqual([]);
    store.set(
      "kh-assistant-chats",
      JSON.stringify([
        null,
        { id: "bad id!", messages: [msg(0)] },
        { id: "ok", title: "", updated: 5, messages: [{ role: "user", content: "hi" }, { role: "system", content: "no" }, { role: "assistant" }] },
      ]),
    );
    expect(loadChats()).toEqual([{ id: "ok", title: "hi", created: 5, updated: 5, messages: [{ role: "user", content: "hi" }] }]);
  });

  it("still works when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(loadChats()).toEqual([]);
    expect(() => saveChats([chat(1)])).not.toThrow();
    expect(loadPrefs().theme).toBe("doheny");
    expect(() => savePrefs(loadPrefs())).not.toThrow();
  });
});

describe("chat titles and groups", () => {
  it("titles a chat by its first question, on one line, cut at a word", () => {
    expect(titleFor([])).toBe("New chat");
    expect(titleFor([{ role: "user", content: "  What is\nphotosynthesis? " }])).toBe("What is photosynthesis?");
    const long = titleFor([{ role: "user", content: "Help me plan a study schedule for organic chemistry and statistics finals next week" }]);
    expect(long.length).toBeLessThanOrEqual(61);
    expect(long.endsWith("…")).toBe(true);
    expect(long).not.toMatch(/ …$/);
  });

  it("groups chats by when they were last used", () => {
    const now = new Date(2026, 11, 10, 15).getTime();
    expect(groupOf(new Date(2026, 11, 10, 9).getTime(), now)).toBe("Today");
    expect(groupOf(new Date(2026, 11, 9, 23).getTime(), now)).toBe("Yesterday");
    expect(groupOf(new Date(2026, 11, 5).getTime(), now)).toBe("Previous 7 days");
    expect(groupOf(new Date(2026, 10, 1).getTime(), now)).toBe("Older");
  });

  it("greets by the time of day", () => {
    expect(greeting(new Date(2026, 0, 1, 2))).toBe("Burning the midnight oil");
    expect(greeting(new Date(2026, 0, 1, 9))).toBe("Good morning");
    expect(greeting(new Date(2026, 0, 1, 14))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 20))).toBe("Good evening");
  });
});

describe("preferences", () => {
  it("round-trips, and falls back for unknown values", () => {
    savePrefs({ theme: "typewriter", answers: "whole", name: "  Tommy  " });
    expect(loadPrefs()).toEqual({ theme: "typewriter", answers: "whole", name: "Tommy" });
    store.set("kh-assistant-prefs", JSON.stringify({ theme: "neon", answers: "x", name: 4 }));
    expect(loadPrefs()).toEqual({ theme: "doheny", answers: "live", name: "" });
  });
});
