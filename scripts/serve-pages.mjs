import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist", import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = "127.0.0.1";
const prefix = "/claimly";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

function send(response, status, body, type = "text/plain; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  response.end(body);
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://${host}`);
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === prefix) {
      response.writeHead(302, { Location: `${prefix}/` });
      response.end();
      return;
    }
    if (!pathname.startsWith(`${prefix}/`)) {
      send(response, 404, "This preview only serves /claimly/.");
      return;
    }

    let relative = pathname.slice(prefix.length);
    if (relative.endsWith("/")) relative += "index.html";
    const filePath = normalize(join(root, relative));
    if (!filePath.startsWith(normalize(root))) {
      send(response, 403, "Forbidden");
      return;
    }

    try {
      const data = await readFile(filePath);
      send(response, 200, data, types[extname(filePath)] ?? "application/octet-stream");
    } catch {
      const index = await readFile(join(root, "index.html"));
      send(response, 200, index, "text/html; charset=utf-8");
    }
  } catch {
    send(response, 500, "Preview server error");
  }
});

server.listen(port, host, () => {
  console.log(`Claimly pages preview at http://${host}:${port}${prefix}/`);
});
