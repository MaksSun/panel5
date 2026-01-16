// src/components/FullScreenModal.jsx
import React, { useEffect, useRef } from "react";

export default function FullScreenModal({ open, onClose, title, children }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleBackdrop = (e) => {
    // Закрываем ТОЛЬКО если клик был вне панели
    if (panelRef.current && !panelRef.current.contains(e.target)) {
      onClose?.();
    }
  };

  return (
    <div className="fixed inset-0 z-[110]" onPointerDown={handleBackdrop}>
      {/* затемнение */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />
      {/* панель */}
      <div className="relative z-10 flex min-h-full items-center justify-center p-4">
        <div
          ref={panelRef}
          className="w-full max-w-6xl max-h-[92vh] overflow-hidden rounded-2xl
                     bg-white shadow-2xl ring-1 ring-black/5 flex flex-col"
        >
          <div className="sticky top-0 flex items-center justify-between px-6 py-4
                          border-b border-slate-200 bg-white/90 backdrop-blur">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              onClick={onClose}
              className="text-2xl leading-none text-slate-500 hover:text-slate-900"
              aria-label="Закрыть"
            >
              ×
            </button>
          </div>
          <div className="flex-1 overflow-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}
