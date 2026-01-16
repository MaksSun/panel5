import React, { useEffect } from "react";

function cx(...a) { return a.filter(Boolean).join(" "); }

export default function FullScreenModal({ open, onClose, title, children, className = "" }) {
    useEffect(() => {
        function onEsc(e) { if (e.key === "Escape") onClose?.(); }
        if (open) document.addEventListener("keydown", onEsc);
        return () => document.removeEventListener("keydown", onEsc);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[100]">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onMouseDown={onClose} />
            <div className="relative z-10 flex min-h-full items-center justify-center p-4">
                <div
                    className={cx(
                        "w-full max-w-5xl rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-black/5 overflow-hidden",
                        className
                    )}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
                        <h3 className="text-xl font-bold">{title}</h3>
                        <button onClick={onClose} className="text-3xl leading-none text-slate-500 hover:text-slate-900">×</button>
                    </div>
                    <div className="max-h-[75vh] overflow-auto">{children}</div>
                </div>
            </div>
        </div>
    );
}
