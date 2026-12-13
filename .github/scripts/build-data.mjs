import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const out = process.argv[2] || "data/games.json";
const games = [];
for (const f of readdirSync("data/games").sort()) {
  if (!f.endsWith(".json")) continue;
  const g = JSON.parse(readFileSync(`data/games/${f}`, "utf8"));
  if (!g || g.id !== f.slice(0, -5) || !g.name || !Array.isArray(g.reports)) throw new Error(`data/games/${f} isn't a game entry`);
  games.push(g);
}
games.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ games }, null, 2) + "\n");
console.log(`${games.length} games in ${out}`);
