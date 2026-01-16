import React, { useEffect, useMemo, useRef, useState } from "react";
import { renderAsync } from "docx-preview"; // npm i docx-preview

/* ---------- utils ---------- */
const RU = new Intl.Collator("ru");
const norm = (s = "") => s.toString().toLowerCase().replace(/\s+/g, " ").trim();
const resolveImg = (p) => p?.imageLocal || p?.imageUrl || "";
const resolveGallery = (p) =>
    (Array.isArray(p?.galleryLocal) && p.galleryLocal.length ? p.galleryLocal : p?.detail?.gallery || []);
const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
const levelRu = (s = "") => ({ initial: "Начальный", basic: "Базовый", advanced: "Продвинутый" }[s] || s);

const normalizeUrl = (u = "") => {
    let s = u.trim();
    if (!s) return "";
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try { return new URL(s).href; } catch { return ""; }
};

/* ---------- мини-иконки ---------- */
const Icon = ({ d, className = "w-4 h-4" }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d={d} />
    </svg>
);
const LockIcon = (p) => <Icon {...p} d="M7 11V7a5 5 0 0 1 10 0v4M6 11h12v9H6z" />;
const UserIcon = (p) => <Icon {...p} d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" />;
const ExternalIcon = (p) => <Icon {...p} d="M18 3h3v3M10 14l11-11M21 10V3h-7" />;
const BadgeIcon = (p) => <Icon {...p} d="M12 2l3 6 6 .9-4.5 4.3 1 6-5.5-3-5.5 3 1-6L3 8.9 9 8z" />;

