import React, { useEffect, useRef } from "react";
import { SearchBox } from "./SearchBox";
export const UniversalCommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node || !open) return;
    const previous = document.activeElement as HTMLElement | null;
    node.showModal();
    node.querySelector<HTMLInputElement>("input")?.focus();
    return () => {
      node.close();
      previous?.focus();
    };
  }, [open]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="tool-search-title"
      className="tool-search-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 id="tool-search-title" className="font-semibold text-lg">
            Find your next tool
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="discovery-filter"
          >
            Close
          </button>
        </div>
        {open && <SearchBox autoFocus onNavigate={onClose} />}
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Use ↑ ↓ to choose, Enter to open, and Escape to dismiss suggestions.
        </p>
      </div>
    </dialog>
  );
};
