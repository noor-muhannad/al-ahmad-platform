// Tells the app which recorded phrases exist, so adding a file to assets/voice is all it takes.
import { readdir, writeFile } from "node:fs/promises";

const NAMES = ["sending", "arrived", "waiting", "guide-coming", "female-guide-coming", "team-coming", "done"];
const files = await readdir("assets/voice").catch(() => []);
const found = NAMES.filter((name) => files.includes(`${name}.mp3`));
await writeFile("www/src/voice.js", `self.AL_AHMAD_VOICE = Object.freeze(${JSON.stringify(found)});\n`);
console.log(`Recorded phrases: ${found.length} of ${NAMES.length}`);