/* ---------- карточка секции (как в ExtraModal) ---------- */
function SectionCard({ item, onOpen }) {
    const img = resolveImg(item);
    return (
        <div className="group rounded-2xl border border-slate-200 bg-white/70 backdrop-blur shadow-sm hover:shadow-xl transition overflow-hidden">
            <button onClick={() => onOpen(item)} className="relative block w-full aspect-[4/3] overflow-hidden text-left">
                {img ? (
                    <img src={img} alt={item.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                ) : (
                    <div className="absolute inset-0 grid place-items-center text-3xl font-bold text-slate-600 bg-gradient-to-br from-sky-100 via-emerald-100 to-amber-100">
                        {item.title?.slice(0, 1) || "•"}
                    </div>
                )}
                {/* Примеры бейджей (если захотите добавить поля): ageText/ovz/locked */}
                <div className="absolute left-3 top-3 flex gap-2">
                    {item.ageText && <span className="px-2 py-0.5 rounded-full text-xs bg-white/90 ring-1 ring-slate-200">{item.ageText}</span>}
                    {item.ovz && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-600 text-white flex items-center gap-1">
                            <BadgeIcon className="w-3.5 h-3.5" /> ОВЗ
                        </span>
                    )}
                    {item.locked && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-slate-900 text-white/95 flex items-center gap-1">
                            <LockIcon className="w-3.5 h-3.5" /> Закрыта
                        </span>
                    )}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
            </button>
            <div className="px-4 py-3">
                <div className="font-semibold text-slate-900 leading-snug line-clamp-2">{item.title}</div>
                {item.announce && <div className="mt-1 text-xs text-slate-600/90 line-clamp-2">{item.announce}</div>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.levelSet && <span className="px-2 py-0.5 rounded-full text-[11px] bg-sky-50 text-sky-800 ring-1 ring-sky-200">{levelRu(item.levelSet)}</span>}
                    {item.groupText && <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-50 text-amber-800 ring-1 ring-amber-200">{item.groupText}</span>}
                    {item.labelText && <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">{item.labelText}</span>}
                </div>
            </div>
        </div>
    );
}

/* ---------- детальная панель секции (drawer) ---------- */
function SectionDrawer({ item, onClose }) {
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
        { title: "Содержание", html: item?.detail?.planHtml },
        { title: "Цели", html: item?.detail?.goalsHtml },
        { title: "Результаты", html: item?.detail?.resultsHtml },
        { title: "Материально-техническая база", html: item?.detail?.baseHtml },
    ].filter((b) => (b.html || "").trim());

    return (
        <>
            <div className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-[101]" onMouseDown={onClose} />
            <aside className="fixed right-0 top-0 h-screen w-full max-w-[900px] z-[102] bg-white shadow-2xl ring-1 ring-black/5 overflow-y-auto" onMouseDown={(e) => e.stopPropagation()}>
                <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-slate-200 px-5 py-3 flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">Секция</h3>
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

                    {/* Сайдбар */}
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

/* ---------- основная модалка ВПЦ ---------- */
export default function WPCModal({ open, onClose }) {
    if (!open) return null;

    // выбор/детали
    const [active, setActive] = useState(null);
    const [selected, setSelected] = useState(null);

    // положение
    const [showPolicy, setShowPolicy] = useState(false);
    const [docxError, setDocxError] = useState(false);
    const docxUrl = "/polozhenie_vpc_doblest.docx";
    const docxHostRef = useRef(null);

    // секции (из файла)
    const [sections, setSections] = useState([]);
    const [secLoading, setSecLoading] = useState(false);
    const [secErr, setSecErr] = useState("");

    // DOCX
    useEffect(() => {
        if (!showPolicy) return;
        let aborted = false;
        (async () => {
            try {
                const res = await fetch(docxUrl);
                const buf = await res.arrayBuffer();
                if (aborted) return;
                if (docxHostRef.current) docxHostRef.current.innerHTML = "";
                await renderAsync(buf, docxHostRef.current, undefined, {
                    className: "docx", inWrapper: true, ignoreFonts: true, breakPages: true
                });
                setDocxError(false);
            } catch {
                setDocxError(true);
            }
        })();
        return () => { aborted = true; };
    }, [showPolicy]);

    const ONLY_TITLES = [
        "Радио",
        "ЮИД",
        "Музей",
        "Орлята России",
        "Патриотическое воспитание",
        "ВПК «Часовые границы»",
    ];

    const stripQuotes = (s = "") => s.replace(/[«»„“”"']/g, "");
    const keyNorm = (s = "") => stripQuotes(s.toLowerCase().replace(/\s+/g, " ").trim());
    const makeSlug = (s = "") =>
        stripQuotes(s)
            .toLowerCase()
            .replace(/[^a-zа-я0-9]+/gi, "-")
            .replace(/^-+|-+$/g, "");

    // загрузка секций ИЗ programs.json + фильтр по названию
    useEffect(() => {
        if (!open || sections.length) return;
        setSecLoading(true);

        fetch("/data/extra/programs.json", { cache: "no-cache" })
            .then(async (r) => {
                const text = await r.text();
                if (!r.ok || text.trim().startsWith("<")) {
                    throw new Error("programs.json не найден");
                }
                const data = JSON.parse(text);
                if (!Array.isArray(data)) {
                    throw new Error("Неверный формат programs.json");
                }

                // вайт-лист по названиям
                const white = ONLY_TITLES.map(keyNorm);
                const filtered = data.filter((p) => {
                    const t = keyNorm(p.title || "");
                    // точное или частичное совпадение
                    return white.some((w) => t === w || t.includes(w));
                });

                // обеспечим уникальный key для круга/дроуэра
                const prepared = filtered.map((p, i) => ({
                    ...p,
                    key: p.key || makeSlug(p.title || `sec-${i}`),
                }));

                setSections(prepared);
            })
            .catch((e) => setSecErr(e.message || "Ошибка загрузки секций"))
            .finally(() => setSecLoading(false));
    }, [open, sections.length]);

    // словарь секций по ключу — чтобы круг «знал», какую секцию раскрывать
    const sectionMap = useMemo(() => {
        const m = new Map();
        sections.forEach((s) => m.set(s.key, s));
        return m;
    }, [sections]);

    /* ----- Круговая схема ----- */
    const staticRings = useMemo(
        () => [
            { key: "dv", label: "Движение первых", url: "https://xn--90acagbhgpca7c8c7f.xn--p1ai/", grad: "from-sky-400 to-blue-600" },
            { key: "yun", label: "Юнармия", url: "https://yunarmy.ru/?ysclid=mejgwzu9bt3651133", grad: "from-red-400 to-rose-600" },
            { key: "vol", label: "Волонтёры Победы", url: "https://xn--90abhd2amfbbjkx2jf6f.xn--p1ai/", grad: "from-emerald-400 to-green-700" },
            { key: "pdr", label: "Поисковое движение России", url: "https://www.xn----ptbgoeelt.xn--p1ai/", grad: "from-violet-400 to-indigo-700" },
            { key: "vym", label: "Ассоциация ветеранов ГСН «Вымпел»", url: "https://xn----ctbbm4aesd3duc.xn--p1ai/", grad: "from-amber-400 to-orange-600" }
        ],
        []
    );

    const gradPool = [
        "from-cyan-400 to-sky-600",
        "from-indigo-400 to-violet-600",
        "from-amber-400 to-orange-600",
        "from-teal-400 to-emerald-600",
        "from-rose-400 to-red-600",
        "from-lime-400 to-green-600"
    ];
    const dynamicRings = useMemo(() => {
        return sections.map((s, i) => ({
            key: s.key || `sec-${i}`,
            label: s.title || "Секция",
            url: s.url || "",
            grad: gradPool[i % gradPool.length]
        }));
    }, [sections]);

    const items = useMemo(() => [...staticRings], [staticRings]);

    // партнёры (жёстко в коде)
    const partners = [
        { name: "Администрация г. Красноярска", url: "https://www.admkrsk.ru/Pages/default.aspx" }, // https://admkrsk.ru
        { name: "ГУ образования г. Красноярска", url: "https://krasobr.admkrsk.ru/" },
        { name: "КПК «Красноярск» ПУ ФСБ РФ по Новосибирской обл. («Часовые границы»)", url: "" },
        { name: "Совет ветеранов СВО (Дом офицеров)", url: "" },
        { name: "ММАУ МВСЦ «Патриот»", url: "" },
        { name: "Военно-инженерный институт (г. Красноярск)", url: "http://vii.sfu-kras.ru/" },
        { name: "Headway (Линевич) — проект визуализации ВПЦ", url: "https://headway24.ru/" },
        { name: "Мемориал «Победы» — инф. поддержка (Ивлева)", url: "https://memorial24.ru/" },
    ];

    const size = 720, R = 250, centerR = 92;

    const onCircle = (it) => {
        // если это динамическая секция — открываем Drawer этой секции
        const sec = sectionMap.get(it.key);
        if (sec) {
            setSelected(sec);
            setActive(it.key);
            return;
        }
        // иначе — обычная логика (ссылка/подсветка или «Партнёры»)
        const href = normalizeUrl(it.url);
        if (href) window.open(href, "_blank", "noopener,noreferrer");
        else setActive(it.key);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-7xl max-h-[92vh] overflow-hidden rounded-2xl bg-white shadow-2xl">
                {/* Шапка */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">ВПЦ «Доблесть»</h2>
                        <p className="text-slate-500 text-sm">Интерактивная схема направлений, секций и партнёров</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setShowPolicy(true)}
                            className="rounded-lg px-3 py-1.5 text-sm font-medium text-white bg-gradient-to-r from-sky-500 to-cyan-600 hover:from-sky-400 hover:to-cyan-500 shadow"
                        >
                            Положение
                        </button>
                        <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">✕</button>
                    </div>
                </div>

                {/* Контент */}
                <div className="grid lg:grid-cols-2 gap-6 p-6 overflow-y-auto max-h-[calc(92vh-64px)] bg-slate-50">
                    {/* Левая: круговая диаграмма */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 mb-2">Клик по кругу секции — открывает подробности; по центру — открывает Положение</div>
                        <div className="w-full flex items-center justify-center">
                            <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} className="w-full max-w-[680px] h-auto">
                                <defs>
                                    <marker id="arrow" markerWidth="10" markerHeight="10" refX="10" refY="5" orient="auto">
                                        <polygon points="0 0, 10 5, 0 10" className="fill-cyan-400" />
                                    </marker>
                                    <radialGradient id="gradCenter" cx="50%" cy="50%" r="60%">
                                        <stop offset="0%" stopColor="#22d3ee" />
                                        <stop offset="60%" stopColor="#0ea5e9" />
                                        <stop offset="100%" stopColor="#0369a1" />
                                    </radialGradient>
                                </defs>

                                <circle r={R} className="fill-none stroke-slate-300" strokeWidth={1} />
                                {items.map((it, i) => {
                                    const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
                                    const x = Math.cos(a) * (R - 34);
                                    const y = Math.sin(a) * (R - 34);
                                    return <line key={`ray-${it.key}`} x1={0} y1={0} x2={x} y2={y} strokeWidth={2} className="stroke-cyan-400/70" markerEnd="url(#arrow)" />;
                                })}

                                {/* Центр */}
                                <g className="cursor-pointer" onClick={() => setShowPolicy(true)}>
                                    <circle r={centerR} className="fill-[url(#gradCenter)]" />
                                    <circle r={centerR} className="fill-transparent stroke-cyan-400/70" strokeWidth={2} />
                                    <text textAnchor="middle" fontWeight={700} fontSize={16} dy={-6} className="fill-white">ВПЦ «Доблесть»</text>
                                    <text textAnchor="middle" fontSize={11} dy={14} className="fill-cyan-100">открыть Положение</text>
                                </g>

                                {/* Внешние круги */}
                                {items.map((it, i) => {
                                    const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
                                    const x = Math.cos(a) * R;
                                    const y = Math.sin(a) * R;
                                    const isActive = active === it.key;
                                    const hasSection = sectionMap.has(it.key);
                                    const href = normalizeUrl(it.url);

                                    return (
                                        <g
                                            key={it.key}
                                            transform={`translate(${x}, ${y})`}
                                            className="cursor-pointer"
                                            onClick={() => onCircle(it)}
                                            title={hasSection ? "Подробнее" : href ? `Откроется сайт: ${href}` : ""}
                                        >
                                            <circle r={64} className="fill-white" />
                                            <circle r={64} className="fill-none stroke-slate-300" strokeWidth={1.5} />
                                            <circle r={60} className={`fill-none stroke-[3px] ${isActive ? "stroke-cyan-400" : hasSection ? "stroke-emerald-300" : href ? "stroke-sky-300" : "stroke-slate-200"
                                                }`} />
                                            <foreignObject x={-56} y={-40} width={112} height={80}>
                                                <div className={`w-full h-full rounded-xl px-3 py-2 text-center flex items-center justify-center bg-gradient-to-br ${it.grad} bg-clip-text text-transparent font-semibold leading-tight`}>
                                                    {it.label}
                                                </div>
                                            </foreignObject>
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>
                        <div className="text-center text-sm text-slate-600 min-h-[24px] mt-2">
                            {active ? items.find((i) => i.key === active)?.label : "Выберите круг или нажмите центр"}
                        </div>
                    </div>

                    {/* Правая колонка: карточки секций + партнёры */}
                    <div className="space-y-6">
                        {/* Секции (как в ExtraModal) */}
                        <section className="rounded-2xl bg-white border border-slate-200 p-5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-semibold text-slate-900">Связанные секции</h3>
                                <div className="text-xs text-slate-500">{secLoading ? "Загрузка…" : secErr ? "" : `Найдено: ${sections.length}`}</div>
                            </div>
                            {secLoading && <div className="text-slate-500 text-sm mt-3">Загрузка…</div>}
                            {secErr && <div className="text-red-600 text-sm mt-3">{secErr}</div>}

                            {!secLoading && !secErr && (
                                <div className="grid sm:grid-cols-2 gap-4 mt-3">
                                    {sections.map((s) => (
                                        <SectionCard key={s.key || s.title} item={s} onOpen={setSelected} />
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Партнёры */}
                        <section className="rounded-2xl bg-white border border-slate-200 p-5">
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Партнёры</h3>
                            <div className="grid sm:grid-cols-2 gap-3">
                                {partners.map((p, idx) => {
                                    const href = normalizeUrl(p.url);
                                    return (
                                        <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                                            <div className="flex items-start gap-2">
                                                <div className="text-sky-600 font-bold tabular-nums">{String(idx + 1).padStart(2, "0")}</div>
                                                <div className="flex-1">
                                                    <div className="text-slate-900 text-sm leading-snug">{p.name}</div>
                                                    <div className="mt-2 flex items-center gap-2">
                                                        <a
                                                            href={href || undefined}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className={`rounded-md px-2.5 py-1 text-xs font-medium ${href ? "text-white bg-sky-600 hover:bg-sky-500" : "text-slate-400 bg-slate-200 cursor-not-allowed"}`}
                                                            onClick={(e) => { if (!href) e.preventDefault(); }}
                                                        >
                                                            Открыть сайт
                                                        </a>
                                                        <span className="text-xs text-slate-500 truncate max-w-[230px]">{p.url || "ссылка не указана"}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </div>
                </div>

                {/* Оверлей с Положением (docx-preview) */}
                {showPolicy && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="relative w-full max-w-5xl max-h-[86vh] overflow-hidden rounded-xl bg-white shadow-2xl">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                                <h3 className="font-semibold text-slate-900">Положение ВПЦ «Доблесть»</h3>
                                <button onClick={() => setShowPolicy(false)} className="rounded-md px-2.5 py-1 text-sm hover:bg-slate-100">Закрыть</button>
                            </div>
                            <div className="max-h-[78vh] overflow-auto">
                                {docxError ? (
                                    <div className="p-6 text-slate-700 text-sm">
                                        Не удалось отобразить документ .docx. Убедитесь, что файл существует в <code>/public/</code> и не повреждён.
                                    </div>
                                ) : (
                                    <div ref={docxHostRef} className="docx px-6 py-5 text-slate-900">{/* docx-preview рисует сюда */}</div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* стили для docx-preview */}
            <style>{`
        .docx { background:#fff; }
        .docx table { border-collapse: collapse; }
        .docx table td, .docx table th { border: 1px solid #e5e7eb; padding: .35rem .5rem; }
        .docx p { margin: .4rem 0; }
        .docx h1, .docx h2, .docx h3 { margin: .8rem 0 .4rem; }
      `}</style>

            {/* Drawer секции */}
            <SectionDrawer item={selected} onClose={() => setSelected(null)} />
        </div>
    );
}
