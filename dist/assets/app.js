const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
const safe=s=>(s||"image").replace(/\.[^.]+$/,"").replace(/[^\w-]+/g,"-").slice(0,48)||"image";
const accepted=["image/jpeg","image/png","image/webp"];
const state={worker:null,urls:[],files:[]};
function msg(el,text,kind=""){el.textContent=text;el.className=`status ${kind}`;}
function save(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}
function imageFile(f){return f&&accepted.includes(f.type)&&f.size<=40*1024*1024;}
function worker(){if(!state.worker){state.worker=new Worker("/workers/image.worker.js");state.worker.onmessage=({data:d})=>{const row=document.querySelector(`[data-job="${d.id}"]`);if(!row)return;const status=row.querySelector(".job-status"),bar=row.querySelector("progress");if(d.type==="progress"){bar.value=d.progress;status.textContent=d.message;}else if(d.type==="error"){bar.value=0;status.textContent=d.message;row.classList.add("failed");}else{bar.value=100;status.textContent=`${d.message} ${fmt(d.originalSize)} → ${fmt(d.outputSize)}.`;const b=document.createElement("button");b.className="small-btn";b.textContent="Download";b.onclick=()=>save(d.blob,`${safe(row.dataset.name)}-reelfix.${d.extension}`);row.querySelector(".job-actions").replaceChildren(b);row.classList.add(d.reduced?"success":"unchanged");}};}return state.worker;}
let jobId=0;
$("#compress-files").addEventListener("change",e=>{state.files=[...e.target.files];renderQueue();updateCompressionControls();});
function renderQueue(){const q=$("#queue");q.replaceChildren();state.files.forEach((f,i)=>{const row=document.createElement("div");row.className="job";row.dataset.job="pending-"+i;row.dataset.name=f.name;row.innerHTML=`<div class="job-main"><b></b><small></small></div><progress max="100" value="0"></progress><span class="job-status">Ready</span><div class="job-actions"></div>`;row.querySelector("b").textContent=f.name;row.querySelector("small").textContent=fmt(f.size);q.append(row);});$("#compress-run").disabled=!state.files.length;}
$("#compress-run").addEventListener("click",async()=>{if(!state.files.length)return;const w=worker();$("#compress-run").disabled=true;for(let i=0;i<state.files.length;i++){const f=state.files[i];const row=[...$("#queue").children][i];if(!imageFile(f)){row.querySelector(".job-status").textContent="Unsupported file or over 40 MB.";row.classList.add("failed");continue;}const id=++jobId;row.dataset.job=id;row.querySelector(".job-status").textContent="Queued…";const format=$("#format").value,targetKB=Number($("#target").value)||0,quality=Number($("#quality").value)/100;w.postMessage({id,file:f,format,targetKB,quality});await new Promise(resolve=>{const handler=({data})=>{if(data.id===id&&(data.type==="done"||data.type==="error")){w.removeEventListener("message",handler);resolve();}};w.addEventListener("message",handler);});}$("#compress-run").disabled=false;});
$("#quality").addEventListener("input",e=>$("#quality-value").textContent=`${e.target.value}%`);
function updateCompressionControls(){
 const pngPassThrough=$("#format").value==="same" && state.files.some(f=>f.type==="image/png");
 $("#png-note").hidden=!pngPassThrough;
 $("#quality").disabled=false;
 $("#target").disabled=false;
 $("#quality-value").textContent=`${$("#quality").value}%`;
}
$("#format").addEventListener("change",updateCompressionControls);

