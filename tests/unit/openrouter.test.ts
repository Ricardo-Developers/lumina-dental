import { afterEach, describe, expect, it, vi } from "vitest";
import { streamCompletion } from "@/lib/assistant/openrouter";

/** Respuesta en streaming (SSE) partida en trozos arbitrarios, como llega por la red. */
function sse(chunks: string[]): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const ch of chunks) c.enqueue(enc.encode(ch));
      c.close();
    },
  });
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

const delta = (text: string) => `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;

async function collect(gen: AsyncGenerator<string>): Promise<string> {
  let out = "";
  for await (const p of gen) out += p;
  return out;
}

afterEach(() => vi.unstubAllGlobals());

describe("asistente · conexión con OpenRouter", () => {
  it("salta un modelo saturado y lee el texto aunque llegue partido", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const model = JSON.parse(String(init.body)).model as string;
        calls.push(model);
        if (model === "a:free") return new Response(JSON.stringify({ error: { message: "rate limited" } }), { status: 429 });
        const all = `: OPENROUTER PROCESSING\n\n${delta("Hola, ")}${delta("con gusto ")}${delta("te ayudo.")}data: [DONE]\n\n`;
        // Trozos que cortan líneas y caracteres por la mitad
        return sse([all.slice(0, 17), all.slice(17, 60), all.slice(60, 61), all.slice(61)]);
      }),
    );
    const r = await streamCompletion(["a:free", "b:free"], [{ role: "user", content: "hola" }], { appName: "Prueba" });
    expect(calls).toEqual(["a:free", "b:free"]);
    expect(r.model).toBe("b:free");
    expect(r.attempts[0]).toMatchObject({ model: "a:free", ok: false, reason: "HTTP 429" });
    if (!r.model) throw new Error("sin modelo");
    expect(await collect(r.text)).toBe("Hola, con gusto te ayudo.");
  });

  it("un modelo que responde vacío o con error dentro del flujo también se salta", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const model = JSON.parse(String(init.body)).model as string;
        if (model === "vacio:free") return sse(["data: [DONE]\n\n"]);
        if (model === "error:free") return sse([`data: ${JSON.stringify({ error: { message: "provider down" } })}\n\n`]);
        return sse([delta("Listo.")]);
      }),
    );
    const r = await streamCompletion(["vacio:free", "error:free", "ok:free"], [{ role: "user", content: "hola" }], { appName: "Prueba" });
    expect(r.attempts.map((a) => a.ok)).toEqual([false, false, true]);
    expect(r.model).toBe("ok:free");
  });

  it("acepta un modelo que empieza con saltos de línea o espacios", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => sse([delta("\n\n"), delta(" "), delta("Claro, "), delta("te cuento.")])));
    const r = await streamCompletion(["a:free"], [{ role: "user", content: "hola" }], { appName: "Prueba" });
    expect(r.model).toBe("a:free");
    if (!r.model) throw new Error("sin modelo");
    expect(await collect(r.text)).toBe("Claro, te cuento.");
  });

  it("si ninguno responde, devuelve los intentos para el modo básico", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    const r = await streamCompletion(["a:free", "b:free"], [{ role: "user", content: "hola" }], { appName: "Prueba" });
    expect(r.model).toBeNull();
    expect(r.attempts).toHaveLength(2);
  });

  it("pide no razonar (salvo a los que siempre razonan) y nunca envía la clave en el cuerpo", async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        bodies.push(JSON.parse(String(init.body)));
        return sse([delta("ok")]);
      }),
    );
    await streamCompletion(["nvidia/nemotron-3-ultra-550b-a55b:free"], [{ role: "user", content: "hola" }], { appName: "Prueba" });
    expect(bodies[0]).toMatchObject({ stream: true, reasoning: { enabled: false } });
    expect(JSON.stringify(bodies[0])).not.toMatch(/Bearer|sk-or/);
  });
});
