import { mkdir, copyFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "app.js", "model.js", "style.css", "auth.js", "chat.js", "config.js", "profile.js"])
  await copyFile(file, `dist/${file}`);
console.log("Build concluído: dist/");
