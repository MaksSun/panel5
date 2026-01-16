// src/schedule/ScheduleTable.jsx
import React, { useEffect, useMemo, useState } from "react";

const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];

// парсер "HH:MM" → минуты от 00:00
function parseHHMM(s) {
    const m = (s || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
    const mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));
    return h * 60 + mm;
}

export default function ScheduleTable({ data, className = "", highlightHHMM = "" }) {
    if (!data) return null;

    // чтобы «сейчас» обновлялся без ручного ввода — тикаем каждые 30с (если highlightHHMM пустой)
    const [now, setNow] = useState(new Date());
    useEffect(() => {
        if (highlightHHMM) return;
        const id = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(id);
    }, [highlightHHMM]);

    const nowMin = useMemo(() => {
        if (highlightHHMM) {
            const p = parseHHMM(highlightHHMM);
            if (p != null) return p;
        }
        return now.getHours() * 60 + now.getMinutes();
    }, [highlightHHMM, now]);

    // максимальное кол-во строк (уроков) по дням
    const maxRows = Math.max(...DAYS.map(d => data.days[d]?.length || 0), 0);

    // стартовые времена по строкам (берём из первого непустого дня в строке)
    const rowTimes = useMemo(() => {
        const arr = [];
        for (let i = 0; i < maxRows; i++) {
            let tStr = "";
            for (const day of DAYS) {
                const cell = data.days[day]?.[i];
                if (cell && cell.time) { tStr = cell.time; break; }
            }
            const tMin = parseHHMM(tStr);
            arr.push({ tStr, tMin });
        }
        return arr;
    }, [data, maxRows]);

    // найдём текущую/предыдущую/следующую строку по времени
    const { currentIdx, prevIdx, nextIdx } = useMemo(() => {
        const idxs = rowTimes
            .map((rt, i) => (rt.tMin != null ? i : null))
            .filter(i => i != null);

        if (!idxs.length) return { currentIdx: -1, prevIdx: -1, nextIdx: -1 };

        const getEnd = (i) => {
            // конец текущего — старт следующего, иначе +45 минут
            const self = rowTimes[i].tMin ?? null;
            const next = idxs.find(j => j > i);
            if (self == null) return null;
            if (next != null && rowTimes[next].tMin != null) return rowTimes[next].tMin;
            return self + 45; // эвристика
        };

        let curr = -1;
        for (const i of idxs) {
            const st = rowTimes[i].tMin;
            const en = getEnd(i);
            if (st == null || en == null) continue;
            if (nowMin >= st && nowMin < en) { curr = i; break; }
        }

        if (curr >= 0) {
            return {
                currentIdx: curr,
                prevIdx: idxs.includes(curr - 1) ? (curr - 1) : idxs[idxs.indexOf(curr) - 1] ?? -1,
                nextIdx: idxs.includes(curr + 1) ? (curr + 1) : idxs[idxs.indexOf(curr) + 1] ?? -1
            };
        }

        // между уроками: найдём ближайшие по сторонам
        const first = idxs[0];
        const last = idxs[idxs.length - 1];
        const lastEnd = getEnd(last);

        if (nowMin < (rowTimes[first].tMin ?? Infinity)) {
            return { currentIdx: -1, prevIdx: -1, nextIdx: first };
        }
        if (lastEnd != null && nowMin >= lastEnd) {
            return { currentIdx: -1, prevIdx: last, nextIdx: -1 };
        }

        const before = [...idxs].filter(i => (rowTimes[i].tMin ?? -1) <= nowMin).pop() ?? -1;
        const after = [...idxs].find(i => (rowTimes[i].tMin ?? Infinity) > nowMin) ?? -1;
        return { currentIdx: -1, prevIdx: before, nextIdx: after };
    }, [rowTimes, nowMin]);

    const rowStatus = (i) =>
        i === currentIdx ? "current" :
            i === prevIdx ? "prev" :
                i === nextIdx ? "next" : "none";

    return (
        <div className={`overflow-hidden rounded-2xl border border-slate-200 shadow-sm bg-white ${className}`}>
            <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
                <h3 className="text-xl font-bold">Класс {data.name}</h3>
                <p className="text-slate-500 text-sm">
                    Красивое расписание на неделю{highlightHHMM ? ` — тестовое время ${highlightHHMM}` : ""}
                </p>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-white/90 backdrop-blur z-10">
                        <tr className="text-slate-600">
                            <th className="px-4 py-3 text-left">№</th>
                            <th className="px-4 py-3 text-left">Время</th>
                            {DAYS.map(d => (
                                <th key={d} className="px-4 py-3 text-left">{d}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: maxRows }).map((_, i) => {
                            const cellsRow = DAYS.map(d => data.days[d]?.[i] || null);
                            const first = cellsRow.find(Boolean);
                            const num = first?.lesson || String(i + 1);
                            const timeStr = first?.time || rowTimes[i].tStr || "";
                            const stMin = rowTimes[i].tMin;
                            const status = rowStatus(i);

                            const rowHi =
                                status === "current" ? "bg-amber-50" :
                                    status === "prev" ? "bg-slate-100/60" :
                                        status === "next" ? "bg-emerald-50/50" :
                                            (i % 2 ? "bg-slate-50/60" : "");

                            const timeCls =
                                status === "current" ? "text-amber-800 font-semibold" :
                                    status === "next" ? "text-emerald-800 font-medium" :
                                        "text-slate-700";

                            return (
                                <tr key={i} className={`${rowHi} transition-colors`}>
                                    <td className="px-4 py-3 align-top font-semibold text-slate-900">{num}</td>
                                    <td className={`px-4 py-3 align-top ${timeCls}`}>
                                        {timeStr || (stMin == null ? "—" : "")}
                                        {status === "current" && (
                                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-200 text-amber-900">
                                                идёт
                                            </span>
                                        )}
                                        {status === "next" && (
                                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-200 text-emerald-900">
                                                далее
                                            </span>
                                        )}
                                    </td>

                                    {cellsRow.map((cell, ci) => {
                                        const boxHi =
                                            status === "current"
                                                ? "from-amber-50 to-yellow-50 ring-amber-300"
                                                : status === "next"
                                                    ? "from-emerald-50 to-teal-50 ring-emerald-300"
                                                    : "from-emerald-50 to-teal-50 ring-slate-200";

                                        return (
                                            <td key={ci} className="px-2 py-3 align-top">
                                                {cell && cell.subject ? (
                                                    <div className={`rounded-xl ring-1 bg-gradient-to-br p-3 ${boxHi}`}>
                                                        <div className="font-medium text-slate-900">{cell.subject}</div>
                                                        {cell.details?.length ? (
                                                            <ul className="mt-1 text-slate-600 text-xs space-y-0.5">
                                                                {cell.details.map((t, ti) => <li key={ti}>{t}</li>)}
                                                            </ul>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <div className="h-10 rounded-xl ring-1 ring-dashed ring-slate-200/70" />
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
