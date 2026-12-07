import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
const root=process.env.PREVIEW_DIR||"dist";
const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml",".xml":"application/xml",".png":"image/png"};
createServer((req,res)=>{
 let p=decodeURIComponent((req.url||"/").split("?")[0]);
 if(p==="/")p="/index.html";
 let f=join(root,normalize(p).replace(/^(\.\.[/\\])+/, ""));
 if(existsSync(f)&&statSync(f).isDirectory())f=join(f,"index.html");
 if(!existsSync(f)){res.writeHead(404);res.end("Not found");return;}
 res.writeHead(200,{"Content-Type":types[extname(f)]||"application/octet-stream","X-Content-Type-Options":"nosniff"});
 createReadStream(f).pipe(res);
}).listen(4321,()=>console.log("Preview: http://localhost:4321"));
