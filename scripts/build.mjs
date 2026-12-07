import { cp, mkdir, rm } from "node:fs/promises";
await rm("dist",{recursive:true,force:true});
await mkdir("dist",{recursive:true});
for (const item of ["index.html","about.html","privacy.html","terms.html","contact.html","copyright.html","assets","workers","tools","robots.txt","sitemap.xml"]) {
  try { await cp(item,`dist/${item}`,{recursive:true}); } catch {}
}
console.log("Static build complete: dist/");
