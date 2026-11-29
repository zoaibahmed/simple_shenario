import {Feedback} from "@/components/Feedback";
import {readableError} from "@/lib/notifications";
import { useAuth, SessionStatus } from "@/context/AuthContext";
import "./CustomerAccount.css";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api, apiBase } from "@/lib/api";
export default function ShareExperience() {
  const auth = useAuth();
  const [kind, setKind] = useState("reviews"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed,setFailed]=useState(false);
  async function upload(file: File) {
    const data = new FormData();
    data.append("file", file);
    const response = await fetch(apiBase + "/customer-assets", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + sessionStorage.getItem("shenerio-session"),
      },
      body: data,
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.message || "Upload failed");
    return result.url as string;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setFailed(false);
    const form = new FormData(event.currentTarget);
    try {
      const record: Record<string, unknown> = {
        kind: kind === "video" ? "media" : kind,
        productId: form.get("productId"),
        text: form.get("text"),
        consent: form.get("consent") === "on",
      };
      for (const key of ["image", "video", "before", "after"]) {
        const file = form.get(key);
        if (file instanceof File && file.size) record[key] = await upload(file);
      }
      await api("/submissions", "POST", record);
      setMessage(
        "Your contribution is stored privately and awaiting review. It will not appear publicly unless approved.",
      );
    } catch (e) {
      setFailed(true);
      setMessage(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  if (auth.status === "checking" || auth.status === "error")
    return <SessionStatus />;
  return (
    <section
      className="account-experience customer-shell pt-[160px] pb-20"
      style={{ maxWidth: 720, margin: "auto" }}
    >
      <h1 className="section-title">Share your ritual.</h1>
      <p className="my-5">
        Share your own experience and original media. Every submission remains
        private until permission, context and any claims have been reviewed.
      </p>
      {message && (
        <Feedback tone={failed?"error":"success"} title={failed?"We couldn’t save your contribution":"Thank you for sharing"}>{message}</Feedback>
      )}
      {auth.status !== "authenticated" ? (
        <Link to="/account?next=share" className="editorial-button">
          Sign in to share
        </Link>
      ) : (
        <form onSubmit={submit} className="grid gap-5">
          <label>
            Contribution type
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="block w-full border p-3"
            >
              <option value="reviews">Written experience</option>
              <option value="media">Photograph</option>
              <option value="video">Video with poster photograph</option>
              <option value="comparisons">Before and after</option>
            </select>
          </label>
          <label>
            Product
            <select name="productId" className="block w-full border p-3">
              <option value="serum">LUMICLEAR Target Serum</option>
              <option value="cream">LUMICLEAR Radiance Cream</option>
            </select>
          </label>
          <label>
            Your experience and routine context
            <textarea
              name="text"
              required
              maxLength={5000}
              rows={5}
              className="block w-full border p-3"
            />
          </label>
          {(kind === "media" || kind === "video") && (
            <label>
              {kind === "video" ? "Poster photograph" : "Photograph"}
              <input
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                className="block w-full border p-3"
              />
            </label>
          )}
          {kind === "video" && (
            <label>
              Video (MP4, up to 25 MB)
              <input
                name="video"
                type="file"
                accept="video/mp4"
                required
                className="block w-full border p-3"
              />
            </label>
          )}
          {kind === "comparisons" &&
            ["before", "after"].map((key) => (
              <label key={key}>
                {key === "before" ? "Before photograph" : "After photograph"}
                <input
                  name={key}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  className="block w-full border p-3"
                />
              </label>
            ))}
          <label>
            <input name="consent" type="checkbox" required /> I own this
            content, have permission from everyone featured, and consent to
            review and possible publication with my attribution. I confirm this
            is my genuine experience.
          </label>
          <button disabled={busy} className="editorial-button">
            {busy ? "Storing your contribution…" : "Submit for review"}
          </button>
        </form>
      )}
    </section>
  );
}
