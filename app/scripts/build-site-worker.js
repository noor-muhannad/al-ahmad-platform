import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const wwwDir = path.join(root, "www");
const outDir = path.join(root, "dist", "server");
const distDir = path.join(root, "dist");

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".webmanifest", "application/manifest+json; charset=utf-8"],
  [".svg", "image/svg+xml; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".ico", "image/x-icon"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"],
]);

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(absolute);
    return [absolute];
  });
}

if (!fs.existsSync(wwwDir)) {
  throw new Error("Missing www directory. Run npm run prepare:web first.");
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const files = Object.fromEntries(
  walk(wwwDir).map((absolute) => {
    const route = path.relative(wwwDir, absolute).split(path.sep).join("/");
    const type = contentTypes.get(path.extname(route)) || "application/octet-stream";
    return [
      route,
      {
        type,
        body: fs.readFileSync(absolute).toString("base64"),
      },
    ];
  }),
);

const worker = `const files = ${JSON.stringify(files)};
${fs.readFileSync(path.join(root, "server", "sites-worker.js"), "utf8")}
`;

fs.writeFileSync(path.join(outDir, "index.js"), worker);
console.log(path.join(outDir, "index.js"));
