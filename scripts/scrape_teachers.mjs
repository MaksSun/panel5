// scripts/scrape_teachers_fulltext.mjs
import fs from "node:fs/promises";
import path from "node:path";
import axios from "axios";
import { load } from "cheerio";

const BASE = "https://lyc1krsk.gosuslugi.ru";
const LIST_URL = (curPos = 0) =>
    curPos === 0 ? `${BASE}/persony/?cur_cc=148` : `${BASE}/persony/?cur_cc=148&curPos=${curPos}`;

const OUT_DIR = "data";
const OUT_JSON = path.join(OUT_DIR, "teachers_fulltext.json");
const OUT_IMG_DIR = path.join(OUT_DIR, "photos");

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const abs = (u) => !u ? "" : (u.startsWith("http") ? u : `${BASE}${u}`);
const norm = (s) => (s || "").replace(/\u00A0/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
const slug = (s) => norm(s).toLowerCase().replace(/[ё]/g, "e").replace(/[^a-z0-9\u0430-\u044f]+/gi, "-").replace(/^-+|-+$/g, "");

async function ensureDirs() {
    await fs.mkdir(OUT_DIR, { recursive: true });
    await fs.mkdir(OUT_IMG_DIR, { recursive: true });
}

async function fetchHtml(url) {
    const { data } = await axios.get(url, {
        headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36" },
        timeout: 30000
    });
    return data;
}

function parseListLinks(html) {
    const $ = load(html);
    const cards = $(".gw-person-card").toArray();
    if (cards.length) {
        return cards.map(el => {
            const $el = $(el);
            const href = $el.find(".gw-person-card__name-link, .gw-person-card__image-link").attr("href");
            const img = $el.find(".gw-person-card__image").attr("src");
            const name = norm($el.find(".gw-person-card__name").text());
            const position = norm($el.find(".gw-person-card__position").text());
            return { url: abs(href), photo: abs(img), name, position };
        }).filter(x => x.url);
    }
    return $("a[href*='/persony/']").toArray()
        .map(a => abs($(a).attr("href")))
        .filter(u => /\/persony\/sotrudniki_\d+\.html$/.test(u))
        .map(u => ({ url: u }));
}

function extractFullText(html) {
    const $ = load(html);
    let $root = $(".gw-employee-info").first();
    if (!$root.length) $root = $(".container").first();
    if (!$root.length) $root = $("main").first();
    if (!$root.length) $root = $("body");

    $root.find("script, style, noscript, nav, footer, .gw-slider, .gw-pagination").remove();
    $root.find("br").replaceWith("\n");
    const blockSel = "p, li, h1, h2, h3, h4, h5, h6, div, section, article, tr, td, th, ul, ol";
    $root.find(blockSel).each((_, el) => {
        const t = $(el).text();
        $(el).text(`\n${t}\n`);
    });

    const text = norm($root.text());
    const name = norm($(".gw-employee-info__title").first().text()) || norm($("h1").first().text());
    const position = norm($(".gw-employee-info__position").first().text());
    const photo = abs($(".gw-employee-info__img").attr("src") || $("img.gw-person-card__image").attr("src"));

    return { name, position, photo, text };
}

// --- скачивание фото ---
async function uniquePath(filePath) {
    const { dir, name, ext } = path.parse(filePath);
    let p = filePath, n = 1;
    while (true) {
        try { await fs.access(p); p = path.join(dir, `${name}-${n}${ext}`); n++; }
        catch { return p; }
    }
}

async function downloadPhoto(url, id) {
    if (!url) return "";
    try {
        const full = abs(url);
        const u = new URL(full);
        let ext = path.extname(u.pathname).toLowerCase() || ".jpg"; // .webp/.jpg/...
        const baseName = `${id}${ext}`;
        let filePath = path.join(OUT_IMG_DIR, baseName);
        filePath = await uniquePath(filePath);

        const res = await axios.get(full, {
            responseType: "arraybuffer",
            headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36" },
            timeout: 30000
        });
        await fs.writeFile(filePath, res.data);
        return path.relative(OUT_DIR, filePath).replace(/\\/g, "/"); // например: "photos/ivanov.webp"
    } catch (e) {
        console.warn("   ⚠️ не удалось скачать фото:", e.message);
        return "";
    }
}

async function run() {
    await ensureDirs();

    const list = [];
    for (let curPos = 0; curPos <= 200; curPos += 8) {
        const url = LIST_URL(curPos);
        console.log("→ Список:", url);
        const html = await fetchHtml(url);
        const links = parseListLinks(html);
        console.log(`  найдено: ${links.length}`);
        if (links.length === 0 && curPos > 0) break;
        list.push(...links);
        await sleep(150);
    }
    const map = new Map();
    list.forEach(x => { if (x.url && !map.has(x.url)) map.set(x.url, x); });
    const uniq = [...map.values()];
    console.log("Итого карточек:", uniq.length);

    const out = [];
    for (let i = 0; i < uniq.length; i++) {
        const it = uniq[i];
        try {
            console.log(`[${i + 1}/${uniq.length}]`, it.url);
            const html = await fetchHtml(it.url);
            const detail = extractFullText(html);
            const id = slug(detail.name || path.basename(it.url, ".html") || `person-${i + 1}`);
            const photoLocal = await downloadPhoto(detail.photo || it.photo, id);

            out.push({
                id,
                url: it.url,
                name: detail.name || it.name || "",
                position: detail.position || it.position || "",
                photo: detail.photo || it.photo || "",
                photoLocal,              // ← локальный путь: "photos/xxx.webp"
                text: detail.text
            });
            await sleep(150);
        } catch (e) {
            console.warn("  ⚠️ ошибка:", e.message);
        }
    }

    await fs.writeFile(OUT_JSON, JSON.stringify(out, null, 2), "utf-8");
    console.log("✅ Записано:", OUT_JSON, `(${out.length} шт.)`);
}

run().catch(e => { console.error(e); process.exit(1); });
