import fs from "fs";
import path from "path";

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === ".git") continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?|css|md|json)$/.test(name)) out.push(p);
  }
  return out;
}

const files = walk(".");
const bad = [];
for (const f of files) {
  const b = fs.readFileSync(f);
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    bad.push(f);
  }
}
console.log(bad.length ? bad.join("\n") : "all utf8 ok");
