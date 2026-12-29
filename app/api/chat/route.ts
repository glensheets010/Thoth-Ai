import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  try {
    const apiKey = process.env.THOTH_PROVIDER_API_KEY;
    const model = process.env.THOTH_MODEL;
    const baseUrl = (process.env.THOTH_PROVIDER_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    if (!apiKey || !model) {
      return NextResponse.json(
        { error: "Thoth's model provider isn't configured yet. Add THOTH_PROVIDER_API_KEY and THOTH_MODEL to the deployment environment." },
        { status: 503 },
      );
    }

    const userClient = await createClient();
    const { data: authData, error: authError } = await userClient.auth.getClaims();
    const userId = authData?.claims?.sub;
    if (authError || typeof userId !== "string") {
      return NextResponse.json({ error: "Please sign in again to continue." }, { status: 401 });
    }

    const body = await request.json();
    const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!conversationId || !content || content.length > 12000) {
      return NextResponse.json({ error: "Please send a message under 12,000 characters." }, { status: 400 });
    }

    const { data: conversation, error: conversationError } = await userClient
      .from("conversations").select("id, title").eq("id", conversationId).single();
    if (conversationError || !conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const { data: history, error: historyError } = await userClient
      .from("messages").select("role, content").eq("conversation_id", conversationId)
      .in("role", ["user", "assistant"]).order("created_at", { ascending: true }).limit(24);
    if (historyError) {
      return NextResponse.json({ error: "Couldn't load conversation history." }, { status: 500 });
    }

    const messages: ChatMessage[] = [
      { role: "system", content: "You are Thoth, a thoughtful, clear, practical AI assistant. Be warm and direct. Be honest about uncertainty. Do not claim to have tools or access you do not have." },
      ...((history ?? []) as ChatMessage[]),
      { role: "user", content },
    ];

    const providerResponse = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.7 }),
      signal: AbortSignal.timeout(60000),
    });
    const providerData = await providerResponse.json().catch(() => null);
    if (!providerResponse.ok) {
      const detail = providerData?.error?.message;
      return NextResponse.json({ error: typeof detail === "string" ? detail : "The model provider returned an error." }, { status: 502 });
    }
    const answer = providerData?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return NextResponse.json({ error: "The model provider returned an empty response." }, { status: 502 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: "Thoth's secure message storage isn't configured. Add SUPABASE_SERVICE_ROLE_KEY to the server environment." }, { status: 503 });
    }

    const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const title = conversation.title === "New conversation"
      ? content.slice(0, 56) + (content.length > 56 ? "…" : "")
      : conversation.title;

    const { data: savedMessages, error: saveError } = await admin.from("messages").insert([
      { conversation_id: conversationId, user_id: userId, role: "user", content },
      { conversation_id: conversationId, user_id: userId, role: "assistant", content: answer.trim() },
    ]).select("id, role, content, created_at");
    if (saveError || !savedMessages) {
      return NextResponse.json({ error: "Thoth replied, but the conversation couldn't be saved." }, { status: 500 });
    }

    await admin.from("conversations").update({ title, updated_at: new Date().toISOString() })
      .eq("id", conversationId).eq("user_id", userId);

    return NextResponse.json({
      title,
      userMessage: savedMessages.find((message) => message.role === "user"),
      assistantMessage: savedMessages.find((message) => message.role === "assistant"),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
