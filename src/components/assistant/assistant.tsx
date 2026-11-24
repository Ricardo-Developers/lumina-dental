"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { MessageCircleQuestion, X } from "lucide-react";
import type { ChatWindowProps } from "./chat-window";

// La ventana (y todo su código) se descarga recién al pasar el cursor, enfocar o tocar el botón
const loadWindow = () => import("./chat-window").then((m) => m.ChatWindow);
const ChatWindow = dynamic(loadWindow, { ssr: false });

type Props = Omit<ChatWindowProps, "open" | "onOpenChange" | "returnFocusRef">;

/** Botón flotante del asistente. En el teléfono queda justo encima de la barra inferior. */
export function Assistant(props: Props) {
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { launcher } = props.texts;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        // El nombre empieza con el texto visible ("Pregúntanos"): así funciona también por voz
        aria-label={open ? launcher.close : `${launcher.label}: ${launcher.open}`}
        onPointerEnter={() => void loadWindow()}
        onFocus={() => void loadWindow()}
        onClick={() => {
          setRequested(true);
          setOpen((v) => !v);
        }}
        className={`assistant-launcher fixed right-4 bottom-[calc(var(--mobile-bar)+env(safe-area-inset-bottom)+0.75rem)] z-40 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-brand text-brand-ink shadow-[0_14px_36px_-14px_rgb(8_18_13/0.55)] md:right-6 md:bottom-6 md:px-5 ${open ? "max-md:hidden" : ""}`} /* taste-skill-ignore: botón flotante */
      >
        {open ? <X aria-hidden className="size-5" /> : <MessageCircleQuestion aria-hidden className="size-6" />}
        <span aria-hidden className="hidden font-medium md:inline">
          {open ? null : launcher.label}
        </span>
      </button>
      {requested ? <ChatWindow {...props} open={open} onOpenChange={setOpen} returnFocusRef={buttonRef} /> : null}
    </>
  );
}
