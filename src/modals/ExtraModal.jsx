// src/modals/ExtraModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import FullScreenModal from "../components/FullScreenModal";

/* ---------- utils ---------- */
const RU = new Intl.Collator("ru");
const norm = (s = "") => s.toString().toLowerCase().replace(/\s+/g, " ").trim();
const clip = (s = "", n = 160) => (s.length > n ? s.slice(0, n).trim() + "…" : s);

const resolveImg = (p) => p?.imageLocal || p?.imageUrl || "";
const resolveGallery = (p) => (Array.isArray(p?.galleryLocal) && p.galleryLocal.length ? p.galleryLocal : p?.detail?.gallery || []);
const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
const levelRu = (s = "") => ({ initial: "Начальный", basic: "Базовый", advanced: "Продвинутый" }[s] || s);

/* ---------- загрузка JSON ---------- */
async function loadExtraJSON() {
    const url = "/data/extra/programs.json";
    const r = await fetch(url, { cache: "no-cache" });
    const text = await r.text();
    if (!r.ok || text.trim().startsWith("<")) throw new Error("programs.json не найден");
    const data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error("Неверный формат programs.json");
    return data;
}

/* ---------- иконки ---------- */
const Icon = ({ d, className = "w-4 h-4" }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d={d} />
    </svg>
);
const SearchIcon = (p) => <Icon {...p} d="M21 21l-4.35-4.35M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z" />;
const LockIcon = (p) => <Icon {...p} d="M7 11V7a5 5 0 0 1 10 0v4M6 11h12v9H6z" />;
const UserIcon = (p) => <Icon {...p} d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" />;
const ExternalIcon = (p) => <Icon {...p} d="M18 3h3v3M10 14l11-11M21 10V3h-7" />;
const BadgeIcon = (p) => <Icon {...p} d="M12 2l3 6 6 .9-4.5 4.3 1 6-5.5-3-5.5 3 1-6L3 8.9 9 8z" />;

