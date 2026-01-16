import React, { useState } from "react";

export default function ProjectCard({ title, subtitle, Icon, Modal }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="rounded-2xl ring-1 ring-slate-200 bg-white shadow-sm overflow-hidden">
            <button
                onClick={() => setOpen(true)}
                className="w-full flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition"
            >
                {Icon ? <Icon className="w-6 h-6 shrink-0" /> : null}
                <div className="text-left">
                    <div className="font-semibold text-slate-900">{title}</div>
                    {subtitle ? <div className="text-sm text-slate-600">{subtitle}</div> : null}
                </div>
            </button>
            {Modal ? <Modal open={open} onClose={() => setOpen(false)} /> : null}
        </div>
    );
}
