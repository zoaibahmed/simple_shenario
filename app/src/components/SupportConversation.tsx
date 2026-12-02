import {Feedback} from "./Feedback";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
type Message = { sender: string; text: string; at: string };
export default function SupportConversation({
  id,
  token,
}: {
  id: string;
  token: string;
}) {
  const [messages, setMessages] = useState<Message[]>([]),
    [availability, setAvailability] = useState("offline"),
    [draft, setDraft] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const load = () =>
      api<{ messages: Message[]; staffAvailability: string }>(
        "/chat/" + id,
        "GET",
        undefined,
        {
          "x-conversation-token": token,
        },
        controller.signal,
      )
        .then((value) => {
          if (active) {
            setMessages(value.messages);
            setAvailability(value.staffAvailability);
            setError("");
          }
        })
        .catch(() => {
          if (active) setError("Connection interrupted. Retrying…");
        });
    void load();
    const interval = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(interval);
      controller.abort();
    };
  }, [id, token]);
  useEffect(() => {
    // Some browsers return a Promise from scrollTo; it must not become React's cleanup.
    log.current?.scrollTo({
      top: log.current.scrollHeight,
      behavior: "instant",
    });
  }, [messages.length]);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      await api(
        "/chat/" + id + "/messages",
        "POST",
        { message: draft },
        { "x-conversation-token": token },
      );
      setMessages((items) => [
        ...items,
        { sender: "customer", text: draft, at: new Date().toISOString() },
      ]);
      setDraft("");
    } catch {
      setError("Message could not be sent. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <p className="store-care-note">
        {availability === "online"
          ? "Customer Care is online. Replies will appear in this conversation."
          : "Customer Care is offline. Your messages are stored, and replies will appear here when staff return."}
      </p>
      {error && <Feedback tone="error" title="Connection update">{error}</Feedback>}
      <div
        ref={log}
        role="log"
        aria-live="polite"
        aria-label="Customer Care conversation"
        style={{ maxHeight: "35dvh", overflowY: "auto" }}
      >
        {messages.map((item, i) => (
          <p
            key={i}
            style={{
              padding: 13,
              borderRadius: 13,
              background: "hsl(var(--blush-soft))",
              marginTop: 10,
              fontSize: 13,
            }}
          >
            <strong>{item.sender === "staff" ? "Customer Care" : "You"}</strong>
            <br />
            {item.text}
          </p>
        ))}
      </div>
      <form onSubmit={send} style={{ marginTop: 15 }}>
        <label htmlFor="support-reply">Your message</label>
        <textarea
          id="support-reply"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          required
          maxLength={2000}
          className="w-full border p-3 my-3"
        />
        <button disabled={busy} className="home-button">
          {busy ? "Sending…" : "Send message"}
        </button>
      </form>
    </div>
  );
}
