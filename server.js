import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const files = {
  "/": ["index.html", "text/html"],
  "/index.html": ["index.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/model.js": ["model.js", "text/javascript"],
  "/auth.js": ["auth.js", "text/javascript"],
  "/chat.js": ["chat.js", "text/javascript"],
  "/profile.js": ["profile.js", "text/javascript"],
  "/config.js": ["config.js", "text/javascript"],
  "/style.css": ["style.css", "text/css"],
};
createServer(async (req, res) => {
  const file = files[new URL(req.url, "http://localhost").pathname];
  if (!file) {
    res.writeHead(404);
    res.end("Não encontrado");
    return;
  }
  try {
    res.setHeader("Content-Type", `${file[1]}; charset=utf-8`);
    res.end(await readFile(new URL(file[0], import.meta.url)));
  } catch {
    res.writeHead(500);
    res.end("Erro ao carregar arquivo");
  }
}).listen(5180, "127.0.0.1", () => console.log("SIGTE: http://127.0.0.1:5180"));
