// Coco backend: a Netlify Function at /api/coco.
//
//   notebook page ──POST {messages}──▶ this function ──▶ Gemini API
//                ◀── {type:"message", text} ─────────────┘
//
// The Gemini key stays here on the server (env var GEMINI_API_KEY).
// It is never sent to the browser.

import { SYSTEM_PROMPT } from "./coco-prompt.mjs";

// Change the model here. If the first one fails (busy, quota, removed), the next one is tried.
// Each model gets its own time limit; together they stay under Netlify's 10 s limit.
// Live test (Dec 5): 3.8 Flash took over 6 s every time, Flash-Lite answered in 2-4 s.
// So Flash-Lite goes first, and 3.8 Flash is only the backup.
const MODELS = [
  { name: "gemini-3.5-flash-lite", timeoutMs: 5500 },
  { name: "gemini-3.8-flash", timeoutMs: 4000 },
];
const MAX_OUTPUT_TOKENS = 600;   // keeps replies short (and the free quota alive)
const MAX_MESSAGES = 10;         // only the last 10 chat messages are sent
const MAX_CHARS = 2000;          // per message

const API = "https://generativelanguage.googleapis.com/v1beta/models/";

function reply(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function callGemini({ name: model, timeoutMs }, contents, key) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(API + model + ":generateContent", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.4,
          // "thinking" makes answers slower; short lab answers don't need much of it
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // log the real error for you (Netlify > Logs), but never send it to the visitor
      console.error("Gemini", model, res.status, data && data.error && data.error.message);
      return { ok: false, status: res.status };
    }
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("").trim();
    return text ? { ok: true, text } : { ok: false, status: 502 };
  } catch (err) {
    console.error("Gemini", model, err.name === "AbortError" ? "timeout after " + timeoutMs + " ms" : err.message);
    return { ok: false, status: err.name === "AbortError" ? 504 : 502 };
  } finally {
    clearTimeout(timer);
  }
}

export default async (req) => {
  if (req.method !== "POST") return reply(405, { type: "error", reason: "method" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.error("GEMINI_API_KEY is not set");
    return reply(500, { type: "error", reason: "config" });
  }

  // read and clean the chat history sent by the page
  let body;
  try { body = await req.json(); } catch { return reply(400, { type: "error", reason: "bad_request" }); }
  const messages = Array.isArray(body && body.messages) ? body.messages : [];
  const contents = messages
    .filter((m) => m && (m.role === "user" || m.role === "coco") && typeof m.text === "string" && m.text.trim())
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role === "coco" ? "model" : "user", parts: [{ text: m.text.slice(0, MAX_CHARS) }] }));
  // Gemini wants the conversation to start with the user
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) return reply(400, { type: "error", reason: "empty" });

  for (const model of MODELS) {
    const r = await callGemini(model, contents, key);
    if (r.ok) return reply(200, { type: "message", text: r.text, model: model.name });
  }
  return reply(503, { type: "error", reason: "unavailable" });
};

export const config = { path: "/api/coco" };
