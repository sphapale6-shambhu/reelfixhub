self.onmessage=async({data})=>{
 const {id,file,format,targetKB,quality}=data;
 try{
  // Launch-stable fallback: do not run the experimental PNG encoder.
  // PNG originals in "keep original format" mode are returned unchanged.
  if(file.type==="image/png" && format==="same"){
   self.postMessage({id,type:"progress",progress:100,message:"PNG compression unavailable; keeping original PNG…"});
   self.postMessage({id,type:"done",blob:file,outputType:"image/png",extension:"png",
    originalSize:file.size,outputSize:file.size,reduced:false,
    message:"PNG compression is temporarily unavailable; original PNG kept unchanged."});
   return;
  }
  self.postMessage({id,type:"progress",progress:5,message:"Reading image…"});
  const bitmap=await createImageBitmap(file);
  const outputType=format==="same"?(file.type||"image/png"):format;
  let blob;
  if(outputType==="image/png"){
   // No PNG output option is exposed in the launch UI; guard against stale clients.
   bitmap.close();
   throw new Error("PNG output is temporarily unavailable. Choose JPG or WebP.");
  }else{
   const canvas=new OffscreenCanvas(bitmap.width,bitmap.height),ctx=canvas.getContext("2d",{alpha:true});
   ctx.drawImage(bitmap,0,0);const target=Number(targetKB)*1024;
   let lo=.35,hi=Math.max(.36,Math.min(.96,Number(quality)||.82)),best=await canvas.convertToBlob({type:outputType,quality:hi});
   if(target>0&&best.size>target){for(let i=0;i<10;i++){const q=(lo+hi)/2,b=await canvas.convertToBlob({type:outputType,quality:q});if(Math.abs(b.size-target)<Math.abs(best.size-target))best=b;if(b.size>target)hi=q;else lo=q;self.postMessage({id,type:"progress",progress:25+i*6,message:`Tuning quality… ${i+1}/10`});if(Math.abs(b.size-target)/target<.025)break;}}
   blob=best;
  }
  bitmap.close();
  const reduced=blob.size<file.size;
  self.postMessage({id,type:"done",blob,outputType,extension:ext(outputType),originalSize:file.size,outputSize:blob.size,reduced,
   message:reduced?"Compressed successfully.":"This image could not be made smaller at the selected settings; original file kept."});
 }catch(e){self.postMessage({id,type:"error",message:e?.message||"Could not process this image."});}
};
