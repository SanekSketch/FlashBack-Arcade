// Scans the games/ folder and writes games/games.json for the main site.
// Usage: node tools/update-games.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";

const ROOT = "games";
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const encodePath = (p) => p.split("/").map(encodeURIComponent).join("/");

const games = [];
for (const folder of readdirSync(ROOT)) {
  const dir = `${ROOT}/${folder}`;
  if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
  const metaPath = `${dir}/game.json`;
  const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, "utf8").replace(/^\uFEFF/, "")) : {};

  const swf = existsSync(`${dir}/game.swf`) ? `${dir}/game.swf` : null;
  const htmlEntry = meta.entry && existsSync(`${dir}/${meta.entry}`) ? `${dir}/${meta.entry}` : null;
  const type = meta.entry ? "html" : "swf";
  const entry = htmlEntry || swf;
  if (!entry) {
    console.warn(`skip ${folder}: no game.swf and no html entry`);
    continue;
  }

  const coverFile = ["cover.jpg", "cover.png", "cover.webp"].find((f) => existsSync(`${dir}/${f}`));

  games.push({
    id: slug(folder),
    title: meta.title || folder,
    folder,
    type,
    entry: encodePath(entry),
    cover: coverFile ? encodePath(`${dir}/${coverFile}`) : null,
    year: meta.year || null,
    genre: meta.genre || "Игра",
    author: meta.author || "",
    description: meta.description || "",
    icon: meta.icon || "🎮",
    colors: meta.colors || ["#5c6bc0", "#263238"],
    featured: !!meta.featured,
  });
}

games.sort((a, b) => Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title, "en"));

const manifest = {
  site: "Flashback Arcade",
  games,
};

writeFileSync(`${ROOT}/games.json`, JSON.stringify(manifest, null, 2) + "\n");
console.log(`games.json: ${games.length} games`);
