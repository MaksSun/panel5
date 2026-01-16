import React from "react";
import FullScreenModal from "../components/FullScreenModal";

export default function LabsModal({ open, onClose }) {
    return (
        <FullScreenModal open={open} onClose={onClose} title="Онлайн лаборатории">
            <div className="p-6">
                <p className="text-slate-700">Онлайн-лабы — позже подключим.</p>
            </div>
        </FullScreenModal>
    );
}
