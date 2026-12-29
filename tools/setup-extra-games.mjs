// Writes game.json for every extra game whose game.swf was downloaded.
// Usage: node tools/setup-extra-games.mjs
import { existsSync, writeFileSync } from "node:fs";
import { EXTRA_GAMES } from "./extra-games.mjs";

let created = 0;
for (const g of EXTRA_GAMES) {
  const dir = `games/${g.folder}`;
  if (!existsSync(`${dir}/game.swf`)) {
    console.warn(`skip ${g.folder}: no game.swf`);
    continue;
  }
  const meta = {
    title: g.title,
    year: g.year,
    genre: g.genre,
    author: g.author,
    description: g.description,
    icon: g.icon,
    colors: g.colors,
  };
  writeFileSync(`${dir}/game.json`, JSON.stringify(meta, null, 2) + "\n");
  created++;
}
console.log(`game.json written: ${created}`);
