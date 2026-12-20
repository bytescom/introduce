"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Link2, Package, Plus, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { PROMPT } from "../data/options";
import styles from "../create.module.css";

const SOURCES = {
  website: {
    icon: Link2,
    label: "Website URL",
    placeholder: "Paste your website or product URL",
  },
  product: {
    icon: Package,
    label: "Product description",
    placeholder: "Describe your product, add photos, or do both.",
  },
};

/** An attached image. Its preview address is made here and released with the thumbnail. */
function Thumb({ file, onRemove }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  return (
    <li className={styles.thumb}>
      {url ? <img src={url} alt="" /> : null}
      <button type="button" aria-label={`Remove ${file.name}`} onClick={onRemove}>
        <X size={12} />
      </button>
    </li>
  );
}

/**
 * The composer: a website address or a written brief, the images attached to
 * it, and the row of controls under them.
 * `model` is the Model control, drawn at the right of that row.
 * `message` is { kind: "error" | "notice", text } shown under the box.
 */
export default function Composer({
  mode,
  modes = [],
  onMode,
  imageLimit = 8,
  text,
  onText,
  attachments,
  onAttach,
  onRemove,
  settings,
  onOpenSettings,
  model,
  message,
  disabled,
  onSubmit,
  inputRef,
}) {
  const picker = useRef(null);
  const area = useRef(null);
  const { icon: Icon, label, placeholder } = SOURCES[mode] ?? SOURCES.website;
  const product = mode === "product";

  // The brief's field grows with its text, up to its maximum height.
  useEffect(() => {
    const node = area.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [text, mode]);

  return (
    <div className={styles.composerWrap}>
      <form
        noValidate
        className={styles.box}
        onSubmit={onSubmit}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onAttach(Array.from(event.dataTransfer.files));
        }}
      >
        {modes.length > 0 ? (
          <div role="group" aria-label="Video source" className={styles.chips}>
            {modes.map(({ value, label: modeLabel, icon: ModeIcon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                className={styles.chip}
                onClick={() => onMode?.(value)}
              >
                <ModeIcon size={16} aria-hidden="true" />
                {modeLabel}
              </button>
            ))}
          </div>
        ) : null}

        <label className={styles.field}>
          <Icon size={20} aria-hidden="true" />
          {product ? (
            <textarea
              ref={(node) => {
                area.current = node;
                inputRef.current = node;
              }}
              rows={2}
              aria-label={label}
              placeholder={placeholder}
              maxLength={PROMPT.max}
              value={text}
              onChange={(event) => onText(event.target.value)}
              className={styles.fieldArea}
            />
          ) : (
            <input
              ref={inputRef}
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoComplete="url"
              spellCheck={false}
              aria-label={label}
              placeholder={placeholder}
              value={text}
              onChange={(event) => onText(event.target.value)}
              className={styles.fieldInput}
            />
          )}
        </label>

        {attachments.length > 0 ? (
          <ul className={styles.thumbs} aria-label="Attached images">
            {attachments.map((file, index) => (
              <Thumb
                key={`${file.name}-${index}`}
                file={file}
                onRemove={() => onRemove(index)}
              />
            ))}
          </ul>
        ) : null}

        <div className={styles.toolbar}>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              onAttach(Array.from(event.target.files));
              event.target.value = "";
            }}
          />
          <button
            type="button"
            aria-label="Add images"
            title="Add images"
            disabled={attachments.length >= imageLimit}
            className={cn(styles.tool, styles.toolIcon)}
            onClick={() => picker.current.click()}
          >
            <Plus size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`Settings: ${settings.duration} seconds, ${settings.aspectRatio}`}
            className={styles.tool}
            onClick={onOpenSettings}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className={styles.toolLabel}>Settings</span>
            <span className={styles.toolNote}>
              {settings.duration}s · {settings.aspectRatio}
            </span>
          </button>

          <div className="ml-auto">{model}</div>

          <button type="submit" disabled={disabled} className={styles.make}>
            Make Video
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </form>

      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          data-kind={message.kind}
          className={styles.message}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
