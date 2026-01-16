// src/modals/TeachersModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import FullScreenModal from "./FullScreenModal";

/* ---------- utils ---------- */
const RU = new Intl.Collator("ru");
const norm = (s = "") => s.toString().toLowerCase().replace(/\s+/g, " ").trim();

const roleRank = (pos = "") => {
    const p = (pos || "").toLowerCase();
    if (/^\s*директор(?!.*заместитель)/i.test(pos)) return 0;
    if (/заместитель\s+директора/i.test(p)) return 1;
    return 2;
};
const byHierarchyThenSurname = (a, b) => {
    const r = roleRank(a.position) - roleRank(b.position);
    if (r !== 0) return r;
    const sa = (a.name || "").trim().split(/\s+/)[0] || a.name || "";
    const sb = (b.name || "").trim().split(/\s+/)[0] || b.name || "";
    return RU.compare(sa, sb);
};
const getInitials = (name = "") =>
    name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join("").toUpperCase();

const resolvePhoto = (t) =>
    t.photoLocal || t.photoUrl || t.photo || t.img || t.imageUrl || "";

/* ---------- загрузка JSON ---------- */
const CANDIDATES = ["/data/teachers.json"];
async function loadTeachersJSON() {
    for (const url of CANDIDATES) {
        try {
            const r = await fetch(url, { cache: "no-cache" });
            if (!r.ok) continue;
            const text = await r.text();
            if (text.trim().startsWith("<")) continue;
            const data = JSON.parse(text);
            if (Array.isArray(data)) return data;
        } catch { }
    }
    throw new Error("teachers.json не найден. Поместите файл в /public/data/teachers.json");
}

/* ---------- иконки ---------- */
const Icon = ({ d, className = "w-4 h-4" }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        className={className}><path d={d} /></svg>
);
const PhoneIcon = (p) => <Icon {...p} d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.12.9.32 1.77.59 2.6a2 2 0 0 1-.45 2.11L8 9a16 16 0 0 0 7 7l.57-1.2a2 2 0 0 1 2.11-.45c.83.27 1.7.47 2.6.59A2 2 0 0 1 22 16.92z" />;
const MailIcon = (p) => <Icon {...p} d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm16 2-8 6L4 6" />;
const SearchIcon = (p) => <Icon {...p} d="M21 21l-4.35-4.35M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z" />;

