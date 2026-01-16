// Быстрый парсер HTML-расписания из файла «Расписание по классам.html»

const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];

// Рекомендованное место файла:
export const SCHEDULE_HTML_PATH = "/data/Расписание по классам.html";

// Фоллбеки на случай, если файл лежит не там:
const CANDIDATE_PATHS = [
    SCHEDULE_HTML_PATH,
    "/Расписание по классам.html",          // корень /public
    "/data/raspisanie.html",                // латиницей, вдруг переименовали
];

export async function loadScheduleFromHtml(url = SCHEDULE_HTML_PATH) {
    const tried = [];
    for (const raw of [url, ...CANDIDATE_PATHS]) {
        const path = encodeURI(raw);
        try {
            // eslint-disable-next-line no-console
            console.groupCollapsed("[Расписание] Пытаюсь загрузить:", path);
            const res = await fetch(path, { cache: "no-cache" });
            // eslint-disable-next-line no-console
            console.log("HTTP", res.status, res.statusText);
            if (!res.ok) { console.groupEnd(); tried.push({ path, status: res.status }); continue; }
            const html = await res.text();
            // eslint-disable-next-line no-console
            console.log("Длина HTML:", html.length);
            const parsed = parseSchedule(html);
            const classesCount = Object.keys(parsed.classes).length;
            // eslint-disable-next-line no-console
            console.log("Найдено классов:", classesCount, "Параллели:", parsed.byGrade);
            console.groupEnd();
            if (classesCount > 0) return parsed;
            tried.push({ path, status: 200, parsedEmpty: true });
        } catch (e) {
            // eslint-disable-next-line no-console
            console.warn("Ошибка загрузки", path, e);
            tried.push({ path, error: String(e) });
            console.groupEnd?.();
        }
    }
    const msg = "Не удалось найти/распарсить HTML-расписание. Проверить путь и структуру файла.";
    // eslint-disable-next-line no-console
    console.error("[Расписание] Провалены попытки:", tried);
    const err = new Error(msg);
    err._debugTried = tried;
    throw err;
}

export function parseSchedule(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    // В файле есть якоря вида: <table class='master-table'><tr><td><a id='depart1'>5А</a></td></tr></table>
    const anchors = Array.from(doc.querySelectorAll("table.master-table a[id^='depart']"));
    const classes = {};

    for (const a of anchors) {
        const className = (a.textContent || "").trim(); // "5А", "6Б" и т.п.
        const tableContainer = a.closest("table")?.nextElementSibling; // div.table-container
        const table = tableContainer?.querySelector("table");
        if (!className || !table) continue;

        const rows = Array.from(table.querySelectorAll("tr"));
        if (!rows.length) continue;

        const daysObj = Object.fromEntries(DAYS.map(d => [d, []]));
        for (let r = 1; r < rows.length; r++) {
            const cells = Array.from(rows[r].children);
            if (cells.length < 3) continue;
            const lesson = (cells[0].textContent || "").trim();
            const time = (cells[1].textContent || "").trim();

            for (let di = 0; di < DAYS.length; di++) {
                const c = cells[2 + di];
                if (!c) continue;
                const raw = (c.innerText || "").replace(/\u00a0/g, " ").trim();
                const empty = !raw || raw === "—" || raw === " ";
                const subject = empty ? "" : (raw.split("\n")[0] || "").trim();
                const details = empty ? [] : raw.split("\n").slice(1).map(s => s.trim()).filter(Boolean);
                daysObj[DAYS[di]].push({ lesson, time, subject, details });
            }
        }
        classes[className] = { name: className, days: daysObj };
    }

    // Группы по параллелям 5–11
    const byGrade = {};
    Object.keys(classes).forEach(k => {
        const m = k.match(/^(\d{1,2})/);
        if (!m) return;
        const g = m[1];
        if (+g < 5 || +g > 11) return;
        (byGrade[g] ||= []).push(k);
    });
    Object.keys(byGrade).forEach(g => byGrade[g].sort((a, b) => a.localeCompare(b, "ru")));

    return { classes, byGrade };
}
