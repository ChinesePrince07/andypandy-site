"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

async function uploadToR2(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload-blob/", { method: "POST", body: form });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

interface Props {
  slug: string;
  initialTitle: string;
  initialDate: string;
  initialDescription: string;
  initialContent: string;
  initialPinned: boolean;
  initialKind: "blog" | "essay";
  initialTheme: string;
  initialSeries: string;
  initialSeriesPart?: number;
  initialDek: string;
}

function parseDate(dateStr: string) {
  if (!dateStr) return { date: "", time: "" };
  if (dateStr.includes("T")) {
    const [d, rest] = dateStr.split("T");
    return { date: d, time: rest?.replace(/Z$/, "").slice(0, 5) || "" };
  }
  if (dateStr.includes(" ") && dateStr.includes(":")) {
    const [d, t] = dateStr.split(" ");
    return { date: d, time: t.slice(0, 5) };
  }
  return { date: dateStr.slice(0, 10), time: "" };
}

function combineDateTime(date: string, time: string) {
  if (!time) return date;
  return `${date}T${time}`;
}

export default function EditForm({
  slug,
  initialTitle,
  initialDate,
  initialDescription,
  initialContent,
  initialPinned,
  initialKind,
  initialTheme,
  initialSeries,
  initialSeriesPart,
  initialDek,
}: Props) {
  const parsed = parseDate(initialDate);
  const [title, setTitle] = useState(initialTitle);
  const [date, setDate] = useState(parsed.date);
  const [time, setTime] = useState(parsed.time);
  const [description, setDescription] = useState(initialDescription);
  const [content, setContent] = useState(initialContent);
  const [pinned, setPinned] = useState(initialPinned);
  const [kind, setKind] = useState<"blog" | "essay">(initialKind);
  const [theme, setTheme] = useState(initialTheme);
  const [series, setSeries] = useState(initialSeries);
  const [seriesPart, setSeriesPart] = useState(
    initialSeriesPart?.toString() ?? "",
  );
  const [dek, setDek] = useState(initialDek);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const res = await fetch(`/api/admin/posts/${slug}/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        date: combineDateTime(date, time),
        description,
        content,
        pinned,
        kind,
        theme,
        series,
        seriesPart,
        dek,
      }),
    });

    if (res.ok) {
      router.push(kind === "essay" ? `/essays/${slug}` : `/blog/${slug}`);
    } else {
      setMessage("Failed to save");
      setSaving(false);
    }
  }

  const uploadFile = useCallback(async (file: File) => {
    setUploading(true);
    setMessage("");

    try {
      const blob = await uploadToR2(file);

      const url = blob.url;
      const isVideo = /\.(mp4|mov|webm|ogg)$/i.test(file.name);
      const isImage = /\.(jpe?g|png|gif|webp|svg)$/i.test(file.name);

      let markdown: string;
      if (isVideo) {
        markdown = `<video src="${url}" controls style="max-width: 50%; height: auto;"></video>`;
      } else if (isImage) {
        markdown = `<img src="${url}" alt="${file.name}" style="max-width: 50%; height: auto;" />`;
      } else {
        markdown = `[${file.name}](${url})`;
      }

      // Insert at cursor position or append
      const ta = textareaRef.current;
      if (ta) {
        const start = ta.selectionStart;
        const before = content.slice(0, start);
        const after = content.slice(ta.selectionEnd);
        const newContent = before + (before.endsWith("\n") || before === "" ? "" : "\n\n") + markdown + "\n" + after;
        setContent(newContent);
        // Restore cursor after inserted text
        requestAnimationFrame(() => {
          const pos = (before + (before.endsWith("\n") || before === "" ? "" : "\n\n") + markdown + "\n").length;
          ta.selectionStart = ta.selectionEnd = pos;
          ta.focus();
        });
      } else {
        setContent((c) => c + "\n\n" + markdown + "\n");
      }

      setMessage("Uploaded");
    } catch (err) {
      setMessage(`Upload failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    setUploading(false);
  }, [content]);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = "";
  }

  // Handle paste with images
  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData.items;
    for (const item of items) {
      if (item.type.startsWith("image/") || item.type.startsWith("video/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          uploadFile(file);
          return;
        }
      }
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="headline text-[30px]">Edit Post</h1>
        <Link
          href="/admin"
          className="text-sm text-faint hover:text-accent"
        >
          Back to admin
        </Link>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-muted mb-1">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Time
            </label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Slug
            </label>
            <input
              type="text"
              value={slug}
              disabled
              className="w-full border border-rule bg-wash px-4 py-2.5 text-sm text-faint"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Pin
            </label>
            <button
              type="button"
              onClick={() => setPinned(!pinned)}
              aria-pressed={pinned}
              className={`w-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                pinned
                  ? "border-ink bg-ink text-paper"
                  : "border-rule bg-paper text-muted hover:border-accent"
              }`}
            >
              {pinned ? "Pinned" : "Not pinned"}
            </button>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1">
              Kind
            </label>
            <button
              type="button"
              onClick={() => setKind(kind === "essay" ? "blog" : "essay")}
              aria-label={`Post kind: ${kind === "essay" ? "Essay" : "Blog post"}`}
              aria-pressed={kind === "essay"}
              className={`w-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                kind === "essay"
                  ? "border-ink bg-ink text-paper"
                  : "border-rule bg-paper text-muted hover:border-accent"
              }`}
            >
              {kind === "essay" ? "Essay" : "Blog post"}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        {kind === "essay" && (
          <div className="space-y-4 border-l-2 border-rule pl-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="essay-theme"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Theme
                </label>
                <input
                  id="essay-theme"
                  type="text"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="Death"
                  className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="essay-series"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Series
                </label>
                <input
                  id="essay-series"
                  type="text"
                  value={series}
                  onChange={(e) => setSeries(e.target.value)}
                  placeholder="Death"
                  className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="essay-series-part"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Series part
                </label>
                <input
                  id="essay-series-part"
                  type="number"
                  min="1"
                  step="1"
                  value={seriesPart}
                  onChange={(e) => setSeriesPart(e.target.value)}
                  placeholder="1"
                  className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="essay-dek"
                className="block text-xs font-medium text-muted mb-1"
              >
                Dek
              </label>
              <input
                id="essay-dek"
                type="text"
                value={dek}
                onChange={(e) => setDek(e.target.value)}
                placeholder="One-line subtitle (falls back to description)"
                className="w-full border border-rule px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-muted">
              Content (Markdown)
            </label>
            <div className="flex items-center gap-2">
              {uploading && (
                <span className="text-xs text-faint">Uploading...</span>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1 border border-rule px-2.5 py-1 text-xs font-medium text-muted hover:border-accent hover:text-accent disabled:opacity-50"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Upload
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
          </div>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`relative border transition-colors ${
              dragOver
                ? "border-ink bg-wash"
                : "border-rule"
            }`}
          >
            {dragOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-wash z-10 pointer-events-none">
                <span className="text-sm font-medium text-muted">Drop to upload</span>
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onPaste={handlePaste}
              rows={20}
              className="w-full px-4 py-3 text-sm font-mono leading-relaxed focus:border-accent focus:outline-none resize-y border-0"
            />
          </div>
          <p className="text-xs text-faint mt-1">
            Drop or paste images/videos to upload. Supports jpg, png, gif, webp, mp4, mov, webm.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          {message && (
            <span
              className={`text-sm ${
                message === "Saved" || message === "Uploaded"
                  ? "text-accent"
                  : "text-accent"
              }`}
            >
              {message}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
