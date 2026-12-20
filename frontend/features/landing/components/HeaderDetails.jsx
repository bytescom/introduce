"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { BLOG, CHANGELOG, EXPLAINER, FAQ } from "../data/content";

const topics = {
  "#features": { title: EXPLAINER.title, text: EXPLAINER.lead },
  "#pricing": { title: "Pricing", text: FAQ.items.find((item) => item.id === "pricing").answer },
  "#mcp": { title: "MCP", text: FAQ.items.find((item) => item.id === "mcp").answer },
  "#blog": { title: "Blog", posts: BLOG.posts },
  "#faq": {
    title: FAQ.title,
    posts: FAQ.items.map(({ question, answer }) => ({ title: question, excerpt: answer })),
  },
  "#changelog": {
    title: CHANGELOG.eyebrow,
    posts: CHANGELOG.entries.map(({ dateLabel, title, summary }) => ({
      title: `${dateLabel} · ${title}`,
      excerpt: summary,
    })),
  },
};

export default function HeaderDetails() {
  const dialog = useRef(null);
  const [topic, setTopic] = useState(null);

  useEffect(() => {
    const sync = () => setTopic(topics[window.location.hash] ?? null);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (topic) dialog.current.showModal();
  }, [topic]);

  if (!topic) return null;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="header-topic"
      className="app-modal-panel m-auto max-h-[80svh] w-[min(92%,32rem)] p-6 text-primary backdrop:bg-black/60"
      onClose={() => {
        window.history.replaceState(window.history.state, "", location.pathname + location.search);
        setTopic(null);
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="header-topic" className="text-xl font-bold">{topic.title}</h2>
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}>
          <X size={20} />
        </button>
      </div>
      {topic.text && <p className="leading-relaxed text-muted">{topic.text}</p>}
      {topic.posts?.map((post) => (
        <article key={post.title} className="mt-4 border-t border-border pt-4">
          <h3 className="font-semibold">{post.title}</h3>
          <p className="mt-1 text-sm text-muted">{post.excerpt}</p>
        </article>
      ))}
    </dialog>
  );
}
