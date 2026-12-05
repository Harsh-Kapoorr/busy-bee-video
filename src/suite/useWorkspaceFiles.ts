import { useEffect, useState, type RefObject } from "react";
import { takeIncomingFile } from "./fileHandoff";
import { loadPdfLib } from "./suiteUtils";
function setText(input: HTMLTextAreaElement, text: string) {
  Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  )!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
export async function loadIntoWorkspace(root: HTMLElement, file: File) {
  const input = root.querySelector<HTMLInputElement>("input[type=file]");
  if (input) {
    const data = new DataTransfer();
    data.items.add(file);
    input.files = data.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  const text = root.querySelector<HTMLTextAreaElement>(
    "textarea:not([readonly])",
  );
  if (text) {
    setText(text, await file.text());
    return;
  }
  throw new Error("Choose your file in the tool below.");
}
export function useWorkspaceFiles(root: RefObject<HTMLDivElement | null>) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [canSample, setCanSample] = useState(false);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let pending: File | null = null;
    let stopped = false;
    const apply = () => {
      const input = node.querySelector("input[type=file]");
      setCanSample(!!input);
      if (
        !pending ||
        !node.querySelector("input[type=file],textarea:not([readonly])")
      )
        return;
      const file = pending;
      pending = null;
      loadIntoWorkspace(node, file)
        .then(() => {
          if (!stopped) setMessage(`${file.name} is ready in your tool.`);
        })
        .catch((e) => {
          if (!stopped) setError(e.message);
        });
    };
    const observer = new MutationObserver(apply);
    observer.observe(node, { childList: true, subtree: true });
    takeIncomingFile()
      .then((file) => {
        if (!stopped) {
          pending = file;
          apply();
        }
      })
      .catch((e) => {
        if (!stopped) setError(e.message || "Choose your file again.");
      });
    apply();
    const onError = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      setError(
        event.reason instanceof Error
          ? event.reason.message
          : "The operation failed. Please check your input and try again.",
      );
    };
    window.addEventListener("unhandledrejection", onError);
    return () => {
      stopped = true;
      observer.disconnect();
      window.removeEventListener("unhandledrejection", onError);
    };
  }, [root]);
  async function sample() {
    try {
      setError("");
      const node = root.current;
      const input = node?.querySelector<HTMLInputElement>("input[type=file]");
      if (!input || !node) return;
      const accept = input.accept;
      let file: File;
      if (accept.includes("pdf")) {
        const { PDFDocument, StandardFonts } = await loadPdfLib();
        const doc = await PDFDocument.create();
        const font = await doc.embedFont(StandardFonts.Helvetica);
        doc.addPage().drawText("Busy Bee sample document - page one", { font });
        doc.addPage().drawText("Busy Bee sample document - page two", { font });
        file = new File(
          [new Uint8Array(await doc.save())],
          "busybee-sample.pdf",
          { type: "application/pdf" },
        );
      } else if (accept.includes("audio")) {
        const samples = 24000;
        const bytes = new ArrayBuffer(44 + samples * 2);
        const v = new DataView(bytes);
        const str = (at: number, s: string) =>
          [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
        str(0, "RIFF");
        v.setUint32(4, 36 + samples * 2, true);
        str(8, "WAVEfmt ");
        v.setUint32(16, 16, true);
        v.setUint16(20, 1, true);
        v.setUint16(22, 1, true);
        v.setUint32(24, 24000, true);
        v.setUint32(28, 48000, true);
        v.setUint16(32, 2, true);
        v.setUint16(34, 16, true);
        str(36, "data");
        v.setUint32(40, samples * 2, true);
        for (let i = 0; i < samples; i++)
          v.setInt16(
            44 + i * 2,
            Math.sin((i / 24000) * Math.PI * 880) * 5000,
            true,
          );
        file = new File([bytes], "busybee-sample.wav", { type: "audio/wav" });
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#1048ac";
        ctx.fillRect(0, 0, 640, 480);
        ctx.fillStyle = "#FACC15";
        ctx.fillRect(50, 50, 540, 380);
        ctx.fillStyle = "#0b1220";
        ctx.font = "bold 40px sans-serif";
        ctx.fillText("Busy Bee sample", 100, 250);
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) =>
            b ? resolve(b) : reject(new Error("Could not create sample.")),
          ),
        );
        file = new File([blob], "busybee-sample.png", { type: "image/png" });
      }
      if (input.multiple && accept.includes("pdf")) {
        const data = new DataTransfer();
        data.items.add(file);
        data.items.add(
          new File([file], "busybee-sample-2.pdf", { type: file.type }),
        );
        input.files = data.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } else await loadIntoWorkspace(node, file);
      setMessage(
        "Sample loaded. Adjust the settings, check the result, and download when ready.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the sample.");
    }
  }
  return { message, error, setError, canSample, sample, clearMessages:()=>{setError('');setMessage('');} };
}