/* ---------- карточка ---------- */
function ProgramCard({ p, onOpen }) {
    const img = resolveImg(p);
    return (
        <div className="group rounded-2xl border border-slate-200 bg-white/70 backdrop-blur shadow-sm hover:shadow-xl transition overflow-hidden">
            <button onClick={() => onOpen(p)} className="relative block w-full aspect-[4/3] overflow-hidden text-left">
                {img ? (
                    <img src={img} alt={p.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                ) : (
                    <div className="absolute inset-0 grid place-items-center text-3xl font-bold text-slate-600 bg-gradient-to-br from-sky-100 via-emerald-100 to-amber-100">
                        {p.title?.slice(0, 1) || "•"}
                    </div>
                )}
                <div className="absolute left-3 top-3 flex gap-2">
                    {p.ageText && <span className="px-2 py-0.5 rounded-full text-xs bg-white/90 ring-1 ring-slate-200">{p.ageText}</span>}
                    {p.ovz && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-600 text-white flex items-center gap-1">
                            <BadgeIcon className="w-3.5 h-3.5" /> ОВЗ
                        </span>
                    )}
                    {p.locked && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-slate-900 text-white/95 flex items-center gap-1">
                            <LockIcon className="w-3.5 h-3.5" /> Закрыта
                        </span>
                    )}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
            </button>
            <div className="px-4 py-3">
                <div className="font-semibold text-slate-900 leading-snug line-clamp-2">{p.title}</div>
                {p.announce && <div className="mt-1 text-xs text-slate-600/90 line-clamp-2">{p.announce}</div>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.levelSet && <span className="px-2 py-0.5 rounded-full text-[11px] bg-sky-50 text-sky-800 ring-1 ring-sky-200">{levelRu(p.levelSet)}</span>}
                    {p.groupText && <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-50 text-amber-800 ring-1 ring-amber-200">{p.groupText}</span>}
                    {p.labelText && <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">{p.labelText}</span>}
                </div>
            </div>
        </div>
    );
}

/* ---------- панель деталей ---------- */
function ProgramDrawer({ item, onClose }) {
    const gallery = resolveGallery(item);
    const [idx, setIdx] = useState(0);
    useEffect(() => { setIdx(0); }, [item?.title]);
    if (!item) return null;

    const img = resolveImg(item) || gallery[0] || "";
    const teachers = item?.detail?.teachers || [];
    const sidebar = item?.detail?.sidebar || {};
    const contacts = item?.detail?.contacts || {};
    const blocks = [
        { title: "Описание", html: item?.detail?.descriptionHtml },
        { title: "Содержание программы", html: item?.detail?.planHtml },
        { title: "Цели программы", html: item?.detail?.goalsHtml },
        { title: "Результат программы", html: item?.detail?.resultsHtml },
        { title: "Материально-техническая база", html: item?.detail?.baseHtml },
    ].filter(b => (b.html || "").trim());

    return (
        <>
            <div className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-[101]" onMouseDown={onClose} />
            <aside className="fixed right-0 top-0 h-screen w-full max-w-[900px] z-[102] bg-white shadow-2xl ring-1 ring-black/5 overflow-y-auto" onMouseDown={(e) => e.stopPropagation()}>
                <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-slate-200 px-5 py-3 flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">Программа</h3>
                    <button onClick={onClose} className="text-2xl leading-none text-slate-500 hover:text-slate-900">×</button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Галерея */}
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                        <div className="relative w-full aspect-[16/9]">
                            {(gallery[idx] || img) ? (
                                <img src={gallery[idx] || img} alt={item.title} className="absolute inset-0 w-full h-full object-cover" />
                            ) : (
                                <div className="absolute inset-0 grid place-items-center text-3xl text-slate-500">Нет изображения</div>
                            )}
                        </div>
                        {gallery.length > 1 && (
                            <div className="p-3 flex gap-2 overflow-x-auto">
                                {gallery.map((g, i) => (
                                    <button key={i} onClick={() => setIdx(i)} className={`shrink-0 w-24 aspect-[16/9] rounded-lg overflow-hidden ring-2 ${i === idx ? "ring-sky-500" : "ring-transparent hover:ring-slate-300"}`}>
                                        <img src={g} alt={`thumb-${i}`} className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Заголовок + чипсы */}
                    <div>
                        <div className="text-2xl font-extrabold text-slate-900 leading-tight">{item.title}</div>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {item.ageText && <span className="px-2.5 py-1 rounded-full text-xs bg-white ring-1 ring-slate-200">{item.ageText}</span>}
                            {item.levelSet && <span className="px-2.5 py-1 rounded-full text-xs bg-sky-50 text-sky-800 ring-1 ring-sky-200">{levelRu(item.levelSet)}</span>}
                            {item.groupText && <span className="px-2.5 py-1 rounded-full text-xs bg-amber-50 text-amber-800 ring-1 ring-amber-200">{item.groupText}</span>}
                            {item.labelText && <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">{item.labelText}</span>}
                            {item.ovz && <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-600 text-white">ОВЗ</span>}
                            {item.locked && <span className="px-2.5 py-1 rounded-full text-xs bg-slate-900 text-white flex items-center gap-1"><LockIcon className="w-3.5 h-3.5" /> Запись закрыта</span>}
                            <a href={item.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs bg-slate-900 text-white hover:bg-slate-800">
                                <ExternalIcon className="w-4 h-4" /> Открыть на сайте
                            </a>
                        </div>
                    </div>

                    {/* Преподаватели */}
                    {teachers.length > 0 && (
                        <div>
                            <div className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                                <UserIcon className="w-4 h-4" /> Преподаватели
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {teachers.map((t, i) => (
                                    <span key={i} className="px-2.5 py-1 rounded-full text-xs bg-white ring-1 ring-slate-200">{t}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Сайдбар: ключевые поля */}
                    {!!Object.keys(sidebar).length && (
                        <div className="grid sm:grid-cols-2 gap-3">
                            {Object.entries(sidebar).map(([k, v]) => (
                                <div key={k} className="rounded-xl bg-white ring-1 ring-slate-200 p-3">
                                    <div className="text-[11px] uppercase tracking-wide text-slate-500">{k}</div>
                                    <div className="text-slate-800 mt-0.5">{v}</div>
                                </div>
                            ))}
                            {(contacts.phone || contacts.email || contacts.site) && (
                                <div className="rounded-xl bg-white ring-1 ring-slate-200 p-3 sm:col-span-2">
                                    <div className="text-[11px] uppercase tracking-wide text-slate-500">Контакты</div>
                                    <div className="mt-1 flex flex-wrap gap-3">
                                        {contacts.phone && <a className="text-slate-800 hover:underline" href={`tel:${contacts.phone.replace(/[^\d+]/g, "")}`}>{contacts.phone}</a>}
                                        {contacts.email && <a className="text-slate-800 hover:underline" href={`mailto:${contacts.email}`}>{contacts.email}</a>}
                                        {contacts.site && <a className="text-sky-700 hover:underline" href={contacts.site} target="_blank" rel="noreferrer">{contacts.site}</a>}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Блоки с HTML */}
                    {blocks.map((b, i) => (
                        <section key={i} className="rounded-2xl ring-1 ring-slate-200 bg-white p-4">
                            <h4 className="font-semibold text-slate-900 mb-2">{b.title}</h4>
                            <div className="prose prose-slate max-w-none text-sm" dangerouslySetInnerHTML={{ __html: b.html }} />
                        </section>
                    ))}
                </div>
            </aside>
        </>
    );
}

/* ---------- основной модуль ---------- */
export default function ExtraModal({ open, onClose }) {
    const [items, setItems] = useState([]);
    const [err, setErr] = useState("");
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(null);

    const [q, setQ] = useState("");
    const [onlyOVZ, setOnlyOVZ] = useState(false);
    const [level, setLevel] = useState(""); // initial | basic | advanced | ""
    const [sort, setSort] = useState("reco"); // reco | title

    useEffect(() => {
        if (!open || items.length) return;
        setLoading(true);
        loadExtraJSON()
            .then((data) => setItems(data))
            .catch((e) => setErr(e.message || "Ошибка загрузки"))
            .finally(() => setLoading(false));
    }, [open, items.length]);

    // уровни из данных
    const levels = useMemo(() => uniq(items.map((i) => i.levelSet).filter(Boolean)).sort((a, b) => RU.compare(levelRu(a), levelRu(b))), [items]);

    const filtered = useMemo(() => {
        const needle = norm(q);
        let arr = items.filter((p) => {
            if (onlyOVZ && !p.ovz) return false;
            if (level && p.levelSet !== level) return false;

            if (!needle) return true;
            const hay = [
                p.title,
                p.announce,
                p.ageText,
                p.groupText,
                p.labelText,
                p?.detail?.descriptionText,
                ...(p?.detail?.teachers || []),
            ]
                .filter(Boolean)
                .map(norm)
                .join(" • ");
            return hay.includes(needle);
        });

        if (sort === "title") {
            arr = arr.slice().sort((a, b) => RU.compare(a.title || "", b.title || ""));
        }
        return arr;
    }, [items, q, onlyOVZ, level, sort]);

    return (
        <FullScreenModal open={open} onClose={onClose} title="Дополнительное образование">
            <div className="relative p-6">
                {/* мягкий фон */}
                <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_0%_0%,rgba(59,130,246,0.10),transparent_60%),radial-gradient(50%_50%_at_100%_0%,rgba(16,185,129,0.10),transparent_60%),radial-gradient(50%_50%_at_100%_100%,rgba(245,158,11,0.10),transparent_60%)]" />

                {/* поиск + фильтры */}
                <div className="mb-6 grid gap-3">
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><SearchIcon className="w-5 h-5" /></span>
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Поиск по названию, описанию, преподавателям…"
                            className="w-full pl-10 pr-28 py-2.5 rounded-xl ring-1 ring-slate-300 bg-white/80 backdrop-blur focus:ring-2 focus:ring-sky-400 outline-none text-slate-900"
                        />
                        {(q || onlyOVZ || level) && (
                            <button
                                onClick={() => { setQ(""); setOnlyOVZ(false); setLevel(""); setSort("reco"); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg text-sm bg-slate-900 text-white hover:bg-slate-800"
                            >
                                Сброс
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => setOnlyOVZ((v) => !v)}
                            className={onlyOVZ ? "px-3 py-1.5 rounded-full text-sm bg-emerald-600 text-white ring-1 ring-emerald-600" : "px-3 py-1.5 rounded-full text-sm bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"}
                        >
                            ОВЗ
                        </button>

                        {levels.map((lv) => (
                            <button
                                key={lv}
                                onClick={() => setLevel((cur) => (cur === lv ? "" : lv))}
                                className={level === lv ? "px-3 py-1.5 rounded-full text-sm bg-sky-600 text-white ring-1 ring-sky-600" : "px-3 py-1.5 rounded-full text-sm bg-sky-50 text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100"}
                            >
                                {levelRu(lv)}
                            </button>
                        ))}

                        <div className="ml-auto flex items-center gap-2">
                            <span className="text-sm text-slate-500">Сортировка:</span>
                            <button onClick={() => setSort("reco")} className={sort === "reco" ? "px-2.5 py-1 rounded-lg text-sm bg-slate-900 text-white" : "px-2.5 py-1 rounded-lg text-sm bg-slate-100 hover:bg-slate-200"}>
                                Рекомендации
                            </button>
                            <button onClick={() => setSort("title")} className={sort === "title" ? "px-2.5 py-1 rounded-lg text-sm bg-slate-900 text-white" : "px-2.5 py-1 rounded-lg text-sm bg-slate-100 hover:bg-slate-200"}>
                                По названию
                            </button>
                        </div>
                    </div>

                    <div className="text-xs text-slate-500">Найдено: <b>{filtered.length}</b></div>
                </div>

                {loading && <div className="text-slate-500">Загрузка…</div>}
                {err && <div className="text-red-600">{err}</div>}

                {!loading && !err && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                        {filtered.map((p) => (
                            <ProgramCard key={p.url || p.title} p={p} onOpen={setSelected} />
                        ))}
                    </div>
                )}
            </div>

            <ProgramDrawer item={selected} onClose={() => setSelected(null)} />
        </FullScreenModal>
    );
}
