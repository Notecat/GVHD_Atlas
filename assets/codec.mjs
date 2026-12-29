// Each nonzero is an observation gap and an index into its lossless double dictionary.
function stream(bytes){
 let i=0;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
 return {num(){let n=0,b,s=0;do{if(i>=bytes.length||s>28)throw Error('Invalid data block');b=bytes[i++];n|=(b&127)<<s;s+=7}while(b&128);return n},
 double(){i+=8;return view.getFloat64(i-8,true)},end(){if(i!==bytes.length)throw Error('Unexpected block length')}}
}
export function dictionary(bytes,n){
 const r=stream(bytes),dict=new Array(n)
 for(let j=0;j<n;j++){const d=dict[j]=new Float64Array(r.num());for(let k=0;k<d.length;k++)d[k]=r.double()}
 r.end();return dict
}
export function decode(bytes,dict,count,visit,target=-1){
 const r=stream(bytes),ids=new Int32Array(dict.length)
 for(let g=0;g<count;g++){
  const n=r.num();let last=-1
  if(n>ids.length)throw Error('Invalid gene length')
  for(let k=0;k<n;k++)ids[k]=last=last+1+r.num()
  if(last>=dict.length)throw Error('Invalid coordinate index')
  const take=target<0||target===g,values=take?new Float64Array(n):null
  for(let k=0;k<n;k++){
   const index=r.num()
   if(take){const v=dict[ids[k]][index];if(!(v>=0&&Number.isFinite(v)))throw Error('Invalid expression');values[k]=v}
  }
  if(take)visit(g,ids.subarray(0,n),values)
  if(g===target)return
 }
 r.end()
}
export async function unpack(url){
 const res=await fetch(url)
 if(!res.ok)throw Error('Missing data file ('+res.status+')')
 const bytes = new Uint8Array(await res.arrayBuffer())
 if (bytes[0] === 0x28 && bytes[1] === 0xb5 && bytes[2] === 0x2f && bytes[3] === 0xfd) {
  const { default: Zstd } = await import('../viewer/assets/zstd-DoGJTjDa-DgaWyPMJ.js')
  return new Zstd().decode(bytes)
 }
 const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Uint8Array(await new Response(decoded).arrayBuffer())
}
