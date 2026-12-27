/* wz-model-gzip:begin */
window.WZReadGzip = (() => {
// Compatibility path for older browsers without DecompressionStream.
 // Handles the fixed-header gzip files produced by bundle.py.
 function unpack(data){
  const length=new DataView(data.buffer,data.byteOffset,data.byteLength).getUint32(data.length-4,true);
  if(data[0]!==31||data[1]!==139||data[2]!==8||data[3]||length>32*1024*1024)throw Error('资源格式不兼容');
  let pos=10,n=0,bits=0,offset=0;
  const out=new Uint8Array(length);
  function peek(k){
   while(n<k){
    if(pos>=data.length)throw Error('数据块缺失');
    bits|=data[pos++]<<n;n+=8
   }
   return bits&((1<<k)-1)
  }
  function read(k){const v=peek(k);n-=k;bits>>>=k;return v}
  function table(widths){
   const counts=new Uint16Array(16),first=new Uint16Array(16);
   let max=0;
   for(const w of widths)if(w){counts[w]++;max=Math.max(max,w)}
   const map=new Uint16Array(1<<max);
   for(let w=1;w<=max;w++)first[w]=(first[w-1]+counts[w-1])<<1;
   widths.forEach((w,symbol)=>{
    if(!w)return;
    let code=first[w]++,rev=0;
    for(let i=0;i<w;i++){rev=rev*2+(code&1);code>>>=1}
    for(let i=rev;i<map.length;i+=1<<w)map[i]=(symbol<<4)|w
   });
   return ()=>{const v=map[peek(max)];if(!v)throw Error('无效编码');read(v&15);return v>>>4}
  }
  let last;
  do{
   last=read(1);const type=read(2);
   if(!type){
    read(n%8);const size=read(16);if((size^65535)!==read(16))throw Error('资源块大小错误');
    for(let i=0;i<size;i++)out[offset++]=read(8);
    continue
   }
   let literal,distance;
   if(type===1){
    literal=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
    distance=table(Array(32).fill(5))
   }else if(type===2){
    const a=read(5)+257,b=read(5)+1,c=read(4)+4;
    const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],w=Array(19).fill(0);
    for(let i=0;i<c;i++)w[order[i]]=read(3);
    const next=table(w),widths=[];
    while(widths.length<a+b){
     const id=next();
     if(id<16)widths.push(id);
     else{
      const count=id===16?3+read(2):id===17?3+read(3):11+read(7);
      const value=id===16?widths[widths.length-1]:0;
      for(let i=0;i<count;i++)widths.push(value)
     }
    }
    literal=table(widths.slice(0,a));distance=table(widths.slice(a))
   }else throw Error('数据块损坏');
   for(;;){
    const x=literal();
    if(x===256)break;
    if(x<256){out[offset++]=x;continue}
    const len=x-257,bitsL=(len>>>2)-1;
    const size=len===28?258:len<8?len+3:3+((4+(len&3))<<bitsL)+read(bitsL);
    const d=distance(),bitsD=(d>>>1)-1;
    const back=d<4?d+1:1+((2+(d&1))<<bitsD)+read(bitsD);
    if(back>offset||offset+size>length)throw Error('压缩块超出范围');
    for(let i=0;i<size;i++){out[offset]=out[offset-back];offset++}
   }
  }while(!last);
  if(offset!==length)throw Error('文件长度不一致');
  return out
 }

 return async file => {
  if (typeof DecompressionStream === 'function' && file.stream)
   return new Response(file.stream().pipeThrough(new DecompressionStream('gzip')));
  return new Response(unpack(new Uint8Array(await file.arrayBuffer())));
 };
})();
/* wz-model-gzip:end */
