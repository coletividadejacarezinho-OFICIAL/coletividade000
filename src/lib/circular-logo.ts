// Detect only approximately symmetric, neutral margins baked into square logos.
// Preserve the source asset; zoom is display-only and bounded.
export function circularLogoZoom(pixels: Uint8ClampedArray, size: number): number {
  if (size < 16 || pixels.length !== size * size * 4) return 1;
  let left=size, right=-1, top=size, bottom=-1, ink=0;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    const r=pixels[i]!,g=pixels[i+1]!,b=pixels[i+2]!,a=pixels[i+3]!;
    // Ignore fully transparent and nearly white neutral background.
    if(a<32 || (Math.min(r,g,b)>=235 && Math.max(r,g,b)-Math.min(r,g,b)<=18))continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);ink++;
  }
  if(ink<size*size*.08)return 1;
  const w=right-left+1,h=bottom-top+1;
  const margin=Math.min(left,top,size-1-right,size-1-bottom);
  if(margin<size*.035 || Math.abs(w-h)>size*.15 ||
    Math.abs(left-(size-1-right))>size*.08 ||
    Math.abs(top-(size-1-bottom))>size*.08)return 1;
  // Keep a small safety margin so the edge of the circular artwork is not cut.
  return Math.max(1,Math.min(1.5,size/(Math.max(w,h)+size*.018)));
}

export function measureCircularLogoZoom(image: HTMLImageElement):number {
  const {naturalWidth:w,naturalHeight:h}=image;
  if(!w||!h||Math.abs(w-h)/Math.max(w,h)>.08)return 1;
  try{
    const size=128,canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    if(!ctx)return 1;
    ctx.drawImage(image,0,0,size,size);
    return circularLogoZoom(ctx.getImageData(0,0,size,size).data,size);
  }catch{return 1;}
}