$("#clear-queue").addEventListener("click",()=>{state.files=[];$("#compress-files").value="";$("#queue").replaceChildren();$("#compress-run").disabled=true;updateCompressionControls();});
const presets={"story":[1080,1920],"square":[1080,1080],"portrait":[1080,1350],"landscape":[1200,630],"youtube":[1280,720],"profile":[1080,1080],"cover":[1640,624]};
let resizeImage=null,resizeURL=null;
$("#resize-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!imageFile(f)){msg($("#resize-status"),"Choose a JPG, PNG or WebP image under 40 MB.","error");return;}if(resizeURL)URL.revokeObjectURL(resizeURL);resizeURL=URL.createObjectURL(f);resizeImage=new Image();resizeImage.src=resizeURL;await resizeImage.decode();$("#resize-preview").src=resizeURL;msg($("#resize-status"),`${resizeImage.naturalWidth} × ${resizeImage.naturalHeight} · ${fmt(f.size)}`);});
$("#resize-run").addEventListener("click",async()=>{if(!resizeImage){msg($("#resize-status"),"Choose an image first.","error");return;}const [w,h]=presets[$("#resize-preset").value],c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");const fit=$("#resize-fit").value,scale=fit==="cover"?Math.max(w/resizeImage.width,h/resizeImage.height):Math.min(w/resizeImage.width,h/resizeImage.height);x.fillStyle=$("#resize-bg").value;x.fillRect(0,0,w,h);const dw=resizeImage.width*scale,dh=resizeImage.height*scale;x.drawImage(resizeImage,(w-dw)/2,(h-dh)/2,dw,dh);const type=$("#resize-format").value,b=await new Promise(r=>c.toBlob(r,type,type==="image/png"?undefined:.9));save(b,`reelfix-${w}x${h}.${type.split("/")[1].replace("jpeg","jpg")}`);msg($("#resize-status"),`Exported ${w} × ${h} · ${fmt(b.size)}.`,"success");});
let thumbImage=null,thumbURL=null;
$("#thumb-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!imageFile(f))return msg($("#thumb-status"),"Choose JPG, PNG or WebP under 40 MB.","error");if(thumbURL)URL.revokeObjectURL(thumbURL);thumbURL=URL.createObjectURL(f);thumbImage=new Image();thumbImage.src=thumbURL;await thumbImage.decode();drawThumb();});
function drawThumb(){if(!thumbImage)return;const c=$("#thumb-canvas"),x=c.getContext("2d");c.width=1280;c.height=720;const s=Math.max(1280/thumbImage.width,720/thumbImage.height),w=thumbImage.width*s,h=thumbImage.height*s;x.drawImage(thumbImage,(1280-w)/2,(720-h)/2,w,h);const t=$("#thumb-text").value.trim();if(t){x.font="900 72px Arial";x.textAlign="center";x.textBaseline="middle";x.lineWidth=10;x.strokeStyle="#000";x.fillStyle=$("#thumb-color").value;x.strokeText(t.slice(0,48),640,600,1120);x.fillText(t.slice(0,48),640,600,1120);}}
$("#thumb-text").addEventListener("input",drawThumb);$("#thumb-color").addEventListener("input",drawThumb);
$("#thumb-download").addEventListener("click",()=>{if(!thumbImage)return msg($("#thumb-status"),"Choose an image first.","error");drawThumb();$("#thumb-canvas").toBlob(b=>{save(b,"reelfix-youtube-thumbnail-1280x720.jpg");msg($("#thumb-status"),"Thumbnail downloaded · 1280 × 720.","success");},"image/jpeg",.92);});
let safeImg=null,safeURL=null;
$("#safe-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!imageFile(f))return msg($("#safe-status"),"Choose JPG, PNG or WebP under 40 MB.","error");if(safeURL)URL.revokeObjectURL(safeURL);safeURL=URL.createObjectURL(f);safeImg=new Image();safeImg.src=safeURL;await safeImg.decode();drawSafe();});
function drawSafe(){const c=$("#safe-canvas"),x=c.getContext("2d"),ratio=$("#safe-ratio").value,[w,h]=ratio==="1:1"?[600,600]:ratio==="4:5"?[480,600]:[360,640];c.width=w;c.height=h;x.fillStyle="#dce5f0";x.fillRect(0,0,w,h);if(safeImg){const s=Math.max(w/safeImg.width,h/safeImg.height),dw=safeImg.width*s,dh=safeImg.height*s;x.drawImage(safeImg,(w-dw)/2,(h-dh)/2,dw,dh);}const top=h*.14,bottom=h*.2;x.fillStyle="rgba(220,50,50,.2)";x.fillRect(0,0,w,top);x.fillRect(0,h-bottom,w,bottom);x.strokeStyle="#fff";x.lineWidth=2;x.setLineDash([7,5]);x.strokeRect(12,top+8,w-24,h-top-bottom-16);x.setLineDash([]);x.fillStyle="#fff";x.font="bold 12px Arial";x.textAlign="center";x.fillText("KEEP IMPORTANT TEXT CLEAR",w/2,top/2+4);x.fillText("LOWER UI OVERLAY AREA",w/2,h-bottom/2+4);}
$("#safe-ratio").addEventListener("change",drawSafe);drawSafe();
let videoURL=null;
$("#video-file").addEventListener("change",e=>{const f=e.target.files[0];if(!f||!f.type.startsWith("video/"))return msg($("#video-status"),"Choose a supported video file.","error");if(f.size>250*1024*1024)return msg($("#video-status"),"For browser stability, choose a video under 250 MB.","error");if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(f);$("#video-preview").src=videoURL;$("#video-preview").hidden=false;$("#video-status").textContent="Preview only: this tool does not re-encode or export the full video yet."});
const searchInput=$("#tool-search");
if(searchInput){
  const cards=$$("#tool-grid .card"), count=$("#tool-count");
  searchInput.addEventListener("input",()=>{
    const q=searchInput.value.trim().toLowerCase();let shown=0;
    cards.forEach(card=>{const match=!q||card.innerText.toLowerCase().includes(q);card.hidden=!match;if(match)shown++;});
    count.textContent=`${shown} of ${cards.length} tools shown`;
  });
}
$("#year").textContent=new Date().getFullYear();
