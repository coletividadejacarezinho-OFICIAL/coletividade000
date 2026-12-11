import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Run only after the complete Vite/Nitro build has exited successfully.
// Nitro can replace its public output after Vite closeBundle hooks.
const generated = "dist/client";
const output = ".output/public";
const worker = join(generated, "sw.js");
if (!existsSync(worker)) throw Error("Workbox did not generate " + worker);
const body = readFileSync(worker, "utf8");
if (!body.includes("whatsapp-share-worker.js")) throw Error("Generated SW does not import the share handler");
const modules = readdirSync(generated).filter(name => /^workbox-.*\.js$/.test(name));
if (!modules.length) throw Error("Workbox runtime missing");
mkdirSync(generated, {recursive:true});
for (const file of ["whatsapp-share-worker.js","manifest.webmanifest"]) {
  copyFileSync(join("public",file),join(generated,file));
}
if (existsSync(output)) {
  for (const file of ["whatsapp-share-worker.js","manifest.webmanifest","sw.js",...modules]) {
    copyFileSync(join(generated,file),join(output,file));
  }
}
for (const dir of [generated, ...(existsSync(output) ? [output] : [])]) {
  for (const file of ["whatsapp-share-worker.js","manifest.webmanifest","sw.js",...modules]) {
    if (!existsSync(join(dir,file))) throw Error("Missing " + join(dir,file));
  }
  console.log("Share deployment assets verified:", dir);
}
