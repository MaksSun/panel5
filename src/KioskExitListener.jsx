// src/KioskExitListener.jsx
import { useEffect, useState } from "react";

export default function KioskExitListener() {
    const [open, setOpen] = useState(false);
    const [pin, setPin] = useState("");
    const [err, setErr] = useState("");

    useEffect(() => {
        // Показать модалку, когда main отправит событие (Ctrl+Alt+Shift+K)
        window.kiosk?.onExitPrompt(() => setOpen(true));
    }, []);

    const submit = async () => {
        const ok = await window.kiosk?.tryExit(pin);
        if (!ok) { setErr("Неверный PIN"); setPin(""); }
        // если PIN верный — приложение завершится из main.cjs
    };

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center">
            <div className="bg-white rounded-xl p-6 w-[320px] shadow-2xl">
                <h3 className="font-semibold text-slate-900 mb-2">Выход из киоска</h3>
                <input
                    type="password"
                    className="w-full border rounded px-3 py-2 outline-none ring-1 ring-slate-300 focus:ring-sky-500"
                    value={pin}
                    onChange={e => setPin(e.target.value)}
                    placeholder="PIN"
                    autoFocus
                />
                {err && <div className="text-red-600 text-sm mt-1">{err}</div>}
                <div className="mt-3 flex gap-2 justify-end">
                    <button onClick={() => { setOpen(false); setErr(""); setPin(""); }} className="px-3 py-1 rounded bg-slate-100">
                        Отмена
                    </button>
                    <button onClick={submit} className="px-3 py-1 rounded bg-sky-600 text-white">
                        Выйти
                    </button>
                </div>
            </div>
        </div>
    );
}
