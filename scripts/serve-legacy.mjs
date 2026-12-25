import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEGACY_DIR = path.resolve(__dirname, "..", "legacy");
const PORT = Number(process.env.PORT || 5500);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || "/").split("?")[0];
  let relPath = decodeURIComponent(rawUrl);
  if (relPath === "/") relPath = "/index.html";

  const fullPath = path.resolve(LEGACY_DIR, "." + relPath);
  if (!fullPath.startsWith(LEGACY_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Not found: ${relPath}`);
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.on("listening", () => {
  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : PORT;
  console.log(`\n  PortForYow Legacy Server running:`);
  console.log(`  ➜  Home:   http://localhost:${actualPort}/`);
  console.log(`  ➜  Studio: http://localhost:${actualPort}/studio.html\n`);
});

function startServer(port) {
  server.once("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      startServer(port + 1);
      return;
    }
    throw err;
  });

  server.listen(port, "127.0.0.1");
}

startServer(PORT);
