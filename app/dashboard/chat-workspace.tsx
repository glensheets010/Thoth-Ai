"use client";

import { useCallback, useEffect, useRef, useState } from "react";\nimport type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Conversation = { id: string; title: string; updated_at: string };
type Message = { id: string; role: "user" | "assistant"; content: string; created_at?: string };

const starterPrompts = [
  "Help me plan a project",
  "Explain something I'm curious about",
  "Think through a difficult decision",
];

export default function ChatWorkspace({ email }: { email: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [notice, setNotice] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);\n  if (!supabaseRef.current) supabaseRef.current = createClient();\n  const supabase = supabaseRef.current;

  const loadMessages = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from("messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", id)
      .in("role", ["user", "assistant"])
      .order("created_at", { ascending: true });
    if (error) {
      setNotice("Couldn't load this conversation. Please try again.");
      return;
    }
    setMessages((data ?? []) as Message[]);
  }, [supabase]);

  const loadWorkspace = useCallback(async () => {
    setBooting(true);
    const { data, error } = await supabase
      .from("conversations")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false });
    if (error) {
      setNotice("Your workspace couldn't be loaded. Refresh and try again.");
      setBooting(false);
      return;
    }
    const items = (data ?? []) as Conversation[];
    setConversations(items);
    if (items.length) {
      setActiveId(items[0].id);
      await loadMessages(items[0].id);
    } else {
      const { data: created, error: createError } = await supabase
        .from("conversations")
        .insert({ title: "New conversation" })
        .select("id, title, updated_at")
        .single();
      if (createError || !created) {
        setNotice("Your first conversation couldn't be created. Please try again.");
      } else {
        setConversations([created as Conversation]);
        setActiveId(created.id);
        setMessages([]);
      }
    }
    setBooting(false);
  }, [loadMessages, supabase]);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function newConversation() {
    const { data, error } = await supabase
      .from("conversations")
      .insert({ title: "New conversation" })
      .select("id, title, updated_at")
      .single();
    if (error || !data) {
      setNotice("Couldn't start a new conversation.");
      return;
    }
    setConversations((current) => [data as Conversation, ...current]);
    setActiveId(data.id);
    setMessages([]);
    setNotice("");
  }

  async function sendMessage(event?: FormEvent, preset?: string) {
    event?.preventDefault();
    const content = (preset ?? draft).trim();
    if (!content || !activeId || loading) return;
    setDraft("");
    setNotice("");
    const optimistic: Message = { id: `local-${Date.now()}`, role: "user", content };
    setMessages((current) => [...current, optimistic]);
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, content }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Thoth couldn't complete that response.");
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimistic.id),
        result.userMessage,
        result.assistantMessage,
      ]);
      setConversations((current) => current.map((item) =>
        item.id === activeId ? { ...item, title: result.title, updated_at: new Date().toISOString() } : item
      ));
    } catch (error) {
      setMessages((current) => current.filter((message) => message.id !== optimistic.id));
      setDraft(content);
      setNotice(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const activeConversation = conversations.find((item) => item.id === activeId);

  return (
    <main className="workspace-shell">
      <aside className="workspace-sidebar">
        <a className="brand-mark" href="/">THOTH<span>·</span>AI</a>
        <button className="button primary full new-chat" onClick={newConversation}>＋ New conversation</button>
        <div className="sidebar-label">YOUR CONVERSATIONS</div>
        <nav className="conversation-list" aria-label="Conversations">
          {conversations.map((conversation) => (
            <button
              className={`conversation-link ${conversation.id === activeId ? "active" : ""}`}
              key={conversation.id}
              onClick={() => { setActiveId(conversation.id); void loadMessages(conversation.id); setNotice(""); }}
            >
              <span className="conversation-symbol">◌</span>
              <span>{conversation.title}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-account">
          <div className="account-avatar">{email.slice(0, 1).toUpperCase()}</div>
          <div className="account-copy"><strong>Private workspace</strong><span>{email}</span></div>
          <form action="/auth/signout" method="post"><button className="signout-icon" aria-label="Sign out" title="Sign out">↗</button></form>
        </div>
      </aside>

      <section className="chat-main">
        <header className="chat-header">
          <div><div className="eyebrow">YOUR PRIVATE INTELLIGENCE</div><strong>{activeConversation?.title ?? "New conversation"}</strong></div>
          <div className="model-status"><span className="status-dot" /> THOTH WORKSPACE</div>
        </header>

        <div className="chat-scroll" ref={scrollRef}>
          {booting ? (
            <div className="chat-empty"><div className="thoth-orb small-orb">T</div><p className="muted">Preparing your workspace…</p></div>
          ) : messages.length === 0 ? (
            <div className="chat-empty">
              <div className="thoth-orb">T</div>
              <div className="eyebrow">WHERE WISDOM COMES FROM</div>
              <h1>What are we thinking about?</h1>
              <p className="muted">A clear place to explore ideas, solve problems, and build what's next.</p>
              <div className="starter-grid">
                {starterPrompts.map((prompt) => (
                  <button key={prompt} className="starter-card" onClick={() => void sendMessage(undefined, prompt)}>{prompt}<span>↗</span></button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-stack">
              {messages.map((message) => (
                <article className={`message-row ${message.role}`} key={message.id}>
                  {message.role === "assistant" && <div className="message-avatar">T</div>}
                  <div className="message-bubble"><div className="message-role">{message.role === "assistant" ? "THOTH" : "YOU"}</div><p>{message.content}</p></div>
                </article>
              ))}
              {loading && <article className="message-row assistant"><div className="message-avatar">T</div><div className="message-bubble"><div className="message-role">THOTH</div><div className="typing-dots"><i /><i /><i /></div></div></article>}
            </div>
          )}
        </div>

        <div className="composer-wrap">
          {notice && <div className="notice error" role="alert">{notice}</div>}
          <form className="chat-composer" onSubmit={(event) => void sendMessage(event)}>
            <label className="sr-only" htmlFor="thoth-message">Message Thoth</label>
            <textarea id="thoth-message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Message Thoth…" rows={1} disabled={booting || loading || !activeId} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} />
            <button className="send-button" type="submit" disabled={!draft.trim() || loading || !activeId} aria-label="Send message">↑</button>
          </form>
          <p className="composer-note">Thoth is an evolving intelligence. Verify important information.</p>
        </div>
      </section>
    </main>
  );
}
