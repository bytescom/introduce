"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Link2, Package, Plus, SlidersHorizontal, X, Zap } from "lucide-react";
import { createProject } from "@/features/projects/data/sampleProjects";
import { useProjects } from "@/store";
import { websiteUrl } from "@/lib/url";
import styles from "./VideoComposer.module.css";

const modes = {
  Website: {
    icon: Link2,
    placeholder: "Paste your website or product URL",
    limit: 2,
  },
  Product: {
    icon: Package,
    placeholder: "Describe your product, add photos, or do both.",
    limit: 8,
  },
};

function Photo({ file, remove }) {
  const image = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <button type="button" className={styles.photo} onClick={remove} aria-label={`Remove ${file.name}`}>
      <img ref={image} alt="" />
      <X size={15} />
    </button>
  );
}

export default function VideoComposer() {
  const [mode, setMode] = useState("Website");
  const [drafts, setDrafts] = useState({
    Website: { text: "", photos: [] },
    Product: { text: "", photos: [] },
  });
  const [duration, setDuration] = useState("10s");
  const [ratio, setRatio] = useState("16:9");
  const [model, setModel] = useState("Auto");
  const [settings, setSettings] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { addProject } = useProjects();
  const picker = useRef(null);
  const review = useRef(null);
  const { icon: Icon, placeholder, limit } = modes[mode];
  const { text, photos } = drafts[mode];
  const website = mode === "Website";
  const source = website ? websiteUrl(text.trim()) : text.trim();

  function update(changes) {
    setDrafts((current) => ({ ...current, [mode]: { ...current[mode], ...changes } }));
    setError("");
  }

  function attach(files) {
    const images = Array.from(files);
    if (images.some((file) => !file.type.startsWith("image/"))) {
      setError("Choose image files only.");
    } else if (images.length + photos.length > limit) {
      setError(`You can add up to ${limit} images in ${mode} mode.`);
    } else {
      update({ photos: [...photos, ...images] });
    }
  }

  function submit(event) {
    event.preventDefault();
    if (website && !source) {
      setError("Enter a website address, such as example.com.");
      return;
    }
    review.current.showModal();
  }

  /** Opens the studio, where the new project starts generating at once. */
  function create() {
    review.current.close();
    const project = addProject(
      createProject({
        mode: "motion",
        source,
        settings: { duration: Number(duration.replace("s", "")), aspectRatio: ratio },
      }),
    );
    router.push(`/projects/${project.id}`);
  }

  return (
    <div className={styles.composer}>
      <form className={styles.box} onSubmit={submit}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          attach(event.dataTransfer.files);
        }}>
        <div role="group" aria-label="Video source" className={styles.switcher}>
          {Object.entries(modes).map(([name, { icon: Symbol }]) => (
            <button key={name} type="button" aria-pressed={name === mode} onClick={() => {
              setMode(name);
              setError("");
            }}>
              <Symbol size={16} /> {name}
            </button>
          ))}
        </div>
        <label className={styles.field}>
          <Icon size={20} />
          {website ? (
            <input aria-label="Website URL" inputMode="url" autoCapitalize="none" spellCheck={false}
              placeholder={placeholder} value={text} onChange={(e) => update({ text: e.target.value })} />
          ) : (
            <textarea rows={2} aria-label="Product description" placeholder={placeholder}
              value={text} onChange={(e) => update({ text: e.target.value })} />
          )}
        </label>
        {photos.length > 0 && (
          <div className={styles.photos}>
            {photos.map((file, index) => (
              <Photo key={index} file={file} remove={() => update({ photos: photos.filter((_, i) => i !== index) })} />
            ))}
          </div>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}

        <div className={styles.toolbar}>
          <input hidden type="file" multiple accept="image/*" ref={picker} onChange={(event) => {
            attach(event.target.files);
            event.target.value = "";
          }} />
          <button type="button" aria-label="Add images" title="Add images" disabled={photos.length >= limit}
            onClick={() => picker.current.click()} className={styles.add}>
            <Plus size={18} />
          </button>
          <button type="button" aria-label={`Settings, ${duration}, ${ratio}`} aria-expanded={settings}
            onClick={() => setSettings(!settings)}>
            <SlidersHorizontal size={16} /> <span>Settings</span> <small>{duration} · {ratio}</small>
          </button>
          <label className={styles.model}>
            <Zap size={16} /><span>{model === "Auto" ? "Model" : model}</span>
            <select aria-label="Model profile" value={model} onChange={(event) => setModel(event.target.value)}>
              {["Auto", "Balanced", "Flagship"].map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <button type="submit" className={styles.make} disabled={!text.trim() && (website || !photos.length)}>
            Make Video <ArrowRight size={17} />
          </button>
        </div>
        {settings && (
          <div className={styles.settings}>
            <label>Duration
              <select value={duration} onChange={(e) => setDuration(e.target.value)}>
                {["10s", "15s", "30s", "45s"].map((time) => <option key={time}>{time}</option>)}
              </select>
            </label>
            <label>Aspect ratio
              <select value={ratio} onChange={(e) => setRatio(e.target.value)}>
                {["16:9", "9:16", "1:1"].map((size) => <option key={size}>{size}</option>)}
              </select>
            </label>
          </div>
        )}
      </form>

      <dialog ref={review} className={styles.review} aria-labelledby="video-review-title">
        <h2 id="video-review-title">Your video brief</h2>
        <p>{mode} · {duration} · {ratio} · {model}</p>
        {source && <p>{source}</p>}
        {photos.length > 0 && <p>{photos.map((file) => file.name).join(", ")}</p>}
        <p>Preview build: the studio opens with sample content until generation is connected.</p>
        <div className={styles.reviewActions}>
          <button type="button" onClick={() => review.current.close()}>Back to editing</button>
          <button type="button" className={styles.reviewCreate} onClick={create}>Create video</button>
        </div>
      </dialog>
    </div>
  );
}
