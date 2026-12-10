"use client";
/**
 * Contact form. If a form backend is configured (NEXT_PUBLIC_FORM_ENDPOINT) the message
 * is posted there; otherwise it opens the visitor's email app with everything filled in,
 * and says so. It never claims a message was sent when it was only drafted.
 */
import { useState } from "react";
import { useHydrated } from "@/lib/hydrated";
import { site, mailtoLink, whatsappLink } from "@/content/site";

const topics = [
  { id: "general", label: "General" },
  { id: "brand", label: "Brand or stockist enquiry" },
  { id: "collaboration", label: "Collaboration" },
  { id: "order", label: "Help with an order" },
];

type Values = { name: string; email: string; topic: string; message: string };
const empty: Values = { name: "", email: "", topic: "general", message: "" };

/** Links like /contact/?topic=order arrive with the form filled in. */
function fromUrl(): Values {
  const q = new URLSearchParams(window.location.search);
  const topic = q.get("topic");
  const about = q.get("about");
  return {
    ...empty,
    topic: topics.some((t) => t.id === topic) ? topic! : empty.topic,
    message: about ? `Please let me know when ${about} is available.` : "",
  };
}

export function ContactForm() {
  const hydrated = useHydrated();
  return <Form key={hydrated ? "browser" : "static"} initial={hydrated ? fromUrl() : empty} />;
}

function Form({ initial }: { initial: Values }) {
  const [v, setV] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "drafted" | "failed">("idle");

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  const topicLabel = topics.find((t) => t.id === v.topic)!.label;
  const body = `${v.message.trim()}\n\n${v.name.trim()}\n${v.email.trim()}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 2) er.name = "Please give your name.";
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) er.email = "That email address does not look right.";
    if (v.message.trim().length < 10) er.message = "Tell us a little more, a sentence or two.";
    setErrors(er);
    const first = Object.keys(er)[0];
    if (first) return document.getElementById(`c-${first}`)?.focus();

    if (site.formEndpoint) {
      setState("sending");
      try {
        const res = await fetch(site.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...v, topic: topicLabel }) });
        setState(res.ok ? "sent" : "failed");
      } catch {
        setState("failed");
      }
      return;
    }
    window.location.href = mailtoLink(`${topicLabel}: ${v.name.trim()}`, body);
    setState("drafted");
  };

  if (state === "sent") {
    return (
      <p className="t-statement" role="status">
        Thank you, {v.name.split(" ")[0]}. Your message is with us and we will write back soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-4 text-left">
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor="c-name">
          Your name
        </label>
        <input id="c-name" className="field" autoComplete="name" value={v.name} onChange={set("name")} aria-invalid={!!errors.name} />
        {errors.name && <p className="t-small mt-1.5 font-semibold text-earth-deep">{errors.name}</p>}
      </div>
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor="c-email">
          Email
        </label>
        <input id="c-email" className="field" type="email" inputMode="email" autoComplete="email" value={v.email} onChange={set("email")} aria-invalid={!!errors.email} />
        {errors.email && <p className="t-small mt-1.5 font-semibold text-earth-deep">{errors.email}</p>}
      </div>
      <div className="col-span-2">
        <label className="label" htmlFor="c-topic">
          What is it about?
        </label>
        <select id="c-topic" className="field" value={v.topic} onChange={set("topic")}>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="col-span-2">
        <label className="label" htmlFor="c-message">
          Message
        </label>
        <textarea id="c-message" className="field" rows={6} value={v.message} onChange={set("message")} aria-invalid={!!errors.message} />
        {errors.message && <p className="t-small mt-1.5 font-semibold text-earth-deep">{errors.message}</p>}
      </div>
      <div className="col-span-2 mt-2 flex flex-col items-center gap-4 sm:flex-row">
        <button type="submit" className="btn w-full sm:w-auto" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send message"}
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </button>
        <a className="link" href={whatsappLink(v.message.trim() || undefined)} target="_blank" rel="noreferrer">
          Or message us on WhatsApp
        </a>
      </div>
      <p className="t-small col-span-2 min-h-6 text-center font-semibold sm:text-left" role="status">
        {state === "drafted" && `Your email app should have opened with the message ready. Press send there to reach us. If nothing opened, write to ${site.email}.`}
        {state === "failed" && `That did not go through. Please email ${site.email} or use WhatsApp instead.`}
      </p>
    </form>
  );
}
