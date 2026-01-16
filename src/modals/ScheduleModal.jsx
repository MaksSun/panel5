// src/modals/ScheduleModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import { loadScheduleFromHtml, SCHEDULE_HTML_PATH } from "../schedule/scheduleParser";
import ScheduleTable from "../schedule/ScheduleTable";

function cx(...a) { return a.filter(Boolean).join(" "); }

// Пастельные палитры по сезонам
function seasonFor(month) {
    // 0-11
    if ([2, 3, 4].includes(month)) return { c1: "#e3ffe7", c2: "#d9f4ff", c3: "#f5e6ff" }; // весна
    if ([5, 6, 7].includes(month)) return { c1: "#fff7d6", c2: "#ffd6e7", c3: "#d6f7ff" }; // лето
    if ([8, 9, 10].includes(month)) return { c1: "#ffe8cc", c2: "#ffd6d1", c3: "#e6f0ff" }; // осень
    return { c1: "#e9efff", c2: "#f2fbff", c3: "#f7f7ff" };                               // зима
}

export default function ScheduleModal({ open, onClose }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [data, setData] = useState(null); // { classes, byGrade }
    const [grade, setGrade] = useState("5");
    const [klass, setKlass] = useState("");
    const [highlightTime, setHighlightTime] = useState(""); // HH:MM, пусто = «сейчас»

    const { c1, c2, c3 } = seasonFor(new Date().getMonth());

    useEffect(() => {
        if (!open) return;
        setLoading(true);
        setError("");
        console.groupCollapsed("[Расписание] Старт загрузки");
        loadScheduleFromHtml(SCHEDULE_HTML_PATH)
            .then(d => {
                setData(d);
                const firstGrade = ["5", "6", "7", "8", "9", "10", "11"].find(g => d.byGrade[g]?.length);
                const g = firstGrade || "5";
                setGrade(g);
                setKlass(d.byGrade[g]?.[0] || "");
                console.log("Итог:", { firstGrade: g, firstClass: d.byGrade[g]?.[0], totalClasses: Object.keys(d.classes).length });
            })
            .catch(e => {
                setError(e?.message || "Не удалось загрузить расписание.");
                console.error("[Расписание] Ошибка:", e, e?._debugTried);
            })
            .finally(() => {
                setLoading(false);
                console.groupEnd();
            });
    }, [open]);

    const classList = useMemo(() => data?.byGrade?.[grade] || [], [data, grade]);
    const selected = useMemo(() => (klass && data?.classes?.[klass]) || null, [klass, data]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[100]">
            {/* мягкая подложка */}
            <div className="absolute inset-0" onMouseDown={onClose}
                style={{ background: "linear-gradient(120deg, rgba(0,0,0,.35), rgba(0,0,0,.45))" }} />
            <div className="relative z-10 flex min-h-full items-center justify-center p-4" onMouseDown={(e) => e.stopPropagation()}>
                {/* Градиентная рамка */}
                <div
                    className="rounded-3xl p-[1px] w-full max-w-[1200px] max-h-[90vh] overflow-hidden shadow-2xl"
                    style={{
                        background: `linear-gradient(135deg, ${c1}, ${c2}, ${c3})`,
                        backgroundSize: "200% 200%",
                        animation: "gradMove 18s ease-in-out infinite"
                    }}
                >
                    {/* Белая «стеклянная» подложка */}
                    <div className="rounded-[calc(1.5rem-1px)] bg-white/90 backdrop-blur supports-[backdrop-filter]:backdrop-blur-xl text-slate-900 overflow-hidden">
                        {/* заголовок */}
                        <div
                            className="px-6 py-4 border-b border-slate-200 relative"
                            style={{
                                background: `linear-gradient(135deg, ${c1} 0%, ${c2} 50%, ${c3} 100%)`,
                                backgroundSize: "200% 200%",
                                animation: "gradMove 16s ease-in-out infinite"
                            }}
                        >
                            <div className="relative z-10 flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900/90">Расписание учебных занятий</h2>
                                    <p className="text-slate-600 text-sm">Источник: <code className="text-slate-700">/public/data/Расписание по классам.html</code></p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="text-3xl leading-none text-slate-600 hover:text-slate-900 transition"
                                    aria-label="Закрыть"
                                >
                                    ×
                                </button>
                            </div>

                            {/* лёгкая мерцалка снизу */}
                            <div className="absolute inset-x-0 bottom-0 h-px"
                                style={{
                                    background: `linear-gradient(to right, transparent, ${c2}, ${c3}, transparent)`,
                                    opacity: .8
                                }} />
                        </div>

                        {/* фоновые «блики» */}
                        <div className="pointer-events-none absolute -z-10">
                            {/* пусто, оставлено на будущее */}
                        </div>

                        {/* контент со скроллом */}
                        <div className="px-6 pt-4 space-y-4 overflow-y-auto max-h-[calc(90vh-72px)]">
                            {/* статус */}
                            <div className="text-xs text-slate-500">
                                {loading ? "Загружаем HTML…" :
                                    error ? <span className="text-red-600">Ошибка: {error}</span> :
                                        data ? <>Найдено классов: <b>{Object.keys(data.classes).length}</b>. Параллели: {Object.keys(data.byGrade || {}).join(", ") || "—"}.</>
                                            : "—"}
                            </div>

                            {/* тестовое время */}
                            <div className="flex flex-wrap items-center gap-3">
                                <label className="text-sm text-slate-700">Время для подсветки:</label>
                                <input
                                    type="time"
                                    step={60}
                                    value={highlightTime}
                                    onChange={(e) => setHighlightTime(e.target.value)}
                                    className="px-3 py-2 rounded-xl text-sm outline-none transition ring-1 ring-slate-300 focus:ring-2"
                                    style={{
                                        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`,
                                        boxShadow: "0 1px 0 rgba(0,0,0,.03) inset"
                                    }}
                                />
                                {highlightTime && (
                                    <button
                                        onClick={() => setHighlightTime("")}
                                        className="px-3 py-2 rounded-xl text-sm text-white shadow hover:shadow-md transition"
                                        style={{ background: `linear-gradient(135deg, ${c2}, ${c3})` }}
                                        title="Вернуться к реальному времени"
                                    >
                                        Сейчас
                                    </button>
                                )}
                                <span className="text-xs text-slate-500">Пусто = текущее время устройства</span>
                            </div>

                            {/* параллели */}
                            <div className="flex flex-wrap gap-2">
                                {["5", "6", "7", "8", "9", "10", "11"].map(g => (
                                    <button
                                        key={g}
                                        onClick={() => { setGrade(g); setKlass(""); }}
                                        className={cx(
                                            "px-3 py-1.5 rounded-xl text-sm ring-1 transition shadow-sm hover:shadow",
                                            grade === g ? "text-slate-900" : "text-slate-700"
                                        )}
                                        style={{
                                            background: grade === g
                                                ? `linear-gradient(135deg, ${c1}, ${c2})`
                                                : `linear-gradient(135deg, #f8fafc, #f1f5f9)`,
                                            borderColor: "rgba(15,23,42,.08)"
                                        }}
                                    >
                                        {g} класс
                                    </button>
                                ))}
                            </div>

                            {/* список классов */}
                            <div className="flex flex-wrap gap-2 min-h-[32px]">
                                {loading
                                    ? <div className="text-slate-500">Загружаем…</div>
                                    : error
                                        ? <div className="text-red-600">Нет данных из-за ошибки.</div>
                                        : classList.length
                                            ? classList.map(k => (
                                                <button
                                                    key={k}
                                                    onClick={() => setKlass(k)}
                                                    className={cx(
                                                        "px-3 py-1.5 rounded-full text-sm ring-1 transition shadow-sm hover:shadow",
                                                        klass === k ? "text-slate-900" : "text-slate-800/80"
                                                    )}
                                                    style={{
                                                        background: klass === k
                                                            ? `linear-gradient(135deg, ${c2}, ${c3})`
                                                            : `linear-gradient(135deg, #f0fdf4, #ecfeff)`,
                                                        borderColor: "rgba(15,23,42,.06)"
                                                    }}
                                                >
                                                    {k}
                                                </button>
                                            ))
                                            : <div className="text-slate-500">Нет данных для выбранной параллели.</div>
                                }
                            </div>

                            {/* таблица */}
                            <div className="pb-6 overflow-x-auto">
                                {selected
                                    ? <ScheduleTable data={selected} highlightHHMM={highlightTime} />
                                    : (!loading && !error) ? <div className="text-slate-500">Выберите класс выше</div> : null}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Локальный CSS для анимаций */}
            <style>{`
        @keyframes gradMove {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
        </div>
    );
}
