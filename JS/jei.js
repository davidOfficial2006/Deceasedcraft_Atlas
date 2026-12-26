// All coordinates are JEI GUI units. The whole board scales as one surface.
(function(){
const art="../Images/web/jei/";
const presets={
 "搅拌碗（面包坊）":["crafting_bowl",0,0,176,85,110,35,[50,25],[50,43],[32,25],[32,43]],
 "沉浸工程 园艺玻璃罩":["cloche",0,0,176,77,116,25,[62,34],[62,54]],
 "家具工作台（翻新家具）":["furniture2",0,0,118,64,96,24],
 "砧板切片（翻新家具）":["furniture",0,36,133,36,111,10,[25,6]],
 "冰柜（翻新家具）":["furniture",0,0,93,36,67,10,[7,10]],
 "平底锅（翻新家具）":["furniture",0,72,124,82,102,36,[27,6]],
 "微波炉（翻新家具）":["furniture",0,154,93,36,67,10,[7,10]],
 "烤箱（翻新家具）":["furniture2",177,0,79,62,58,41,[58,5]],
 "烤面包机（翻新家具）":["furniture",151,0,105,57,83,19,[18,4]],
 "缝纫台":["sewing_table_screen",10,30,156,33,124,9,[8,9],[55,9]],
 "烘焙台（面包坊）":["baking_station",0,0,176,85,110,35,[50,25],[50,43]],
 "苹果压榨（葡萄酒）":["apple_press_gui",10,10,160,70,91,40,[34,24]],
 "苹果发酵（葡萄酒）":["apple_press_gui",10,10,160,70,109,8,[91,40],[109,40]],
 "沉浸工程 合金窑":["alloy_smelter",36,15,106,56,84,20,[2,2],[30,2]],
 "沉浸工程 焦炉":["coke_oven",26,16,123,55,59,19,[4,19]],
 "砧板（农夫乐事）":["cutting_board",0,0,117,57,87,19,[16,8],[16,27]],
 "厨锅（农夫乐事）":["cooking_pot",0,0,116,56,95,10,[2,2],[20,2],[38,2],[2,20],[20,20],[38,20],[63,39]],
 "载具设计台":["jei_crafting",0,0,134,97,59,71,...Array.from({length:21},(_,i)=>[6+i%7*17,6+Math.floor(i/7)*17])]
};
window.renderJei=function(rec,id,esc,ico,result){
 const s=rec.station,mat=rec.materials,n=mat.length,grid=rec.grid;
 if(s.includes("MrCrayfish"))return "";
 const fluid=(rec.fluids||[]).map(x=>'<span>'+esc(x)+'</span>').join("");
 if(rec.alternative)return fluid?'<div class="jei-fluids">'+fluid+'</div>':"";
 let width,height,html="",hint="点选材料查看用量";
 function pos(x,y,w,h){return 'left:'+x*100/width+'%;top:'+y*100/height+'%;width:'+w*100/width+'%;height:'+h*100/height+'%'}
 function pic(n,x,y,w,h,u=0,v=0,atlas=0){
  const clip=atlas?';background-size:'+atlas*100/w+'% '+atlas*100/h+'%;background-position:'+u*100/(atlas-w)+'% '+v*100/(atlas-h)+'%':'';
  html+='<i aria-hidden="true" style="'+pos(x,y,w,h)+';background-image:url('+art+n+'.png)'+clip+'"></i>';
 }
 function count(x,y,num){
  if(!(num>1))return;
  const str=String(num);
  for(let i=0;i<str.length;i++){
   const dx=x+11-(str.length-i-1)*6;
   html+='<i class="jei-number" style="'+pos(dx,y+9,8,8)+';background-image:url('+art+'ascii.png);background-size:1600%;background-position:'+Number(str[i])*100/15+'% 20%"></i>';
  }
 }
 function input(i,x,y,slot=true,qty=true){
  if(slot)pic("slot",x-1,y-1,18,18);
  const m=mat[i-1];if(!m)return;
  html+='<button type="button" data-slot="'+i+'" title="'+esc(m.name)+'" aria-label="'+esc(m.name)+'" style="'+pos(x,y,16,16)+'">'+ico(m,32)+'</button>';
  if(qty)count(x,y,m.count);
 }
 function output(x,y,frame=true){
  if(frame)pic('output_slot',x-5,y-5,26,26);
  html+='<div class="jei-result" style="'+pos(x,y,16,16)+'">'+result(32)+'</div>';
  count(x,y,rec.count);
 }
 const preset=presets[s],bench=s==='工作台'||s==='工作台 · 无序'||s.startsWith('工作台（冲洗')||s.startsWith('exposure:');
 const create=s.startsWith("Create ")||s.includes('Fluid')||s.includes('柴油发电机');
 const shapeless=mat.flatMap((m,i)=>Array(Math.min(10,m.count||1)).fill(i+1));
 if(s.includes("矿脉")){width=180;height=105;pic("jei_excavator",0,0,width,height,0,0,256);output(82,12);hint="矿脉产出 · 概率见下方"}else if(bench&&(grid||s!=='工作台'&&shapeless.length<=9)){
  width=116;height=54;
  const rows=grid?grid.map(r=>r.length===1?[0,...r]:r):null;
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)
   input(rows?rows[y]?.[x]:shapeless[y*3+x],1+x*18,1+y*18,true,false);
  pic('recipe_arrow',61,19,22,16);
  if(s.includes('无序')){pic('shapeless_icon',104,0,10,10);hint="无序合成 · 摆放位置不限"}
  output(95,19);
 }else if(preset&&(n<=preset.length-7||preset[0]==='furniture2'&&s.startsWith('家具')&&n<=9)){
  const [name,u,v,w,h,ox,oy,...points]=preset;width=w;height=h;
  pic(name,0,0,w,h,u,v,256);
  mat.forEach((m,i)=>{
   if(points.length)input(i+1,...points[i],false);
   else{
    const x=6+18*(i%3)+(3-Math.min(n,3))*9,y=6+18*Math.floor(i/3)+(3-Math.ceil(n/3))*9;
    pic(name,x-1,y-1,18,18,0,64,256);input(i+1,x,y,false);
   }
  });
  output(ox,oy,false);
  }else if(rec.steps&&n>1&&n<=7){
  width=180;height=87;input(1,16,55);pic("widgets",45,58,71,10,19,0,256);output(146,55);
  const step=156/(n-1);
  for(let k=1;k<n;k++){
   const x=4+(k-.5)*step;
   pic("widgets",x-1,6,18,18,0,0,256);input(k+1,x,7,false);
   pic("widgets",x-1,29,18,14,0,21,256);
  }
  hint="按下方步骤依次加工";
 }else if(s.startsWith('枪械工作台')&&n<=12){
  width=160;height=40;pic('slot',2,11,18,18);output(3,12,false);
  mat.forEach((m,i)=>input(i+1,35+i%6*20,n<=6?12:i<6?2:22));
 }else if((s==='切石机'||s.startsWith("锻造台"))&&n<=3){
  width=112;height=34;const start=55-18*n;
  mat.forEach((m,i)=>input(i+1,start+18*i,9));pic('recipe_arrow',61,9,22,16);output(91,9);
 }else if(['熔炉','高炉','烟熏炉','营火'].includes(s)&&n===1){
  width=94;height=48;input(1,6,6);pic('flame',7,26,14,14);pic('recipe_arrow',33,16,22,16);output(68,16);
 }else{
  const cols=grid?grid[0].length:Math.max(1,Math.min(5,Math.ceil(Math.sqrt(n)))),rows=grid?grid.length:Math.max(1,Math.ceil(n/cols));
  width=cols*18+(create?88:72);height=Math.max(42,rows*18+10);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const i=grid?grid[y][x]:y*cols+x+1,dx=6+18*x,dy=(height-rows*18)/2+1+18*y;
   if(create)pic('widgets',dx-1,dy-1,18,18,0,0,256);
   if(!n&&fluid)html+='<strong style="position:absolute;display:grid;place-items:center;color:#85d9ff;'+pos(dx,dy,16,16)+'">◆</strong>';
   else input(i,dx,dy,!create,!grid);
  }
  if(create)pic('widgets',cols*18+10,height/2-5,42,10,19,10,256);
  else pic('recipe_arrow',cols*18+12,height/2-8,22,16);
  output(width-23,height/2-8);
  if(rec.steps)hint="按下方步骤依次加工";
 }
 if(!n&&!s.includes("矿脉"))hint="流体加工";return '<div class="jei"><div class="jei-board" style="max-width:'+width*3+'px;aspect-ratio:'+width+'/'+height+'">'+html+'</div>'+(fluid?'<div class="jei-fluids">'+fluid+'</div>':'')+'<output aria-live="polite">'+hint+'</output></div>';
};
})();