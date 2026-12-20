"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import styles from "../studio.module.css";

/** An attached image. Its browser address is made here and released with the thumbnail. */
export function Attachment({ file, remove }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  return (
    <span className="relative">
      {url ? <img src={url} alt="" className={styles.thumb} /> : null}
      {remove ? (
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          onClick={remove}
          className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-on-ink"
        >
          <X size={12} />
        </button>
      ) : null}
    </span>
  );
}

/** "Ask me to change something…" with image attachments. Enter sends; Shift+Enter starts a line. */
export default function PromptBox({ onSend }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const area = useRef(null);
  const picker = useRef(null);

  // The field grows with its text, up to its maximum height.
  useEffect(() => {
    const node = area.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [text]);

  function submit(event) {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    onSend(message, files);
    setText("");
    setFiles([]);
  }

  return (
    <form className={styles.composer} onSubmit={submit}>
      {files.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {files.map((file, index) => (
            <Attachment
              key={file.name + index}
              file={file}
              remove={() => setFiles((list) => list.filter((_, at) => at !== index))}
            />
          ))}
        </div>
      ) : null}
      <textarea
        ref={area}
        rows={3}
        aria-label="Ask for a change"
        placeholder="Ask me to change something..."
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit(event);
          }
        }}
      />
      <div className="flex items-center justify-between">
        <input
          ref={picker}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            setFiles((list) => [...list, ...Array.from(event.target.files)].slice(0, 4));
            event.target.value = "";
          }}
        />
        <button
          type="button"
          className={styles.round}
          aria-label="Add images"
          title="Add images"
          onClick={() => picker.current.click()}
        >
          <Plus size={18} />
        </button>
        <button
          type="submit"
          className={cn(styles.round, "ml-auto")}
          data-send={text.trim() ? "true" : undefined}
          disabled={!text.trim()}
          aria-label="Send message"
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </form>
  );
}
