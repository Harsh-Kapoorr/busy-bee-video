import React, { useEffect, useRef, useState } from "react";
import { getAllUnifiedTools } from "@/data/industry-pillars";
import { formatBytes, getBasePath } from "./suiteUtils";
import { clearExpiredHandoffs, navigateWithFile } from "./fileHandoff";
export function getFileActions(
  file: Pick<File, "name" | "type">,
): { kind: string; ids: string[] } | null {
  const ext = file.name.split(".").at(-1)?.toLowerCase();
  if (ext === "pdf" || file.type === "application/pdf")
    return {
      kind: "PDF",
      ids: [
        "compress-pdf",
        "merge-pdf",
        "split-pdf",
        "sign-pdf",
        "pdf-to-image",
      ],
    };
  if (["png", "jpg", "jpeg", "webp"].includes(ext || ""))
    return {
      kind: "Image",
      ids: [
        "compress-image",
        "convert-image",
        "screenshot-studio",
        "grid-slicer",
        "images-to-pdf",
        "strip-image-exif",
      ],
    };
  if (
    ["mp4", "mov", "webm", "mkv", "avi", "wmv", "flv", "ts"].includes(
      ext || "",
    ) ||
    file.type.startsWith("video/")
  )
    return {
      kind: "Video",
      ids: ["compress", "trim", "convert", "resize-crop", "blur-video", "gif"],
    };
  if (
    ["mp3", "wav", "m4a", "ogg", "flac", "aac"].includes(ext || "") ||
    file.type.startsWith("audio/")
  )
    return { kind: "Audio", ids: ["audio-trimmer", "audiogram-maker"] };
  if (ext === "svg")
    return { kind: "SVG image", ids: ["convert-image", "hash-uuid-generator"] };
  if (["gif", "avif", "bmp"].includes(ext || ""))
    return {
      kind: "Image",
      ids: ["convert-image", "resize-crop-image", "hash-uuid-generator"],
    };
  if (["json", "csv", "tsv", "yaml", "yml", "md", "txt"].includes(ext || "")) {
    const ids =
      ext === "json"
        ? ["json-formatter", "yaml-json-converter", "csv-json-converter"]
        : ["yaml", "yml"].includes(ext || "")
          ? ["yaml-json-converter"]
          : ext === "csv"
            ? ["csv-cleaner", "csv-json-converter"]
            : ext === "md"
              ? ["markdown-to-pdf", "thread-splitter"]
              : ["thread-splitter", "text-diff-checker", "hash-uuid-generator"];
    return { kind: "Text / data", ids };
  }
  return null;
}
export const DropAnythingRouter: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    clearExpiredHandoffs().catch(() => {});
  }, []);
  const detected = file ? getFileActions(file) : null;
  function choose(f?: File) {
    setError("");
    setFile(null);
    if (!f) return;
    if (!getFileActions(f)) {
      setError(
        "This file type is not supported here. Choose a PDF, image, video, audio, JSON, CSV, YAML, Markdown, or text file.",
      );
      return;
    }
    setFile(f);
  }
  return (
    <div
      className={compact ? "space-y-3" : "apple-card rounded-2xl p-5 space-y-4"}
    >
      {!compact && (
        <h2 className="text-lg font-semibold">Start with your file</h2>
      )}
      <input
        ref={input}
        type="file"
        aria-label="Choose a file for a tool"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={busy}
        className={`file-router-drop ${dragging ? "is-dragging" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files[0]);
        }}
      >
        Choose a file{" "}
        <span className="font-normal">or drop it here to find a tool</span>
      </button>
      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
        Your file stays on your device. Choose a tool to get started.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {detected && file && (
        <div className="studio-panel rounded-xl p-4 space-y-3">
          <div className="flex gap-3 justify-between text-sm min-w-0">
            <p className="break-all">
              {file.name} · {formatBytes(file.size)} · {detected.kind}
            </p>
            <button
              className="shrink-0 underline"
              onClick={() => {
                setFile(null);
                setError("");
              }}
              type="button"
            >
              Clear
            </button>
          </div>
          <p className="text-sm font-semibold">
            Choose what to do with this file
          </p>
          <div className="flex gap-2 flex-wrap">
            {detected.ids
              .map((id) =>
                getAllUnifiedTools(getBasePath()).find((t) => t.id === id),
              )
              .filter((t) => !!t)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="discovery-filter"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      await navigateWithFile(file, t.href);
                    } catch {
                      setError(
                        "Could not pass this file to the tool. Please open the tool and choose your file there.",
                      );
                      setBusy(false);
                    }
                  }}
                >
                  {t.name}
                </button>
              ))}
          </div>
          {busy && (
            <p role="status" className="text-sm">
              Opening your tool…
            </p>
          )}
        </div>
      )}
    </div>
  );
};
