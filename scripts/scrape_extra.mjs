// scripts/scrape_extra.mjs
import { load as cheerioLoad } from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* === НАСТРОЙКИ === */
const BASE = "https://navigator.krao.ru";
const LIST_BASE = `${BASE}/directivities?municipality=1&municipality_region_ids=3&organizators=2038&sort=recommend`;
const OUT_DIR = path.resolve(__dirname, "../public/data/extra");
const IMG_DIR = path.join(OUT_DIR, "images");
const OUT_JSON = path.join(OUT_DIR, "programs.json");
const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const ensureDir = async (dir) => {
    await fs.mkdir(dir, { recursive: true }).catch(() => { });
};

const slugify = (s) =>
    s
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[ё]/g, "e")
        .replace(/[^a-z0-9\- _]+/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "item";

const absUrl = (href) => new URL(href, BASE).href;

async function fetchText(url) {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
    return await r.text();
}

function getBgUrl(style = "") {
    const m = /url\(["']?([^"')]+)["']?\)/i.exec(style);
    return m ? m[1] : "";
}

/* ---- LIST PAGE ---- */
function parseListPage(html) {
    const $ = cheerioLoad(html);

    // страницы (пагинация)
    let pages = 1;
    $(".catalog-list__after .__pagination-paginator .page").each((_, li) => {
        const t = $(li).text().trim();
        const n = parseInt(t, 10);
        if (!Number.isNaN(n)) pages = Math.max(pages, n);
    });

    // карточки
    const items = [];
    $("li.catalog-list__item a.parts-catalog-list-item-link.single-card").each(
        (_, a) => {
            const $a = $(a);
            const title = $a.attr("name")?.trim() || $a.find("h3.title").text().trim();
            const url = absUrl($a.attr("href"));
            const ageText = $a.find(".single-card__age").text().trim();
            const imgStyle = $a.find(".single-card__img").attr("style") || "";
            const imageUrl = getBgUrl(imgStyle);
            const announce =
                $a.attr("announce")?.trim() || $a.find(".note").text().trim();

            const ageFrom = Number($a.attr("age_from") || "") || null;
            const ageTo = Number($a.attr("age_to") || "") || null;
            const groupText = $a.attr("count_group_text") || "";
            const labelText = $a.attr("label_text") || "";
            const programType = $a.attr("program_type") || "";
            const levelSet = $a.attr("level_set") || "";
            const ovz = ($a.attr("ovz") || "") === "1";
            const locked = !!$a.parent().find(".locked_inlay").length;

            items.push({
                title,
                url,
                imageUrl,
                ageText,
                ageFrom,
                ageTo,
                announce,
                groupText,
                labelText,
                programType,
                levelSet,
                ovz,
                locked,
            });
        }
    );

    return { items, pages };
}

/* ---- DETAIL PAGE ---- */
function cleanHtml(html) {
    return (html || "")
        .replace(/\s+/g, " ")
        .replace(/> </g, "><")
        .trim();
}
function textJoin($nodes) {
    return $nodes
        .map((_, el) => cheerioLoad.load(el).text().trim())
        .get()
        .filter(Boolean)
        .join("\n");
}

function parseDetailPage(html) {
    const $ = cheerioLoad(html);

    const title = $("h1.card__header").first().text().trim();

    // Галерея
    const gallery = $(".component-parts-slider__image_bg")
        .map((_, li) => getBgUrl($(li).attr("style") || ""))
        .get()
        .filter(Boolean);

    // Описание (вкладка "Описание")
    const descriptionHtml = cleanHtml($(".description-container").html() || "");
    const descriptionText = $(".description-container").text().replace(/\s+\n/g, "\n").trim();

    // Блоки
    const teachers = textJoin($(".block_teachers .block__text p"));
    const planHtml = cleanHtml($(".block_plan .block__text").html() || "");
    const goalsHtml = cleanHtml($(".block_target .block__text").html() || "");
    const resultsHtml = cleanHtml($(".block_result .block__text").html() || "");
    const baseHtml = cleanHtml($(".block_base .block__text").html() || "");

    // Сайдбар
    const sidebar = {};
    $(".sidebar .sidebar-block").each((_, el) => {
        const $el = $(el);
        const key = $el.find(".sidebar-block__title").first().text().trim().replace(/:$/, "");
        const val =
            $el
                .clone()
                .children(".sidebar-block__title")
                .remove()
                .end()
                .text()
                .replace(/\s+/g, " ")
                .trim() || "";

        if (key) sidebar[key] = val;
    });

    // Контакты отдельно (ссылки)
    const phone = $('.sidebar .sidebar-block a[href^="tel:"]').first().text().trim() || "";
    const email = $('.sidebar .sidebar-block a[href^="mailto:"]').first().text().trim() || "";
    const site = $('.sidebar .sidebar-block a[href^="http"]').last().attr("href") || "";

    return {
        detail: {
            title,
            descriptionHtml,
            descriptionText,
            teachers: teachers ? teachers.split("\n") : [],
            planHtml,
            goalsHtml,
            resultsHtml,
            baseHtml,
            sidebar,
            contacts: { phone, email, site },
            gallery,
        },
    };
}

/* ---- DOWNLOADS ---- */
async function downloadImage(imageUrl, baseName) {
    if (!imageUrl) return null;
    const u = new URL(imageUrl);
    const ext = path.extname(u.pathname) || ".jpg";
    const fname = `${slugify(baseName)}${ext}`;
    const filePath = path.join(IMG_DIR, fname);

    try {
        await fs.access(filePath);
        return `/data/extra/images/${fname}`;
    } catch { }

    const r = await fetch(imageUrl, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(`IMG HTTP ${r.status} for ${imageUrl}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await fs.writeFile(filePath, buf);
    return `/data/extra/images/${fname}`;
}

async function downloadGallery(urls, baseName) {
    const out = [];
    for (let i = 0; i < urls.length; i++) {
        const u = urls[i];
        const id = `${baseName}-${i + 1}`;
        try {
            const local = await downloadImage(u, id);
            if (local) out.push(local);
            await delay(150);
        } catch (e) {
            console.warn("! Галерея: не удалось скачать", u, e.message);
        }
    }
    return out;
}

/* ---- MAIN ---- */
async function scrapeAll() {
    await ensureDir(OUT_DIR);
    await ensureDir(IMG_DIR);

    console.log("→ Старт:", LIST_BASE);
    const firstHtml = await fetchText(`${LIST_BASE}&pageNumber=1`);
    const { items: firstItems, pages } = parseListPage(firstHtml);
    console.log(`  Найдено страниц: ${pages}`);

    let all = [...firstItems];

    for (let p = 2; p <= pages; p++) {
        const url = `${LIST_BASE}&pageNumber=${p}`;
        console.log(`→ Стр. ${p}: ${url}`);
        const html = await fetchText(url);
        const { items } = parseListPage(html);
        all.push(...items);
        await delay(350);
    }

    // Детали + загрузка картинок
    for (let i = 0; i < all.length; i++) {
        const it = all[i];
        const slug = it.url.split("/").filter(Boolean).pop() || it.title;
        console.log(`→ Детали [${i + 1}/${all.length}]: ${it.url}`);
        try {
            const html = await fetchText(it.url);
            const { detail } = parseDetailPage(html);
            it.detail = detail;

            // обложка
            try {
                it.imageLocal = await downloadImage(it.imageUrl, slug);
            } catch (e) {
                console.warn("! Картинка не скачана:", it.imageUrl, e.message);
                it.imageLocal = null;
            }

            // галерея
            it.galleryLocal = await downloadGallery(detail.gallery || [], `${slug}-g`);

            await delay(400);
        } catch (e) {
            console.warn("! Не удалось получить детали:", it.url, e.message);
        }
    }

    // сохраняем JSON
    await fs.writeFile(OUT_JSON, JSON.stringify(all, null, 2), "utf8");
    console.log(`✓ Готово: ${OUT_JSON} (программ: ${all.length})`);
}

scrapeAll().catch((e) => {
    console.error("Ошибка:", e);
    process.exit(1);
});
