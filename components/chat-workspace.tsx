"use client";

import { useRef, useState, type FormEvent } from "react";

type Message = { role: "user" | "assistant"; content: string };

export function ChatWorkspace() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-24) }),
      });
      const payload = await response.json() as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) throw new Error(payload.error || "Thoth couldn't answer that.");
      setMessages((current) => [...current, { role: "assistant", content: payload.reply! }]);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="chat-workspace">
      <div className="chat-heading">
        <div><div className="eyebrow">THOTH INTELLIGENCE</div><h2>Conversation</h2></div>
        <span className="chat-status"><i /> Private session</span>
      </div>
      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-orb">𓁟</div>
            <h3>What shall we explore?</h3>
            <p>Ask Thoth a question, work through an idea, or start building something.</p>
            <div className="chat-suggestions">
              {["Help me plan the next phase of Thoth", "Explain a complex idea simply", "Let's brainstorm something"].map((item) => (
                <button type="button" key={item} onClick={() => setDraft(item)}>{item}</button>
              ))}
            </div>
          </div>
        ) : messages.map((message, index) => (
          <article className={`chat-message ${message.role}`} key={index}>
            <div className="chat-avatar">{message.role === "user" ? "G" : "𓁟"}</div>
            <div><div className="chat-role">{message.role === "user" ? "YOU" : "THOTH"}</div><p>{message.content}</p></div>
          </article>
        ))}
        {busy && <div className="chat-thinking"><span /><span /><span /> Thoth is thinking…</div>}
        {error && <p className="notice error chat-error" role="alert">{error}</p>}
        <div ref={endRef} />
      </div>
      <form className="chat-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="thoth-message">Message Thoth</label>
        <textarea id="thoth-message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Message Thoth…" rows={2} maxLength={12000} disabled={busy} />
        <button className="button primary chat-send" type="submit" disabled={busy || !draft.trim()} aria-label="Send message">{busy ? "…" : "Send ↗"}</button>
      </form>
      <p className="chat-footnote">Private owner workspace · Conversation is currently held in this browser session.</p>
    </section>
  );
}
