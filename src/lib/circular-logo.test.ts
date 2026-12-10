import { describe, it, expect } from "vitest";
import { circularLogoZoom, measureCircularLogoZoom } from "./circular-logo";
const size=128;
function fixture(radius:number,dx=0,dy=0,transparent=false){
 const data=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4;
  const inside=Math.hypot(x-63.5-dx,y-63.5-dy)<=radius;
  data.set(inside?[180,74,130,255]:[255,255,255,transparent?0:255],i);
 }
 return data;
}
describe("circular sponsor logo",()=>{
 it("expands a circle with an embedded white margin nearly to the frame",()=>{
  const zoom=circularLogoZoom(fixture(48),size);
  expect(zoom).toBeGreaterThan(1.27);expect(zoom).toBeLessThan(1.34);
  expect(96*zoom/size).toBeGreaterThan(.96);
 });
 it("removes transparent margins too",()=>expect(circularLogoZoom(fixture(48,0,0,true),size)).toBeGreaterThan(1.27));
 it("does not enlarge already fitted logos",()=>expect(circularLogoZoom(fixture(63),size)).toBe(1));
 it("does not crop markedly off-center content",()=>expect(circularLogoZoom(fixture(43,12,0),size)).toBe(1));
 it("does not infer a crop from blank pixels",()=>expect(circularLogoZoom(new Uint8ClampedArray(size*size*4),size)).toBe(1));
 it("does not enlarge rectangular images or unloaded images",()=>{
  expect(measureCircularLogoZoom({naturalWidth:500,naturalHeight:200} as HTMLImageElement)).toBe(1);
  expect(measureCircularLogoZoom({naturalWidth:0,naturalHeight:0} as HTMLImageElement)).toBe(1);
 });
 it("bounds enlargement",()=>expect(circularLogoZoom(fixture(30),size)).toBe(1.5));
});
