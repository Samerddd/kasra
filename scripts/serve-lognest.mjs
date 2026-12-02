import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import telemetry from "../api/telemetry.mjs";

const assets = new Map([
  ["index.html", "text/html; charset=utf-8"], ["admin.html", "text/html; charset=utf-8"],
  ["admin-gallery.html", "text/html; charset=utf-8"], ["favorites.html", "text/html; charset=utf-8"],
  ["login.html", "text/html; charset=utf-8"], ["style.css", "text/css; charset=utf-8"],
  ["login.css", "text/css; charset=utf-8"], ["script.js", "text/javascript; charset=utf-8"],
  ["app.js", "text/javascript; charset=utf-8"], ["admin.js", "text/javascript; charset=utf-8"],
  ["telemetry.js", "text/javascript; charset=utf-8"], ["kasra-app-icon.png", "image/png"],
  ["manifest.webmanifest", "application/manifest+json"],
]);

createServer(async (req, res) => {
  const path = req.url?.split("?")[0];
  if (path === "/api/telemetry") return telemetry(req, res);
  if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
  const file = path === "/" ? "index.html" : path?.slice(1);
  const type = assets.get(file);
  if (!type) return res.writeHead(404).end();
  try {
    const content = await readFile(new URL("../" + file, import.meta.url));
    res.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1", () => console.info("Kasra: http://127.0.0.1:4173"));
