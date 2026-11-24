"use client";

import { useSyncExternalStore } from "react";
import { CHAT_LIMITS, type ChatAction, type ChatEvent, type ChatSource } from "@/lib/assistant/types";

/**
 * Conversación del asistente, fuera de los componentes: sobrevive a cerrar la
 * ventana y a cambiar de página. Se copia en sessionStorage (solo esta pestaña,
 * se borra al cerrarla) para que una recarga no la pierda. Nada se envía a la
 * base: el servidor solo recibe las últimas preguntas para responder.
 */

export type UiMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: ChatAction[];
  source?: ChatSource;
  status: "streaming" | "done" | "error";
  error?: "rate" | "generic" | "tooLong" | "offline";
};

type State = { messages: UiMessage[]; busy: boolean; view: "chat" | "human"; replyCount: number };

const KEY = "lumina-assistant";
let state: State = { messages: [], busy: false, view: "chat", replyCount: 0 };
let loaded = false;
const listeners = new Set<() => void>();
let controller: AbortController | null = null;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as { messages?: UiMessage[] } | null;
    if (saved?.messages?.length) {
      // Una respuesta que quedó a medias al recargar se da por terminada
      state = { ...state, messages: saved.messages.slice(-30).map((m) => (m.status === "streaming" ? { ...m, status: "done" } : m)) };
    }
  } catch {
    // Almacenamiento bloqueado (ventana privada): la conversación vive solo en memoria
  }
}

function save() {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ messages: state.messages.filter((m) => m.status !== "streaming").slice(-30) }));
  } catch {
    // Sin almacenamiento: no pasa nada
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function patch(id: string, fn: (m: UiMessage) => UiMessage) {
  set({ messages: state.messages.map((m) => (m.id === id ? fn(m) : m)) });
}

const subscribe = (l: () => void) => {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: State = { messages: [], busy: false, view: "chat", replyCount: 0 };

export function useChat(): State {
  return useSyncExternalStore(
    subscribe,
    () => (load(), state),
    () => SERVER,
  );
}

export function setView(view: State["view"]) {
  set({ view });
}

export function userQuestions(): string[] {
  return state.messages.filter((m) => m.role === "user").map((m) => m.text).slice(-6);
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Envía una pregunta y va mostrando la respuesta a medida que llega. */
export async function send(text: string) {
  const question = text.trim();
  if (!question || state.busy) return;
  const replyId = uid();
  const history = [...state.messages.filter((m) => m.status === "done" && m.text), { role: "user" as const, text: question }]
    .slice(-CHAT_LIMITS.history)
    .map((m) => ({ role: m.role, content: m.text.slice(0, 2000) }));

  set({
    busy: true,
    messages: [...state.messages, { id: uid(), role: "user", text: question, status: "done" }, { id: replyId, role: "assistant", text: "", status: "streaming" }],
  });

  controller = new AbortController();
  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) throw new TypeError("offline");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
      signal: controller.signal,
    });
    if (!res.body) throw new Error("sin respuesta");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finished = false;
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const ev = JSON.parse(line) as ChatEvent;
        if (ev.t === "meta") patch(replyId, (m) => ({ ...m, source: ev.source, actions: ev.actions }));
        else if (ev.t === "text") patch(replyId, (m) => ({ ...m, text: m.text + ev.v }));
        else if (ev.t === "replace") patch(replyId, (m) => ({ ...m, text: ev.v, actions: ev.actions ?? m.actions }));
        else if (ev.t === "error") {
          patch(replyId, (m) => ({ ...m, status: "error", error: ev.code }));
          finished = true;
        } else if (ev.t === "done") finished = true;
      }
    }
    patch(replyId, (m) => (m.status === "streaming" ? (m.text ? { ...m, status: "done" } : { ...m, status: "error", error: "generic" }) : m));
  } catch (e) {
    const offline = e instanceof TypeError && (e.message === "offline" || (typeof navigator !== "undefined" && navigator.onLine === false));
    if (!(e instanceof DOMException && e.name === "AbortError")) patch(replyId, (m) => ({ ...m, status: "error", error: offline ? "offline" : "generic" }));
  } finally {
    controller = null;
    set({ busy: false, replyCount: state.replyCount + 1 });
    save();
  }
}

/** Vuelve a enviar la última pregunta (tras un error). */
export function retryLast() {
  const lastUser = [...state.messages].reverse().find((m) => m.role === "user");
  if (!lastUser || state.busy) return;
  const idx = state.messages.lastIndexOf(lastUser);
  set({ messages: state.messages.slice(0, idx) });
  void send(lastUser.text);
}
