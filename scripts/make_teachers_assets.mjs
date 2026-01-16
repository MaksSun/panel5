// scripts/make_teachers_assets.mjs
import fs from "node:fs/promises";
import path from "node:path";

const IN_JSON = "data/teachers_fulltext.json";
const SRC_IMG_DIR = "data/photos";

// можно переопределить через флаги: --public=... --prefix=/assets/teachers
const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [];
}).filter(Boolean));

const PUBLIC_DIR = args.public || "public";
const OUT_IMG_DIR = path.join(PUBLIC_DIR, "assets", "teachers");
const OUT_JSON_DIR = path.join(PUBLIC_DIR, "data");
const URL_PREFIX = args.prefix || "/assets/teachers";

const ensureDir = (p) => fs.mkdir(p, { recursive: true });
const fileExists = async (p) => !!(await fs.stat(p).catch(() => false));
const slug = (s) => (s || "")
    .toString()
    .normalize("NFKD")
    .replace(/[ёЁ]/g, "e")
    .replace(/[^\w\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

async function uniquePath(dir, basename) {
    const { name, ext } = path.parse(basename);
    let attempt = 0;
    while (true) {
        const fn = attempt ? `${name}-${attempt}${ext}` : `${name}${ext}`;
        const full = path.join(dir, fn);
        if (!await fileExists(full)) return full;
        attempt++;
    }
}

async function run() {
    // 1) читаем входной JSON
    const raw = await fs.readFile(IN_JSON, "utf8");
    const items = JSON.parse(raw); // [{ id, name, photo, photoLocal, ... }]

    // 2) создаём каталоги
    await ensureDir(OUT_IMG_DIR);
    await ensureDir(OUT_JSON_DIR);

    // 3) копируем фото и собираем новый массив
    const out = [];
    for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const id = it.id || slug(it.name) || `p-${i + 1}`;

        // локальный источник: приоритет photoLocal, иначе пробуем угадать по remote
        let srcPath = "";
        if (it.photoLocal) srcPath = path.join("data", it.photoLocal);
        else if (it.photo) {
            // если фотку не скачивали — пропустим копирование
            // (тогда просто оставим remote как резервное поле)
        }

        let webPhoto = it.photo || ""; // на всякий случай оставим remote как fallback
        if (srcPath && await fileExists(srcPath)) {
            const ext = path.extname(srcPath) || ".jpg";
            const base = `${id}${ext}`;
            const dst = await uniquePath(OUT_IMG_DIR, base);
            await fs.copyFile(srcPath, dst);

            // web-путь
            const webRel = `${URL_PREFIX}/${path.basename(dst)}`.replace(/\\/g, "/");
            webPhoto = webRel;
        } else {
            console.warn(`⚠️ Нет локального фото для: ${id} (${it.name || ""})`);
        }

        out.push({
            id,
            name: it.name || "",
            position: it.position || "",
            url: it.url || "",
            photo: webPhoto,           // ← теперь локальный web-путь (или остался remote, если файла нет)
            photoRemote: it.photo || "",
            text: it.text || ""
        });
    }

    // 4) пишем в public/data/teachers.json
    const OUT_JSON = path.join(OUT_JSON_DIR, "teachers.json");
    await fs.writeFile(OUT_JSON, JSON.stringify(out, null, 2), "utf8");

    console.log("✅ Готово:");
    console.log("   Картинки:", OUT_IMG_DIR);
    console.log("   JSON:     ", OUT_JSON);
    console.log("   Всего записей:", out.length);
}

run().catch(e => { console.error(e); process.exit(1); });
