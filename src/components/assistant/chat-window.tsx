"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Dialog } from "radix-ui";
import { ArrowUp, Info, MessageCircle, Phone, RotateCw, UserRound, X } from "lucide-react";
import { LogoMark } from "@/components/site/logo-mark";
import { telHref, whatsappHref } from "@/lib/content/format";
import { CHAT_LIMITS, type AssistantTexts, type ChatAction } from "@/lib/assistant/types";
import type { ContactInfo } from "@/lib/content/types";
import { HumanForm } from "./human-form";
import { retryLast, send, setView, useChat, type UiMessage } from "./chat-store";

export type ChatWindowProps = {
  texts: AssistantTexts;
  contact: ContactInfo;
  labels: { call: string; whatsapp: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Botón que abrió la ventana: recibe el foco al cerrarla. */
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
};

const PHONE_QUERY = "(max-width: 767px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
function useIsPhone() {
  return useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

/** Texto de una respuesta: respeta saltos de línea y **negritas** (sin HTML). */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i} className="font-medium">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part.replace(/^#+\s/gm, "")}</Fragment>,
      )}
    </>
  );
}

const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-medium transition-[transform,background-color] duration-(--dur-tap) active:scale-[0.97]";

function Actions({ actions, texts, contact, labels, onNavigate }: { actions: ChatAction[]; texts: AssistantTexts; contact: ContactInfo; labels: ChatWindowProps["labels"]; onNavigate: () => void }) {
  if (!actions.length) return null;
  return (
    <div className="mt-2.5 flex flex-wrap gap-2">
      {actions.map((a, i) => {
        if (a.kind === "link") {
          const primary = a.href.startsWith("/reservar");
          return (
            <Link key={i} href={a.href} onClick={onNavigate} className={`${pill} ${primary ? "bg-brand text-brand-ink hover:bg-[color-mix(in_oklab,var(--brand),black_18%)]" : "bg-paper-2 text-ink hover:bg-paper-3"}`}>
              {a.label}
            </Link>
          );
        }
        if (a.kind === "call")
          return (
            <a key={i} href={telHref(contact.phone)} className={`${pill} bg-paper-2 text-ink hover:bg-paper-3`}>
              <Phone aria-hidden className="size-4" />
              {labels.call}
            </a>
          );
        if (a.kind === "whatsapp")
          return (
            <a key={i} href={whatsappHref(contact.whatsapp, contact.whatsappMessage)} target="_blank" rel="noopener noreferrer" className={`${pill} bg-paper-2 text-ink hover:bg-paper-3`}>
              <MessageCircle aria-hidden className="size-4" />
              {labels.whatsapp}
            </a>
          );
        if (a.kind === "human")
          return (
            <button key={i} type="button" onClick={() => setView("human")} className={`${pill} bg-paper-2 text-ink hover:bg-paper-3`}>
              <UserRound aria-hidden className="size-4" />
              {texts.actions.human}
            </button>
          );
        return (
          <button key={i} type="button" onClick={() => void send(a.label)} className={`${pill} bg-paper text-ink ring-1 ring-paper-3 ring-inset hover:bg-paper-2`}>
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

function Typing({ label }: { label: string }) {
  return (
    <span className="flex h-6 items-center gap-1" role="status">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden className="assistant-dot size-1.5 rounded-full bg-ink-soft" style={{ animationDelay: `${i * 160}ms` }} />
      ))}
    </span>
  );
}

function Bubble({ m, texts, contact, labels, onNavigate }: { m: UiMessage; texts: AssistantTexts; contact: ContactInfo; labels: ChatWindowProps["labels"]; onNavigate: () => void }) {
  if (m.role === "user") {
    return (
      <li className="flex justify-end" data-msg={m.id}>
        <p className="max-w-[85%] rounded-[1.25rem] rounded-br-md bg-brand px-4 py-2.5 whitespace-pre-line text-brand-ink [overflow-wrap:anywhere]">{m.text}</p>
      </li>
    );
  }
  return (
    <li className="max-w-[92%]">
      {m.status === "error" ? (
        <div className="rounded-[1.25rem] rounded-bl-md bg-[color-mix(in_oklab,var(--danger),var(--paper)_90%)] px-4 py-3">
          <p>{texts.errors[m.error ?? "generic"]}</p>
          {m.error === "generic" || m.error === "offline" ? (
            <button type="button" onClick={retryLast} className={`${pill} mt-2 -ml-1 bg-paper text-ink hover:bg-paper-2`}>
              <RotateCw aria-hidden className="size-4" />
              {texts.retry}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-[1.25rem] rounded-bl-md bg-paper-2 px-4 py-3 whitespace-pre-line [overflow-wrap:anywhere]">
          {m.text ? <RichText text={m.text} /> : <Typing label={texts.typing} />}
        </div>
      )}
      {m.status === "done" && m.actions ? <Actions actions={m.actions} texts={texts} contact={contact} labels={labels} onNavigate={onNavigate} /> : null}
    </li>
  );
}

export function ChatWindow({ texts, contact, labels, open, onOpenChange, returnFocusRef }: ChatWindowProps) {
  const { messages, busy, view, replyCount } = useChat();
  const isPhone = useIsPhone();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const descId = useId();
  const hasQuestions = messages.some((m) => m.role === "user");
  const last = messages.at(-1);

  // Al abrir o volver al chat: lo último a la vista
  useEffect(() => {
    const el = scrollRef.current;
    if (el && open) el.scrollTo({ top: el.scrollHeight });
  }, [view, open]);

  // Al preguntar: la pregunta queda arriba, así la respuesta se lee desde su comienzo
  const lastQuestionId = [...messages].reverse().find((m) => m.role === "user")?.id;
  useEffect(() => {
    const box = scrollRef.current;
    const q = lastQuestionId ? box?.querySelector<HTMLElement>(`[data-msg="${lastQuestionId}"]`) : null;
    if (box && q) box.scrollTo({ top: q.offsetTop - box.offsetTop - 8 });
  }, [lastQuestionId]);

  // El campo crece con el texto (hasta 5 líneas)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [draft]);

  const submit = () => {
    const q = draft.trim();
    if (!q || busy || q.length > CHAT_LIMITS.messageChars) return;
    setDraft("");
    void send(q);
  };

  // En el teléfono, al elegir un enlace se cierra para ver la página
  const onNavigate = () => {
    if (isPhone) onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={isPhone}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={descId}
          onOpenAutoFocus={(e) => {
            // En computadora se escribe directo; en el teléfono no se abre el teclado solo
            e.preventDefault();
            const box = scrollRef.current;
            if (box) box.scrollTo({ top: box.scrollHeight });
            if (!isPhone) inputRef.current?.focus();
            else (e.currentTarget as HTMLElement | null)?.focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocusRef?.current?.focus();
          }}
          onInteractOutside={(e) => {
            // En computadora se puede seguir usando la página con el chat abierto
            if (!isPhone) e.preventDefault();
          }}
          className="assistant-window fixed inset-0 z-50 flex flex-col bg-paper text-ink outline-none md:inset-auto md:right-6 md:bottom-[calc(1.5rem+3.5rem+0.75rem)] md:h-[min(40rem,calc(100dvh-8rem))] md:w-[25rem] md:overflow-hidden md:rounded-[1.25rem] md:shadow-[0_24px_64px_-24px_rgb(8_18_13/0.45)]" /* taste-skill-ignore: ventana que flota sobre la página */
        >
          <div className="flex items-start gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3">
            <span aria-hidden className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-brand text-gold">
              <LogoMark className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-display text-[1.375rem] leading-tight">{texts.title}</Dialog.Title>
              <p className="text-small text-ink-soft">{texts.subtitle}</p>
            </div>
            <Dialog.Close className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors duration-(--dur-tap) hover:bg-paper-2" aria-label={texts.launcher.close}>
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>

          <p id={descId} className="mx-5 flex gap-2 rounded-[1rem] bg-paper-2 px-3 py-2 text-small text-ink-soft">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {texts.disclaimer}
          </p>

          {view === "human" ? (
            <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <HumanForm texts={texts} contact={contact} labels={labels} />
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
                <ol className="space-y-4" aria-label={texts.title}>
                  <li className="max-w-[92%]">
                    <p className="rounded-[1.25rem] rounded-bl-md bg-paper-2 px-4 py-3">{texts.greeting}</p>
                  </li>
                  {messages.map((m) => (
                    <Bubble key={m.id} m={m} texts={texts} contact={contact} labels={labels} onNavigate={onNavigate} />
                  ))}
                </ol>
                {!hasQuestions ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {texts.quickReplies.map((q) => (
                      <li key={q}>
                        <button type="button" onClick={() => void send(q)} className={`${pill} bg-paper text-ink ring-1 ring-paper-3 ring-inset hover:bg-paper-2`}>
                          {q}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <button type="button" onClick={() => setView("human")} className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-ink underline decoration-ink-soft/50 underline-offset-4 hover:decoration-ink">
                  <UserRound aria-hidden className="size-4" />
                  {texts.actions.human}
                </button>
              </div>

              <form
                className="flex items-end gap-2 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <label className="sr-only" htmlFor={`${descId}-q`}>
                  {texts.placeholder}
                </label>
                <textarea
                  id={`${descId}-q`}
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  maxLength={CHAT_LIMITS.messageChars}
                  placeholder={texts.placeholder}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  enterKeyHint="send"
                  className="min-h-12 flex-1 resize-none rounded-[1.5rem] bg-paper-2 px-4 py-3 text-base leading-snug text-ink outline-none placeholder:text-ink-soft focus-visible:ring-2 focus-visible:ring-brand"
                />
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  aria-label={texts.send}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-brand-ink transition-[transform,opacity] duration-(--dur-tap) active:scale-[0.95] disabled:opacity-45"
                >
                  <ArrowUp aria-hidden className="size-5" />
                </button>
              </form>
            </>
          )}

          {/* Aviso para lectores de pantalla al terminar cada respuesta (no letra por letra) */}
          <p className="sr-only" aria-live="polite">
            {replyCount > 0 && !busy && last?.role === "assistant" ? `${texts.newReply}: ${last.status === "error" ? texts.errors[last.error ?? "generic"] : last.text}` : ""}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