/* ---------- карточка ---------- */
function TeacherCard({ t, onOpen }) {
    const photo = resolvePhoto(t);
    const initials = getInitials(t.name);
    const snippet = (t.description || t.about || t.text || "")
        .replace(/\s+/g, " ")
        .trim();

    return (
        <div className="group rounded-2xl border border-slate-200 bg-white/70 backdrop-blur
                    shadow-sm hover:shadow-lg transition overflow-hidden">
            <button
                onClick={() => onOpen(t)}
                className="relative block w-full aspect-[3/4] overflow-hidden"
                aria-label={`Открыть ${t.name}`}
            >
                {photo ? (
                    <img
                        src={photo}
                        alt={t.name}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                    />
                ) : (
                    <div className="absolute inset-0 grid place-items-center text-4xl font-bold text-slate-600
                          bg-gradient-to-br from-sky-100 via-emerald-100 to-amber-100">
                        {initials || "—"}
                    </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
            </button>

            <div className="px-3 pt-3 pb-4">
                <div className="font-semibold text-slate-900 leading-tight line-clamp-2">{t.name}</div>
                {t.position && <div className="mt-1 text-xs text-slate-600 line-clamp-2">{t.position}</div>}
                {snippet && <div className="mt-2 text-xs text-slate-600/90 line-clamp-3">{snippet}</div>}
            </div>
        </div>
    );
}

/* ---------- панель с подробностями ---------- */
function TeacherDrawer({ item, onClose }) {
    if (!item) return null;
    const photo = resolvePhoto(item);
    const fullText = (item.description || item.about || item.text || "").trim();

    return (
        <>
            <div className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-[101]" onMouseDown={onClose} />
            <aside
                className="fixed right-0 top-0 h-screen w-full max-w-[480px] z-[102]
                   bg-white shadow-2xl ring-1 ring-black/5 overflow-y-auto"
                onMouseDown={(e) => e.stopPropagation()}
            >
                <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-slate-200 px-5 py-3 flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">Карточка педагога</h3>
                    <button onClick={onClose} className="text-2xl leading-none text-slate-500 hover:text-slate-900">×</button>
                </div>

                <div className="p-5 space-y-5">
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                        <div className="relative w-full aspect-[3/4]">
                            {photo ? (
                                <img src={photo} alt={item.name} className="absolute inset-0 w-full h-full object-cover" />
                            ) : (
                                <div className="absolute inset-0 grid place-items-center text-5xl font-bold text-slate-600
                                bg-gradient-to-br from-sky-100 via-emerald-100 to-amber-100">
                                    {getInitials(item.name)}
                                </div>
                            )}
                        </div>
                    </div>

                    <div>
                        <div className="text-2xl font-extrabold text-slate-900 leading-tight">{item.name}</div>
                        {item.position && <div className="mt-1 text-slate-600">{item.position}</div>}
                    </div>

                    {(item.phone || item.email) && (
                        <div className="grid grid-cols-1 gap-2">
                            {item.phone && (
                                <a href={`tel:${item.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 text-slate-800 hover:text-slate-900">
                                    <PhoneIcon className="w-4 h-4" /> <span>{item.phone}</span>
                                </a>
                            )}
                            {item.email && (
                                <a href={`mailto:${item.email}`} className="flex items-center gap-2 text-slate-800 hover:text-slate-900">
                                    <MailIcon className="w-4 h-4" /> <span>{item.email}</span>
                                </a>
                            )}
                        </div>
                    )}

                    {Array.isArray(item.subjects) && item.subjects.length > 0 && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-2">Преподаваемые предметы</div>
                            <div className="flex flex-wrap gap-2">
                                {item.subjects.map((s, i) => (
                                    <span key={i} className="px-2.5 py-1 rounded-full text-xs bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {fullText && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-1">Описание</div>
                            <div className="text-slate-700 whitespace-pre-line">{fullText}</div>
                        </div>
                    )}

                    {item.education && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-1">Образование</div>
                            <div className="text-slate-700 whitespace-pre-line">{item.education}</div>
                        </div>
                    )}

                    {item.qualifications && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-1">Квалификация / ПК</div>
                            <div className="text-slate-700 whitespace-pre-line">{item.qualifications}</div>
                        </div>
                    )}

                    {item.experience && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-1">Стаж</div>
                            <div className="text-slate-700">{item.experience}</div>
                        </div>
                    )}

                    {item.achievements && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-1">Достижения</div>
                            <div className="text-slate-700 whitespace-pre-line">{item.achievements}</div>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}

/* ---------- основной модуль ---------- */
export default function TeachersModal({ open, onClose }) {
    const [items, setItems] = useState([]);
    const [err, setErr] = useState("");
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(null);

    // поиск + динамические чипсы из position
    const [query, setQuery] = useState("");
    const [selectedPositions, setSelectedPositions] = useState(new Set());
    const [showAllPositions, setShowAllPositions] = useState(false);

    useEffect(() => {
        if (!open || items.length) return;
        setLoading(true);
        loadTeachersJSON()
            .then(data => setItems((data || []).sort(byHierarchyThenSurname)))
            .catch(e => setErr(e.message || "Ошибка загрузки"))
            .finally(() => setLoading(false));
    }, [open, items.length]);

    // уникальные должности из данных
    const positions = useMemo(() => {
        const set = new Map(); // ключ: нормализованный, значение: оригинальная строка (первая встреча)
        for (const t of items) {
            const raw = (t.position || "").trim();
            if (!raw) continue;
            const key = norm(raw);
            if (!set.has(key)) set.set(key, raw);
        }
        return Array.from(set.values()).sort((a, b) => RU.compare(a, b));
    }, [items]);

    const filtered = useMemo(() => {
        const q = norm(query);
        const pos = selectedPositions;

        const byText = (t) => {
            if (!q) return true;
            const hay = [
                t.name, t.position, t.phone, t.email,
                t.description, t.about, t.text,
                ...(Array.isArray(t.subjects) ? t.subjects : []),
            ].filter(Boolean).map(norm).join(" • ");
            return hay.includes(q);
        };

        const byPosition = (t) => {
            if (!pos.size) return true;
            const p = (t.position || "").trim();
            return p && pos.has(p);
        };

        return items.filter(t => byText(t) && byPosition(t));
    }, [items, query, selectedPositions]);

    const groups = useMemo(() => {
        const arr = filtered;
        const dir = arr.filter(t => roleRank(t.position) === 0);
        const deps = arr.filter(t => roleRank(t.position) === 1);
        const rest = arr.filter(t => roleRank(t.position) >= 2).sort(byHierarchyThenSurname);
        return { dir, deps, rest };
    }, [filtered]);

    const togglePosition = (p) => {
        const next = new Set(selectedPositions);
        if (next.has(p)) next.delete(p); else next.add(p);
        setSelectedPositions(next);
    };

    const clearFilters = () => {
        setQuery("");
        setSelectedPositions(new Set());
    };

    return (
        <FullScreenModal open={open} onClose={onClose} title="Педагоги">
            <div className="relative p-6">
                <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_0%_0%,rgba(59,130,246,0.12),transparent_60%),radial-gradient(50%_50%_at_100%_0%,rgba(16,185,129,0.12),transparent_60%),radial-gradient(50%_50%_at_100%_100%,rgba(245,158,11,0.12),transparent_60%)]" />

                {/* Поиск + динамические должности */}
                <div className="mb-6 space-y-3">
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                            <SearchIcon className="w-5 h-5" />
                        </span>
                        <input
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Поиск по имени, должности и тексту…"
                            className="w-full pl-10 pr-28 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white/80 backdrop-blur
                         focus:ring-2 focus:ring-sky-400 outline-none text-slate-900"
                        />
                        {(query || selectedPositions.size) ? (
                            <button
                                onClick={clearFilters}
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg text-sm
                           bg-slate-900 text-white hover:bg-slate-800"
                            >
                                Сброс
                            </button>
                        ) : null}
                    </div>

                    {!!positions.length && (
                        <div className="flex flex-wrap gap-2">
                            {(showAllPositions ? positions : positions.slice(0, 24)).map(p => {
                                const active = selectedPositions.has(p);
                                return (
                                    <button
                                        key={p}
                                        onClick={() => togglePosition(p)}
                                        className={
                                            active
                                                ? "px-2.5 py-1 rounded-full text-xs bg-sky-600 text-white ring-1 ring-sky-600"
                                                : "px-2.5 py-1 rounded-full text-xs bg-sky-50 text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100"
                                        }
                                        title={p}
                                    >
                                        {p}
                                    </button>
                                );
                            })}
                            {positions.length > 24 && (
                                <button
                                    onClick={() => setShowAllPositions(v => !v)}
                                    className="px-2.5 py-1 rounded-full text-xs bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200"
                                >
                                    {showAllPositions ? "Скрыть" : `Ещё ${positions.length - 24}`}
                                </button>
                            )}
                        </div>
                    )}

                    <div className="text-xs text-slate-500">
                        Найдено: <b>{filtered.length}</b>
                    </div>
                </div>

                {loading && <div className="text-slate-500">Загрузка…</div>}
                {err && <div className="text-red-600">{err}</div>}

                {!loading && !err && (
                    <div className="space-y-10">
                        {groups.dir.length > 0 && (
                            <section>
                                <h3 className="mb-4 font-semibold text-slate-700">Директор</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {groups.dir.map(t => (
                                        <TeacherCard key={t.id || t.name} t={t} onOpen={setSelected} />
                                    ))}
                                </div>
                            </section>
                        )}

                        {groups.deps.length > 0 && (
                            <section>
                                <h3 className="mb-4 font-semibold text-slate-700">Заместители директора</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {groups.deps.map(t => (
                                        <TeacherCard key={t.id || t.name} t={t} onOpen={setSelected} />
                                    ))}
                                </div>
                            </section>
                        )}

                        <section>
                            <h3 className="mb-4 font-semibold text-slate-700">Педагоги</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                {groups.rest.map(t => (
                                    <TeacherCard key={t.id || t.name} t={t} onOpen={setSelected} />
                                ))}
                            </div>
                        </section>
                    </div>
                )}
            </div>

            <TeacherDrawer item={selected} onClose={() => setSelected(null)} />
        </FullScreenModal>
    );
}
