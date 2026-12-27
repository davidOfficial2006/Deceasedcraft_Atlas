/* The original renderer stays in its own document. Archive data is read only
   for the model on screen. file:// builds use classic scripts, not fetch. */
const arg=(()=>{try{return JSON.parse(window.name||'{}')||{}}catch{return {}}})();
const vehicleKey=arg.id||new URLSearchParams(location.hash.slice(1)).get('id');
// Keep the original indices: textures, thumbnails and driving data use them.
const archivedIds=new Set((window.WZGarage?.archived||[]).map(m=>m.id));
const inArchive=archivedIds.has(vehicleKey);
const visibleCars=cars.map((c,i)=>i).filter(i=>archivedIds.has(cars[i].id)===inArchive);
const startCar=visibleCars.find(i=>cars[i].id===vehicleKey)??visibleCars[0];
const startSkin=cars[startCar].skins[arg.skin]?Number(arg.skin):0;
const embedded=document.URL==='about:srcdoc'||location.protocol==='about:';
const storeDoc=embedded?parent.document:document;
function asset(path){
 if(!path)return '';
 if(embedded)return parent.wzResolve(path);
 return document.getElementById(path.split('/').pop())?.textContent||path
}
const pending=new Map(),resident=new Map();
window.wzChunk=(i,values)=>{
 resident.set(i,values);
 if(resident.size>34)resident.delete(resident.keys().next().value);
 pending.get(i)?.resolve(values);pending.delete(i);
};
async function getData(ref){
 if(!ref)throw Error('缺少模型资源');
 const [index,n]=ref;
 let values=resident.get(index);
 if(!values){
  const packed=storeDoc.getElementById('wz-p'+index);
  if(packed){
   values=JSON.parse(packed.textContent);
   window.wzChunk(index,values)
  }else{
   if(!pending.has(index)){
    let resolve,reject;
    const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
    pending.set(index,{resolve,reject,promise});
    const s=document.createElement('script');s.src='../Models/garage/'+chunks[index];
    s.onload=()=>s.remove();
    s.onerror=()=>{pending.delete(index);s.remove();reject(Error('无法加载模型数据 '+index))};
    document.head.appendChild(s)
   }
   values=await pending.get(index).promise
  }
 }
 return values[n]
}
const dom=id=>document.getElementById(id);
const renderCanvas=document.createElement('canvas');
let gl=null;
try{gl=renderCanvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{}
function selected(i,s){
 const c=cars[i];
 document.documentElement.dataset.scene=c.group==='船只'?'teal':c.group.endsWith('飞机')?'sky':'orange';
 const legacy=archivedIds.has(c.id);
 document.body.classList.toggle('archived',legacy);
 if(!c.slots?.length&&!dom('toolbox').hidden)dom('close').click();
 dom('edit').hidden=dom('edit').disabled=!c.slots?.length;
 if(parent!==window)parent.postMessage({kind:'wz-vehicle',id:c.id,skin:s},'*');
}
function showFallback(i,note){
 dom('fallback').src=asset(thumbs[i]);dom('fallback').hidden=false;
 dom('status').textContent=note
}
function drawer(open){
 document.body.classList.toggle('browsing',open);
 dom('choose').setAttribute('aria-expanded',String(open))
}
dom('choose').onclick=()=>drawer(!document.body.classList.contains('browsing'));
dom('confirm').onclick=()=>drawer(false);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
  if(document.body.classList.contains('browsing'))drawer(false);
  else if(!dom('toolbox').hidden)dom('close').click();
  else if(parent!==window)parent.postMessage({kind:'wz-exit'},'*')
 }
});
dom('navsel').addEventListener('change',()=>drawer(false));
function staticLibrary(){
 document.body.classList.add('static');
 let cur=startCar,ids=[];
 function choose(i){
  cur=i;const car=cars[i];selected(i,0);
  dom('title').textContent=car.title;dom('tag').textContent=car.group+' / '+car.id;
  dom('navsel').value=i;
  showFallback(i,'当前浏览器无法打开 3D，显示默认外观');
  dom('info').textContent='可在支持 WebGL 2 和 gzip 解压的浏览器中查看和组装模型。'
 }
 function filter(){
  const q=dom('q').value.trim().toLowerCase();
  ids=visibleCars.filter(i=>(!dom('cat').value||dom('cat').value===cars[i].group)&&(cars[i].title+' '+cars[i].id).toLowerCase().includes(q));
  dom('navsel').replaceChildren(...ids.map(i=>new Option(cars[i].title,i)));
  dom('list').replaceChildren(...ids.map(i=>{let b=document.createElement('button');b.textContent=cars[i].title;b.onclick=()=>choose(i);return b}));
  dom('num').textContent=ids.length+' / '+visibleCars.length+' 个配置';
  if(ids.length)choose(ids.includes(cur)?cur:ids[0])
 }
 for(let group of new Set(visibleCars.map(i=>cars[i].group)))dom('cat').add(new Option(group,group));
 dom('cat').onchange=dom('q').oninput=filter;dom('navsel').onchange=e=>choose(+e.target.value);
 for(let dir of [-1,1])dom(dir<0?'prev':'next').onclick=()=>{if(ids.length)choose(ids[(ids.indexOf(cur)+dir+ids.length)%ids.length])};
 filter()
}


if(gl&&window.DecompressionStream){
const $=id=>document.getElementById(id),T=THREE,V=$('viewer'),S=new T.Scene(),C=new T.PerspectiveCamera(36,1,.01,1500),R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,canvas:renderCanvas,context:gl})
V.prepend(R.domElement);R.setPixelRatio(Math.min(innerWidth<850?1.5:2,Math.max(1,devicePixelRatio)));R.outputEncoding=T.sRGBEncoding
const O=new T.OrbitControls(C,R.domElement);O.enableDamping=false;O.autoRotateSpeed=2
/* Bliss (Chocapic13' Shaders edit) + Clrwl. WebGL adaptation.
Credits: Chocapic13, Xonk, Clrwl, Benjamin Wrensch, Filament and Three.js.
License, as stated by Chocapic13:
Sharing a modified version of my shaders:

    You are not allowed to claim any of the code included in "Chocapic13' shaders" as your own

    You can share a modified version of my shaders if you respect the following title scheme : " -Name of the shaderpack- (Chocapic13' Shaders edit) "

    You cannot use any monetizing links (for example adfoc.us ; adf.ly)

    The rules of modification and sharing have to be same as the one here (copy paste all these rules in your post and change depending if you allow modification or not), you cannot make your own rules, you can only choose if you allow redistribution.

    I have to be clearly credited

    You cannot use any version older than "Chocapic13' Shaders V4" as a base, however you can modify older versions for personal use

Common sense : if you want a feature from another shaderpack or want to use a piece of code found on the web, make sure the code is open source. In doubt ask the creator.

Common sense #2 : share your modification only if you think it adds something really useful to the shaderpack(not only 2-3 constants changed)
Special level of permission; with written permission from Chocapic13, on request if you think your shaderpack is an huge modification from the original:

    Allows to use monetizing links

    Allows to create your own sharing rules

    Shaderpack name can be chosen

    Listed on Chocapic13' shaders official thread

    Chocapic13 still have to be clearly credited

Using this shaderpack in a video or a picture:

    You are allowed to use this shaderpack for screenshots and videos if you give the shaderpack name in the description/message

    You are allowed to use this shaderpack in monetized videos if you respect the rule above.

Minecraft websites:

    The download link must redirect to the download link given in the shaderpack's official thread

    There has to be a link to the shaderpack's official thread

    You are not allowed to add any monetizing link to the shaderpack download

If you are not sure about what you are allowed to do or not, PM Chocapic13 on http://www.minecraftforum.net/.

Not respecting these rules can and will result in a request of thread/download shutdown to the host/administrator, with or without warning. Intellectual property stealing is punished by law.

*/
const atlasOrbit={value:false}; window.WZ_BLISS = Object.freeze({
  "pack": "Bliss_v2.1.2_(Chocapic13_Shaders_edit) + Clrwl_1.0.5",
  "samples": 12,
  "distance": 96.0,
  "rotation": -35.0,
  "transforms": "vec3 agxDefaultContrastApprox( vec3 x ) {\n\tvec3 x2 = x * x;\n\tvec3 x4 = x2 * x2;\n\n\treturn + 15.5 * x4 * x2\n\t\t- 40.14 * x4 * x\n\t\t+ 31.96 * x4\n\t\t- 6.868 * x2 * x\n\t\t+ 0.4298 * x2\n\t\t+ 0.1191 * x\n\t\t- 0.00232;\n}\nvec3 agxLook(vec3 val) {\n  const vec3 lw = vec3(0.2126, 0.7152, 0.0722);\n  float luma = dot(val, lw);\n  \n  // Default\n  vec3 offset = vec3(0.0);\n  vec3 slope = vec3(1.0);\n  vec3 power = vec3(1.0);\n  float sat = 1.25;\n \n  // ASC CDL\n  val = max(val * slope + offset,vec3(0.0));\n  return luma + sat * (val - luma);\n}\nvec3 ToneMap_AgX_minimal( vec3 color ) {\n\t// AgX constants from Benjamin Wrensch ( I HATE THE BRIGHTS GOING TO WHITE )\n    const mat3 AgXInsetMatrix = mat3(\n        0.842479062253094, 0.0423282422610123, 0.0423756549057051,\n        0.0784335999999992,  0.878468636469772,  0.0784336,\n        0.0792237451477643, 0.0791661274605434, 0.879142973793104);\n\n    const mat3 AgXOutsetMatrix = mat3(\n        1.19687900512017, -0.0528968517574562, -0.0529716355144438,\n        -0.0980208811401368, 1.15190312990417, -0.0980434501171241,\n        -0.0990297440797205, -0.0989611768448433, 1.15107367264116);\n\n\t// LOG2_MIN      = -10.0\n\t// LOG2_MAX      =  +6.5\n\t// MIDDLE_GRAY   =  0.18\n\tconst float AgxMinEv = - 12.47393;  // log2( pow( 2, LOG2_MIN ) * MIDDLE_GRAY )\n\tconst float AgxMaxEv = 4.026069;    // log2( pow( 2, LOG2_MAX ) * MIDDLE_GRAY )\n\n\tcolor = AgXInsetMatrix * color;\n\n\t// Log2 encoding\n    color = clamp(log2(max(color,vec3(1.e-7))), AgxMinEv, AgxMaxEv);\n    color = (color - AgxMinEv) / (AgxMaxEv - AgxMinEv);\n\n\t// Apply sigmoid\n\tcolor = agxDefaultContrastApprox( color );\n\n\t// Apply AgX look\n\tcolor = agxLook(color);\n\n\tcolor = AgXOutsetMatrix * color;\n\n\t// Linearize\n    color = pow(max(color,vec3(0.0)), vec3(2.2));\n\n\t// Gamut mapping. Simple clamp for now.\n\tcolor = clamp( color, 0.0, 1.0 );\n\n\treturn color;\n}",
  "sampling": "vec2 CleanSample(\n\tint samples, float totalSamples, float noise\n){\n\n\t// this will be used to make 1 full rotation of the spiral. the mulitplication is so it does nearly a single rotation, instead of going past where it started\n\tfloat variance = noise * 0.897;\n\n\t// for every sample input, it will have variance applied to it.\n\tfloat variedSamples = float(samples) + variance;\n\t\n\t// for every sample, the sample position must change its distance from the origin.\n\t// otherwise, you will just have a circle.\n    float spiralShape = pow(variedSamples / (totalSamples + variance),0.5);\n\n\tfloat shape = 2.26; // this is very important. 2.26 is very specific\n    float theta = variedSamples * (PI * shape);\n\n\tfloat x =  cos(theta) * spiralShape;\n\tfloat y =  sin(theta) * spiralShape;\n\n    return vec2(x, y);\n}"
});

(function () {
  'use strict';

  window.WZ_BUILDING_LIGHTING = function (T, renderer, scene, resolution) {
    const profile = window.WZ_BLISS;
    const ambient = new T.HemisphereLight(0xdcecff, 0xb7a38e, .74);
    const sun = new T.DirectionalLight(0xffe5c1, 1.62);
    const tilt = T.MathUtils.degToRad(profile?.rotation ?? -35);
    const direction = new T.Vector3(-.72,Math.cos(tilt),Math.sin(tilt)).normalize();
    const exposure = {value:1.15};
    const canvas = renderer.domElement;
    const breeze={value:0},night={value:0};
    // Run the pack's AgX and spiral sampling in Three's linear color pipeline.
    // Static noise keeps shadow edges stable in a viewer without temporal AA.
    function shade(material) {
      if (!profile || !material || !(material.isMeshLambertMaterial || material.isMeshBasicMaterial)) return;
      const blocks=!!material.userData.cityBlocks;
      material.customProgramCacheKey = () => 'bliss-agx-' + profile.samples + '-' + blocks;
      material.onBeforeCompile = shader => {
        const n = profile.samples;
        const shadows = T.ShaderChunk.shadowmap_pars_fragment.replace(
          '#if defined( SHADOWMAP_TYPE_PCF )',
          `#if defined( SHADOWMAP_TYPE_PCF_SOFT )
            float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            shadow = 0.0;
            vec2 stepUV = vec2(shadowRadius) / shadowMapSize;
            for (int i=0; i<${n}; ++i) {
              if(atlasMoving && i>=3)break; vec2 tap=CleanSample(i,atlasMoving?2.0:${n-1}.0,jitter);
              shadow += texture2DCompare(shadowMap,shadowCoord.xy + stepUV*tap,shadowCoord.z);
            }
            shadow /= (atlasMoving?3.0:${n}.0);
          #elif defined( SHADOWMAP_TYPE_PCF )`);
        shader.uniforms.wzExposure = exposure; shader.uniforms.atlasMoving=atlasOrbit;
        if(blocks){
          shader.uniforms.wzWind=breeze;
          shader.uniforms.wzNight=night;
          shader.vertexShader='attribute float surfaceId; varying float surf; varying vec3 cityPos; uniform float wzWind;\n'+shader.vertexShader
            .replace('#include <begin_vertex>',`
              #include <begin_vertex>
              surf=surfaceId;
              vec4 origin=vec4(position,1.);
              #ifdef USE_INSTANCING
                origin=instanceMatrix*origin;
              #endif
              cityPos=(modelMatrix*origin).xyz;
              if(surf>.5 && surf<1.5 && wzWind>0.){
                float phase=dot(cityPos.xz,vec2(.213,.093))+wzWind*1.55;
                transformed.x+=.095*sin(phase)+.04*cos(wzWind*3.+cityPos.y);
                transformed.z+=.06*cos(phase*1.17);
              }`);
          shader.uniforms.wzTile={value:new T.Vector2(...(material.userData.terrainTile||[0,0]))};
          shader.uniforms.wzSoil={value:material.userData.soil};
          shader.fragmentShader='varying float surf; varying vec3 cityPos; uniform float wzNight; uniform vec2 wzTile; uniform sampler2D wzSoil;\n'+shader.fragmentShader
            .replace('#include <map_fragment>',`
              if(surf>7.5){
                vec2 uvSoil=abs(fract((cityPos.xz+cityPos.y*.34)/vec2(10.,6.))*2.-1.);
                vec3 pigment=texture2D(wzSoil,uvSoil).rgb;
                float distant=smoothstep(80.,285.,length(cityPos-cameraPosition));
                pigment=mix(pigment,vec3(.5192,.4415,.3168),.73*distant);
                diffuseColor.rgb*=mapTexelToLinear(vec4(pigment,1.)).rgb;
              }else if(surf>3.5){
                vec2 coord=surf<4.5?cityPos.xz:surf<5.5?cityPos.zy:cityPos.xy;
                float farMix=smoothstep(50.,330.,length(cityPos-cameraPosition));
                vec4 tile=texture2D(map,vUv+wzTile*(fract(coord)-.5),-8.);
                diffuseColor*=mapTexelToLinear(mix(tile,texture2D(map,vUv,3.),farMix));
              }else{
                #include <map_fragment>
                if(surf>1.5 && surf<2.5 && diffuseColor.a<.36)diffuseColor=vec4(.035,.097,.16,1.);
              }`)
            .replace('#include <tonemapping_fragment>',`
              if (wzExposure>0. && surf>.5){
                if(surf<1.5){
                  float leaf=.83+.23*sin(cityPos.x*.77+cityPos.z*.39+cityPos.y*.65);
                  gl_FragColor.rgb=gl_FragColor.rgb*leaf+diffuseColor.rgb*vec3(.13,.17,.03)*(1.-wzNight);
                }else if(surf<2.5){
                  float pane=fract(sin(dot(floor(cityPos/vec3(5.,6.,5.)),vec3(8.33,17.13,3.95)))*135.31);
                  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.046,.126,.225)*(1.-wzNight*.84),.48)
                    +step(.74,pane)*wzNight*vec3(1.35,.69,.22);
                }else if(surf<3.5)gl_FragColor.rgb+=vec3(1.7,.61,.1)*(.35+wzNight);
              }
              #include <tonemapping_fragment>`);
        }
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform bool atlasMoving; uniform float wzExposure;\n'+profile.transforms+'\n'+profile.sampling+'\n')
          .replace('#include <shadowmap_pars_fragment>',shadows)
          .replace('#include <tonemapping_fragment>',
            'if(wzExposure > 0.0) gl_FragColor.rgb = ToneMap_AgX_minimal(gl_FragColor.rgb * wzExposure);');
        canvas.dataset.shader = profile.pack;
        canvas.dataset.shadowSamples = String(n);
      };
    }
    let enabled = true;
    sun.castShadow = true;
    sun.shadow.mapSize.set(resolution,resolution);
    sun.shadow.radius = 2.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    scene.add(ambient,sun,sun.target);

    function dirty() { if (enabled) renderer.shadowMap.needsUpdate = true; }
    function fit(center, radius) {
      const span = Math.max(5,radius * 1.16);
      const texel = span * 2 / resolution;
      sun.shadow.bias = -.24 / resolution;
      sun.shadow.normalBias = texel*.66;
      sun.target.position.copy(center);
      sun.position.copy(center).addScaledVector(direction,span * 2.7);
      const camera = sun.shadow.camera;
      camera.left = camera.bottom = -span;
      camera.right = camera.top = span;
      camera.near = .5;
      camera.far = span * 5;
      camera.updateProjectionMatrix();
      dirty();
    }
    function set(on, indoor = false) {
      enabled = on;
      renderer.shadowMap.enabled = on;
      exposure.value = on ? (indoor ? 1.32 : 1.15) : 0;
      sun.intensity = on ? (indoor ? .63 : 1.62) : 0;
      ambient.intensity = on ? (indoor ? 1.15 : .74) : 1.25;
      ambient.color.setHex(on ? (indoor ? 0xffefd9 : 0xdcecff) : 0xffffff);
      ambient.groundColor.setHex(on ? 0xb7a38e : 0xffffff);
      dirty();
    }
    function sunlight(vector,day,dusk){
      if(!enabled){night.value=0;return;}
      direction.copy(vector);
      sun.position.copy(sun.target.position).addScaledVector(direction,sun.shadow.camera.far*.54);
      night.value=(1-day)*(1-dusk*.54);
      sun.color.setHex(0x709bff).lerp(new T.Color(0xffeed4),day).lerp(new T.Color(0xff9439),dusk);
      ambient.color.setHex(0x3453a5).lerp(new T.Color(0xadcfff),day).lerp(new T.Color(0x9785ca),dusk);
      ambient.groundColor.setHex(0x182644).lerp(new T.Color(0xb1a293),day).lerp(new T.Color(0x995e56),dusk);
      exposure.value=1.18+.12*dusk;
      ambient.intensity=.21+.47*day+.09*dusk;
      sun.intensity=.21+2.02*day+1.06*dusk;
      dirty();
    }
    return {sun,ambient,exposure,fit,set,dirty,shade,sunlight,wind(value){breeze.value=value;},dispose() { sun.shadow.dispose(); }};
  };
}());

const bliss=WZ_BUILDING_LIGHTING(T,R,S,matchMedia("(max-width:780px)").matches?1024:2048);
const depot=(()=>{
function garage(g){
 // One-block cargo boxes by the service doors, away from the driving lane.
 for(let side of [-1,1])lot(g,1.62*side,1.69,-side*.24,b=>{
  crate(b,0,.001,0,.25);crate(b,.257,.001,0,.25);crate(b,.008,.253,0,.25)
 })
 for(let [x,z,a,no]of [[0,-2.28,0,'07'],[-2.36,0,Math.PI/2,'03'],[2.47,0,-Math.PI/2,'02'],[0,2.46,Math.PI,'01']]){
 lot(g,x,z,a,(b,r)=>{
  b(0,-.045,-.64,4.5,1.49,1.26,'brick',0xa39e8c)
  b(0,0,-.003,4.48,.31,.056,'brick',0x4e645e)
  b(0,.338,-.005,4.48,.058,.055,'steel',0xd68739)
  b(0,1.41,-.58,4.57,.095,1.53,'frame',metal)
  b(0,1.41,.187,4.55,.035,.026,'steel',zinc)
  for(let k of [-1.53,1.49]){
   b(k,1.49,-.41,.68,.28,.52,'panel',zinc)
   for(let j=0;j<5;j++)b(k,1.516+j*.046,-.136,.58,.025,.032,'frame',asphalt)
  }
  windows(b,.05,1.098,.025,4.21,.248,26)
  for(let k of [-1.35,.47]){
   b(k,.008,.051,1.35,1.011,.079,'steel',asphalt)
   for(let i=0;i<14;i++)b(k,.015+i*.069,.096,1.29,.064,.024,'steel',i===4?0xf2ad4e:0x44636c)
   windows(b,k,.51,.106,1.25,.164,8)
   b(k,.99,.126,1.54,.08,.16,'frame',metal)
   for(let dx of [-.721,.721]){
    b(k+dx,0,.088,.095,.998,.118,'steel',0x3c484b)
    for(let n=0;n<9;n++)b(k+dx,n*.057,.15,.092,.054,.016,'steel',n%2?asphalt:amberPaint)
   }
   b(k,.944,.17,.546,.033,.054,'lamp',cream);glow(r,k,.964,.213,.24,3)
  }
  for(let dx of [-2.18,-.44,1.4,2.16]){
   b(dx,0,.058,.127,1.46,.137,'cement',0xc5ba9d)
   b(dx,0,.055,.149,.25,.178,'stone',0x666667)
  }
  digits(b,no,1.79,.571,.046,.076)
  b(1.79,.042,.057,.43,.417,.08,'frame',0x2a4d53)
  windows(b,1.79,.237,.099,.33,.17,2)
  b(-.422,0,.146,.054,1.46,.05,'steel',0x674132)
  b(-.422,.468,.19,.23,.204,.1,'frame',red)
  b(-.422,.556,.248,.123,.022,.014,'steel',cream)
  for(let q=0;q<6;q++)b(-.42,.122+q*.054,.222,.043,.045,.038,'steel',zinc)
  rails(b,.07,1.509,.04,3.94,0x7a6650)
  if(no==='03'||no==='02')for(let side of [-1,1]){
   b(side*1.64,1.5,-.78,.178,.84,.178,'brick',0x965436)
   b(side*1.64,2.32,-.78,.23,.064,.23,'frame',metal)
   b(side*1.64,1.573,-.78,.184,.106,.184,'cement',cream)
  }
 })
 }
 for(let k of [-1,1])lot(g,k*1.62,-1.655,0,(b,r)=>{
  b(0,0,0,.451,.31,.26,'steel',0xa23b2c)
  b(0,.31,0,.47,.023,.284,'frame',metal)
  for(let j=0;j<5;j++){
   b(0,.021+j*.055,.134,.416,.052,.021,'steel',red)
   b(0,.057+j*.055,.15,.354,.008,.017,'panel',zinc)
  }
  crate(b,.081,.333,0,.163)
  crate(b,-.42,0,0,.28)
  b(-.39,.29,0,.157,.09,.107,'frame',0x5c3b2c)
  for(let p of [-.23,.21]){b(p,0,.25,.092,.38,.092,'steel',amberPaint);b(p,.22,.25,.095,.07,.095,'steel',asphalt)}
 })
 lot(g,-2.77,-2.74,Math.PI/4,(b,r)=>{
  b(0,-.046,-.33,1.3,1.91,.83,'brick',0x6a6055)
  windows(b,0,1.41,.1,1.24,.32,6)
  b(0,1.86,-.25,1.42,.088,1.1,'steel',metal)
  b(0,1.94,-.26,.082,.82,.082,'frame',metal)
  for(let i=0;i<6;i++)b(0,2.08+i*.1,-.26,.24+i*.03,.022,.026,'steel',zinc)
 })
}
function apron(g){
 for(let [x,z,ang,no] of [[.17,-2.95,0,'03'],[.15,3.15,Math.PI,'02'],[3.7,.24,-Math.PI/2,'01']]){
 lot(g,x,z,ang,(b,r)=>{
  b(0,-.018,-1.29,4.28,.063,2.78,'tile',0x878d8a)
  b(0,.02,-2.55,4.14,1.18,.087,'brick',metal)
  for(let j=0;j<9;j++){
   b(0,1.13+.061*j,-1.19,4.41-.43*j,.072,2.8,'steel',0x576471)
   b(0,1.14+.061*j,.142,4.24-.416*j,.064,.10,'panel',cream)
   b(0,1.14+.061*j,.212,4.39-.432*j,.018,.052,'frame',zinc)
  }
  for(let side of [-1,1]){
   b(2.05*side,0,-1.22,.114,1.16,2.6,'panel',0xb1b6af)
   for(let j=0;j<9;j++)b(2.115*side,0,.086-j*.306,.034,1.15,.033,'frame',zinc)
   b(1.54*side,.018,.055,1.074,1.17,.133,'panel',0xb8bdba)
   b(1.53*side,.171,.127,1.07,.073,.041,'steel',0xd3a34d)
   for(let j=0;j<6;j++)b((1.052+j*.197)*side,.02,.136,.026,1.15,.035,'frame',0x778796)
   windows(b,1.54*side,.72,.157,.968,.265,6)
   b(1.965*side,.036,.198,.236,.611,.154,'brick',0x65685f)
   b(1.023*side,.052,.158,.082,1.12,.184,'steel',asphalt)
   b(1.26*side,.063,.25,.061,.37,.061,'steel',amberPaint)
   for(let j=0;j<6;j++)b((1.4+rand()*.42)*side,.048,-.25-j*.31,.31,.47,.28,'crate',0x795639)
  }
  for(let i=0;i<8;i++)b(-.82+i*.203,.045,.021,.202,1.056,.056,'steel',0x586873)
  for(let i=0;i<3;i++)b(.619+i*.127,.045,.021,.125,1.052,.056,'steel',0x455569)
  b(0,1.066,.122,2.144,.098,.218,'frame',0x303b45)
  b(0,1.173,.23,.839,.39,.028,'frame',0x29414a)
  digits(b,no,0,1.231,.255,.055)
  for(let k of [-.74,.74]){b(k,1.045,.22,.291,.028,.039,'lamp',cream);glow(r,k,1.057,.25,.23,2.2)}
  for(let j=0;j<3;j++)crate(b,.22,.05+j*.204,-.19,.2)
 })
 }
 lot(g,-5.36,-1.98,.38,(b,r)=>{
  b(-.3,0,-.43,1.86,.495,.89,'brick',cream)
  windows(b,-.27,.24,.021,1.7,.19,10)
  b(0,0,0,.484,1.56,.484,'cement',0xbdbbb0)
  for(let j=0;j<5;j++)b(0,.21+j*.264,0,.503,.111,.503,'brick',red)
  b(0,1.497,0,1.03,.083,1.03,'steel',metal)
  b(0,1.58,0,.781,.35,.781,'glass',glass)
  b(0,1.93,0,.936,.09,.936,'panel',cream)
  b(0,2.016,0,.64,.16,.64,'steel',metal)
  for(let s of [-1,1])for(let j=0;j<6;j++){
   b(s*.394,1.58,j*.154-.39,.026,.36,.027,'steel',asphalt)
   b(j*.154-.39,1.58,s*.394,.027,.36,.026,'steel',asphalt)
  }
  rails(b,0,1.577,.495,1,metal)
  b(0,2.176,0,.029,.56,.029,'steel',red)
  b(0,2.737,0,.049,.042,.051,'lamp',red);glow(r,0,2.76,.023,.26)
 })
 lot(g,-1.76,-1.64,0,(b,r)=>{
  b(0,0,0,.037,.76,.037,'steel',zinc);
  const sleeve=new T.Group();sleeve.position.set(0,.68,0);r.add(sleeve);
  for(let i=0;i<7;i++){
   const section=new T.Mesh(new T.BoxGeometry(.081,.132-i*.012,.129-i*.012),
    new T.MeshLambertMaterial({color:i%2?0xf3ead5:0xe6562c,map:new T.CanvasTexture(atlas.panel)}));
   sleeve.add(section)
  }
  weather.setPole(sleeve)
 })
}
function marina(g){
 lot(g,.01,-2.49,0,(b,r)=>{
  for(let i=-25;i<=25;i++){
   let x=i*.122
   b(x,.048,-.57,.119,.087,2.31,'wood',i%3?0x956443:0x865436)
   if(i%5===0){
    b(x,-.478,.529,.132,.815,.134,'log',0x664630)
    for(let j=0;j<3;j++)b(x,.213+j*.032,.529,.138,.019,.141,'wood',0xc19a6c)
    b(x,.331,.529,.145,.03,.141,'frame',metal)
   }
  }
  b(0,-.055,.468,6.17,.156,.091,'log',0x613821)
  for(let side of [-1,1]){
   let x=side*1.245
   crate(b,x,.136,.226,.247);crate(b,x+side*.271,.136,.251,.24)
   crate(b,x+.06,.388,.22,.196)
   b(x,.356,.53,.092,.124,.092,'lamp',cream)
   b(x,.481,.53,.135,.032,.135,'steel',metal);glow(r,x,.422,.576,.421)
  }
  for(let i=0;i<4;i++)b(-.462+i*.268,.144,-.453,.256,.328,.253,'frame',i%2?0x805534:0x3b5c62)
 })
 for(let [x,z,an,color]of [[.06,-3.59,0,0x915042],[2.02,-3.52,0,0x537170],[-2.16,-3.56,0,0xa88b5c]]){
  lot(g,x,z,an,(b,r)=>{
   b(0,.136,0,1.721,.856,1.38,'wood',color)
   for(let i=0;i<7;i++){
    b(0,.988+i*.091,0,1.683-i*.24,.093,1.377,'crate',color)
    for(let side of [-1,1])b((.861-i*.131)*side,.961+i*.092,0,.214,.078,1.71,'roof',0x39454e)
   }
   b(0,1.591,0,.19,.073,1.71,'steel',metal)
   b(.46,1.121,-.315,.18,.51,.18,'stone',0x867664)
   b(.46,1.63,-.315,.237,.078,.237,'brick',0x424545)
   b(0,.146,.711,.486,.638,.049,'crate',0x543e30)
   for(let s of [-1,1]){
    b(s*.82,.13,.715,.075,.882,.069,'log',0x493c31)
    windows(b,s*.519,.446,.715,.413,.252,3)
    b(s*.26,.159,.759,.044,.698,.052,'wood',cream)
   }
   b(0,.843,.802,.726,.065,.354,'frame',0x353435)
   b(0,.784,.802,.166,.05,.072,'lamp',cream);glow(r,0,.799,.856,.36)
   windows(b,0,1.073,.702,.38,.196,3)
  })
 }
 lot(g,-7.27,-1.78,.18,(b,r)=>{
  for(let i=0;i<80;i++){
   let x=(rand()-.5)*2.84,z=(rand()-.5)*3.12
   b(x,-.612,z,.504,Math.max(.604,1.32-.52*Math.hypot(x,z)+rand()*.13),.51,'rock',i%4?0x7e8176:0x535357)
  }
  for(let j=0;j<10;j++)b(0,.52+j*.16,0,.644-.024*j,.165,.644-.024*j,'brick',Math.floor(j/2)%2?0xb2351f:0xf2e0c5)
  b(0,2.118,0,.776,.086,.776,'steel',metal);rails(b,0,2.204,.372,.742,metal)
  b(0,2.2,0,.385,.332,.385,'lamp',cream);glow(r,.196,2.368,.188,.99)
  for(let sx of [-.182,.182])for(let sz of [-.182,.182])b(sx,2.19,sz,.044,.356,.044,'steel',metal)
  for(let j=0;j<3;j++)b(0,2.522+.087*j,0,.59-j*.15,.088,.59-j*.15,'roof',red)
  b(0,2.74,0,.016,.21,.016,'steel',zinc)
 })
 for(let x of [-1.76,1.76])for(let z of [-.94,1.62])lot(g,x,z,0,(b,r)=>{
  b(0,-.103,0,.147,.157,.147,'panel',red)
  b(0,.054,0,.097,.078,.097,'steel',cream);b(0,.131,0,.074,.083,.074,'frame',red)
 })
}
const cache=new Map(),built=new Set()
let grain
const metal=0x38434a, zinc=0x819198, asphalt=0x242d38, amberPaint=0xf9ac36, glass=0x537988,cream=0xe1dac3, red=0xb84425
const geoCube=new T.BoxGeometry()
function tileMat(id){
 if(cache.has(id))return cache.get(id)
 const tile=atlas[id],tex=new T.CanvasTexture(tile);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipmapLinearFilter
 const m=new T.MeshLambertMaterial({map:tex,vertexColors:true,transparent:false})
 if(id==='lamp')m.emissive.setRGB(1.8,.74,.18)
 if(id==='glass')m.emissive.setRGB(.031,.068,.087)
 bliss.shade(m)
 let old=m.onBeforeCompile
 m.customProgramCacheKey=()=>('tile'+id)
 m.onBeforeCompile=s=>{
 old(s)
 const mean=tones[id].toFixed(5)
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 t=texture2D(map,vUv).rgb;
   float grey=dot(t,vec3(.24,.63,.13));
   vec2 edge=min(fract(vUv),1.-fract(vUv));
   float fine=1.-smoothstep(.055,.19,length(fwidth(vUv)));
   float gap=1.-smoothstep(.002,.022,min(edge.x,edge.y));
   diffuseColor.rgb*=clamp(vec3(1.)+(grey-${mean})*3.19+(t-grey)*.46,.26,1.78)*(1.-.19*fine*gap);
   `)
 if(id==='glass'){
  s.uniforms.sunRef=sunVec;s.uniforms.goldRef=amber
  s.vertexShader='varying vec3 paneEye; varying vec3 paneFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    paneEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    paneFace=normalize(mat3(modelMatrix)*normal);`)
  s.fragmentShader='varying vec3 paneEye; varying vec3 paneFace;uniform vec3 sunRef;uniform float goldRef;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 dir=reflect(-normalize(paneEye),normalize(paneFace));
    float fres=pow(1.-abs(dot(normalize(paneEye),normalize(paneFace))),3.);
    float skyMix=smoothstep(-.28,.28,dir.y);
    vec3 skyLight=mix(vec3(.10,.17,.22),mix(vec3(.35,.63,.95),vec3(1.,.44,.15),goldRef),skyMix);
    vec2 coord=floor(vUv*16.)/16.;
    float stroke=1.-smoothstep(.03,.082,abs(fract(coord.x-.78*coord.y)-.25));
    float band=smoothstep(.02,.13,abs(fract((dir.x+dir.z)*2.+dir.y)-.46));
    diffuseColor.rgb*=.29+skyMix*.56+band*.34;
    totalEmissiveRadiance=skyLight*(.135+.41*fres+.13*stroke+.075*band)+vec3(1.,.77,.45)*pow(max(dot(sunRef,dir),0.),94.)*3.;`)
 }
 }
 cache.set(id,m);return m
}
function lot(g,x,z,angle,make){
 let a=new T.Group(),batches={}
 a.position.set(x,0,z);a.rotation.y=angle;g.add(a)
 function b(x,y,z,w,h,d,k,c,t=.15){
  let out=batches[k]??={p:[],uv:[],color:[],idx:[]}
  let offset=out.p.length/3,col=new T.Color(c).convertSRGBToLinear(),geo=geoCube.attributes
  let point=geo.position,uv=geo.uv,normal=geo.normal
  let tint=.936+rand()*.116
  for(let j=0;j<24;j++){
   let u=normal.getX(j)?d:w,v=normal.getY(j)?d:h
   out.p.push(x+w*point.getX(j),y+h*(.5+point.getY(j)),z+d*point.getZ(j))
   out.uv.push(uv.getX(j)*Math.max(1,Math.round(u/t)),uv.getY(j)*Math.max(1,Math.round(v/t)))
   let f=tint*(normal.getY(j)<0?.62:point.getY(j)<0?(y<.14?.55:.84):1)
   out.color.push(col.r*f,col.g*f,col.b*f)
  }
  for(let i of geoCube.index.array)out.idx.push(i+offset)
 }
 make(b,a)
 for(let [id,q] of Object.entries(batches)){
  let geometry=new T.BufferGeometry()
  for(let [name,arr,count] of [['position',q.p,3],['color',q.color,3],['uv',q.uv,2]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,count))
  geometry.setIndex(q.idx);geometry.computeVertexNormals()
  let m=new T.Mesh(geometry,tileMat(id));m.castShadow=m.receiveShadow=true;a.add(m)
 }
}
let lampMap
function glow(g,x,y,z,size,w=1){
 lampMap??=paint(96,96,(a,r)=>{let grad=a.createRadialGradient(48,48,0,48,48,48);for(let [stop,col]of [[0,'#fff3bde8'],[.13,'#ffb2509d'],[.45,'#ff91332a'],[1,'#ff823300']])grad.addColorStop(stop,col);r(0,0,96,96,grad)}).map
 let lamp=new T.Sprite(new T.SpriteMaterial({map:lampMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));lamp.scale.set(size*w,size,1);lamp.position.set(x,y,z);lamp.renderOrder=1;g.add(lamp)
}
function crate(b,x,y,z,s){
 b(x,y,z,s,s,s,'crate',0xb78655,s)
 for(let dx of [-.35,.35])b(x+dx*s,y-.001,z,.065*s,s+.003,s+.004,'steel',0x463e36)
 b(x,y+s*.45,z+s*.51,s*.27,s*.17,.005,'tile',cream)
}
function digits(b,word,x,y,z,s){
 let font={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','7':'111001010010010','A':'010101111101101'}
 for(let i=0;i<word.length;i++)for(let j=0;j<15;j++)if(font[word[i]][j]==1)b(x+(i*4+j%3-3)*s,y+(4-Math.floor(j/3))*s,z,s,s,.012,'cement',0xffefc7)
}
function rails(b,x,y,z,w,c){
 b(x,y+.159,z,w,.017,.017,'steel',c);b(x,y+.073,z,w,.01,.014,'steel',c)
 let count=Math.ceil(w/.23);for(let i=0;i<=count;i++)b(x-w/2+w*i/count,y,z,.013,.16,.013,'steel',c)
}
function windows(b,x,y,z,w,h,n){
 b(x,y,z,w,h,.032,'steel',asphalt)
 for(let j=0;j<n;j++)b(x-w/2+(j+.5)*w/n,y+.014,z+.022,w/n-.016,h-.029,.018,'glass',j%4===1?0x7392a3:glass)
 b(x,y+h*.38,z+.034,w,.014,.014,'frame',metal)
 b(x,y-.015,z+.027,w+.05,.03,.07,'tile',zinc)
}
function start(){
 grain=new T.CanvasTexture(atlas.rock);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.NearestFilter;grain.anisotropy=3
}
function ground(g){
 for(let o of g.children){
  if(o.geometry===floorGeo&&o.material.map&&g!==sea){
   o.material=new T.MeshLambertMaterial({map:o.material.map});bliss.shade(o.material);o.receiveShadow=true
  }
  if(o.material?.isShadowMaterial&&g!==sea)o.visible=false
 }
}
function ridges(){
 const range=new T.Group(),p=[],idx=[],cols=[],uv=[]
 function f(a,r){return Math.sin(a*4+1.2+r*.1)*.26+Math.sin(a*9+r*.71)*.2+Math.sin(a*17+r*.6)*.11+Math.cos(a*41-r)*.06+Math.sin(a*96+r*.05)*.022}
 const terrain=new T.MeshLambertMaterial({vertexColors:true,map:grain,side:T.DoubleSide})
 bliss.shade(terrain)
 for(let layer=0;layer<3;layer++){
  let N=384
  for(let i=0;i<=N;i++){
   let a=i*Math.PI*2/N,edge=9+layer*5+f(a,1)*2.3
   for(let k=0;k<7;k++){
    let d=edge+k*.65,m=Math.round((layer*.89+1.15+f(a,layer)*1.85)*k*.166*11)/11
    let y=k?Math.max(0,m):-.68
    let c=new T.Color(...(layer===0?[.18,.30,.19]:[.32,.37,.41]))
    if(y>3.1+.43*Math.sin(a*10))c.setRGB(.84,.83,.79)
    c.multiplyScalar((.66+rand()*.36)*(.32+k*.12))
    let j=p.length/3;p.push(Math.sin(a)*d,y,Math.cos(a)*d);cols.push(c.r,c.g,c.b);uv.push(i*.92,k*2)
    if(k&&i)idx.push(j-8,j-7,j,j-8,j,j-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 range.add(new T.Mesh(geo,terrain))
 return range
}

function forest(g){
 g.add(ridges())
 const map=new T.CanvasTexture(atlas.leaf);map.magFilter=T.NearestFilter;map.encoding=T.sRGBEncoding
 const lush=new T.MeshLambertMaterial({map,alphaTest:0})
 const bark=new T.MeshLambertMaterial({map:new T.CanvasTexture(atlas.log)}),earth=new T.MeshLambertMaterial({map:new T.CanvasTexture(atlas.grass)})
 bliss.shade(earth);bliss.shade(bark)
 bliss.shade(lush)
 const leafShade=lush.onBeforeCompile;lush.customProgramCacheKey=()=>'leaves'
 lush.onBeforeCompile=s=>{leafShade(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 canopy=texture2D(map,vUv); diffuseColor.rgb*=.18+.84*canopy.g;`)}
 
 const shrub=[],logs=[],soil=[]
 function place(list,x,y,z,w,h,d,color,light){
  list.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y+h*.5,z),new T.Color(color).convertSRGBToLinear().multiplyScalar(light)])
 }
 let seaSide=g===sea
 for(let j=0;j<328;j++){
  let a=j*2.39996,d=(seaSide?9:5.9)+rand()*4.6,x=d*Math.sin(a),z=d*Math.cos(a)
  if(g===air&&((x< -4.02&&x>-7.6&&z>-3.5&&z<-.7)||Math.abs(x+3.2)<1.23||(Math.abs(x)<2.4&&z<-2)))continue
  if(g===bay&&x>-4.9&&x<4.9&&z>-5&&z<5)continue
  let f=.6+rand()*.72,step=.07+.42*Math.sin(a*4)**2+.25*Math.sin(a*11)+.37*rand(),y=Math.max(.069,step*(d-5)*.224)
  if(seaSide)y=Math.max(.051,.82*y-.72)
  place(soil,x,-.72,z,1.31,y+.72,1.34,0x658039,f)
  let t=.43+rand()*.47,h=t*(1.14+rand()*.79),r=t*(.21+rand()*.17)
  place(logs,x,y-.04,z,r*.4,h*.77,r*.4,0x563c2a,f)
  for(let k=0;k<8;k++){
   let radius=r*(1.-k*.109)*(k%2?.77:1)
   place(shrub,x,y+h*(.19+.102*k),z,radius*2,h*.125,radius*2,0x4d803f,f*(.62+.079*k))
  }
  for(let k=0;k<2;k++)place(shrub,x+rand()*.8-.4,y-.03,z+rand()*.8-.4,.44,.27*rand()+.08,.44,0x739046,f)
 }
 if(g===bay){
  for(let side of [-1,1]){
   const x=side*1.85,z=side*1.02;
   place(soil,x,0,z,.54,.18,.54,0x677567,.93);
   place(logs,x,.175,z,.157,.99,.157,0x725034,.91);
   for(let i=0;i<4;i++){
    const width=[.58,.81,.76,.43][i];
    place(shrub,x,.74+i*.22,z,width,.25,width,[0x517737,0x66883e,0x7c993f,0x93aa4c][i],1)
   }
  }
 }
 weather.cut(lush,true);
 for(let [batch,m] of [[shrub,lush],[logs,bark],[soil,earth]]){
  let inst=new T.InstancedMesh(geoCube,m,batch.length);batch.forEach(([t,c],i)=>{inst.setMatrixAt(i,t);inst.setColorAt(i,c)})
  inst.frustumCulled=false;inst.receiveShadow=false;inst.castShadow=false;g.add(inst)
 }
}
const haze=new T.FogExp2(0xffffff,.02)
function update(active){
 haze.color.copy(aerial.value);haze.density=.083/mode.scale.x
 S.fog=active?haze:null
}
function build(g){
 if(built.has(g))return
 built.add(g);ground(g);forest(g)
 if(g===bay)garage(g)
 else if(g===air)apron(g)
 else marina(g)
 weather.prepare(g)
}
return {build,update,start,cache}
})();
let root,ring,group,rad=5,ids=[],cur=0,seq=0,auto=false,attached=true,dirty=true
const atlas={},tones={}
for(let [k,[w,h,enc]] of Object.entries({"leaf": [16, 16, "ioqK/wAAAACKior/T09P/4qKiv8AAAAAmpqa/5iYmP8AAAAAioqK/wAAAACYmJj/AAAAAAAAAACKior/mpqa/1VVVf+YmJj/AAAAAIqKiv8AAAAAmJiY/5iYmP8AAAAAQkJC/4qKiv9CQkL/AAAAAJiYmP+ampr/VVVV/5qamv+YmJj/AAAAAEJCQv+Kior/QkJC/wAAAACYmJj/AAAAAIqKiv+ampr/ioqK/4qKiv9PT0//ioqK/wAAAACampr/AAAAAAAAAACKior/mpqa/4qKiv8AAAAAAAAAAJqamv9VVVX/mpqa/1VVVf+ampr/ioqK/wAAAACYmJj/AAAAAAAAAACampr/VVVV/5qamv9VVVX/mpqa/4qKiv9PT0//ioqK/5qamv8AAAAAQkJC/4qKiv9CQkL/AAAAAJiYmP8AAAAAAAAAAAAAAACampr/AAAAAJiYmP8AAAAAioqK/wAAAACYmJj/AAAAAIqKiv+ampr/ioqK/wAAAAAAAAAAAAAAAEJCQv8AAAAAAAAAAJiYmP8AAAAAQkJC/4qKiv9CQkL/AAAAAJqamv9VVVX/mpqa/1VVVf+ampr/AAAAAIqKiv9PT0//ioqK/wAAAAAAAAAAAAAAAIqKiv+ampr/ioqK/wAAAAAAAAAAAAAAAJqamv8AAAAAAAAAAAAAAAAAAAAAioqK/wAAAACYmJj/AAAAAJqamv9VVVX/mpqa/1VVVf+ampr/AAAAAEJCQv8AAAAAAAAAAAAAAACYmJj/QkJC/4qKiv9CQkL/AAAAAJiYmP8AAAAAAAAAAJqamv8AAAAAAAAAAIqKiv9PT0//ioqK/wAAAACYmJj/AAAAAIqKiv+ampr/ioqK/wAAAAAAAAAAAAAAAEJCQv8AAAAAAAAAAJiYmP8AAAAAioqK/wAAAACYmJj/AAAAAAAAAABVVVX/mpqa/1VVVf+ampr/AAAAAIqKiv9PT0//ioqK/5iYmP8AAAAAQkJC/4qKiv9CQkL/AAAAAJiYmP+ampr/AAAAAJqamv8AAAAAAAAAAJiYmP8AAAAAioqK/wAAAACYmJj/AAAAAIqKiv+ampr/ioqK/wAAAAAAAAAAQkJC/4qKiv8AAAAAAAAAAJiYmP8AAAAAQkJC/4qKiv9CQkL/AAAAAJqamv9VVVX/mpqa/1VVVf+ampr/ioqK/09PT/8AAAAAmJiY/wAAAAAAAAAAAAAAAIqKiv+ampr/ioqK/wAAAABCQkL/AAAAAJqamv8AAAAAmJiY/wAAAACKior/QkJC/wAAAACYmJj/QkJC/5qamv9VVVX/mpqa/1VVVf+Kior/T09P/4qKiv8AAAAAmJiY/wAAAABCQkL/ioqK/w=="], "log": [16, 16, "OycT/zEeC/9NMxf/OycT/zsnE/8uFgj/TTMX/zsnE/87JxP/LhYI/zsnE/9NMxf/MR4L/00zF/87JxP/LhwK/zsnE/8xHgv/VTof/y4cCv87JxP/LhYI/1U6H/8uHAr/OycT/y4WCP87JxP/TTMX/zEeC/87JxP/OycT/y4cCv87JxP/LhYI/y4cCv8uHAr/OycT/y4WCP9VOh//LhwK/zsnE/8xHgv/OycT/zEeC/8xHgv/OycT/zsnE/8uHAr/TTMX/y4WCP87JxP/LhwK/zsnE/8xHgv/OycT/y4cCv87JxP/LhwK/zsnE/8uFgj/MR4L/zsnE/9NMxf/LhwK/00zF/8xHgv/OycT/y4cCv87JxP/LhYI/zsnE/8uHAr/VTof/y4cCv87JxP/LhwK/zsnE/8xHgv/TTMX/zsnE/9NMxf/OycT/zEeC/87JxP/TTMX/zEeC/87JxP/MR4L/1U6H/8uHAr/TTMX/zEeC/87JxP/MR4L/00zF/87JxP/LhwK/zsnE/8xHgv/OycT/00zF/8uHAr/LhwK/zsnE/9NMxf/OycT/00zF/87JxP/OycT/zEeC/9NMxf/OycT/y4cCv87JxP/LhYI/zsnE/9NMxf/OycT/y4cCv9NMxf/OycT/zsnE/9NMxf/LhwK/zsnE/8uHAr/TTMX/zsnE/87JxP/MR4L/y4WCP9VOh//OycT/zsnE/8uHAr/TTMX/zsnE/8uHAr/TTMX/y4cCv9NMxf/LhwK/00zF/87JxP/OycT/zsnE/8xHgv/VTof/zsnE/87JxP/LhwK/zsnE/87JxP/LhwK/00zF/8xHgv/TTMX/zsnE/8uFgj/OycT/zsnE/87JxP/OycT/00zF/87JxP/LhwK/zsnE/8uFgj/OycT/y4cCv87JxP/MR4L/00zF/87JxP/LhYI/zsnE/87JxP/MR4L/zsnE/9NMxf/OycT/y4cCv87JxP/LhYI/1U6H/87JxP/OycT/y4WCP9VOh//OycT/zEeC/87JxP/VTof/zEeC/87JxP/OycT/00zF/8uHAr/TTMX/y4WCP9VOh//LhwK/zsnE/8uFgj/OycT/zsnE/8uHAr/OycT/1U6H/87JxP/MR4L/zsnE/9NMxf/OycT/zsnE/8xHgv/TTMX/y4cCv87JxP/MR4L/zsnE/87JxP/OycT/zsnE/9NMxf/OycT/zEeC/9NMxf/OycT/zsnE/9NMxf/LhYI/zsnE/8xHgv/OycT/zEeC/8xHgv/TTMX/zsnE/87JxP/TTMX/zsnE/8xHgv/TTMX/zEeC/87JxP/TTMX/zEeC/87JxP/MR4L/zsnE/87JxP/MR4L/00zF/87JxP/LhwK/w=="], "roof": [16, 16, "LS0t/y0tLf8kJCT/JCQk/y0tLf8tLS3/JCQk/yQkJP8tLS3/LS0t/yQkJP8kJCT/JCQk/y0tLf8tLS3/JCQk/0FBQf9BQUH/ODc3/yQkJP9YWFj/WFhY/0tMT/9YWFj/WFhY/1hYWP9YWFj/S0xP/0FBQf9LTE//QUFB/y0tLf84Nzf/ODc3/y0tLf8kJCT/WFhY/0tMT/9LTE//S0xP/0FBQf9BQUH/QUFB/0FBQf9BQUH/ODc3/zg3N/8tLS3/ODc3/y0tLf8tLS3/JCQk/1hYWP9LTE//S0xP/0FBQf9LTE//QUFB/0FBQf9BQUH/QUFB/0FBQf84Nzf/LS0t/y0tLf8tLS3/LS0t/yQkJP9LTE//QUFB/0FBQf9BQUH/ODc3/zg3N/84Nzf/ODc3/zg3N/84Nzf/ODc3/yQkJP8kJCT/JCQk/yQkJP8kJCT/LS0t/y0tLf8tLS3/JCQk/yQkJP8tLS3/LS0t/yQkJP8tLS3/JCQk/yQkJP8kJCT/WFhY/1hYWP9LTE//WFhY/0tMT/9LTE//S0xP/0FBQf8kJCT/ODc3/zg3N/8tLS3/ODc3/zg3N/84Nzf/LS0t/0tMT/9LTE//QUFB/0tMT/9BQUH/QUFB/zg3N/84Nzf/LS0t/zg3N/8tLS3/LS0t/y0tLf8tLS3/ODc3/y0tLf9LTE//QUFB/0tMT/9BQUH/QUFB/0FBQf84Nzf/ODc3/y0tLf84Nzf/ODc3/zg3N/8tLS3/LS0t/y0tLf8kJCT/JCQk/y0tLf8tLS3/JCQk/y0tLf8tLS3/LS0t/y0tLf8kJCT/LS0t/y0tLf8tLS3/JCQk/yQkJP8kJCT/JCQk/y0tLf84Nzf/ODc3/y0tLf8kJCT/S0xP/1hYWP9YWFj/S0xP/1hYWP9YWFj/WFhY/0tMT/9BQUH/QUFB/zg3N/8kJCT/ODc3/y0tLf8tLS3/JCQk/0tMT/9BQUH/QUFB/0FBQf9BQUH/QUFB/0FBQf9BQUH/ODc3/zg3N/8tLS3/JCQk/y0tLf8tLS3/LS0t/yQkJP9BQUH/QUFB/0FBQf9BQUH/ODc3/zg3N/84Nzf/ODc3/zg3N/8tLS3/LS0t/yQkJP8kJCT/JCQk/yQkJP8tLS3/LS0t/y0tLf8kJCT/LS0t/y0tLf8kJCT/JCQk/y0tLf8tLS3/JCQk/yQkJP84Nzf/QUFB/0FBQf9BQUH/QUFB/0FBQf9BQUH/LS0t/zg3N/84Nzf/ODc3/y0tLf8kJCT/QUFB/0FBQf84Nzf/QUFB/0FBQf9BQUH/ODc3/zg3N/84Nzf/ODc3/y0tLf84Nzf/ODc3/y0tLf8tLS3/JCQk/0FBQf84Nzf/ODc3/w=="], "steel": [16, 16, "Pj4+/0pKSv9JSUn/TU1N/z4+Pv9KSkr/XFxc/1xcXP8+Pj7/SkpK/1NTU/9PT0//Pj4+/0pKSv9DQ0P/TU1N/z4+Pv9KSkr/R0dH/09PT/8+Pj7/SkpK/1xcXP9cXFz/Pj4+/0pKSv9UVFT/T09P/z4+Pv9KSkr/SUlJ/0lJSf9BQUH/SEhI/z8/P/9SUlL/QUFB/0hISP9XV1f/VFRU/0FBQf9ISEj/U1NT/09PT/9BQUH/SEhI/z8/P/9JSUn/Pz8//01NTf9paWn/U1NT/z8/P/9NTU3/VFRU/1RUVP8/Pz//TU1N/1NTU/9SUlL/Pz8//01NTf9paWn/SUlJ/0FBQf9OTk7/Q0ND/09PT/9BQUH/Tk5O/1NTU/9cXFz/QUFB/05OTv9UVFT/T09P/0FBQf9OTk7/TU1N/0lJSf9BQUH/T09P/0RERP9QUFD/QUFB/09PT/9TU1P/V1dX/0FBQf9PT0//UlJS/0lJSf9BQUH/T09P/0lJSf9NTU3/RERE/1BQUP9NTU3/R0dH/0RERP9QUFD/VFRU/1dXV/9ERET/UFBQ/1RUVP9QUFD/RERE/1BQUP9NTU3/TU1N/0dHR/9RUVH/TU1N/01NTf9HR0f/UVFR/1dXV/9cXFz/R0dH/1FRUf9XV1f/T09P/0dHR/9RUVH/SUlJ/01NTf9GRkb/UlJS/0lJSf9PT0//RkZG/1JSUv9cXFz/XFxc/0ZGRv9SUlL/V1dX/1JSUv9GRkb/UlJS/0NDQ/9JSUn/RUVF/1RUVP9JSUn/T09P/0VFRf9UVFT/V1dX/1dXV/9FRUX/VFRU/1dXV/9PT0//RUVF/1RUVP9ERET/SUlJ/0FBQf9PT0//Q0ND/1JSUv9BQUH/T09P/1NTU/9XV1f/QUFB/09PT/9UVFT/T09P/0FBQf9PT0//SUlJ/01NTf9BQUH/TExM/0dHR/9SUlL/QUFB/0xMTP9QUFD/U1NT/0FBQf9MTEz/VFRU/09PT/9BQUH/TExM/0lJSf9NTU3/QEBA/0tLS/9JSUn/T09P/0BAQP9LS0v/VFRU/1dXV/9AQED/S0tL/1RUVP9PT0//QEBA/0tLS/9JSUn/SUlJ/z8/P/9JSUn/Pz8//09PT/8/Pz//SUlJ/1dXV/9cXFz/Pz8//0lJSf9UVFT/T09P/z8/P/9JSUn/Pz8//0lJSf8+Pj7/RkZG/2lpaf9SUlL/Pj4+/0ZGRv9UVFT/XFxc/z4+Pv9GRkb/V1dX/1JSUv8+Pj7/RkZG/2lpaf9NTU3/Pj4+/0ZGRv9JSUn/UlJS/z4+Pv9GRkb/U1NT/1xcXP8+Pj7/RkZG/1xcXP9SUlL/Pj4+/0ZGRv9NTU3/TU1N/w=="], "frame": [16, 16, "PDw8/0RERP9ISEj/TExM/0hISP9ISEj/SEhI/0RERP9ERET/R0dH/0hISP9MTEz/R0dH/0pKSv9CQkL/Ozs7/z4+Pv9KSkr/T09P/1NTU/9PT0//UVFR/01NTf9OTk7/Tk5O/0xMTP9RUVH/UVFR/1JSUv9PT0//RkZG/z4+Pv9BQUH/SEhI/2lpaf+Hh4f/V1dX/1tbW/9YWFj/U1NT/1RUVP9WVlb/V1dX/1lZWf9paWn/h4eH/0lJSf8/Pz//Pz8//01NTf8/Pz//VlZW/1NTU/9ZWVn/Wlpa/19fX/9bW1v/VlZW/1RUVP9YWFj/Pz8//1ZWVv9LS0v/QEBA/0FBQf9OTk7/VFRU/1dXV/9dXV3/XFxc/11dXf9ZWVn/XV1d/1paWv9WVlb/Xl5e/1NTU/9VVVX/TExM/0FBQf9BQUH/T09P/1dXV/9ZWVn/Xl5e/1dXV/9iYmL/XFxc/1tbW/9hYWH/WFhY/1lZWf9aWlr/V1dX/09PT/9BQUH/RERE/1BQUP9YWFj/U1NT/19fX/9mZmb/WFhY/1NTU/9fX1//ZmZm/19fX/9XV1f/V1dX/1dXV/9UVFT/RUVF/0dHR/9RUVH/X19f/1RUVP9bW1v/ZmZm/19fX/9UVFT/W1tb/2ZmZv9aWlr/Z2dn/2RkZP9ZWVn/UlJS/0ZGRv9GRkb/UlJS/1lZWf9kZGT/Z2dn/1paWv9ZWVn/ZGRk/2dnZ/9aWlr/ZmZm/1tbW/9UVFT/X19f/1FRUf9HR0f/RUVF/1RUVP9XV1f/V1dX/1dXV/9fX1//V1dX/1dXV/9XV1f/X19f/2ZmZv9fX1//U1NT/1hYWP9QUFD/RERE/0FBQf9PT0//V1dX/1paWv9ZWVn/WFhY/2FhYf9bW1v/XFxc/2JiYv9XV1f/Xl5e/1lZWf9XV1f/T09P/0FBQf9BQUH/TExM/1VVVf9TU1P/Xl5e/1ZWVv9aWlr/XV1d/1lZWf9dXV3/XFxc/11dXf9XV1f/VFRU/05OTv9BQUH/QEBA/0tLS/9paWn/h4eH/1hYWP9UVFT/VlZW/1tbW/9fX1//Wlpa/1lZWf9TU1P/aWlp/4eHh/9NTU3/Pz8//z8/P/9JSUn/Pz8//1ZWVv9ZWVn/V1dX/1ZWVv9UVFT/U1NT/1hYWP9bW1v/V1dX/z8/P/9WVlb/SEhI/0FBQf8+Pj7/RkZG/09PT/9SUlL/UVFR/1FRUf9MTEz/Tk5O/05OTv9NTU3/UVFR/09PT/9TU1P/T09P/0pKSv8+Pj7/Ozs7/0JCQv9KSkr/R0dH/0xMTP9ISEj/R0dH/0RERP9ERET/SEhI/0hISP9ISEj/TExM/0hISP9ERET/PDw8/w=="], "panel": [16, 16, "h5OS/8zf3f/G2Nb/ydza/4eTkv/M393/3vLw/97y8P+Hk5L/zN/d/97y8P/M393/h5OS/8zf3f+9zsz/wdLQ/4eTkv/B0tD/w9XT/8zf3f+Hk5L/wdLQ/97y8P/e8vD/h5OS/8HS0P/Z7Or/zN/d/4eTkv/B0tD/wdLQ/73OzP+Ompn/wdLQ/4eTkv/U6Ob/jpqZ/8HS0P/c8O7/2ezq/46amf/B0tD/3vLw/8zf3f+Ompn/wdLQ/4eTkv/B0tD/jpqZ/8bY1v+4yMb/3vLw/46amf/G2Nb/2ezq/9ns6v+Ompn/xtjW/97y8P/U6Ob/jpqZ/8bY1v/B0tD/wdLQ/5GdnP/G2Nb/vc7M/8zf3f+RnZz/xtjW/97y8P/e8vD/kZ2c/8bY1v/Z7Or/zN/d/5GdnP/G2Nb/wdLQ/8HS0P+Ompn/wdLQ/8HS0P/R5eP/jpqZ/8HS0P/e8vD/3PDu/46amf/B0tD/1Ojm/8bY1v+Ompn/wdLQ/73OzP/B0tD/jpqZ/8HS0P/J3Nr/w9XT/46amf/B0tD/2ezq/9zw7v+Ompn/wdLQ/9ns6v/R5eP/jpqZ/8HS0P/B0tD/wdLQ/46amf/D1dP/ydza/8nc2v+Ompn/w9XT/9zw7v/e8vD/jpqZ/8PV0//c8O7/zN/d/46amf/D1dP/vc7M/8HS0P+Ompn/wdLQ/8bY1v/M393/jpqZ/8HS0P/e8vD/3vLw/46amf/B0tD/3PDu/9To5v+Ompn/wdLQ/73OzP+9zsz/kZ2c/73OzP/G2Nb/zN/d/5GdnP+9zsz/3PDu/9zw7v+RnZz/vc7M/9zw7v/M393/kZ2c/73OzP/B0tD/vc7M/5GdnP+9zsz/vc7M/9To5v+RnZz/vc7M/97y8P/c8O7/kZ2c/73OzP/Z7Or/zN/d/5GdnP+9zsz/vc7M/8HS0P+MmJf/vc7M/8PV0//U6Ob/jJiX/73OzP/R5eP/3vLw/4yYl/+9zsz/2ezq/8zf3f+MmJf/vc7M/73OzP+9zsz/jJiX/8HS0P/G2Nb/zN/d/4yYl//B0tD/2ezq/9zw7v+MmJf/wdLQ/9ns6v/M393/jJiX/8HS0P+9zsz/wdLQ/4yYl/+9zsz/h5OS/8zf3f+MmJf/vc7M/9zw7v/e8vD/jJiX/73OzP/Z7Or/zN/d/4yYl/+9zsz/h5OS/8HS0P+MmJf/vc7M/7jIxv/U6Ob/jJiX/73OzP/Z7Or/3vLw/4yYl/+9zsz/3PDu/9To5v+MmJf/vc7M/8HS0P/B0tD/jJiX/8HS0P+4yMb/1Ojm/4yYl//B0tD/3vLw/97y8P+MmJf/wdLQ/97y8P/U6Ob/jJiX/8HS0P+4yMb/uMjG/w=="], "brick": [16, 16, "iH10/5eLgf+Shn3/lYl//4R5cf+Pg3r/loqA/4h9dP+RhXz/gHVt/5KGfP99c2v/hnty/5eLgf+Pg3r/WFFL/5OHfv93bWX/bmVe/3lvaP96cGj/c2li/3RqY/99c2v/f3Rs/3VrZP+Bd2//eG5n/3dtZf+AdW3/d21l/1ZPSv+EeXH/eG5n/3NpYv9zaWL/enBo/3huZ/99c2v/fXNr/3dtZf9zaWL/f3Rs/3dtZv93bWb/b2Zf/3BnYP9YUUv/k4d+/3huZ/93bWX/dWtk/3ZsZP99c2v/fHJq/3dtZf94bmf/cGdg/3NpYv90amP/cWhh/3lvaP99c2v/Vk9K/4B1bf92bGT/d21l/29mX/92bGT/e3Fp/3txaf+AdW3/cGdg/3FoYf93bWb/bWRd/31za/93bWb/fHJq/1ZPSv+Ge3L/amJb/3lvaP92bGT/dWtk/31za/94bmf/fHJq/3dtZf93bWb/d21l/3huZ/92bGT/gHVt/3xyav9ZUkz/lYl//3VrZP92bGT/fXNr/4B2bv9wZ2D/eW9o/4N4cP94bmf/dWtk/3FoYf91a2T/eW9o/3pwaP99c2v/WVJM/1xVT/9WT0r/Vk9K/1xVT/9ZUkz/WVJM/1ZPSv9YUUv/WVJM/1lSTP9WT0r/WVJM/1hRS/9ZUkz/Vk9K/1ZPSv+RhXz/gHVt/5KGfP99c2v/hnty/5eLgf+Pg3r/WFFL/4h9dP+Xi4H/koZ9/5WJf/+EeXH/j4N6/5aKgP+IfXT/cWhh/3VrZP9/dGz/eW9o/3txaf9/dGz/b2Zf/1ZPSv+Th37/d21l/390bP9zaWL/enBo/3dtZf9xaGH/dmxk/3dtZf93bWX/b2Zf/3VrZP94bmf/enBo/3NpYv9YUUv/hHlx/3ZsZP93bWb/fXNr/3lvaP91a2T/c2li/3VrZP+Adm7/dWtk/3huZ/94bmf/cWhh/3ZsZP9wZ2D/Vk9K/5OHfv96cGj/fXNr/3txaf93bWX/enBo/3BnYP9xaGH/f3Rs/3lvaP92bGT/eG5n/3ZsZP96cGj/fHJq/1ZPSv+AdW3/d21l/3huZ/94bmf/fHJq/31za/9zaWL/d21m/3huZ/91a2T/e3Fp/3huZ/9xaGH/cWhh/3ZsZP9ZUkz/hnty/3VrZP94bmf/eG5n/3huZ/95b2j/dGpj/3dtZf9/dGz/eG5n/3dtZv+AdW3/fXNr/3ZsZP96cGj/WVJM/5WJf/99c2v/fHJq/3dtZf9wZ2D/dWtk/3RqY/93bWX/ZFxW/1lSTP9WT0r/WVJM/1hRS/9ZUkz/Vk9K/1ZPSv9cVU//Vk9K/1ZPSv9cVU//WVJM/1lSTP9WT0r/WFFL/w=="], "tile": [16, 16, "iH10/5eLgf+Shn3/lYl//4R5cf+Pg3r/loqA/4h9dP+RhXz/gHVt/5KGfP99c2v/hnty/5eLgf+Pg3r/YlpU/5OHfv93bWX/bmVe/3lvaP96cGj/c2li/3RqY/99c2v/f3Rs/3VrZP+Bd2//eG5n/3dtZf+AdW3/d21l/1lSTP+EeXH/eG5n/3NpYv9zaWL/enBo/3huZ/99c2v/fXNr/3dtZf9zaWL/f3Rs/3dtZv93bWb/b2Zf/3BnYP9iWlT/k4d+/3huZ/93bWX/dWtk/3ZsZP99c2v/fHJq/3dtZf94bmf/cGdg/3NpYv90amP/cWhh/3lvaP99c2v/XFVP/4B1bf92bGT/d21l/29mX/92bGT/e3Fp/3txaf+AdW3/cGdg/3FoYf93bWb/bWRd/31za/93bWb/fHJq/2JaVP+ViX//amJb/3lvaP92bGT/dWtk/31za/94bmf/fHJq/3dtZf93bWb/d21l/3huZ/92bGT/gHVt/3xyav9mXlf/gXdv/3VrZP92bGT/fXNr/4B2bv9wZ2D/eW9o/4N4cP94bmf/dWtk/3FoYf91a2T/eW9o/3pwaP99c2v/YVlT/4+Dev97cWn/d21m/3huZ/93bWb/f3Rs/3ZsZP98cmr/dmxk/3RqY/93bWX/c2li/3BnYP9/dGz/fXNr/2RcVf+WioD/e3Fp/31za/93bWX/d21l/3ZsZP94bmf/bGNc/3BnYP97cWn/fXNr/3lvaP93bWX/eG5n/3RqY/9kXFX/fXNr/3VrZP9/dGz/eW9o/3txaf9/dGz/b2Zf/3huZ/90amP/d21l/390bP9zaWL/enBo/3dtZf9xaGH/XFVP/4N4cP93bWX/b2Zf/3VrZP94bmf/enBo/3NpYv9wZ2D/gHZu/3ZsZP93bWb/fXNr/3lvaP91a2T/c2li/2FZU/+Th37/dWtk/3huZ/94bmf/cWhh/3ZsZP9wZ2D/e3Fp/3NpYv96cGj/fXNr/3txaf93bWX/enBo/3BnYP9hWVP/gHVt/3lvaP92bGT/eG5n/3ZsZP96cGj/fHJq/3dtZf9tZF3/d21l/3huZ/94bmf/fHJq/31za/9zaWL/WFFL/4Z7cv91a2T/e3Fp/3huZ/9xaGH/cWhh/3ZsZP9xaGH/eW9o/3VrZP94bmf/eG5n/3huZ/95b2j/dGpj/2RcVf+ViX//eG5n/3dtZv+AdW3/fXNr/3ZsZP96cGj/g3hw/390bP99c2v/fHJq/3dtZf9wZ2D/dWtk/3RqY/9kXFb/aWFa/1tTTf9cVU//Z19Y/2RcVf9kXFX/YVlT/2JaVP9kXFb/ZFxV/1ZPSv9kXFX/YlpU/2RcVf9hWVP/XFVP/w=="], "cement": [16, 16, "d21l/3txaf94bmf/cWhh/3VrZP9zaWL/eG5n/31za/+Bd2//gXdv/3huZ/9xaGH/f3Rs/4B2bv98cmr/d21m/31za/93bWX/bmVe/3lvaP96cGj/c2li/3RqY/99c2v/f3Rs/3VrZP+Bd2//eG5n/3dtZf+AdW3/d21l/3NpYv9xaGH/eG5n/3NpYv9zaWL/enBo/3huZ/99c2v/fXNr/3dtZf9zaWL/f3Rs/3dtZv93bWb/b2Zf/3BnYP98cmr/d21l/3huZ/93bWX/dWtk/3ZsZP99c2v/fHJq/3dtZf94bmf/cGdg/3NpYv90amP/cWhh/3lvaP99c2v/eG5n/3huZ/92bGT/d21l/29mX/92bGT/e3Fp/3txaf+AdW3/cGdg/3FoYf93bWb/bWRd/31za/93bWb/fHJq/31za/90amP/amJb/3lvaP92bGT/dWtk/31za/94bmf/fHJq/3dtZf93bWb/d21l/3huZ/92bGT/gHVt/3xyav94bmf/cGdg/3VrZP92bGT/fXNr/4B2bv9wZ2D/eW9o/4N4cP94bmf/dWtk/3FoYf91a2T/eW9o/3pwaP99c2v/eG5n/3pwaP97cWn/d21m/3huZ/93bWb/f3Rs/3ZsZP98cmr/dmxk/3RqY/93bWX/c2li/3BnYP9/dGz/fXNr/31za/93bWX/e3Fp/31za/93bWX/d21l/3ZsZP94bmf/bGNc/3BnYP97cWn/fXNr/3lvaP93bWX/eG5n/3RqY/90amP/cWhh/3VrZP9/dGz/eW9o/3txaf9/dGz/b2Zf/3huZ/90amP/d21l/390bP9zaWL/enBo/3dtZf9xaGH/dmxk/3dtZf93bWX/b2Zf/3VrZP94bmf/enBo/3NpYv9wZ2D/gHZu/3ZsZP93bWb/fXNr/3lvaP91a2T/c2li/3VrZP+Adm7/dWtk/3huZ/94bmf/cWhh/3ZsZP9wZ2D/e3Fp/3NpYv96cGj/fXNr/3txaf93bWX/enBo/3BnYP9xaGH/f3Rs/3lvaP92bGT/eG5n/3ZsZP96cGj/fHJq/3dtZf9tZF3/d21l/3huZ/94bmf/fHJq/31za/9zaWL/d21m/3huZ/91a2T/e3Fp/3huZ/9xaGH/cWhh/3ZsZP9xaGH/eW9o/3VrZP94bmf/eG5n/3huZ/95b2j/dGpj/3dtZf9/dGz/eG5n/3dtZv+AdW3/fXNr/3ZsZP96cGj/g3hw/390bP99c2v/fHJq/3dtZf9wZ2D/dWtk/3RqY/93bWX/g3hw/4B2bv94bmf/fHJq/2xjXP9xaGH/enBo/3ZsZP91a2T/fXNr/3huZ/99c2v/enBo/3NpYv90amP/enBo/w=="], "wood": [16, 16, "UysZ/1QtG/9XMB3/WDIf/1kyIP9bMyH/UCsZ/08oF/9XMB7/XTUi/1kyH/9XMB7/VjAe/1kyIP9XMB7/VjAe/2U5J/9mOSb/ZTon/2M6KP9nPCr/Zzwp/2I5J/9VMB//ZTkn/2Q5Jv9lOif/ZDon/2Y8Kf9kOif/ZDon/101I/9aMiD/VjAf/1w3Jf9aNiP/WDMi/103Jf9YMyL/TCoa/1UuHv9cNSP/WjUk/1o2JP9dNyX/WzUk/1cyIf9TLx7/QiMV/0UlF/9IJxj/SCgY/0gqG/9LKhv/Tiwd/0QlFv9HJxj/RSUX/0UkFv8+IBL/PyIV/0EiFf8+IBT/Ox8S/2A3Jf9iNyX/ZTkn/2E3Jf9fNyX/Zjwp/2U6KP9oOyj/Yjkn/2I5Jv9fNiT/VzAf/182JP9gNiT/XDQj/183Jf9SLR3/VzIh/103Jf9XNCH/Xjcl/1s1JP9YMyL/VTAe/1IrGv9ULhz/VjAf/04sG/9WMyH/VTEg/1gzIv9YNCL/QyUX/0UlF/9EJRb/RycY/0kqG/9NLBz/RScY/0EiFP9CIxX/RyYX/0IiFP9AIhT/QCIV/0IjFv9BIxb/QyUY/2M5J/9kOSb/Yzkm/1UwH/9fNiX/Yjcl/2U6J/9hNyX/YDcl/2M5J/9jOSf/ZDkm/2E3Jf9kOSf/XDUj/143Jf9ZMiH/WTIh/144Jv9RLx7/UCwb/1UxH/9dOCX/WTYk/1kzIv9dNyX/WzUj/1w1JP9bNST/WDQi/1kzIv9YMyL/PSEU/0EjFf9FJRb/Syoa/0YoGf9PLh7/SSob/0UlF/9EJRf/QiMU/0EiFP9DIxX/QCIV/0MlF/8/IhX/PiIW/2I3Jf9dNSP/Yjcl/2E3Jv9iOSf/ZTon/2U6J/9iNyX/ZDkn/182JP9nPCn/ZDoo/1MuHv9fNiX/XTUj/184Jf9XLx7/WTIg/1o1I/9eOCX/WzUj/1cwH/9cNCP/XDcl/1s2I/9aNSP/WjUj/1czIv9TLx7/WDMi/1s1I/9XMyL/QCMV/0IjFf9KKRn/RycY/0EkFf9LKhr/Syob/0YnGf9HJxj/RSUW/0UlF/8/IhX/RycZ/0IjFv9EJRf/PSEU/2A2JP9gNiT/ZDon/2M5J/9cNST/YDgm/1ozIv9lOSf/YDcl/2E3Jf9kOSf/Xzcm/2Y8Kv9fNiX/Yzkn/144Jv9TLRz/WTMh/1o1I/9XNCH/XTcl/103Jf9TLx//WTIg/1w1I/9cNyX/XDcl/144Jv9eNyX/WTMh/1gzIv9YMyL/PyIV/0AjFf9EJRX/RycY/0YnGf9IKBn/RScZ/0IiFP9DIxT/RSUX/0QlF/9GJxj/RygZ/0IlF/9AIxf/PSAU/w=="], "crate": [16, 16, "gmE6/3paNP+CYTr/iGU5/4hlOf+IZTn/iGU5/4hlOf+CYTr/iGU5/4hlOf+IZTn/iGU5/4hlOf+CYTr/YUsu/4JhOv+CYTr/elo0/3paNP9hSy7/cFIu/3paNP+CYTr/gmE6/4JhOv96WjT/elo0/4JhOv+CYTr/cFIu/3BSLv96WjT/gmE6/4JhOv+CYTr/elo0/4JhOv96WjT/cFIu/3BSLv9wUi7/cFIu/3paNP96WjT/gmE6/4JhOv9hSy7/YUsu/1pEJP9aRCT/YUsu/2FLLv9aRCT/VTof/1U6H/9aRCT/WkQk/1U6H/9aRCT/VTof/1U6H/9aRCT/VTof/4JhOv+IZTn/cFIu/4hlOf+IZTn/iGU5/4hlOf9wUi7/iGU5/4hlOf+IZTn/gmE6/3paNP96WjT/cFIu/4JhOv96WjT/gmE6/4JhOv96WjT/cFIu/3paNP9wUi7/YUsu/3BSLv96WjT/elo0/4JhOv+CYTr/gmE6/4JhOv96WjT/cFIu/3BSLv96WjT/gmE6/3paNP96WjT/elo0/2FLLv+CYTr/gmE6/4JhOv96WjT/elo0/3BSLv9wUi7/cFIu/1U6H/9VOh//WkQk/1pEJP9hSy7/WkQk/1U6H/9VOh//VTof/1U6H/9aRCT/WkQk/1pEJP9hSy7/WkQk/1U6H/+CYTr/iGU5/4hlOf+CYTr/elo0/3paNP+IZTn/iGU5/4hlOf+IZTn/iGU5/4hlOf+IZTn/iGU5/4JhOv9wUi7/gmE6/3paNP+CYTr/gmE6/4JhOv+CYTr/elo0/3BSLv9wUi7/cFIu/3paNP9wUi7/elo0/3BSLv9wUi7/YUsu/4hlOf+CYTr/elo0/3paNP9wUi7/cFIu/3BSLv9wUi7/elo0/3paNP96WjT/elo0/3BSLv9wUi7/gmE6/3BSLv9VOh//VTof/1pEJP9hSy7/YUsu/1pEJP9VOh//VTof/1U6H/9aRCT/YUsu/1pEJP9aRCT/VTof/1U6H/9VOh//iGU5/3BSLv+CYTr/iGU5/4hlOf+CYTr/gmE6/3BSLv+IZTn/iGU5/4hlOf9wUi7/iGU5/4JhOv+IZTn/iGU5/3paNP96WjT/gmE6/4JhOv9wUi7/cFIu/3paNP9wUi7/cFIu/4JhOv+CYTr/elo0/4JhOv96WjT/elo0/3paNP96WjT/cFIu/3BSLv96WjT/gmE6/3paNP9wUi7/YUsu/4JhOv+CYTr/elo0/3BSLv9wUi7/cFIu/3BSLv9wUi7/VTof/1pEJP9aRCT/VTof/1U6H/9aRCT/YUsu/2FLLv9hSy7/WkQk/1U6H/9aRCT/VTof/1U6H/9VOh//VTof/w=="], "stone": [16, 16, "i4mL/5yZnP+cmZz/nJmc/5yZnP+cmZz/nJmc/5yZnP+cmZz/nJmc/5yZnP+cmZz/i4mL/4uJi/+LiYv/Wlla/5yZnP9/f3//i4mL/39/f/+LiYv/i4mL/4uJi/+LiYv/i4mL/39/f/9/f3//f39//39/f/9/f3//i4mL/1pZWv+cmZz/i4mL/39/f/+LiYv/f39//39/f/9/f3//f39//39/f/9/f3//i4mL/4uJi/94dnj/f39//39/f/9aWVr/nJmc/39/f/94dnj/f39//4uJi/+LiYv/f39//3h2eP9/f3//i4mL/39/f/94dnj/f39//3h2eP94dnj/Wlla/5yZnP94dnj/am1q/3h2eP94dnj/f39//4uJi/9/f3//f39//3h2eP94dnj/f39//3h2eP9qbWr/f39//1pZWv+LiYv/eHZ4/2ptav9/f3//f39//3h2eP94dnj/eHZ4/3h2eP9/f3//i4mL/3h2eP9qbWr/f39//3h2eP9aWVr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/Wlla/2NjY/9jY2P/Wlla/1pZWv9jY2P/Y2Nj/1pZWv9aWVr/Wlla/2NjY/9jY2P/Y2Nj/2NjY/9jY2P/Y2Nj/2NjY/+cmZz/nJmc/5yZnP+cmZz/nJmc/5yZnP+LiYv/Wlla/4uJi/+cmZz/nJmc/5yZnP+cmZz/nJmc/5yZnP+cmZz/eHZ4/4uJi/+LiYv/i4mL/4uJi/9/f3//f39//1pZWv+cmZz/i4mL/39/f/+LiYv/i4mL/4uJi/+LiYv/f39//4uJi/9/f3//f39//4uJi/9/f3//f39//3h2eP9aWVr/nJmc/39/f/94dnj/i4mL/3h2eP+LiYv/f39//39/f/9/f3//i4mL/4uJi/9/f3//f39//3h2eP9qbWr/Wlla/5yZnP94dnj/f39//3h2eP9/f3//f39//39/f/+LiYv/f39//39/f/9/f3//f39//3h2eP9/f3//eHZ4/1pZWv+LiYv/eHZ4/3h2eP9/f3//i4mL/39/f/94dnj/eHZ4/3h2eP94dnj/am1q/3h2eP9qbWr/am1q/3h2eP9aWVr/i4mL/39/f/9/f3//eHZ4/3h2eP9/f3//f39//3h2eP9qbWr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/Wlla/2ptav9qbWr/am1q/2ptav9qbWr/am1q/2ptav9qbWr/Y2Nj/2NjY/9jY2P/Y2Nj/2NjY/9jY2P/Wlla/1pZWv9aWVr/Wlla/2NjY/9jY2P/Y2Nj/2NjY/9jY2P/Y2Nj/w=="], "lamp": [16, 16, "+9p0/8yGVP+FUCn/b0Ui/29FIv/MhlT/+9p0/8yGVP/MhlT/b0Ui/4VQKf////////Da/8yGVP+FUCn/iGg5///w2v/72nT/zIZU/29FIv9zTib/c04m/4VQKf/MhlT/b0Ui/4hoOf/MhlT///Da///w2v/72nT/zIZU/29FIv+FUCn/zIZU/29FIv+IaDn/hVAp/4VQKf9vRSL/c04m/3NOJv+IaDn/c04m/29FIv/72nT/zIZU/29FIv+IaDn/iGg5/29FIv+IaDn/zIZU//vadP/MhlT/hVAp/29FIv9zTib///////vadP9zTib/b0Ui/29FIv+IaDn/iGg5/29FIv9zTib/zIZU////////8Nr///Da/8yGVP9vRSL/+9p0///w2v//8Nr/zIZU/3NOJv+IaDn///Da//vadP9vRSL/hVAp//vadP//8Nr///Da//vadP/72nT/hVAp/8yGVP/72nT/zIZU/4VQKf+IaDn///Da///////72nT/c04m/29FIv9vRSL/zIZU//vadP/72nT/zIZU/29FIv+FUCn/b0Ui/3NOJv+IaDn/hVAp/8yGVP/72nT/b0Ui//vadP+IaDn/c04m/29FIv+FUCn/zIZU/29FIv9zTib/b0Ui/4hoOf/72nT/hVAp/4hoOf+FUCn/b0Ui/8yGVP//8Nr/+9p0/4VQKf+IaDn/b0Ui/4VQKf9zTib/iGg5/4VQKf////////Da//vadP9vRSL/c04m//vadP////////Da/8yGVP/MhlT/hVAp///w2v/72nT/zIZU/4hoOf/MhlT///Da///w2v/MhlT/b0Ui/4hoOf+IaDn/+9p0/8yGVP+FUCn/b0Ui/8yGVP/72nT/zIZU/4VQKf+FUCn/b0Ui/8yGVP/72nT/hVAp/29FIv9zTib/iGg5/29FIv9vRSL/b0Ui/4hoOf+FUCn/b0Ui/4hoOf/72nT///Da/4hoOf9vRSL/zIZU/29FIv9zTib/hVAp/4hoOf9zTib/c04m/4hoOf/72nT/zIZU/29FIv9zTib///Da///////72nT/zIZU/29FIv+IaDn///Da//vadP+FUCn/b0Ui/4hoOf/72nT////////w2v//8Nr/b0Ui/4hoOf/72nT/zIZU/4VQKf9zTib/+9p0////////8Nr/zIZU/29FIv+IaDn/zIZU///w2v/72nT/zIZU/4VQKf9vRSL/c04m/29FIv9vRSL/iGg5/4VQKf/MhlT/hVAp/29FIv9zTib/iGg5/3NOJv/72nT/zIZU/4VQKf9zTib///Da//vadP+FUCn/c04m/3NOJv9vRSL/b0Ui/29FIv9zTib/iGg5/w=="], "grass": [16, 16, "lJSU/8PDw/+Tk5P/hoaG/4aGhv+Pj4//f39//4yMjP+enp7/lpaW/4qKiv+Hh4f/iYmJ/6enp/9wcHD/jY2N/5WVlf+MjIz/oKCg/5eXl/+ZmZn/gICA/5mZmf+CgoL/f39//6mpqf+mpqb/k5OT/8PDw/+MjIz/h4eH/4uLi/+jo6P/jY2N/319ff+EhIT/iYmJ/4iIiP+QkJD/kJCQ/5SUlP+fn5//qKio/62trf+Hh4f/d3d3/4CAgP+2trb/dnZ2/4WFhf+Kior/l5eX/5GRkf+ZmZn/fX19/5KSkv9/f3//g4OD/42Njf+Xl5f/j4+P/4uLi/+np6f/fX19/6Kiov+Dg4P/ra2t/4ODg/+srKz/rq6u/4iIiP+srKz/urq6/3V1df+AgID/p6en/6urq/9+fn7/iIiI/42Njf+ZmZn/mJiY/3h4eP+mpqb/gYGB/5aWlv+VlZX/m5ub/4eHh/+VlZX/iIiI/4ODg/94eHj/iIiI/46Ojv+UlJT/fn5+/5ycnP+lpaX/kJCQ/5KSkv+Dg4P/ioqK/39/f/+EhIT/h4eH/7W1tf+srKz/kZGR/6enp/+Xl5f/j4+P/4+Pj/+Hh4f/nZ2d/4uLi/+QkJD/fHx8/6SkpP+EhIT/l5eX/62trf+Hh4f/gYGB/4+Pj/+goKD/f39//6mpqf+np6f/m5ub/7a2tv+qqqr/rKys/4GBgf+tra3/nJyc/7Ozs/+qqqr/goKC/5KSkv+FhYX/k5OT/56env9+fn7/l5eX/4KCgv+3t7f/jY2N/4yMjP+YmJj/qqqq/4CAgP+Hh4f/kZGR/5KSkv+pqan/jo6O/7Ozs/+Pj4//gYGB/5ubm/+enp7/l5eX/6Wlpf+CgoL/tra2/46Ojv+Tk5P/wMDA/3l5ef+np6f/g4OD/4+Pj/+IiIj/l5eX/4+Pj/+EhIT/ra2t/4aGhv+jo6P/l5eX/4SEhP+SkpL/iYmJ/5eXl/+SkpL/jIyM/3t7e/+zs7P/f39//319ff+Kior/urq6/5eXl/+BgYH/ioqK/5mZmf+RkZH/hYWF/3p6ev+Kior/kZGR/4qKiv99fX3/n5+f/6Wlpf95eXn/l5eX/4GBgf+oqKj/dnZ2/5KSkv99fX3/mZmZ/4GBgf/Dw8P/oaGh/5OTk/+oqKj/m5ub/6CgoP+IiIj/qKio/66urv+jo6P/oaGh/8DAwP97e3v/s7Oz/6urq/+UlJT/k5OT/35+fv+VlZX/lZWV/4eHh/+pqan/nZ2d/4uLi/95eXn/hYWF/5aWlv+IiIj/iYmJ/6SkpP+YmJj/lJSU/5OTk/+Ojo7/v7+//3x8fP+pqan/hISE/5CQkP+IiIj/np6e/w=="], "rock": [16, 16, "f39//3R0dP90dHT/nJyc/4qKjv+Kio7/f39//3R0dP9oaGj/nJyc/5ycnP9/f3//ioqO/39/f/9/f3//dHR0/39/f/+cnJz/qKqa/4qKjv9/f3//ioqO/5ycnP+cnJz/qKqa/4qKjv+Kio7/aGho/3R0dP9/f3//f39//5ycnP90dHT/dHR0/4qKjv+Kio7/nJyc/5ycnP90dHT/aGho/3R0dP9/f3//f39//5ycnP+cnJz/ioqO/39/f/9/f3//nJyc/5ycnP90dHT/aGho/3R0dP+Kio7/ioqO/5ycnP+cnJz/qKqa/5ycnP+Kio7/ioqO/39/f/+Kio7/dHR0/39/f/+Kio7/qKqa/5ycnP+cnJz/f39//39/f/9/f3//ioqO/4qKjv+Kio7/ioqO/39/f/90dHT/dHR0/5ycnP+Kio7/ioqO/4qKjv9/f3//ioqO/39/f/+cnJz/ioqO/39/f/90dHT/aGho/2hoaP90dHT/ioqO/5ycnP+Kio7/f39//4qKjv9/f3//nJyc/6iqmv+cnJz/f39//3R0dP9oaGj/nJyc/6iqmv+cnJz/ioqO/4qKjv+Kio7/ioqO/5ycnP9/f3//ioqO/4qKjv90dHT/aGho/3R0dP+oqpr/nJyc/4qKjv+Kio7/f39//4qKjv+Kio7/ioqO/5ycnP+Kio7/ioqO/3R0dP90dHT/nJyc/3R0dP+cnJz/ioqO/4qKjv+cnJz/ioqO/39/f/9/f3//nJyc/6iqmv+Kio7/ioqO/3R0dP+cnJz/ioqO/4qKjv+cnJz/f39//39/f/9/f3//dHR0/3R0dP+oqpr/nJyc/4qKjv+Kio7/ioqO/4qKjv+Kio7/f39//4qKjv9/f3//dHR0/3R0dP9oaGj/dHR0/6iqmv+cnJz/nJyc/4qKjv+Kio7/f39//39/f/9oaGj/dHR0/4qKjv+Kio7/dHR0/39/f/+oqpr/nJyc/5ycnP9/f3//f39//4qKjv+Kio7/f39//4qKjv+Kio7/ioqO/5ycnP+cnJz/ioqO/5ycnP+cnJz/ioqO/39/f/+Kio7/ioqO/39/f/90dHT/f39//4qKjv+Kio7/dHR0/6iqmv+cnJz/ioqO/4qKjv+Kio7/ioqO/4qKjv+Kio7/nJyc/6iqmv+Kio7/ioqO/3R0dP90dHT/f39//39/f/+Kio7/ioqO/4qKjv9oaGj/dHR0/39/f/+cnJz/nJyc/4qKjv9/f3//ioqO/39/f/9/f3//ioqO/6iqmv+cnJz/dHR0/4qKjv9/f3//dHR0/4qKjv9/f3//f39//4qKjv9/f3//ioqO/39/f/+Kio7/nJyc/5ycnP+Kio7/f39//w=="], "glass": [16, 16, "ZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2KNmmdijZpnYZmaZ2GZmmdhmZpnYm2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdijZpnYo2aZ2GZmmdhmZpnYm2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYo2aZ2KNmmdhmZpnYm2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2KNmmdijZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdijZpnYo2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYo2aZ2KNmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2KNmmdijZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdijZpnYo2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYo2aZ2KNmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2KNmmdijZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdijZpnYo2aZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2JtmmdhmZpnYo2aZ2KNmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2JtmmdhmZpnYZmaZ2KNmmdijZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdhmZpnYZmaZ2GZmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYo2aZ2KNmmdijZpnYow=="]})){
 let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d'),data=Uint8ClampedArray.from(atob(enc),s=>s.charCodeAt(0))
 ctx.putImageData(new ImageData(data,w,h),0,0);atlas[k]=c
 let sum=0;for(let j=0;j<data.length;j+=4)sum+=data[j+1]
 tones[k]=sum/(w*h*255)
}
function tiles(a,k,x,y,w,h,n,amount){
 let s=atlas[k];a.save();a.imageSmoothingEnabled=false;a.beginPath();a.rect(x,y,w,h);a.clip()
 a.globalAlpha=amount;a.globalCompositeOperation='overlay'
 for(let i=x;i<x+w;i+=n)for(let j=y;j<y+h;j+=n)a.drawImage(s,i,j,n,n)
 a.globalCompositeOperation='multiply';a.globalAlpha=amount*.44
 for(let i=x;i<x+w;i+=n)for(let j=y;j<y+h;j+=n)a.drawImage(s,i,j,n,n)
 a.restore()
}
function windowTexture(){return atlas.rock}
const bay=new T.Group(),floorGeo=new T.PlaneGeometry(10,10)
S.add(bay)
let seed=4091
function rand(){return (seed=seed*16807%2147483647)/2147483647}
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 let a=c.getContext('2d'),rect=(x,y,u,v,col)=>{a.fillStyle=col;a.fillRect(x,y,u,v)},label=(s,x,y,h,col)=>{a.fillStyle=col;a.font='900 '+h+'px Arial';a.fillText(window.AtlasLocale?.translate(String(s))??s,x,y)}
 draw(a,rect,label)
 let t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return new T.MeshBasicMaterial({map:t})
}
function grit(a,w,h,n){
 let im=a.getImageData(0,0,w,h),d=im.data
 for(let i=0;i<d.length;i+=4){let v=(rand()-.5)*n;d[i]+=v;d[i+1]+=v;d[i+2]+=v}a.putImageData(im,0,0)
}
function hazard(a,x,y,w,h){
 a.save();a.translate(x,y);a.beginPath();a.rect(0,0,w,h);a.clip();a.transform(1,0,-.65,1,0,0)
 for(let i=0;i<w+h;i+=h*1.6){a.fillStyle='#d6a047';a.fillRect(i,0,h*.81,h);a.fillStyle='#222928';a.fillRect(i+h*.8,0,h*.81,h)}a.restore()
}
const concrete=paint(2048,2048,(a,r,l)=>{
 r(0,0,2048,2048,'#505b5c')
 for(let i=0;i<40;i++)for(let j=0;j<40;j++){
  const x=Math.round(i*51.2),y=Math.round(j*51.2),w=Math.round((i+1)*51.2)-x,h=Math.round((j+1)*51.2)-y;
  r(x,y,w,h,'#454f4f');r(x+1,y+1,w-1,h-1,'hsl(188,6%,'+(34+rand()*4)+'%)')
 }
 tiles(a,'tile',0,0,2048,2048,64,.68)
 for(let i=0;i<18000;i++)r(rand()*2048,rand()*2048,2+rand()*24,rand()*6,'#191f2112')
 a.translate(1024,1024)
 for(let i=0;i<4;i++){
 a.rotate(Math.PI/2)
 r(-308,-309,616,6,'#dbab52');r(-308,-295,616,2,'#dbc187')
 r(-266,-266,68,6,'#deded1');r(-266,-266,6,68,'#deded1')
 r(-310,-476,620,24,'#252e30');for(let j=-308;j<310;j+=7)r(j,-475,2,22,'#566160')
 hazard(a,-145,-332,290,17)
 for(let j=-250;j<270;j+=50)r(j,-288,2,9,'#efe4bf')
 l('BAY  07',-80,-362,42,'#d3ceb7')
 for(let s of [-1,1]){
 let g=a.createRadialGradient(270*s,-430,30,270*s,-430,165);g.addColorStop(0,'#081010ab');g.addColorStop(1,'#10171400');r(270*s-165,-595,330,330,g)
 }
 for(let j=0;j<35;j++){let x=rand()*1500-750,y=rand()*200-760;r(x,y,rand()*30,rand()*50,'#11191925')}
 }
 for(let i=0;i<12000;i++)r(rand()*800-400,rand()*800-400,rand()*4,rand()*3,'#54585755')
 a.save();a.transform(1,.33,-.22,1,0,0)
 for(let i=-2;i<3;i++)r(-850,i*99-98,1500,85,'#ffdfa116');a.restore()
 let g=a.createRadialGradient(0,0,70,0,0,610);g.addColorStop(0,'#fff7da12');g.addColorStop(1,'#071519cb');r(-1024,-1024,2048,2048,g)
 grit(a,2048,2048,20)
})
for(let mat of [concrete,new T.ShadowMaterial({opacity:.52})]){
 let m=new T.Mesh(floorGeo,mat);m.rotation.x=-Math.PI/2;m.receiveShadow=!!mat.isShadowMaterial;if(m.receiveShadow)m.position.y=.001;bay.add(m)
}
const key=new T.DirectionalLight(0xffe4ae,.32);key.castShadow=false
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00035
R.shadowMap.type=T.PCFSoftShadowMap
const air=new T.Group(),sea=new T.Group()
const sunVec={value:new T.Vector3()},amber={value:.25},aerial={value:new T.Color(.77,.84,.94)}
const smallScreen=matchMedia('(max-width:780px)').matches
const sky=new T.Mesh(new T.SphereGeometry(1,36,22),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
uniforms:{sun:sunVec,amber,airColor:aerial},
vertexShader:`varying vec3 gaze;
void main(){gaze=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform float windTime;varying vec3 gaze;uniform vec3 sun,airColor;uniform float amber;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){vec2 q=floor(p),d=fract(p);d=d*d*(3.-2.*d);return mix(mix(hash(q),hash(q+vec2(1.,0.)),d.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),d.x),d.y);}
float cloud(vec2 p){mat2 f=mat2(1.61,1.21,-1.21,1.61);float w=.54,v=0.;for(int i=0;i<6;i++){v+=w*n(p);p=f*p+87.4;w*=.49;}return v;}
void main(){
 vec3 v=normalize(gaze);float alt=max(v.y,0.),d=max(dot(sun,v),0.);
 vec3 top=mix(vec3(.19,.45,.74),vec3(.20,.25,.49),amber);
 vec3 halo=mix(vec3(1.,.93,.77),vec3(1.,.54,.24),amber);
 vec3 col=mix(airColor,top,1.-exp(-alt*4.6));
 col+=halo*(.16+.2*amber)*pow(d,7.);
 if(alt>.006){
  vec2 uv=v.xz*2.4/(alt+.09)-windTime*vec2(.052,.018);vec2 shift=sun.xz*.23;
  float h=cloud(uv);float light=clamp(.58+(h-cloud(uv+shift))*3.,0.,1.);
  vec3 under=mix(vec3(.58,.68,.82),vec3(.51,.43,.59),amber);
  vec3 billow=mix(under,mix(vec3(1.05,1.02,.99),vec3(1.1,.75,.49),amber),light);
  float density=smoothstep(.435,.64,h)*smoothstep(.008,.105,alt);
  col=mix(col,billow+halo*pow(d,12.)*.32,density);
  col+=halo*(.40*pow(d,55.)+.48*pow(d,510.)+1.2*smoothstep(.99980,.99987,d))*(1.-density*.75);
 }
 gl_FragColor=vec4(col,1.);
}`}))
sky.renderOrder=50;sky.frustumCulled=false;
S.add(air,sea,sky)
let mode=bay
function flat(g,mat,size,y=0){
 let m=new T.Mesh(floorGeo,mat);m.rotation.x=-Math.PI/2;m.scale.setScalar(size/10);m.position.y=y;m.receiveShadow=!!mat.isShadowMaterial;g.add(m);return m
}
const cube=new T.BoxGeometry();function rawBatch(g,batch,list){
 let m=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),list.length)
 list.forEach(([matrix,color],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,color)})
 m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;batch.add(m);g.add(batch)
}
function props(g,x,z,draw){
 let list=[]
 draw((x,y,z,w,h,d,c)=>list.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y+h/2,z),new T.Color(c).convertSRGBToLinear().multiplyScalar(.64)]))
 let batch=new T.Group()
 
 batch.position.set(x,0,z);batch.frustumCulled=false;rawBatch(g,batch,list)
}
flat(air,(()=>{let m=paint(512,512,(a,r)=>{r(0,0,512,512,'#808c62');for(let i=0;i<3500;i++)r(rand()*512,rand()*512,rand()*30,rand()*10,'#27372212');tiles(a,'grass',0,0,512,512,20,.72);grit(a,512,512,24)});m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.repeat.set(40,40);return m})(),180,-.005)
for(let z of [-8,8])props(air,-3.196,z,b=>{b(0,-.009,0,1.61,.009,8,0x151a20);for(let j=-7;j<=7;j++)b(-.05,0,j*.51,.046,.002,.25,0xbcbaba);for(let x of [-.731,.677])b(x,0,0,.023,.002,8,0xbcbaba)})
flat(air,paint(2048,2048,(a,r,l)=>{
 r(0,0,2048,2048,'#828964')
 for(let i=475;i<2048;i+=105)for(let j=0;j<2048;j+=105){
 r(i,j,105,105,'#64686a');r(i+1,j+1,104,104,'hsl(42,6%,'+(55+rand()*6)+'%)')}
 tiles(a,'cement',475,0,1573,2048,52,.88)
 tiles(a,'grass',0,0,475,2048,52,.49)
 r(0,0,412,2048,'#42494d')
 tiles(a,'rock',0,0,412,2048,52,.52)
 for(let i=0;i<2048;i+=125)r(190,i,12,65,'#e3e3da')
 for(let x of [16,377])r(x,0,5,2048,'#efefea')
 for(let i=0;i<9;i++)r(56+33*i,460,17,162,'#e9e8dd')
 l('27',133,742,96,'#eee')
 r(190,1140,420,10,'#daaf3a')
 r(604,0,9,2048,'#eab939')
 r(624,0,4,2048,'#eab939')
 for(let y of [302,1024,1746]){
 r(683,y-336,682,5,'#f4efe2');r(683,y+331,682,5,'#f4efe2')
 r(680,y-336,5,672,'#f4efe2');r(1364,y-336,5,672,'#f4efe2')
 r(1021,y-228,7,632,'#efb625')
 for(let j=0;j<3;j++)r(977,y-229+j*26,96,6,'#f5b92b')
 r(1160,y-315,174,66,'#edbb39');l('A '+(y===1024?'03':y===302?'02':'04'),1183,y-263,52,'#292f32')
 }
 for(let j=0;j<26000;j++)r(rand()*2048,rand()*2048,rand()*13,rand()*5,'#171c220e')
 grit(a,2048,2048,19)
}),8)
flat(air,new T.ShadowMaterial({opacity:.45}),8,.001)
for(let z of [-1.9,-.7,.7,1.9])props(air,-1.96,z,b=>{b(0,0,0,.04,.08,.04,0x393f43);b(0,.08,0,.07,.05,.07,0xffb12e)})
let reflectDirty=true
const mirrorCam=C.clone(),worldToReflection=new T.Matrix4(),rt=new T.WebGLRenderTarget(640,360,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
rt.texture.encoding=T.sRGBEncoding
const waves=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tick:{value:0},sun:sunVec,amber,airColor:aerial,reflected:{value:rt.texture},projection:{value:worldToReflection},unit:{value:1}},
vertexShader:`varying vec2 p;varying vec3 eye;varying vec4 uvR;uniform mat4 projection;
void main(){p=position.xy*14.;vec4 v=modelMatrix*vec4(position,1.);eye=cameraPosition-v.xyz;uvR=projection*v;gl_Position=projectionMatrix*viewMatrix*v;}`,
fragmentShader:`varying vec2 p,slope;varying vec3 eye;varying vec4 uvR;uniform vec3 sun,airColor;
uniform float tick,unit,amber;uniform sampler2D reflected;
float hash(vec2 uv){vec3 q=fract(uv.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 uv){vec2 i=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
void main(){
 float depth=length(eye)/unit;
 float t=tick;
  vec2 drift=p-vec2(.115,.042)*t;
  vec2 u=drift*vec2(6.,15.);
  float a=noise(u+vec2(.18*t,.14*t)),b=noise(u*2.64+vec2(-.31*t,a*1.55)),c=noise(u*5.4+vec2(.64*t,b*1.81));
  float h=a*.48+b*.34+c*.18;
  vec2 ripple=(vec2(a*.42+c*.58-.5,h-.5)-slope*3.2)*min(1.,5./depth);
  vec3 normal=normalize(vec3(ripple.x*.34,1.,ripple.y*.42));
vec3 dir=normalize(eye);
 vec2 ruv=uvR.xy/uvR.w*.5+.5+ripple*vec2(.052,.184);
 vec3 refl=texture2D(reflected,clamp(ruv,.002,.998)).rgb;
 float fres=pow(1.-clamp(dot(dir,normal),0.,1.),3.);
 vec3 seaCol=mix(vec3(.015,.138,.188),vec3(.052,.347,.374),h);
 vec3 water=mix(seaCol,refl,.23+fres*.73);
 float foam=smoothstep(.708,.841,h+.28*slope.y)*smoothstep(.34,.78,c);
  water+=vec3(.47,.74,.77)*foam*.64;
  float spec=max(0.,dot(dir,reflect(-sun,normal)));
 water+=mix(vec3(1.,.95,.8),vec3(1.,.66,.33),amber)*(1.4*pow(spec,1350.)+.2*pow(spec,46.));
 water=mix(water,airColor,smoothstep(8.,45.,depth));
 gl_FragColor=vec4(water,.84+fres*.15);
}`})
flat(sea,new T.MeshBasicMaterial({color:0x0e374b}),180,-.6)
const surface=flat(sea,waves,140);surface.renderOrder=2
const shadeWater=flat(sea,new T.ShadowMaterial({opacity:.29}),9,.001);shadeWater.renderOrder=3
// Distances in the source meshes are in blocks. The scenery, unlike camera
// framing, never inherits the model radius. A garage door is four blocks high.
const weather=(()=>{
 const time={value:0},depth={value:0},cutWidth={value:1},scaleByScene=new Map([[bay,4],[air,9],[sea,5]]);
 const neutral=new T.Vector3(),ruler=new T.Vector3();
 const originals=new WeakMap(),patched=new WeakSet();
 let nextAmbient=0,last=0,acc=0,reflection=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 let breezePole=null,heldPoint=null;
 const button=document.createElement('button');
 button.id='windBtn';V.append(button);
 function label(){
  button.textContent=playing?'暂停环境':'播放环境';
  button.setAttribute('aria-pressed',String(playing));button.classList.toggle('still',!playing)
 }
 button.onclick=()=>{playing=!playing;last=0;label()};label();
 // A screen-parallel cutaway keeps the foreground clear. All buildings
 // stay in the world and cast constant shadows throughout the orbit.
 function cut(m,canopy=false){
  if(!m||patched.has(m))return;patched.add(m);
  const shade=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-yard-'+canopy;
  m.onBeforeCompile=function(s,renderer){
   shade.call(this,s,renderer);
   s.uniforms.yardDepth=depth;s.uniforms.cutWidth=cutWidth;
   s.fragmentShader='uniform float yardDepth,cutWidth;\n'+s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,`$&
    float nearSide=(1./gl_FragCoord.w-yardDepth)/cutWidth;
    if(nearSide < -.62){
     float veil=smoothstep(-1.08,-.62,nearSide);
     if(veil<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
    }`);
   if(canopy){
    s.uniforms.yardTime=time;
    s.vertexShader='uniform float yardTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 branch=instanceMatrix[3].xyz;
     float phase=yardTime*1.74-dot(branch.xz,vec2(1.6,.78))+.72*branch.y;
     float sway=(sin(phase)+.38*sin(phase*2.2+.77*yardTime))*(.004+.009*min(1.,branch.y));
     transformed.x+=sway/max(.04,length(instanceMatrix[0].xyz));
     transformed.z+=(.004*sin(phase+1.8)+sway*.43)/max(.04,length(instanceMatrix[2].xyz));`)
   }
  }
 }
 function prepare(g){
  g.traverse(o=>{
   if(o.material&&o.geometry!==floorGeo&&o!==surface&&!o.material.isShadowMaterial)cut(o.material);
   if(o.parent===g&&o.isGroup)originals.set(o,o.position.clone())
  })
 }
 function fit(box){
  const yard=scaleByScene.get(mode);
  mode.scale.setScalar(yard);box.getSize(ruler);
  // Long trailers need a longer yard, not taller walls. Move only the
  // ends of the yard, keeping the door, crane, tile and crate sizes fixed.
  const extension=mode===bay?Math.max(0,ruler.z*.5+1.8-2.1*yard)/yard:0;
  for(const lot of mode.children){
   const a=originals.get(lot);if(!a)continue;
   lot.position.copy(a);
   if(Math.abs(a.z)>1.55)lot.position.z+=Math.sign(a.z)*extension
  }
  neutral.copy(root.position);waves.uniforms.unit.value=yard;
  if(mode===sea)floatBoat();
 }
 function dimensions(){
  return '长 '+ruler.z.toFixed(1)+' · 宽 '+ruler.x.toFixed(1)+' · 高 '+ruler.y.toFixed(1)+' 格'
 }
 function camera(){
  C.updateMatrixWorld();
  depth.value=road.first?-99:-C.matrixWorldInverse.elements[14];
  cutWidth.value=Math.max(1.65,Math.min(rad,scaleByScene.get(mode)*1.35))
 }
 // Use the very same spectrum for the water vertices and the hull. The
 // four buoyancy samples follow the actual beam and length of each boat.
 const spectrum=[[.020,1.58,.92,1.47],[.012,-.84,2.06,1.91],[.005,3.13,-1.78,2.48]];
 const seaUnit=scaleByScene.get(sea);
 const sailing=new T.Vector4(0,0,1,0);
 function travel(x,z,yaw){
  sailing.set(x/seaUnit,z/seaUnit,Math.cos(yaw),Math.sin(yaw));if(mode===sea)floatBoat()
 }
 function level(x,z){
  const u=x*sailing.z+z*sailing.w,wz=z*sailing.z-x*sailing.w;
  x=u+sailing.x*seaUnit;z=wz+sailing.y*seaUnit;
  let v=0;
  for(const [h,k,l,w] of spectrum)v+=h*Math.sin((x*k+z*l)/seaUnit-time.value*w);
  return seaUnit*v
 }
 const number=n=>n.toFixed(5);
 const shaderWaves=spectrum.map(([h,k,l,w],i)=>{
  const dir='vec2('+number(k)+','+number(l)+')';
  return 'float phase'+i+'=dot(p,'+dir+')-tick*'+number(w)+'; lift+='+number(h)+'*sin(phase'+i+'); slope+='+dir+'*'+number(h)+'*cos(phase'+i+');'
 }).join('\n');
 waves.uniforms.trackUV={value:sailing};waves.uniforms.tick=time;sky.material.uniforms.windTime=time;
 waves.vertexShader=`varying vec2 p,slope; varying vec3 eye; varying vec4 uvR; uniform mat4 projection;uniform float unit,tick;uniform vec4 trackUV;
 void main(){
  vec4 v=modelMatrix*vec4(position,1.); p=mat2(trackUV.z,-trackUV.w,trackUV.w,trackUV.z)*v.xz/unit+trackUV.xy;
  float lift=0.;slope=vec2(0.);
  `+shaderWaves+`
  float falloff=1.-smoothstep(5.,12.,length(v.xz/unit));slope=mat2(trackUV.z,trackUV.w,-trackUV.w,trackUV.z)*slope;
  v.y+=lift*unit*falloff;slope*=falloff;
  eye=cameraPosition-v.xyz;uvR=projection*v;gl_Position=projectionMatrix*viewMatrix*v;
 }`;
 const waterGeo=new T.PlaneGeometry(10,10,smallScreen?88:128,smallScreen?88:128);
 const verts=waterGeo.attributes.position;
 function spread(v){const u=v/5;return 5*(.046*u+.954*u**5)}
 for(let i=0;i<verts.count;i++)verts.setXY(i,spread(verts.getX(i)),spread(verts.getY(i)));
 surface.geometry=waterGeo;surface.frustumCulled=false;
 function floatBoat(){
  if(!root||mode!==sea)return;
  root.rotation.set(0,0,0);root.position.copy(neutral);
  if(!inBay)return;
  const x=ruler.x*.38,z=ruler.z*.34,l=level(-x,0),r=level(x,0),rear=level(0,-z),fore=level(0,z);
  root.rotation.set(Math.atan2(rear-fore,2*z),0,Math.atan2(r-l,2*x),'YXZ');
  root.position.applyQuaternion(root.quaternion);
  root.position.y+=(l+r+rear+fore+level(0,0)*2)/6;
  if(heldPoint&&mark?.visible)mark.position.copy(heldPoint.p).applyQuaternion(root.quaternion).add(root.position)
 }
 function track(point){heldPoint={p:point.clone().sub(root.position).applyQuaternion(root.quaternion.clone().invert())}}

 // A single instanced draw for windblown leaves. Coordinates are in the
 // game world, so parallax, perspective and occlusion work during a drag.
 const pixels=['......11','...11231','..123321','.123321.','.23321..','12321...','1221....','1.......'];
 const texels=new Uint8Array(8*8*4);
 pixels.join('').split('').forEach((s,i)=>{
  if(s==='.')return;
  const k=[0,116,198,255][+s];texels.set([k,k,k,255],i*4)
 });
 const leaf=new T.DataTexture(texels,8,8,T.RGBAFormat);leaf.magFilter=T.NearestFilter;leaf.minFilter=T.NearestFilter;leaf.needsUpdate=true;
 let seed=43114;const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const debris=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:leaf,side:T.DoubleSide,alphaTest:.5}),164);
 const tmp=new T.Object3D(),seeds=[];
 for(let i=0;i<debris.count;i++){
  const color=[0xf5b641,0xbac744,0xc17623,0xd7972c,0x82a538,0x99af42][i%6];
  debris.setColorAt(i,new T.Color(color).convertSRGBToLinear());
  seeds.push([random(),random(),random(),random(),random(),random()])
 }
 debris.frustumCulled=false;debris.instanceMatrix.setUsage(T.DynamicDrawUsage);S.add(debris);
 function wind(){
  const t=time.value,water=mode===sea,field=mode===air;
  const gust=.48*Math.sin(.83*t)+.26*Math.sin(1.16*t);
  if(breezePole&&field){
   breezePole.rotation.y=.34+gust*.33;
   breezePole.children.forEach((seg,i)=>{
    const s=i/6;
    seg.rotation.z=-.06+.18*Math.sin(t*4.2-s*6.2)+gust*.1;
    seg.position.set(.031+i*.072,s*(-.056+.044*gust+.019*Math.sin(t*4.2-s*6.2)),s*.057*Math.sin(t*3.1-s*4.2))
   })
  }
  debris.count=water?60:field?112:164;
  for(let i=0;i<debris.count;i++){
   const [u,v,w,q,j,k]=seeds[i],span=field?13:water?9:6.5;
   const life=(u+t/(6.2+5*w))%1,angle=q*6.283+life*13.4;
   const x=(v-.5)*span*2+(life-.5)*5.8+gust*.85+.32*Math.sin(angle);
   const z=(j-.5)*span*2+(life-.5)*1.94+.21*Math.sin(angle*1.6)+gust*.42;
   const falling=Math.max(0,1-life*1.25),landed=Math.max(0,life-.8)*5;
   const y=mode.position.y+falling*(3.3+4.4*k+.25*Math.sin(angle*2))+.025+(water?level(x,z):0);
   tmp.position.set(x,y,z);
   const size=(.084+.093*k)*Math.min(1,life*13,(1-life)*8)*Math.min(1,Math.max(0,(Math.hypot(x,z)-.55)*1.55))*Math.min(1,Math.max(0,(C.position.distanceTo(tmp.position)-1)*.32));
   tmp.rotation.set(1.57+Math.min(1,falling*6)*Math.sin(angle*1.8)*1.28,angle*.68,angle*1.14+landed*.23,'YXZ');
   tmp.scale.set(size*.78,size,1);tmp.updateMatrix();debris.setMatrixAt(i,tmp.matrix)
  }
  debris.instanceMatrix.needsUpdate=true
 }
 function scene(active){
  button.hidden=!active;debris.visible=active&&!!root;
  if(active)wind();
  floatBoat()
 }
 function step(now,drivingTime){
  const dt=last?Math.min(.12,(now-last)*.001):0;last=now;
  if(drivingTime!==undefined){
   acc=0;
   if(root&&inBay&&playing){
    time.value+=drivingTime;
    if(mode===bay)wind();
    if(mode===sea)reflectDirty=true;
    dirty=true
   }
   return
  }
  if(!root||!inBay||!playing)return;
  acc+=dt;
    if(cameraMoving)nextAmbient=0;
  else {
   const interval=1000/45;
   if(now+.25<nextAmbient)return;
   if(now-nextAmbient>=interval)nextAmbient=now;
   nextAmbient+=interval;
  }
  time.value+=acc;reflection+=acc;acc=0;
  wind();
  if(mode===sea){
   floatBoat();
   if(reflection>=(smallScreen?.094:.06)){reflectDirty=true;reflection=0}
  }
  dirty=true
 }
 return {debris,get playing(){return playing},fit,prepare,cut,camera,scene,step,track,dimensions,travel,wave:level,particles:show=>{debris.visible=show&&inBay},clock:time,setPole:o=>{breezePole=o}}
})();

// Reuse the cinema color/depth target. Layer 0 remains the complete scene for
// mirrors, shadows and driving. Layer 1 contains the vehicle and moving objects.
function garageBackdrop(buffer) {
    const screen = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,0,1);
    const material = new T.ShaderMaterial({
        uniforms:{colorMap:{value:buffer.texture}, depthMap:{value:buffer.depthTexture}},
        depthFunc:T.AlwaysDepth,
        vertexShader:`varying vec2 uv0;
            void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:`varying vec2 uv0;
            uniform sampler2D colorMap,depthMap;
            void main(){
                gl_FragColor=texture2D(colorMap,uv0);
                gl_FragDepth=texture2D(depthMap,uv0).r;
            }`
    });
    screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
    const view = new T.Matrix4(), projection = new T.Matrix4(), size = new T.Vector2();
    const hidden = [];
    let modelId = -1, expires = 0;
    function hide(object) {
        if (!object?.visible) return;
        hidden.push(object);
        object.visible=false;
    }
    return function drawGarageLayers() {
        // Let Three build shadow maps with the complete set of casters.
        if (R.shadowMap.needsUpdate) {
            expires=0;
            R.render(S,C);
            return;
        }
        if (modelId!==root.id) {
            modelId=root.id;
            root.traverse(object=>object.layers.enable(1));
            for (const object of S.children) if (object.isLight) object.layers.enable(1);
            for (const object of [weather.debris,surface,shadeWater]) object.layers.enable(1);
            expires=0;
        }
        if (mark) mark.layers.enable(1);
        C.updateMatrixWorld();
        R.getDrawingBufferSize(size);
        const quality=garageQuality[tier];
        const ratio=quality.scene/quality.car;
        const w=Math.max(1,Math.round(size.x*ratio)), h=Math.max(1,Math.round(size.y*ratio));
        const now=performance.now();
        if (cameraMoving || now>=expires || buffer.width!==w || buffer.height!==h ||
            !view.equals(C.matrixWorld) || !projection.equals(C.projectionMatrix)) {
            buffer.setSize(w,h);
            view.copy(C.matrixWorld);
            projection.copy(C.projectionMatrix);
            hide(root);
            hide(mark);
            hide(weather.debris);
            hide(surface);
            hide(shadeWater);
            try {
                R.setRenderTarget(buffer);
                R.render(S,C);
            } finally {
                R.setRenderTarget(null);
                for (const object of hidden) object.visible=true;
                hidden.length=0;
            }
            expires=now+quality.refresh;
        }
        // Restore depth too, so foreground objects still pass behind scenery.
        R.render(screen,camera);
        const mask=C.layers.mask, clear=R.autoClear, light=atlasOrbit.value;
        try {
            C.layers.set(1);
            R.autoClear=false;
            // Keep the original soft self-shadows on a stationary full-size car.
            if (!cameraMoving && quality.car===1) atlasOrbit.value=false;
            R.render(S,C);
        } finally {
            atlasOrbit.value=light;
            C.layers.mask=mask;
            R.autoClear=clear;
        }
    };
}

const cinema=(()=>{
 let buffer,screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const available=R.capabilities.isWebGL2
 const uniforms={atlasMoving:atlasOrbit,src:{value:null},depthBuffer:{value:null},px:{value:new T.Vector2()},planes:{value:new T.Vector3()},amber}
 if(available){
  buffer=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
  buffer.texture.encoding=T.sRGBEncoding
  buffer.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  uniforms.src.value=buffer.texture;uniforms.depthBuffer.value=buffer.depthTexture
  let finish=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
  vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 coord;
  uniform bool atlasMoving; uniform sampler2D src,depthBuffer;uniform vec2 px;uniform vec3 planes;uniform float amber;
  float depthAt(vec2 v){float z=texture2D(depthBuffer,v).x;return planes.x*planes.y/((1.-z)*planes.y+planes.x*z);}
  float shade(float z){return smoothstep(.008,.066,z)*(1.-smoothstep(.068,.34,z));}
  void main(){
   vec3 col=texture2D(src,coord).rgb;
   float depth=depthAt(coord),ao=0.;
   vec3 bloom=vec3(0.);
   vec2 ray=vec2(.924,.383);
   vec2 screen=vec2(px.x/px.y,1.);
   for(int i=0;i<10;i++){
    if(atlasMoving)break; float r=(float(i)+.5)*.1;
    vec2 off=screen*ray*r;
    vec3 c=texture2D(src,coord+off*.053).rgb;
    float br=dot(c,vec3(.29,.63,.08));
    bloom+=c*smoothstep(.64,.98,br)*(1.15-r*.59);
    vec2 tap=off*min(.076,.093*planes.z/depth);
    float d1=(depth-depthAt(coord+tap))/planes.z;
    float d2=(depth-depthAt(coord-tap))/planes.z;
    ao+=(shade(d1)+shade(d2))*smoothstep(.003,.048,d1+d2);
    ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
   }
   col*=1.-.034*ao;
   col+=bloom*(.021+amber*.012)*(1.-col*.52);
   col=mix(vec3(dot(col,vec3(.23,.63,.14))),col,1.04);
   col=(col-.41)*1.045+.418;
   vec2 p=(coord-.5)*2.;
   col*=1.-.08*pow(dot(p,p)*.72,1.5);
   gl_FragColor=vec4(col,1.);
  }`})
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),finish))
 }
 const backdrop=available?garageBackdrop(buffer):null;
 const size=new T.Vector2()
 return function(){
  if(available && tier>0 && inBay && root && mode.visible){backdrop();return}
  if(!available||!inBay||!root||!mode.visible||smallScreen){R.render(S,C);return}
  R.getDrawingBufferSize(size)
  if(!size.x||!size.y)return
  buffer.setSize(size.x,size.y)
  uniforms.px.value.set(1/size.x,1/size.y);uniforms.planes.value.set(C.near,C.far,rad)
  R.setRenderTarget(buffer);R.render(S,C);R.setRenderTarget(null);R.render(screen,cam)
 }
})()
/*contact*/// Each visible wheel and each instanced track pad contributes its true vertices.
// Bounding-box corners of rotated accessories may lie far below the tyre tread.
function vehicleVertices(group,visit){
 group.updateMatrixWorld(true);
 const local=new T.Matrix4(),world=new T.Matrix4(),pt=new T.Vector3();
 group.traverseVisible(obj=>{
  if(!obj.isMesh||obj.userData.mountOnly||!obj.geometry.attributes.position||obj.material?.visible===false)return;
  const pos=obj.geometry.attributes.position;
  for(let i=0;i<(obj.isInstancedMesh?obj.count:1);i++){
   if(obj.isInstancedMesh){
    obj.getMatrixAt(i,local);world.multiplyMatrices(obj.matrixWorld,local)
   }else world.copy(obj.matrixWorld);
   for(let j=0;j<pos.count;j++)visit(pt.fromBufferAttribute(pos,j).applyMatrix4(world),j);
  }
 });
}
function parkedBounds(group){
 const box=new T.Box3();
 vehicleVertices(group,p=>box.expandByPoint(p));
 return box
}
function tyreShadows(group,clouds,floor,pen){
 // Draw the actual contact triangles as well as the softer chassis shadow.
 const prev=[0,0,0,0,0,0];
 pen.fillStyle='#060912';pen.beginPath();
 vehicleVertices(group,(v,i)=>{
  const h=(v.y-floor)/rad;
  const x=128+v.x*92/rad,y=128+v.z*92/rad;
  if(h<=.32)clouds[h<.017?0:h<.105?1:2].push(x,y);
  const k=i%3;
  if(k<2){prev[k*3]=x;prev[k*3+1]=y;prev[k*3+2]=h}
  else if(Math.max(h,prev[2],prev[5])<=.022){
   pen.moveTo(prev[0],prev[1]);pen.lineTo(prev[3],prev[4]);pen.lineTo(x,y);pen.closePath();
  }
 });
}
/*endcontact*/
const occlusion=(()=>{
 let source=document.createElement('canvas'),c=document.createElement('canvas')
 source.width=source.height=c.width=c.height=256
 let pen=source.getContext('2d'),blur=c.getContext('2d'),tex=new T.CanvasTexture(c)
 let shadow=new T.Mesh(new T.PlaneGeometry(2.78,2.78),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.84,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.003
 return function(){
  if(shadow.parent)shadow.parent.remove(shadow)
  if(mode===sea)return
  blur.clearRect(0,0,256,256)
  const v=new T.Vector3(),floor=mode.position.y
  let clouds=[[],[],[]]
  tyreShadows(root,clouds,floor,pen);
  for(let j=2;j>=0;j--){
   pen.clearRect(0,0,256,256)
   if(j===0)pen.fill();
   pen.fillStyle='#070c15'
   let arr=clouds[j],r=[1.75,4.3,6][j]
   for(let i=0;i<arr.length;i+=2)pen.fillRect(arr[i]-r,arr[i+1]-r,r*2,r*2)
   blur.filter='blur('+[.92,4,10][j]+'px)';blur.globalAlpha=[1,.63,.43][j];blur.drawImage(source,0,0)
  }
  shadow.scale.setScalar(rad/mode.scale.x);tex.needsUpdate=true;mode.add(shadow)
 }
})()

function draw(){
 road.camera();weather.camera();
 if(sea.visible&&reflectDirty&&root){
  let scale=garageReflection(road.driving),w=Math.min(scale,Math.ceil(scale*C.aspect)),h=Math.min(scale,Math.ceil(scale/C.aspect))
  if(w>0&&h>0)rt.setSize(w,h)
  waves.uniforms.unit.value=sea.scale.x
  C.updateMatrixWorld()
  const y=sea.position.y
  mirrorCam.copy(C);mirrorCam.position.y=2*y-C.position.y
  const v=C.getWorldDirection(new T.Vector3());v.y=-v.y
  mirrorCam.up.set(0,1,0).applyQuaternion(C.quaternion);mirrorCam.up.y*=-1
  mirrorCam.lookAt(v.add(mirrorCam.position));mirrorCam.updateMatrixWorld()
  worldToReflection.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
  let clip=new T.Plane(new T.Vector3(0,1,0),-y+.0005*rad).applyMatrix4(mirrorCam.matrixWorldInverse)
  let plane=new T.Vector4(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
  let proj=mirrorCam.projectionMatrix.elements
  let q=new T.Vector4((Math.sign(plane.x)+proj[8])/proj[0],(Math.sign(plane.y)+proj[9])/proj[5],-1,(1+proj[10])/proj[14])
  plane.multiplyScalar(2/plane.dot(q));proj[2]=plane.x;proj[6]=plane.y;proj[10]=plane.z+1;proj[14]=plane.w
  surface.visible=shadeWater.visible=false
  sky.position.copy(mirrorCam.position)
  R.setRenderTarget(rt);R.render(S,mirrorCam);R.setRenderTarget(null)
  surface.visible=shadeWater.visible=true
  sky.position.copy(C.position);reflectDirty=false
 }
 if(road.driving)R.render(S,C);else cinema()
 mountGuide?.draw();if(fpsTimer)fpsFrames++
}

let inBay=true,wasActive=false
const bounce=new T.DirectionalLight(0xffeed9,.33);bounce.position.set(4,2,5);S.add(bounce)
function setLight(){
 const data={
 am:[-.98,.49,-.24,.43,0xffd49d,0x92b4eb,0x78687e,2.35,.56,1.46,0xf2dfcd],
 day:[.64,.92,-.54,.06,0xffe6bb,0x9ebfee,0x9d9795,2.74,.64,1.39,0xcadbf1],
 gold:[-.52,.193,-.87,.91,0xffa34e,0x8facde,0x98796a,3.14,.48,1.58,0xffd1ad]
 }[$('photoTime').value]
 let [x,y,z,h,sun,top,bottom,keyPower,fillPower,ev,fog]=data
 bounce.intensity=.31+h*.27;sunVec.value.set(x,y,z).normalize();amber.value=h;aerial.value.setHex(fog)
 bliss.sun.color.setHex(sun).convertSRGBToLinear();bliss.ambient.color.setHex(top).convertSRGBToLinear()
 bliss.ambient.groundColor.setHex(bottom).convertSRGBToLinear()
 bliss.sun.intensity=keyPower;bliss.ambient.intensity=fillPower;bliss.exposure.value=ev
 bliss.sun.position.copy(sunVec.value).multiplyScalar(bliss.sun.shadow.camera.far*.54)
 bliss.dirty();reflectDirty=true;dirty=true
}
$('photoTime').onchange=()=>{setLight();setBay()}

/*drive-start*/
const garageQuality=[
    {id:'high',   name:'高', car:1,   scene:1,   drive:1,   driveShadow:1,   refresh:0,   reflection:1},
    {id:'medium', name:'中', car:1,   scene:.4,  drive:.72, driveShadow:.75, refresh:125, reflection:.55},
    {id:'low',    name:'低', car:.6,  scene:.22, drive:.45, driveShadow:.5,  refresh:250, reflection:.35}
];
// Hardware is a starting hint only. Keep the renderer name on the device.
const gpuInfo=gl.getExtension('WEBGL_debug_renderer_info');
const softwareGPU=gpuInfo && /swiftshader|llvmpipe|softpipe|basic render driver|software rasterizer/i.test(gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL));
function initialGarageTier(){
    const cores=navigator.hardwareConcurrency, memory=navigator.deviceMemory;
    if(softwareGPU || cores<=2 || memory<=2 || R.capabilities.maxTextureSize<=4096)return 2;
    if(!smallScreen && cores>=8 && !(memory<8) && R.capabilities.maxTextureSize>=8192)return 0;
    return 1;
}
let cameraMoving=false, tier=initialGarageTier(), qualityMode='auto';
let sampleSince=0, frames=0, goodSamples=0, slowSamples=0;
const retryAfter=[0,0,0];
function garageRatio(w,h,driving){
    const pixels=driving?1296000:2073600;
    const scale=driving?garageQuality[tier].drive:garageQuality[tier].car;
    return Math.min(devicePixelRatio||1,smallScreen?1.5:2,Math.sqrt(pixels/Math.max(1,w*h)))*scale;
}
function garageReflection(driving){
    const base=driving?(smallScreen?272:480):(smallScreen?384:640);
    return Math.round(base*garageQuality[tier].reflection);
}
const garageShadow=bliss.sun.shadow, bayShadowSize=garageShadow.mapSize.x;
function applyGarageQuality(driving){
    const handheld=matchMedia('(max-width:780px), (pointer:coarse)').matches;
    const size=driving?(handheld?768:1024)*garageQuality[tier].driveShadow:bayShadowSize;
    if(garageShadow.mapSize.x!==size){
        garageShadow.map?.dispose();
        garageShadow.map=null;
        garageShadow.mapSize.set(size,size);
        garageShadow.bias=-.24/size;
        bliss.dirty();
    }
    const ratio=garageRatio(V.clientWidth,V.clientHeight,driving);
    if(R.getPixelRatio()!==ratio)R.setPixelRatio(ratio);
    reflectDirty=dirty=true;
}
function resetGarageSample(){
    sampleSince=frames=goodSamples=slowSamples=0;
}
document.addEventListener('visibilitychange',resetGarageSample);
window.addEventListener('garage-rendered',()=>{
    resetGarageSample();
    retryAfter.fill(0);
});
function setGarageTier(next){
    tier=next;
    resetGarageSample();
    applyGarageQuality(road.driving);
}
function chooseGarageQuality(value){
    const selected=garageQuality.findIndex(q=>q.id===value);
    if(selected<0 && value!=='auto')return false;
    qualityMode=value;
    retryAfter.fill(0);
    setGarageTier(value==='auto'?initialGarageTier():selected);
    return true;
}
function adaptGarage(now,moving){
    if(qualityMode!=='auto')return;
    if(window.readyModel<0 || (!moving && (!inBay || !weather.playing))){
        resetGarageSample();
        return;
    }
    // Only frames about to be drawn count. Ignore loading, tab switches and long stalls.
    if(!dirty)return;
    if(!sampleSince || now-sampleSince>2000){
        resetGarageSample();
        sampleSince=now;
        return;
    }
    frames++;
    const elapsed=now-sampleSince;
    if(elapsed<1000)return;
    const fps=frames*1000/elapsed;
    frames=0;
    sampleSince=now;
    // Treat a 29.97 Hz display as 30 Hz. Ignore an isolated small dip.
    if(fps<29.95){
        goodSamples=0;
        slowSamples++;
        if(tier===2 || (fps>=24 && slowSamples<2))return;
        retryAfter[tier]=now+45000;
        setGarageTier(tier+1);
    }else{
        slowSamples=0;
        if(tier===0 || now<retryAfter[tier-1])return;
        // Probe one level at a time, then verify it with real frames.
        if(++goodSamples<3)return;
        setGarageTier(tier-1);
    }
}
const road=(()=>{
 const seats={"qmp_n:leopard2a6": [-0.72053, 0.86166, 1.85677], "qmp_s:2s17_2": [0.90525, 1.31604, 2.45836], "qmp_s:nonas": [0.00783, 0.65984, 1.99738], "qmp_s:bmd1": [0.0, 0.8, 1.20404], "qmp_s:bmd1cobra": [0.0, 0.8, 1.20404], "qmp_s:bmd2": [0.0, 0.8, 1.20404], "qmp_s:bmd2m": [0.0, 0.8, 1.20404], "qmp_s:bmd3": [0.03484, 0.89607, 1.5726], "qmp_s:bmd4": [0.03484, 0.89607, 1.5726], "qmp_s:bmd4m": [0.03484, 0.89607, 1.5726], "qmp_s:bmp2_140": [0.90525, 1.31604, 2.45836], "qmp_s:bmp2": [0.90525, 1.31604, 2.45836], "qmp_s:bmp2d": [0.90525, 1.31604, 2.45836], "qmp_s:bmp2m2": [0.90525, 1.31604, 2.45836], "qmp_s:bmp2m": [0.90525, 1.31604, 2.45836], "qmp_s:brdm2": [0.32339, 0.45574, 1.61109], "qmp_s:brdm2_3": [0.32339, 0.45574, 1.61109], "qmp_s:brdm2rhb": [0.32339, 0.45574, 1.61109], "qmp_s:brdm2_4": [0.32339, 0.45574, 1.61109], "qmp_s:btrd_2": [0.00783, 0.65984, 1.99738], "qmp_s:btr80": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_1": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_3": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_2": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_7": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_4": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_5": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_6": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_9": [0.4569, -0.48879, 1.38744], "qmp_s:btr80_8": [0.4569, -0.48879, 1.38744], "qmp_s:btrd": [0.00783, 0.65984, 1.99738], "qmp_s:bmd1p": [0.0, 0.8, 1.20404], "qmp_s:brdm2_1": [0.32339, 0.45574, 1.61109], "qmp_s:brdm2_2": [0.32339, 0.45574, 1.61109], "qmp_n:cv9035": [0.7661, 0.45539, 1.74596], "qmp_s:gaz_tiger_m": [0.70216, 1.39488, 0.16907], "qmp_s:gaz_tiger_m1": [0.70216, 1.39488, 0.16907], "qmp_n:humvee4": [0.88543, 0.92165, 0.29104], "qmp_n:humvee4_2": [0.88543, 0.92165, 0.29104], "qmp_n:humvee4_1": [0.88543, 0.92165, 0.29104], "qmp_n:humvee4_4": [0.88543, 0.92165, 0.29104], "qmp_n:humvee4_3": [0.88543, 0.92165, 0.29104], "qmp_n:humvee": [0.88543, 0.92165, 0.29104], "qmp_n:humvee_2": [0.88543, 0.92165, 0.29104], "qmp_n:humvee_1": [0.88543, 0.92165, 0.29104], "qmp_n:humvee_4": [0.88543, 0.92165, 0.29104], "qmp_n:humvee_3": [0.88543, 0.92165, 0.29104], "qmp_n:bredly1": [1.19559, 1.3655, 2.28665], "qmp_n:bredly": [1.19559, 1.3655, 2.28665], "qmp_n:m60a1": [0.07973, 0.37152, 1.75033], "qmp_n:m60tts": [0.07973, 0.37152, 1.75033], "qmp_n:bredly3": [1.19559, 1.3655, 2.28665], "qmp_s:btrd_1": [0.00783, 0.65984, 1.99738], "qmp_s:sprutb_base": [0.63179, 0.5783, 0.98919], "qmp_s:t72_1974": [0.0, 0.72502, 1.50001], "qmp_s:t72_1975": [0.0, 0.72502, 1.50001], "qmp_s:t72_1980": [0.0, 0.72502, 1.50001], "qmp_s:t72_1983": [0.0, 0.72502, 1.50001], "qmp_s:t72amt": [0.0, 0.72502, 1.50001], "qmp_s:t72av": [0.0, 0.72502, 1.50001], "qmp_s:t72b": [0.0, 0.72502, 1.50001], "qmp_s:t72b_2": [0.0, 0.72502, 1.50001], "qmp_s:t72b3_2011": [0.0, 0.72502, 1.50001], "qmp_s:t72b3_2014": [0.0, 0.72502, 1.50001], "qmp_s:t72b3_2016": [0.0, 0.72502, 1.50001], "qmp_s:ural4320": [0.58971, 1.41906, 1.37538], "qmp_s:varta2": [0.78235, 1.09367, 0.96647], "qmp_s:varta2_dshk": [0.78235, 1.09367, 0.96647], "qmp_s:varta2_m2": [0.78235, 1.09367, 0.96647], "qmp_n:maxxpro": [0.60289, 1.58633, 0.93322], "qmp_n:maxxpro_dshk": [0.60289, 1.58633, 0.93322], "qmp_n:maxxpro_m2": [0.60289, 1.58633, 0.93322], "qmp_n:maxxpro_mk19": [0.60289, 1.58633, 0.93322], "qmp_n:leopard2a5": [-0.72053, 0.86166, 1.85677], "qmp_n:leopard2a7hu": [-0.72053, 0.86166, 1.85677], "qmp_n:leopard2a7": [-0.72053, 0.86166, 1.85677], "mtsofficialpack:ft17": [0.0, 0.29, 1.5], "oamp:ecoline": [0.5, 0.55, 2.7], "mtsofficialpack:gmcbrig": [0.45, 0.7, 2.4375], "mtsofficialpack:scout": [0.54, 0.43, 0.97715625], "oamp:highwayman": [0.4383, 0.1094, 1.0], "oamp:luxorama": [0.5, 0.22, 1.75], "oamp:cagouille": [0.407, 0.1938, 1.90625], "belroftmotors:keeper_fire_chief": [0.44, 0.65, 1.0], "belroftmotors:keeper_police": [0.44, 0.65, 1.0], "belroftmotors:keeper": [0.44, 0.65, 1.0], "belroftmotors:harpy": [0.55, 0.9, 3.9], "mtsofficialpack:quad": [0.0, 0.65, 0.3], "belroftmotors:brotchen": [0.44, 0.37, 1.15], "belroftmotors:horizon": [0.54, 0.2875, 1.46], "oamp:escargot": [0.5, 0.25, 1.7], "belroftmotors:citadel": [0.7, 1.4, 4.2], "oamp:vwbus": [0.46875, 0.6875, 2.9375], "belroftmotors:emperor_fire_chief": [0.6, 0.28, 1.52], "belroftmotors:emperor_police": [0.6, 0.28, 1.52], "belroftmotors:emperor": [0.6, 0.28, 1.52], "belroftmotors:conquest": [0.5806, 0.55, 1.9], "belroftmotors:conquest_police": [0.5806, 0.55, 1.9], "belroftmotors:adventure": [0.5625, 0.92150625, 3.27971875], "belroftmotors:adventure_ambulance": [0.5625, 0.92150625, 3.27971875], "belroftmotors:adventure_police": [0.5625, 0.92150625, 3.27971875], "oamp:stationmerc": [0.5, 0.1875, 1.5], "mtsofficialpack:merc230": [0.5, 0.1875, 1.5], "mtsofficialpack:firetruck": [0.6, 0.85, 5.9], "belroftmotors:bullfrog": [0.5, 0.2875, 1.6], "mtsofficialpack:fordmustang69": [0.5635, 0.37, 1.25], "oamp:camaro": [0.46875, 0.0937, 1.5], "belroftmotors:nugget": [0.36, 0.29, 1.0015625], "belroftmotors:nugget_police": [0.36, 0.29, 1.0015625], "belroftmotors:silver": [0.0, 0.55, 0.6]},segments=[],span=64,viewer=$('driveBar'),v=new T.Vector3(),eye=new T.Vector3(),axis=new T.Vector3(1,0,0);
 let first=false,running=false,speed=0,last=0,delta=0,offset=0,yaw=0,pitch=0,fov=36;
 let key='',wheels=[],tracks=[],drag,ready=false,hull=false;
 const body=new T.Group(),cache={},m=new T.Matrix4(),q=new T.Quaternion(),tmp=new T.Object3D();
 body.scale.setScalar(.25);
 const airframes={"immersive_aircraft:warship":[{"count":8862,"runs":[[0,180,[[[-0.0,0.25,0.5625],[180,0,180]]]],[180,1152,[[[0.0,0.25,1.0625],[180,0,180]]]],[1152,1188,[[[-0.0,0.25,0.5625],[180,0,180]]]],[1188,1404,[[[-1.03125,0.9708333,0.03125],[20,0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[1404,1476,[[[-1.03125,0.3515625,0.03125],[-20,0,0]],[[-1.03125,0.9708333,0.03125],[20,0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[1476,1980,[[[-0.0,0.25,0.5625],[180,0,180]]]],[1980,2052,[[[-0.3710527,0.50625,-2.7006103],[0,-20.0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[2052,2088,[[[-0.0,0.25,0.5625],[180,0,180]]]],[2088,2124,[[[-0.5931136,0.615625,-2.4467285],[0,52.5,0]],[[-0.3710527,0.50625,-2.7006103],[0,-20.0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[2124,2160,[[[-0.0,0.25,0.5625],[180,0,180]]]],[2160,2232,[[[0.3710527,0.50625,-2.7006103],[0,20.0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[2232,2268,[[[0.5931136,0.6,-2.4467285],[0,-52.5,0]],[[0.3710527,0.50625,-2.7006103],[0,20.0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[2268,2628,[[[-0.0,0.25,0.5625],[180,0,180]]]],[2628,3564,[[[0.34375,0.96875,-1.84375],[90.0,0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[3564,4320,[[[0.0,0.25,1.0625],[180,0,180]]]],[4320,4356,[[[-0.6470904,1.2854184,3.5788909],[14.705725,-2.883102,11.653441]],[[0.0,0.25,1.0625],[180,0,180]]]],[4356,4428,[[[-0.0,0.25,0.5625],[180,0,180]]]],[4428,4644,[[[1.03125,0.9708333,0.03125],[20,0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[4644,4716,[[[1.03125,0.3515625,0.03125],[-20,0,0]],[[1.03125,0.9708333,0.03125],[20,0,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[4716,5046,[[[-0.0,0.25,0.5625],[180,0,180]]]],[5046,5166,[[[0.0,0.25,1.0625],[180,0,180]]]],[5166,5382,[[[0.0,4.4583333,0.28125],[-5,0,0]],[[0.0,0.25,1.0625],[180,0,180]]]],[5382,5598,[[[0.0,4.4583333,4.03125],[6.5,0,0]],[[0.0,0.25,1.0625],[180,0,180]]]],[5598,5634,[[[0.0,0.25,1.0625],[180,0,180]]]],[5634,5778,[[[-0.0,0.25,0.5625],[180,0,180]]]],[5778,5814,[[[-0.6470904,1.2854184,3.5788909],[14.705725,-2.883102,11.653441]],[[0.0,0.25,1.0625],[180,0,180]]]],[5814,5922,[[[0.0,0.25,1.0625],[180,0,180]]]],[5922,5994,[[[0.6470904,1.2854184,3.5788909],[14.705725,2.883102,-11.653441]],[[0.0,0.25,1.0625],[180,0,180]]]],[5994,6030,[[[-0.0,0.25,0.5625],[180,0,180]]]],[6030,6114,[[[0.0,0.25,1.0625],[180,0,180]]]],[6114,6330,[[[-0.0,0.25,0.5625],[180,0,180]]]],[6330,6366,[[[-4.6875,4.609375,0.6919643],[0,0,90]],[[0.0,0.25,1.0625],[180,0,180]]]],[6366,6402,[[[4.6875,4.609375,0.6919643],[0,0,-90]],[[0.0,0.25,1.0625],[180,0,180]]]],[6402,6762,[[[-0.0,0.25,0.5625],[180,0,180]]]],[6762,6798,[[[-4.6875,4.609375,4.4419643],[0,0,90]],[[0.0,0.25,1.0625],[180,0,180]]]],[6798,6834,[[[4.6875,4.609375,4.4419643],[0,0,-90]],[[0.0,0.25,1.0625],[180,0,180]]]],[6834,6876,[[[0.0,0.25,1.0625],[180,0,180]]]],[6876,7308,[[[-0.0,0.25,0.5625],[180,0,180]]]],[7308,7704,[[[-0.0,0.25,3.8125],[0,-180,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[7704,8100,[[[-0.0,0.25,2.875],[0,-180,0]],[[-0.0,0.25,0.5625],[180,0,180]]]],[8100,8862,[[[0.0,0.25,1.0625],[180,0,180]]]]],"rotors":[[5040,5046,[0.0,1.40625,-2.03125],[0,0,1]],[6066,6072,[2.4375,4.59375,-5.90625],[0,0,1]],[6108,6114,[-2.4375,4.59375,-5.90625],[0,0,1]],[6870,6876,[0.0,4.59375,-5.90625],[0,0,1]]],"hidden":[],"dyed":false},{"count":108,"runs":[[0,108,[[[0.0,0.25,1.0625],[180,0,180]]]]],"rotors":[],"hidden":[],"dyed":true}],"immersive_aircraft:biplane":[{"count":582,"runs":[],"rotors":[[570,582,[0.0,0.75,2.0],[0,0,1]]],"hidden":[],"dyed":false}],"immersive_aircraft:quadrocopter":[{"count":684,"runs":[],"rotors":[[0,36,[1.25,0.515625,0.65625],[0,1,0]],[36,72,[-1.25,0.515625,0.65625],[0,1,0]],[72,108,[1.25,0.515625,-0.71875],[0,1,0]],[108,144,[-1.25,0.515625,-0.71875],[0,1,0]]],"hidden":[],"dyed":false}],"immersive_aircraft:gyrodyne":[{"count":540,"runs":[],"rotors":[[528,540,[0.03125,1.875,-0.09375],[0,1,0]]],"hidden":[],"dyed":false}],"immersive_aircraft:bamboo_hopper":[{"count":1734,"runs":[],"rotors":[[708,714,[0.0,1.0625,-2.0],[0,0,1]],[1110,1116,[3.4375,1.46875,1.8125],[0,0,1]],[1476,1482,[-3.4375,1.46875,1.8125],[0,0,1]]],"hidden":[],"dyed":false}],"immersive_aircraft:cargo_airship":[{"count":1746,"runs":[],"rotors":[[918,954,[0.0,0.5,-1.25],[0,0,1]],[954,990,[1.15625,2.65625,-1.1875],[0,0,1]],[990,1026,[-1.15625,2.65625,-1.1875],[0,0,1]]],"hidden":[[1026,1032],[1032,1038],[1038,1044]],"dyed":false},{"count":132,"runs":[],"rotors":[],"hidden":[],"dyed":true}],"immersive_aircraft:airship":[{"count":1308,"runs":[],"rotors":[[558,594,[0.0,0.375,-1.25],[0,0,1]]],"hidden":[[540,546],[1164,1170],[1170,1176]],"dyed":false},{"count":132,"runs":[],"rotors":[],"hidden":[],"dyed":true}]};
 // Apply each original BB group rotation about its own pivot before
 // computing bounds, seats, shadows or separating the rotor triangles.
 function align(mesh,id,resource){
  const def=airframes[id]?.[Number(resource.at(-1))];
  if(def?.dyed){mesh.visible=false;return}
  if(!def?.runs.length||mesh.geometry.userData.aligned)return;
  const geo=mesh.geometry,attr=geo.attributes.position;
  if(attr.count!==def.count)return;
  const pt=new T.Vector3(),center=new T.Vector3(),rotation=new T.Euler();
  for(const [from,to,changes]of def.runs)for(const [pivot,a]of changes){
   center.fromArray(pivot);rotation.set(...a.map(t=>t*Math.PI/180),'ZYX');
   for(let i=from;i<to;i++){
    pt.fromBufferAttribute(attr,i).sub(center).applyEuler(rotation).add(center);
    attr.setXYZ(i,pt.x,pt.y,pt.z)
   }
  }
  attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();geo.userData.aligned=true
 }
 function street(){
  ready=true;body.visible=false;bay.add(body);
  const tile=new T.BoxGeometry(1,1,1),banks={};let seed=10221;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function box(k,x,y,z,w,h,d,color,angle=0){
   const list=banks[k]??=[];
   q.setFromAxisAngle(new T.Vector3(0,1,0),angle);
   list.push([m.compose(v.set(x,y,z),q,new T.Vector3(w,h,d)).clone(),new T.Color(color).convertSRGBToLinear()])
  }
  function texture(k){
   const c=document.createElement('canvas');c.width=c.height=k==='road'?64:16;
   const ctx=c.getContext('2d'),src=atlas[k==='road'?'rock':k];
   ctx.imageSmoothingEnabled=false;
   ctx.fillStyle='#dddddd';ctx.fillRect(0,0,c.width,c.height);
   if(src)for(let i=0;i<c.width;i+=16)for(let j=0;j<c.height;j+=16){
    ctx.globalAlpha=k==='road'?.27:k==='leaf'?.9:.58;ctx.drawImage(src,i,j,16,16)
   }
   if(k==='road')for(let n=0;n<1700;n++){
    ctx.globalAlpha=random()*.19;ctx.fillStyle=n%3?'#282827':'#efefe6';
    ctx.fillRect(~~(random()*64),~~(random()*64),n%4?1:2,1)
   }
   const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.magFilter=T.NearestFilter;t.anisotropy=2;return t
  }
  for(let i=0;i<16;i++){
   const z=4*i-30;
   for(let lane=-2;lane<=1;lane++)box('road',lane*4+2,-.125,z,4,.25,4,0x666c74);
   for(let s of [-1,1]){
    box('cement',s*3,.003,z,.115,.006,4,0xffbd39);
    box('cement',s*3.23,.003,z,.085,.006,4,0xfbc451);
    box('cement',s*6.48,.003,z,.15,.006,4,0xfff6cf);
    box('cement',s*7.6,.05,z,1.75,.15,4,0xc1bca8);
    box('cement',s*6.84,.07,z,.26,.24,3.94,i%4?0xc5bb9d:0x504940);
    box('grass',s*24,-.22,z,31,.36,4,0x98a466);
    if(i%2===0)box('cement',s*1.74,.003,z,.136,.007,2.7,0xf6ebce)
   }
  }
  for(let side of [-1,1]){
   for(let i=0;i<4;i++){
    const z=-24+i*16+(side<0?-1:1),x=side*7.8;
    box('steel',x,3,z,.14,6,.14,0x637180);
    box('steel',x,.47,z,.29,.94,.29,0x464953);
    for(let j=0;j<3;j++)box('cement',x,.14+j*.28,z,.31,.13,.31,0xffba3f);
    box('steel',side*6.46,6,z,2.82,.16,.21,0x8c946f);
    box('light',side*5.48,5.85,z,.91,.15,.34,0xffefb8);
    const bx=side*(14+random()*4),high=3+Math.floor(random()*4),wall=[0xc09276,0x9aa2ac,0xa49783,0xac7360][(i+(side>0?1:0))%4];
    for(let floor=0;floor<high;floor++){
     const h=floor*3.25;
     box(i%2?'brick':'tile',bx,h+1.6,z,8,3.25,10,wall);
     box('cement',bx,h+3.2,z,8.32,.25,10.25,0x838383);
     for(let j=-1;j<=1;j++){
      const fz=z+j*3;
      box('frame',bx-side*4.04,h+1.64,fz,.14,1.85,2.34,0x555769);
      box('glass',bx-side*4.13,h+1.64,fz,.09,1.55,2.08,random()<.21?0xffca85:0x4e7186);
      box('steel',bx-side*4.19,h+1.64,fz,.08,1.57,.1,0x3f4851);
      for(const end of [-1,1])box('glass',bx+2*j,h+1.6,z+end*5.04,1.46,1.6,.14,0x475e74)
     }
    }
    box('roof',bx,high*3.25+.6,z,2.6,1.17,3.2,0x89939f);
    box('tile',bx-side*4.5,3.1,z,1.42,.35,8.2,i%2?0xd95b36:0x347e77);
    for(let j=0;j<4;j++){
     const px=side*(9+random()*(j?10:1)),pz=z+(j%2?-1:1)*(4+random()*2.8),h=3+random()*3;
     box('log',px,h/2,pz,.54,h,.54,0x8a6644);
     for(let l=0;l<3;l++)box('leaf',px+l*.15,h-.9+l*1.2,pz,3.6-l*.65,1.68,3.2-l*.52,l===2?0x96b75b:l===1?0x699a48:0x457039);
    }
    for(let j=0;j<5;j++)box('steel',side*6.54,.38,z+3+j,.12,.76,.12,0x9ea8ae);
    box('steel',side*6.54,.68,z+5,.16,.21,4.5,0xb6c0b8);
    for(let j=0;j<4;j++)box('cement',side*6.05,.19,z-2+j*.58,.44,.4,.52,j%2?0xff7a3d:0xffefdd);
   }
  }
  for(const [k,list] of Object.entries(banks)){
   const mat=k==='light'?new T.MeshBasicMaterial():new T.MeshLambertMaterial({map:texture(k)});
   if(k!=='light')bliss.shade(mat);
   if(!['road','grass'].includes(k))weather.cut(mat,k==='leaf');
   const mesh=new T.InstancedMesh(tile,mat,list.length);
   list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});
   mesh.frustumCulled=false;mesh.receiveShadow=true;
   mesh.castShadow=!['grass','glass','frame','road','light'].includes(k);
   cache[k]=mesh
  }
  for(let i=-1;i<2;i++){
   const seg=new T.Group();seg.position.z=span*i;segments.push(seg);body.add(seg);
   for(const obj of Object.values(cache)){
    const g=new T.InstancedMesh(tile,obj.material,obj.count);
    g.instanceMatrix=obj.instanceMatrix;g.instanceColor=obj.instanceColor;g.frustumCulled=false;g.receiveShadow=true;g.castShadow=obj.castShadow;seg.add(g)
   }
  }
 }
 function roadScene(on){
  if(on&&!ready)street();
  body.visible=on;
  for(const obj of bay.children)if(obj!==body)obj.visible=!on;
  if(inBay&&mode===bay)$('bayBtn').textContent=(on?'城市公路':'维修车库')+' ▾';
  bliss.dirty();dirty=true
 }
  // The road moves in vehicle space. Camera, accessories, wheel pivots
 // and contact shadows stay in the same reference frame in either view.
 const controls=document.createElement('div');
 controls.id='roadControls';controls.hidden=true;controls.role='group';
 controls.setAttribute('aria-label','驾驶操作');
 controls.innerHTML='<div class="wheel-keys"><button type="button" data-drive="left" aria-label="左转" title="左转 · A 或 ←"><svg viewBox="0 0 24 24"><path d="M11 3 2 12l9 9v-6h11V9H11Z"/></svg></button><button type="button" data-drive="right" aria-label="右转" title="右转 · D 或 →"><svg viewBox="0 0 24 24"><path d="m13 3 9 9-9 9v-6H2V9h11Z"/></svg></button></div>'+
  '<button type="button" id="roadHold" aria-label="定速巡航" title="保持车速 · C"><span><b id="roadSpeed">0</b> km/h</span><small>巡航</small></button>'+
  '<div class="pedal-keys"><button type="button" data-drive="brake" title="刹车 · S / ↓ / 空格">刹车</button><button type="button" data-drive="gas" title="加速 · W 或 ↑">加速</button></div>';
 controls.querySelector('.wheel-keys').insertAdjacentHTML('afterend','<div class="lift-keys"><button type=button data-drive="raise">抬头</button><button type=button data-drive="lower">低头</button></div>');
 V.append(controls);
 const flapButton=document.createElement('button');flapButton.id='flaps';flapButton.hidden=true;V.append(flapButton);
 const inputs=new Map(),buttons=[...controls.querySelectorAll('[data-drive]')],gauge=$('roadSpeed'),hold=$('roadHold');
 let lane=0,heading=0,steer=0,heldSpeed=0,dist=0,halfW=1.3,halfL=2.6,wheelbase=2.5,roadEdge=false;
 const travelData=window.WZModelData.travelData;
 // One longitudinal reading for the digital KPH counter and the pack's
 // 5.4 degrees per m/s gauge. Sample on game ticks, render in between.
 let indicatedKph=0,interval=0;
 function sampleMeter(dt){
  if(!speed&&(!profile||profile.kind==='boat')){interval=indicatedKph=0;return}
  interval+=dt;
  if(interval<.05-1e-9)return;
  interval=Math.max(0,interval-.05);
  indicatedKph=3.6*(profile?voyage.indicated():Math.abs(speed))
 }
 let profile=null;
 // All external velocities are m/s. MTS applies speedFactor when moving a
// body, after computing the forces in blocks per tick. Keep those units separate.
const spec=window.WZModelData.spec;
let driveUnit=null;
function measure(vehicle,rows,route,upgrades=[]){
 const c=spec.vehicles[vehicle];if(!c)return null;
 const kind=route?.kind||'land',boat=kind==='boat',heli=kind==='heli';
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x)),sea=1.225;
 const result={c,kind,upgrades,units:[],mass:0,scale:c.scale,problem:'',top:0};
 if(c.ia){
  const ia=Object.assign({friction:.015,horizontalDecay:.97,verticalDecay:.97,acceleration:1,groundFriction:.95,brakeFactor:.95},c.ia);
  for(const name in ia){
   const list=upgrades.map(k=>spec.updates[k]?.[name]||0);
   ia[name]*=list.reduce((v,t)=>t<0?v*(1+t):v,1)+list.reduce((v,t)=>v+Math.max(t,0),0)
  }
  const decay=(1-ia.friction)*ia.horizontalDecay;
  // Pedal craft produce forward thrust from the pitch of the rotor disk.
  const thrust=ia.engineSpeed*(kind==='pedal'?Math.sin(Math.PI/12)*Math.cos(Math.PI/12):1);
  let top=20*thrust*decay/(1-decay);
  if(kind==='fixed'){
   // At low forward speeds IA still applies gravity. Solve for the pitch
   // which holds altitude and include its horizontal thrust loss in the HUD.
   const dt=1/90,turn=(1-Math.exp(-20*ia.lift*dt))/dt;
   const fraction=1-decay**(dt*20);
   result.levelPitch=(v,output=1)=>{
    if(v>=20/1.5)return 0;
    const lack=16*(1-v*.075);
    const lift=(turn-1.2)*v+400*thrust*output*output;
    return Math.asin(clip(lack/Math.max(.001,lift),0,Math.sin(14*Math.PI/180)))
   };
   for(let j=0;j<50;j++){
    const cosine=Math.cos(result.levelPitch(top)),aligned=1-ia.lift*(1-cosine);
    top=20*thrust*decay/(1-decay)*cosine*fraction/(1-(1-fraction)*aligned**(dt*20))
   }
  }
  return Object.assign(result,{ia,decay,thrust,top,id:vehicle})
 }
 const active=rows.filter(r=>r.id&&!r.s.spare);
 const base=r=>parts[r.id]?.base||r.id;
 result.mass=c.body+100+c.fuel/50+rows.reduce((v,r)=>v+(spec.mass[base(r)]||0),0);
 const units=result.units;
 for(const row of active){
  const id=base(row),e=spec.engines[id];if(!e)continue;
  const link=c.linked[row.s.i]||[];
  const blade=active.find(b=>spec.props[base(b)]&&(b.prefix===row.key+'/'||!b.depth&&link.includes(b.s.i)));
  const prop=e.prop||(blade&&base(blade));
  const p=spec.props[prop];
  if(route&&!p&&!e.jet)continue;
  units.push({id,e,prop,p,link,rpm:e.idle,pitch:p?.pitch||0})
 }
 if(!units.length){
  result.problem=active.some(r=>spec.engines[base(r)])?'缺少螺旋桨或旋翼':'未装发动机';return result
 }
 const {id,e,link}=units[0];result.id=id;result.e=e;
 const scale=c.scale,weight=result.mass,convert=400*scale/weight;
 const surface=boat?'water':route?'air':'stone';
 const dragCoefficient=+(c.drag+(c.terrain?.[surface]||0)).toFixed(6);
 result.dragCoefficient=dragCoefficient;
 result.waterDrag=boat?3*dragCoefficient:0;
 const wheels=active.filter(r=>spec.ground[base(r)]&&!r.depth);
 const tire=r=>spec.ground[base(r)],long=r=>c.long.includes(r.s.i)||tire(r).long;
 const grip=r=>tire(r).grip*(long(r)?2:1);
 result.brake=convert*20*c.brake*wheels.reduce((v,r)=>v+grip(r),0);
 if(!route){
  const driven=wheels.filter(r=>!link.length||link.includes(r.s.i));
  if(!driven.length){result.problem='缺少驱动轮或履带';return result}
  const length=Math.max(...driven.map(r=>long(r)?1:tire(r).h*r.s.s[1]*Math.PI));
  const traction=driven.reduce((sum,r)=>sum+grip(r),0);
  const air=.5*sea*(c.area||5)*dragCoefficient;
  const idle=.5*(e.idle+e.stall);
  function gearData(r,i){
   const ratio=c.axle*r,rpmPer=60*ratio/(length*scale);
   const factor=ratio*e.force*18*units.length;
   const stop=e.limit>0?Math.min(e.limit,e.max):e.max;
   // Solve wheel thrust = air resistance at full throttle. A tall final
   // gear can be slower than the preceding gear on an underpowered vehicle.
   const line=stop/rpmPer;
   let a=0,b=line;
   const drag=v=>air*(v/(20*scale))**2;
   for(let j=0;j<28;j++){
    const mid=(a+b)*.5,force=factor*(1-Math.max(idle,mid*rpmPer)/e.max);
    if(force>drag(mid))a=mid;else b=mid
   }
   const limit=(a+b)*.5;
   const up=Math.min(limit*.98,(e.up[i]||e.safe*.9)/rpmPer);
   const down=(e.down[i]||e.safe*.45)/rpmPer;
   return {r,line,rpmPer,factor,limit,up,down}
  }
  const gears=e.ratios.map(gearData),rev=gearData(e.reverse,-1);
  const gear=n=>n<0?rev:gears[n-1];
  const peak=Math.max(...gears.map(g=>g.limit));
  Object.assign(result,{gears,rev,gear,length,top:peak});
  result.road=(v,n,dt,throttle,state)=>{
   const g=gear(n);
   const flow=(1-Math.pow(1-1/e.resistance,dt*20));
   const target=throttle?e.max:e.idle;
   const aim=g?v*g.rpmPer:target;
   state.rpm=Math.max(idle,state.rpm+(aim-state.rpm)*(g?flow:flow/3));
   let force=g?g.factor*(target-state.rpm)/e.max:0;
   if(Math.abs(force)>traction*300)force=Math.sign(force)*weight*.003*traction;
   if(force<0&&v<5*scale)force=0;
   const drag=air*(v/(scale*20))**2;
   const next=Math.max(0,v+dt*convert*(force-drag));
   return g&&throttle&&next>g.limit?Math.min(next,Math.max(v,g.limit)):next
  };
  return result
 }
 // Propeller load acts back on each engine independently. Keep mixed marine
 // installations separate, including their pitches, inertia and reduction.
 function thrust(u,dt,throttle,axial,rho){
  const {e,p}=u;
  const target=e.idle+(e.max-e.idle)*throttle;
  const f=1-(1-1/(e.resistance*(p?1:3)))**(dt*20);
  const flow=axial/scale;
  if(e.jet){
   u.rpm+=(target-u.rpm)*f;
   const k=u.rpm/e.safe,core=Math.max(10*rho*e.fuel*k-e.bypass,0);
   return e.jet*(core+10*rho*k*(6.35*u.rpm/1200-flow/20)*e.bypass/200)
  }
  const diameter=.0254*p.diameter;
  const rpm=u.rpm/e.reduction;
  if(p.rotor||p.variable){
   let goal=p.rotor?(throttle*1.35-.35)*p.pitch:u.rpm<.6*e.safe?45:u.rpm>.85*e.safe?p.pitch:u.pitch;
   u.pitch+=clip(goal-u.pitch,-p.rate*20*dt,p.rate*20*dt)
  }
  const perRev=.0254*(u.pitch+20);
  const error=perRev*rpm/60-flow;
  const penalty=Math.max(0,(p.diameter-75)/(50*e.force-15||1))*50;
  const feedback=Math.abs(error)*(boat?6.5:2)+penalty;
  u.rpm=Math.max(e.stall,u.rpm+(target-u.rpm-feedback*e.resistance)*f);
  const slip=perRev*u.rpm/e.reduction/60-flow;
  const maxSlip=.4663*u.rpm/e.reduction/60*Math.PI*diameter;
  return clip(slip,-maxSlip,maxSlip)*Math.PI*(diameter/2)**2*rho*.06*(boat?50:1)
 }
 result.thrust=(dt,throttle,axial,rho=sea,list=units)=>{
  let total=0;
  for(const u of list)total+=thrust(u,dt,throttle,axial,rho);
  return total*convert
 };
 result.drag=(v,rho=sea,d=dragCoefficient,area=c.area||5)=>convert*.5*rho*(v/(20*scale))**2*d*area;
 result.gravity=9.8*c.gravity*scale;
 result.lift=(v,rho,area,cl)=>convert*.5*rho*(v/(20*scale))**2*area*cl;
 result.rotate=flaps=>Math.sqrt(result.gravity/result.lift(1,sea,c.wing*(1+.15*flaps),(2+flaps)*Math.sin(Math.PI*12/30)));
 // Reduce the disk angle when forward flight consumes the lift reserve.
 result.tilt=(v,rho,bank=0)=>{
  let low=0,high=Math.PI/12;
  if(result.thrust(0,1,v*Math.sin(high),rho)*Math.cos(high)*Math.cos(bank)>=result.gravity)return high;
  for(let i=0;i<10;i++){
   const t=(low+high)/2;
   if(result.thrust(0,1,v*Math.sin(t),rho)*Math.cos(t)*Math.cos(bank)>=result.gravity)low=t;else high=t
  }
  return low
 };
 if(boat){
  // IV computes the speed from a single propeller/drag balance every 50 ms.
  // The five incremental marine drives can add one power step per tick.
  // Interpolate the resulting velocity, never the input event or brake.
  result.marineState=()=>({output:0,left:0,slope:0});
  result.sail=(v,dt,request,brake,control,list=units)=>{
   const braking=brake?convert*20*c.brake*.15*4:0;
   if(request>0&&!brake&&!control.output)control.left=0;
   if(brake||!request)control.output=0;
   while(dt>1e-9){
    if(control.left<1e-9){
     control.output=c.incremental?Math.min(request,control.output+.01):request;
     const force=result.thrust(.05,control.output,v,sea,list);
     control.slope=(request&&!brake?force:Math.min(0,force))-result.drag(v,sea,result.waterDrag);
     control.left=.05
    }
    const step=Math.min(dt,control.left);
    const slope=request&&!brake?control.slope:Math.min(0,control.slope);
    v=Math.max(0,v+(slope-braking)*step);
    dt-=step;control.left-=step
   }
   return v
  };
  const test=units.map(u=>({...u})),control=result.marineState();let v=0;
  for(let t=1;t<=20*180;t++){
   const next=result.sail(v,.05,1,false,control,test),change=next-v;
   v=next;
   if(t===20)result.firstSecond=v;
   if(t>200&&Math.abs(change)<1e-8)break
  }
  result.top=v;return result
 }
 function balance(v){
  const test=units.map(u=>({...u,rpm:u.e.max}));
  let a=0;
  if(heli){
   const required=Math.atan(result.drag(v)/result.gravity);
   if(required>Math.PI/12)return -1;
   for(let i=0;i<95;i++)a=result.thrust(.05,1,v*Math.sin(required),sea,test);
   return a*Math.cos(required)-result.gravity
  }
  // During acceleration a variable-pitch unit coarsens the blades until
  // shaft load holds about 85% of safe RPM. Starting the solve at maximum
  // pitch instead would give the speed for an already coarsened propeller.
  for(const u of test)if(u.p?.variable){
   const {e,p}=u;
   u.rpm=.85*e.safe;
   const penalty=Math.max(0,(p.diameter-75)/(50*e.force-15||1))*50;
   const slip=Math.max(0,((e.max-u.rpm)/e.resistance-penalty)/2);
   u.pitch=clip((v/scale+slip)*60*e.reduction/(u.rpm*.0254)-20,45,p.pitch)
  }
  for(let i=0;i<180;i++)a=result.thrust(.05,1,v,sea,test);
  const cl=result.gravity/result.lift(v,sea,c.wing,1);
  const incidence=Math.asin(Math.min(1,cl/2))*30/Math.PI;
  const d=c.drag+.0004*incidence**2+cl*cl*c.wing/(Math.PI*c.span*c.span*.8);
  return a*Math.cos(incidence*Math.PI/180)-result.gravity*Math.tan(incidence*Math.PI/180)-result.drag(v,sea,d,c.area||c.wing)
 }
 let lo=heli?0:result.rotate(0);
 // Induced drag is highest at low airspeed. Test the whole cruise range
 // before rejecting a propeller with poor low-speed climb.
 if(kind==='fixed'){
  for(let i=0;i<24&&balance(lo)<=0;i++)lo*=1.1
 }
 let hi=Math.max(lo,1);
 if(balance(lo)>0){
  while(balance(hi)>0&&hi<1024){lo=hi;hi*=2}
  for(let i=0;i<26;i++){const m=(hi+lo)/2;if(balance(m)>0)lo=m;else hi=m}
  result.top=(lo+hi)*.5
 }
 return result
}

 const powerBtn=document.createElement('button'),powerDialog=document.createElement('dialog');
powerBtn.id='powerInfo';powerBtn.type='button';powerBtn.hidden=true;
powerDialog.id='powerDialog';powerDialog.setAttribute('aria-label','动力与配速');
V.append(powerBtn,powerDialog);
let previous=null,signature='',tuning=false;
const kph=n=>(n*3.6).toFixed(1);
function activeRows(){
 const extra=spec.vehicles[key]?.extra;
 if(!extra)return pageRows;if(!extra.opts.includes(kit()[extra.i]))delete kit()[extra.i];
 return [...pageRows,{id:kit()[extra.i]??extra.sel,s:{...extra,types:['engine_car']},key:String(extra.i),depth:0,virtual:true}]
}
function upgrades(){
 const ids=kit().iaDrive;
 const saved=Array.isArray(ids)?[...new Set(ids.filter(k=>typeof k==='string'&&Object.hasOwn(spec.updates,k)))].slice(0,spec.vehicles[key].slots):[];
 if(ids)kit().iaDrive=saved;
 return saved
}
function refreshPower(){
 const cfg=spec.vehicles[key];
 if(!cfg){driveUnit=null;powerBtn.hidden=true;return}
 const rows=activeRows(),mods=cfg.ia?upgrades():[];
 const next=key+'|'+rows.map(r=>r.id).join(',')+'|'+mods.join(',');
 const same=signature.startsWith(key+'|');
 if(!same)previous=null;
 if(same&&next!==signature&&driveUnit&&!driveUnit.problem)previous=driveUnit;
 signature=next;
 driveUnit=measure(key,rows,profile,mods);
 powerBtn.textContent=driveUnit.problem?'动力 · '+driveUnit.problem+' ›':'动力　'+(driveUnit.top?Math.round(driveUnit.top*3.6)+' km/h':'查看')+' ›';
 powerBtn.title='动力配置与平路、静水或平飞参考速度';
 powerBtn.dataset.top=String(driveUnit.top*3.6);
 if(powerDialog.open){tuning=false;showPower()}
}
function showPower(){
 if(!driveUnit||running)return;
 const m=driveUnit,ia=m.ia,flight=profile&&m.kind!=='boat';
 const y=powerDialog.scrollTop;
 const heading=flight?'平飞参考':profile?'静水极速':'平路极速';
 const label=id=>parts[id]?.cn||parts[id]?.name||spec.engines[id]?.name||id;
 const build=document.createDocumentFragment();
 const make=(tag,parent,title,cl)=>{
  const el=document.createElement(tag);if(title!=null)el.textContent=title;if(cl)el.className=cl;parent.append(el);return el
 };
 const head=make('header',build);make('b',head,'动力与配速');
 const close=make('button',head,'×');close.setAttribute('aria-label','关闭动力面板');close.onclick=()=>powerDialog.close();
 const box=make('div',build,null,'powerBody');
 make('strong',box,cars[cur].title);
 const summary=make('div',box,null,'powerSummary');
 const metric=(label,value)=>{const e=make('div',summary);make('small',e,label);make('b',e,value)};
 metric(heading,m.problem?'—':m.top?kph(m.top)+' km/h':'推力不足');
 if(m.gears){
  let v=0;const engine={rpm:m.e.idle};
  for(let t=0;t<20;t++)v=m.road(v,1,.05,true,engine);
  metric('一挡首秒均加速',v.toFixed(2)+' m/s²')
 }else if(m.kind==='boat'&&!m.problem)metric('首秒航速',kph(m.firstSecond)+' km/h');
 else if(ia)metric('推进系数',Number(ia.engineSpeed.toFixed(5)));
 else if(!m.problem){
  const test=m.units.map(u=>({...u,rpm:u.e.idle,pitch:u.p?.pitch||0}));
  let a=0;for(let n=0;n<20;n++)a+=m.thrust(.05,1,0,1.225,test)/20;
  metric(m.kind==='heli'?'首秒旋翼推力 / 质量':'首秒静推加速度',a.toFixed(2)+' m/s²')
 }
 if(previous&&previous.top&&!m.problem){
  const delta=(m.top-previous.top)*3.6;
  make('p',box,'换装前 '+kph(previous.top)+' km/h　'+(delta>0?'+':'')+delta.toFixed(1)+' km/h','difference')
 }
 if(m.problem)make('p',box,m.problem+'，请检查下方配置或组装配件。','difference');
 if(ia){
  make('p',box,'动力升级　'+m.upgrades.length+' / '+m.c.slots+' 槽');
  const group=make('div',box,null,'powerMods');
  for(const [n,opt]of Object.entries(spec.updates)){
   const on=m.upgrades.includes(n);
   const b=make('button',group);b.setAttribute('aria-pressed',String(on));b.dataset.mod=n;
   if(opt.icon)make('img',b).src='data:image/png;base64,'+opt.icon;
   const text=make('span',b,opt.name);
   const value=opt.engineSpeed||opt.acceleration||opt.friction;
   make('small',text,(opt.engineSpeed?'推进':opt.acceleration?'响应':'摩擦')+' '+(value>0?'+':'')+Math.round(value*100)+'%');
   if(!on&&m.upgrades.length>=m.c.slots){b.remove();continue}
   b.onclick=()=>{kit().iaDrive=on?m.upgrades.filter(k=>k!==n):[...m.upgrades,n];persist();refreshPower();dash.prepare()}
  }
  make('p',box,'升级按本机型的原有槽位保存，同一部件只能安装一次。')
 }else{
  for(const row of activeRows()){
   const ids=row.s.opts.filter(i=>spec.engines[i]||spec.props[i]);
   if(!ids.length||row.s.spare||!row.virtual&&!slotAllowed(row)||row.id&&ids.length===1)continue;
   const isEngine=!!spec.engines[ids[0]],name=isEngine?'发动机':spec.props[ids[0]].rotor?'旋翼':'螺旋桨';
   const line=make('label',box,null,'powerLine');make('span',line,name+' · '+row.key);
   const select=make('select',line);select.dataset.slot=row.key;
   if(!row.id)select.add(new Option('未安装',''));
   for(const id of ids)select.add(new Option(label(id),id));
   select.value=row.id;select.disabled=row.s.fixed||!!row.id&&ids.length===1;
   select.onchange=()=>{
    if(tuning)return;
    if(!ids.includes(select.value))return;if(row.virtual){kit()[row.key]=select.value;persist();refreshPower();dash.prepare();update();return}
    tuning=true;for(const item of powerDialog.querySelectorAll('select'))item.disabled=true;
    selectPart(row,select.value);
    if(row.id!==select.value){tuning=false;showPower()}
   }
  }
  if(m.gears){
   make('p',box,'车重 '+Math.round(m.mass)+' kg　主减速比 '+m.c.axle+'　风阻系数 '+m.c.drag);
   const table=make('table',box),header=make('tr',table);
   for(const title of ['挡位','传动比','转速上限','平路稳速'])make('th',header,title);
   for(const [i,g]of [m.rev,...m.gears].entries()){
    const tr=make('tr',table);
    if(i&&g.limit===m.top)tr.className='best';
    for(const text of [i||'R',g.r,kph(g.line),kph(g.limit)])make('td',tr,text)
   }
   make('p',box,'表中速度单位为 km/h。转速上限按轮径、传动比和限转折算。稳速还考虑牵引力与风阻，自动挡会保留能跑得更快的挡位。')
  }else if(!m.problem){
   for(const u of m.units)make('p',box,label(u.id)+' · '+u.e.max+' rpm'+(u.p?' · 桨径 '+u.p.diameter+'″ · 桨距 '+u.p.pitch+'″':' · 喷气'));
   make('p',box,'总重 '+Math.round(m.mass)+' kg　'+(m.kind==='fixed'?'翼面积 '+m.c.wing+' m²　':'')+(m.kind==='boat'?'水面阻力系数 '+m.dragCoefficient:'风阻系数 '+m.c.drag))
  }
  if(m.c.extra)make('p',box,'此车型的原厂引擎未收录独立模型，此处换装只更新动力和声音。')
 }
 make('p',box,(ia?'无风、无助推':('满油、单人、无货载'+(m.kind==='land'?'、干燥石路':'、海平面')))+'下的模拟值，实际速度随操纵变化。','conditions');
 powerDialog.replaceChildren(build);
 if(!powerDialog.open)powerDialog.showModal();
 powerDialog.scrollTop=y
}
powerBtn.onclick=showPower;
powerDialog.onclose=()=>{tuning=false;powerDialog.scrollTop=0};
powerDialog.addEventListener('click',e=>{
 if(e.target!==powerDialog)return;
 const b=powerDialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)powerDialog.close()
});

 Object.entries(travelData.profiles).forEach(([id,p])=>seats[id]=p.seat);
  // The MTS atlas is shared by the HUD and both cameras.
 const dash=(()=>{
  const db=window.WZModelData.db,atlas=new Image(),cluster=document.createElement('div');
  Object.assign(db.clips,travelData.clips);Object.assign(db.table,travelData.table);
  let motor,rpm=0,gear=0,fuel=1,past='',id='';
  cluster.id='dashCluster';cluster.hidden=true;
  cluster.innerHTML='<canvas width="408" height="145" aria-label="转速表、公里时速表、油量表"></canvas>';
  V.appendChild(cluster);
  hold.firstElementChild.insertAdjacentHTML('afterbegin','<strong id="roadGear">N</strong> ');
  const gearLabel=$('roadGear'),g=cluster.firstElementChild.getContext('2d');
  g.imageSmoothingEnabled=false;
  const speaker=document.createElement('button');
  speaker.id='motorSound';speaker.type='button';viewer.append(speaker);
  let muted=false,ctx,token=0,loops=[],active=new Set(),cache=new Map();
  try{muted=localStorage.getItem('garage-mute')==='1'}catch{}
  function icon(){
   speaker.setAttribute('aria-pressed',String(!muted));
   speaker.title=muted?'开启车辆声音':'关闭车辆声音';speaker.setAttribute('aria-label',speaker.title);
   speaker.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z '+(muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8 M19 5q7 7 0 14')+'"/></svg>'
  }
  icon();
  function loadClip(name){
   if(!cache.has(name)){
    const bytes=Uint8Array.from(atob(db.clips[name]),c=>c.charCodeAt(0));
    cache.set(name,ctx.decodeAudioData(bytes.buffer).catch(()=>null));
    if(cache.size>16)cache.delete(cache.keys().next().value)
   }
   return cache.get(name)
  }
  function play(name,volume,loop=-1){
   if(!name||!ctx||muted)return;
   const at=token;
   loadClip(name).then(buffer=>{
    if(!buffer||at!==token||muted)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;gain.gain.value=volume;source.loop=loop>=0;
    source.connect(gain).connect(ctx.destination);
    source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect()};
    active.add(source);if(loop>=0)loops[loop]={source,gain};
    source.start()
   })
  }
  function silence(){token++;for(const s of active)s.stop();active.clear();loops=[]}
  function start(){
   silence();
   if(!muted&&window.AudioContext&&motor){
    ctx??=new AudioContext();ctx.resume().catch(()=>{});
    play(motor.start,.35);play(motor.idle,.19,0);play(motor.power,0,1);if(!profile)play(db.extra.roll,0,2)
   }
  }
  speaker.onclick=()=>{
   muted=!muted;icon();
   try{localStorage.setItem('garage-mute',muted?'1':'0')}catch{}
   if(muted)silence();else if(running&&(!profile||voyage.powered))start()
  };
  function piece(x,y,w=128,h=128){g.drawImage(atlas,x-w/2,y-h/2,w,h,-w/2,-h/2,w,h)}
  function gauge(x,scale,face,angle){
   g.save();g.translate(x,73);g.scale(scale,scale);
   piece(face,704);
   if(face===448){
    g.save();g.rotate((Math.min(6000,motor.max)*.045-135)*Math.PI/180);piece(192,960);g.restore();piece(64,960)
   }
   g.save();g.translate(0,face===704?15:2);g.rotate(angle*Math.PI/180);
   piece(face===448?910:917,192,4,128);if(face!==704)piece(960,576);g.restore();
   if(face===704)piece(320,960);piece(960,832);piece(576,704);g.restore()
  }
  function paint(force=false){
   if(!running||!motor||!atlas.naturalWidth)return;
   const hash=[Math.round(indicatedKph*4),Math.round(rpm/20),Math.round(fuel*100),gear].join('/');
   if(!force&&past===hash)return;past=hash;
   g.clearRect(0,0,408,145);gauge(65,.94,448,Math.min(6000,rpm)*.045-135);
   gauge(204,1.13,192,Math.min(160,indicatedKph)*1.5-120);gauge(343,.94,704,fuel*90-45);
   g.save();g.translate(204,94);g.scale(.68,.68);piece(524+40*Math.min(gear,12),960,40,40);piece(1004,1000,40,40);piece(964,1000,40,40);g.restore()
  }
  atlas.onload=()=>paint(true);
  atlas.src='data:image/png;base64,'+db.atlas;
    const shifts=document.createElement('div');
  shifts.id='transmission';shifts.hidden=true;
  shifts.innerHTML='<button type=button id=lowerGear title="降挡 · Q" aria-label="降挡">−</button><button type=button id=boxMode aria-label="切换自动或手动换挡"></button><button type=button id=higherGear title="升挡 · E" aria-label="升挡">＋</button><output id=shiftNote></output>';
  V.append(shifts);
  let manual=false,notice=0;
  let cooldown=0;
  const top=()=>driveUnit.top||1;
  const cap=n=>driveUnit.gear?.(n)?.limit||0;
  const tag=n=>n<0?'R':n?String(n):'N';
  function showGear(){
   if(!motor||profile||driveUnit.problem)return;
   const n=motor.ratios.length;
   gearLabel.textContent=gear>0?gear+'挡':tag(gear);
   $('boxMode').textContent=(manual?'手动 ':'自动 ')+tag(gear)+'/'+n;
   $('boxMode').setAttribute('aria-pressed',String(manual));
   $('higherGear').disabled=gear===n;$('lowerGear').disabled=gear===-1;
   shifts.dataset.mode=manual?'manual':'auto';shifts.dataset.gear=gear;
   shifts.dataset.limit=String(cap(gear)*3.6);
   if(performance.now()>notice)$('shiftNote').textContent=gear?'稳速 '+Math.round(cap(gear)*3.6)+' km/h':manual?'空挡 · ＋ 前进 / − 倒车':'按 ± 切换手动'
  }
  function warning(text){notice=performance.now()+1400;$('shiftNote').textContent=text}
  function engage(next){
   if(next===gear)return;
   if(gear||next)play(next>gear?db.extra.up:db.extra.down,.22);
   gear=next;notice=0;cooldown=Math.max(0,driveUnit.e.shift/20);showGear()
  }
  function shift(change){
   if(!running||profile||!motor)return;
   heldSpeed=0;notice=0;
   if(!change){
    if(manual&&speed<-.08)return warning('请先刹停');
    manual=!manual;
    if(!manual){
     const n=motor.ratios.findIndex((_,i)=>cap(i+1)*.94>=speed);
     engage(speed<.08?0:n<0?motor.ratios.length:n+1)
    }
   }else{
    const next=gear+change;
    if(next< -1||next>motor.ratios.length)return;
    if((next===-1||next===1&&speed<0)&&Math.abs(speed)>.08)return warning('换向前请先刹停');
    if(next>0&&speed>driveUnit.gear(next).line+.02)return warning('请减到 '+Math.floor(driveUnit.gear(next).line*3.6)+' km/h');
    manual=true;engage(next)
   }
   showGear();meter()
  }
  $('lowerGear').onclick=()=>shift(-1);$('higherGear').onclick=()=>shift(1);$('boxMode').onclick=()=>shift(0);
  function gearStep(dt=0){
   cooldown=Math.max(0,cooldown-dt);
   if(!manual){
    if(speed<.1&&!keyState.gas&&!heldSpeed)engage(0);
    else if(!gear)engage(1);
    else if(!cooldown){
     const current=driveUnit.gear(gear);
     if(gear<motor.ratios.length&&cap(gear+1)>cap(gear)&&speed>=current.up)engage(gear+1);
     else if(gear>1&&speed<Math.min(current.down,driveUnit.gear(gear-1).up*.88))engage(gear-1)
    }
   }
   return {gear,limit:cap(gear),top:top()}
  }

  function prepare(){
   silence();motor=null;fuel=1;gear=0;
   if(!db.models[key]&&!profile)return;
   manual=false;notice=cooldown=0;id=driveUnit.id;
   if(!id||driveUnit.problem){delete cluster.dataset.engine;return}
   motor={...db.table[id],...(driveUnit.e?{rpm:driveUnit.e.idle,max:driveUnit.e.safe,ratios:driveUnit.e.ratios}:{})};
   rpm=motor.rpm;
   cluster.dataset.engine=id
  }
  function show(flag){
   shifts.hidden=!flag||!!profile;cluster.hidden=!flag||!!profile;
   if(profile){silence();if(flag&&voyage.powered)start();return}
   if(flag){gear=0;cooldown=0;rpm=motor.rpm;driveUnit.units[0].rpm=rpm;showGear();paint(true);start()}
   else silence()
  }
  function step(dt){
   if(!motor)return;
   const s=profile?0:Math.abs(speed)/top();
   if(!profile&&notice&&performance.now()>notice){notice=0;showGear()}
   rpm=driveUnit.units.length?driveUnit.units[0].rpm:motor.max*voyage.power;
   fuel=Math.max(0,fuel-dt*(Math.abs(speed)*.0000035+.000004));
   const power=T.MathUtils.clamp((rpm-motor.rpm)/Math.max(1,motor.max-motor.rpm),0,1);
   const t=ctx?.currentTime;
   for(let i=0;i<3;i++){
    const o=loops[i];if(!o)continue;
    const vol=i===2?.082*s:i===1?.3*power:.23*(1-power);
    const pitch=i===2?.63+s:i===1?.61+power*.67:.93+.61*power;
    o.gain.gain.setTargetAtTime(vol*(first?.78:1),t,.07);o.source.playbackRate.setTargetAtTime(pitch,t,.06)
   }
   if(!profile)paint()
  }
  return {prepare,show,step,shift,gearStep,start,silence,get canCruise(){return !manual||gear>0},brake(){if(!profile&&speed>4)play(db.extra.brake,.17)},park(){if(motor)play(motor.stop,.26)}}
 })();

  // Draw local chunks in the observer's frame. The plane and the water keep
 // full precision even after many kilometres of continuous travel.
 function scenery(water){
  const frame=new T.Group(),ground=new T.Group(),panels=[],obstacles=[];
  S.add(frame);frame.add(ground);frame.visible=false;
  const length=water?288:960,unit=length/2,shapes=[],lights=[];
  const tile=new T.BoxGeometry(1,1,1);
  let seed=95267;
  const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  function box(x,y,z,w,h,d,tint,luminous=false){
   const transform=new T.Matrix4().makeScale(w,h,d).setPosition(x,y+h/2,z);
   (luminous?lights:shapes).push([transform,new T.Color(tint).convertSRGBToLinear()])
  }
  function tree(x,y,z,n){
   box(x,y,z,.85,n,.85,0x614a38);
   for(let i=0;i<3;i++)box(x,y+n*(.57+i*.27),z,n*(.88-i*.19),n*.36,n*(.88-i*.19),[0x2c5543,0x356447,0x457651][i]);
  }
  if(water){
   for(let j=0;j<8;j++)for(const side of [-1,1]){
    const x=(14+7*Math.sin(j*.84))*side,z=j*36-126;
    box(x,-.41,z,1.08,1,.95,0x323a41);box(x,.59,z,.62,.67,.62,side>0?0x268571:0xac4730);
    box(x,1.26,z,.33,.45,.33,side>0?0x80ffca:0xff8250,true)
   }
   for(const [x,z,r]of [[-78,37,19],[82,-55,21],[116,108,15],[-101,-104,14]]){
    obstacles.push([x,z,r+2]);
    for(let k=0;k<4;k++){
     const w=r*2-k*4;
     box(x,k*1.28-2,z,w,1.36,w*.94,[0x71695d,0xb7a67d,0xccba88,0x6c8647][k])
    }
    for(let k=0;k<9;k++)tree(x+(rnd()-.5)*r,3.15,z+(rnd()-.5)*r,3+rnd()*3.8)
   }
   const x=-78,z=37;
   for(let i=0;i<5;i++)box(x,3.14+i*3,z,5.3-i*.5,3,5.3-i*.5,i%2?0xbb4333:0xddd5bf);
   box(x,18,z,5,1,5,0x394550);box(x,19,z,3,2.4,3,0xffdb79,true);box(x,21.4,z,4.3,.7,4.3,0x963d31);
   for(let j=0;j<4;j++)box(88,3.1,-59+j*5,4,3,4,j%2?0x546575:0x874e3c);
   box(64,.7,-55,15,.6,3,0x805d42);
   for(let i=0;i<5;i++)box(57+3*i,-2,-55,.55,3.7,.55,0x4d3d31)
  }else{
   // The runway has a wide grass strip on both sides.
   box(0,-2.01,0,length,1,length,0x697a4c);
   for(let j=-12;j<12;j++)for(let i=-12;i<12;i++){
    const x=i*40+20,z=j*40+20;
    const edge=Math.abs(x)===20;
    box(edge?x*1.4:x,-1.04,z,edge?23.8:39.8,1.01,39.8,[0x82924e,0x627d46,0x597446,0x919458,0x638044][Math.floor(rnd()*5)]);
    if(Math.abs(x)<60||rnd()<.58)continue;
    for(let t=0;t<3;t++)tree(x+rnd()*24-12,-.06,z+rnd()*24-12,4+rnd()*5)
   }
   box(0,-1.04,0,32,1.037,length,0x454e55);
   for(let i=-30;i<30;i++){
    const z=i*16;
    box(0,-.002,z,.36,.03,6,0xe7e9d9);
    for(const x of [-15,15]){
     box(x,-.002,z,.24,.03,16,0xe2e6d8);
     box(x*1.065,.004,z,.32,.18,.39,0xffcd75,true)
    }
   }
   for(const z of [-32,390])for(let i=-5;i<=5;i++)if(i)box(i*2.4,.013,z,1.5,.012,12,0xe6e3ce);
   for(let n=0;n<5;n++){
    const z=n*44+13;
    box(-54,-.05,z,28,10,35,0x899498);box(-54,9.9,z,29,1,36,0x485864);
    box(-39.78,-.02,z,.45,7.8,29,0x475b67);
    box(-39.46,6.4,z,.3,.45,27,0xc9d8c7);
    for(let i=0;i<3;i++)box(-39.48,1.2+i*1.15,z,.32,.5,28,0x617680)
   }
   box(42,0,94,8,18,8,0xa4a9a2);box(42,18,94,13,1,13,0x465154);box(42,19,94,12,4,12,0x405d71);
   box(42,23,94,14,.82,14,0xe0e0d8);box(42,23,94,.45,7,.45,0xb54438);box(42,30,94,.68,.65,.68,0xff413e,true);
   for(let j=0;j<48;j++){
    const x=(j%2?1:-1)*(140+230*rnd()),z=rnd()*860-430,size=22+rnd()*58;
    for(let l=0;l<4;l++)box(x,-.1+l*6,z,size-l*5,6,size-l*5,[0x496242,0x465d47,0x63714f,0x78825a][l])
   }
  }
  const rock=atlas.rock,mat=new T.MeshLambertMaterial();
  if(rock){
   const tex=new T.Texture(rock);tex.magFilter=T.NearestFilter;tex.needsUpdate=true;
   mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= 0.77 + 0.43 * texture2D(map,vUv).rgb;')};
   mat.map=tex
  }
  // Chunk the airfield, including all repeated tiles. The packed batch
  // has no per-instance frustum culling on this version of Three.js.
  const cellSize=160,glow=new T.MeshBasicMaterial();
  const unitBox=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5));
  const bounds=new T.Box3();
  for(const list of [shapes,lights]){
   const cells=new Map();
   for(const pair of list){
    const a=pair[0].elements;
    const key=water||list===lights||a[0]>cellSize||a[10]>cellSize?'base':
     Math.floor(a[12]/cellSize)+','+Math.floor(a[14]/cellSize);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(pair)
   }
   for(const batch of cells.values()){
    const item=new T.InstancedMesh(tile,list===lights?glow:mat,batch.length);
    const box=new T.Box3();
    batch.forEach(([a,b],i)=>{
     item.setMatrixAt(i,a);item.setColorAt(i,b);
     box.union(bounds.copy(unitBox).applyMatrix4(a))
    });
    item.userData.region=box;
    item.frustumCulled=false;item.receiveShadow=true;
    ground.add(item)
   }
  }
  panels.push(ground);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j){
   const child=new T.Group();child.position.set(i*length,0,j*length);
   for(const obj of ground.children){
    const copy=new T.InstancedMesh(tile,obj.material,obj.count);
    copy.instanceMatrix=obj.instanceMatrix;copy.instanceColor=obj.instanceColor;
    copy.userData.region=obj.userData.region;
    copy.frustumCulled=false;copy.receiveShadow=true;child.add(copy)
   }
   frame.add(child);panels.push(child)
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4(),cam=new T.Vector3();
  function cull(){
   if(water||!frame.visible)return;
   C.updateMatrixWorld();frame.updateMatrixWorld(true);
   vp.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);
   for(const part of panels){
    if(!part.visible)continue;
    frustum.setFromProjectionMatrix(m.multiplyMatrices(vp,part.matrixWorld));
    cam.copy(C.position).applyMatrix4(m.copy(part.matrixWorld).invert());
    for(const o of part.children){
     const box=o.userData.region;
     o.visible=box.distanceToPoint(cam)<575&&frustum.intersectsBox(box)
    }
   }
  }
  const wrap=n=>n-length*Math.round(n/length);
  let spray;
  if(water){
   spray=new T.InstancedMesh(tile,new T.MeshBasicMaterial({color:0xd9f6ed,transparent:true,opacity:.72,depthWrite:false}),88);
   spray.frustumCulled=false;spray.visible=false;spray.renderOrder=5;S.add(spray)
  }
  const hidden=new Map();
  function show(on){
   frame.visible=on;
   if(on){
    for(const o of (water?sea:air).children){
     if(water&&(o===surface||o===shadeWater||o.geometry===floorGeo&&o.scale.x>12&&o.position.y<-.05))continue;
     hidden.set(o,o.visible);o.visible=false
    }
   }else{
    hidden.forEach((f,o)=>o.visible=f);hidden.clear();
    if(spray)spray.visible=false
   }
  }
  function block(x,z){
   if(!water)return false;
   return obstacles.some(([a,b,r])=>Math.abs(wrap(x)-a)<r+halfL&&Math.abs(wrap(z)-b)<r+halfL)
  }
  function move(x,z,angle,alt){
   const dx=wrap(x),dz=wrap(z),cs=Math.cos(angle),sn=Math.sin(angle);
   frame.rotation.y=-angle;
   frame.position.set(-dx*cs+dz*sn,mode.position.y-alt,-dz*cs-dx*sn);
   const radius=water?225:655;
   for(const part of panels)part.visible=Math.abs(part.position.x-dx)<unit+radius&&Math.abs(part.position.z-dz)<unit+radius;
   if(water){
    spray.visible=speed>.35;
    if(!spray.visible)return;
    const k=Math.min(1,speed/9);
    for(let i=0;i<88;i++){
     const t=((i>>1)/44+dist*.016)%1,side=i%2?1:-1;
     const px=side*(halfW*.62+t*(2.2+k*4)+.43*Math.sin(41*i));
     const pz=-halfL*.72-t*(4+12*k);
     const py=sea.position.y+weather.wave(px,pz)+.07+.085*Math.sin(i+weather.clock.value*5+dist*.08);
     tmp.position.set(px,py,pz);tmp.rotation.set(0,-side*.39,0);
     tmp.scale.set((.18+.18*k)*(1-t),.075,(.4+k*.86)*(1-t));tmp.updateMatrix();spray.setMatrixAt(i,tmp.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
   }
  }
  return {show,move,block,cull}
 }

  const voyage=(()=>{
  const stats=document.createElement('div'),info=document.createElement('div');
  info.id='pilotHelp';info.hidden=true;stats.id='pilotPanel';stats.hidden=true;
  stats.innerHTML='<b></b><span></span><span></span><span></span>';
  V.append(stats,info);
  const clamp=T.MathUtils.clamp,deg=Math.PI/180,origin=new T.Vector3();
  let marine,airfield,ocean,env,activeRoot,boat,fixed,heli,pedal,stage=0,timer=0,parked=false,throttle=0,power=0,bank=0,nose=0,vertical=0,alt=0,px=0,pz=0,rudder=0,spin=0,stall=false,impact='',rotors=[],phase='',blocked=false,brake=false,trim=0,flaps=0,heat=0;
  const set=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  function split(m,definition){
   const geo=m.geometry,pts=geo.attributes.position;
   if(pts.count!==definition.count)return;
   const keep=[],entries=definition.rotors;
   let j=0;
   for(const [start,end,pivot,dir]of entries){
    while(j<start)keep.push(j++);j=end;
    const center=new T.Vector3().fromArray(pivot);
    const rotor=new T.Mesh(sliceGeo(geo,start,end,center),m.material);
    rotor.position.copy(center);m.add(rotor);
    rotors.push({o:rotor,base:rotor.quaternion.clone(),axis:new T.Vector3().fromArray(dir),scale:rotors.length%2?-1:1})
   }
   while(j<pts.count)keep.push(j++);
   geo.setIndex(definition.hidden.length?keep.filter(i=>!definition.hidden.some(([a,b])=>i>=a&&i<b)):keep)
  }
    const bellParts={"mtsofficialpack:bell206":{"count":8766,"tail":[7290,7470],"hide":[7470,7482],"pivot":[0.0,0.765625,-7.46875],"axis":[-1.5,0.0,0.0],"offset":90.0,"mainAxis":[0.0,0.0,1.0],"mainBlur":[[-7.25,-7.25,-0.0039062,1.0,0.5488281],[-7.25,7.25,-0.0039062,1.0,1.0],[7.25,7.25,-0.0039062,0.5493164,1.0],[7.25,-7.25,-0.0039062,0.5493164,0.5488281]],"tailBlur":[[0.4398437,-0.359375,-8.59375,0.1367188,0.8320312],[0.4398437,1.890625,-8.59375,0.1367188,0.9023438],[0.4398437,1.890625,-6.34375,0.0664062,0.9023438],[0.4398437,-0.359375,-6.34375,0.0664062,0.8320312]],"hub":[72,324]},"mtsofficialpack:bell47g":{"count":7569,"tail":[252,432],"hide":[7353,7389],"pivot":[-0.21,1.03,-8.39],"axis":[-0.9,0.0,0.0],"offset":90.0,"mainAxis":[0.0,0.0,1.0],"mainBlur":[[7.0,-7.0,0.0634375,0.9960938,0.0976562],[7.0,7.0,0.0634375,0.9960938,0.515625],[-7.0,7.0,0.0634375,0.578125,0.515625],[-7.0,-7.0,0.0634375,0.578125,0.0976562]],"tailBlur":[[-0.1874375,-0.03125,-7.328125,0.6289062,0.7265625],[-0.1874375,-0.03125,-9.453125,0.7070312,0.7265625],[-0.1874375,2.09375,-9.453125,0.7070312,0.8046875],[-0.1874375,2.09375,-7.328125,0.6289062,0.8046875]],"hub":[144,432]}};
  let angularSpeed=0,shutter=0;
  function sliceGeo(geo,start,end,offset){
   const clipped=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(geo.attributes)){
    const size=attr.itemSize;
    clipped.setAttribute(name,new T.BufferAttribute(attr.array.slice(start*size,end*size),size))
   }
   if(offset)clipped.translate(-offset.x,-offset.y,-offset.z);
   clipped.computeBoundingBox();return clipped
  }
  function disk(parent,verts,source,offset){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(verts.flatMap(v=>v.slice(0,3)),3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(verts.flatMap(v=>v.slice(3)),2));
   geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
   if(offset)geo.translate(-offset.x,-offset.y,-offset.z);
   const mat=source.clone();mat.transparent=true;mat.depthWrite=false;mat.alphaTest=.005;
   const disc=new T.Mesh(geo,mat);
   disc.name='rotor_exposure';disc.visible=false;disc.renderOrder=3;
   disc.userData.noRotorShadow=true;parent.add(disc);return disc
  }
  function bellAssembly(model,main,def){
   if(!model||model.geometry.attributes.position.count!==def.count)return;
   const full=model.geometry,pos=new T.Vector3().fromArray(def.pivot),kept=[];
   const [a,b]=def.tail,[c,d]=def.hide;
   for(let i=0;i<def.count;i++)if((i<a||i>=b)&&(i<c||i>=d))kept.push(i);
   full.setIndex(kept);
   const tail=new T.Mesh(sliceGeo(full,a,b,pos),model.material);
   tail.name='tail_rotor';tail.position.copy(pos);model.add(tail);
   tail.rotation.x=-def.offset*deg;
   // Local Z is already mapped onto the mast by the slot's -90 degree
   // mount. The tail is a separate body OBJ group with its own X pivot.
   const assembly=(o,axis,scale,face,pivot)=>{
    o.material=o.material.clone();o.material.transparent=true;
    const blur=disk(o,face,o.material,pivot);
    o.renderOrder=2;
    rotors.push({o,axis,scale,base:o.quaternion.clone(),blur})
   };
   if(main){
    const src=main.geometry,[from,to]=def.hub,blade=[];
    const hub=new T.Mesh(sliceGeo(src,from,to),main.material);
    hub.name='rotor_hub';main.add(hub);
    for(let i=0;i<src.attributes.position.count;i++)if(i<from||i>=to)blade.push(i);
    src.setIndex(blade);
    main.name='main_rotor';assembly(main,new T.Vector3().fromArray(def.mainAxis),1,def.mainBlur)
   }
   assembly(tail,new T.Vector3(1,0,0),def.axis[0],def.tailBlur,pos)
  }
  function driveRotor(dt){
   if(!rotors.length)return;
   const e=driveUnit.units[0],start=heli?2.15:1.15;
   let factor=1;
   if(stage===2){
    const t=clamp(1-timer/start,0,1);factor=t*t*(3-2*t)
   }
   const next=e?e.rpm/e.e.reduction*Math.PI/30*factor:(4+power*24)*factor;
   spin+=(angularSpeed+next)*.5*dt;angularSpeed=next
  }
  function poseRotor(r){
   r.o.quaternion.copy(r.base).multiply(q.setFromAxisAngle(r.axis,spin*r.scale));
   if(!r.blur)return;
   // Fade in the pack's own high-RPM disk. The solid blades are still
   // driven by actual shaft phase, including while the starter is engaged.
   const radians=Math.abs(angularSpeed*r.scale);
   const opacity=clamp((radians-10)/28,0,1),sweep=clamp((shutter*Math.abs(r.scale)-.52)/1.1,0,1);
   const mix=opacity*(.57+.36*sweep);
   r.o.material.opacity=1-mix;
   r.o.material.depthWrite=opacity<.25;
   r.o.castShadow=opacity<.65;
   r.blur.visible=opacity>.01;r.blur.material.opacity=opacity*(.62+.3*sweep)
  }

  // Use the lower convex envelope of the installed mesh, including tail skids.
  // Resolve the gap once when changing the model. Only evaluate the few support
  // points on the envelope during landing and takeoff.
  let gearHull=[],rake=0,deckY=0;
  function undercarriage(box){
   gearHull=[];rake=0;deckY=box.min.y+origin.y;
   if(!(fixed||pedal))return;
   const bins=new Map(),axles=[];
   vehicleVertices(root,p=>{
    const old=bins.get(p.z);
    if(old===undefined||old>p.y)bins.set(p.z,p.y)
   });
   root.traverseVisible(o=>{
    if(o.userData.wheel)axles.push(new T.Box3().setFromObject(o).getCenter(new T.Vector3()).z)
   });
   for(const pt of [...bins].sort((a,b)=>a[0]-b[0])){
    while(gearHull.length>1){
     const a=gearHull[gearHull.length-2],b=gearHull[gearHull.length-1];
     if((pt[1]-b[1])*(b[0]-a[0])>(b[1]-a[1])*(pt[0]-b[0]))break;
     gearHull.pop()
    }
    gearHull.push(pt)
   }
   const front=Math.max(...axles),rear=Math.min(...axles);
   const mid=front-rear>.6?(front+rear)/2:0;
   for(let j=1;j<gearHull.length;j++){
    const a=gearHull[j-1],b=gearHull[j];
    if(a[0]<=mid&&b[0]>mid){
     rake=clamp(Math.atan2(a[1]-b[1],b[0]-a[0]),-.32,.32);break
    }
   }
  }
  function posture(a=0,roll=0,height=0,travel=0){
   const contact=1-T.MathUtils.smoothstep(height,0,Math.max(1,halfL*.42));
   const rest=rake*contact*(1-T.MathUtils.smoothstep(travel,.25,1));
   const pitch=rest+a;
   root.rotation.set(-pitch,0,roll*(1-contact),'YXZ');
   root.position.copy(origin).applyQuaternion(root.quaternion);
   if(gearHull.length&&contact>0){
    let low=Infinity;
    const ca=Math.cos(pitch),sa=Math.sin(pitch);
    for(const [z,y] of gearHull)low=Math.min(low,y*ca+z*sa);
    const correction=deckY-low;
    root.position.y+=Math.max(correction*contact,correction-height)
   }
  }
  function prepare(box){
   rotors=[];activeRoot=null;marine=null;
   if(!profile){delete V.dataset.rotors;delete V.dataset.craft;return}
   origin.copy(root.position);activeRoot=root;
   boat=profile.kind==='boat';fixed=profile.kind==='fixed';heli=profile.kind==='heli';pedal=profile.kind==='pedal';
   undercarriage(box);
   if(!boat)posture();
   const model=root.children.find(m=>m.isMesh);
   if(airframes[key])split(model,airframes[key][0]);
   const mounted=[];
   root.traverse(o=>{if(o.userData.rotor)mounted.push(o)});
   if(bellParts[key])bellAssembly(model,mounted[0],bellParts[key]);
   else for(const o of mounted)rotors.push({o,base:o.quaternion.clone(),axis:new T.Vector3(0,0,1),scale:1});
   blocked=!!driveUnit.problem;
   V.dataset.rotors=rotors.length;
   eye.fromArray(profile.seat);eye.y+=profile.ia?1.04:boat?.96:.88;eye.z+=profile.ia?.14:.11;
   const trimEye={skyhawk:[.06,0],mc172:[.34,1.09],vulcanair:[.07,0],comanche:[-.07,0],
    pzl37los:[.46,.07],pzlp11:[.1,0],biplane:[.27,.07],warship:[.52,.32],
    corallum:[.17,.03],corallum_police:[.17,.03],fisker_type_a:[.49,-.11],fisker_type_b:[.49,-.11]};
   const correction=trimEye[key.split(':')[1]];
   if(correction){eye.y+=correction[0];eye.z+=correction[1]}
   eye.add(origin);
   $('cockpit').title='驾驶位 · 拖动环顾';
   V.dataset.craft=profile.kind
  }
  function configure(on){
   if(!profile)return;
   weather.particles(!on);
   if(!on){
    stats.hidden=info.hidden=true;
    env?.show(false);env=null;
    if(root===activeRoot){
     posture();
     angularSpeed=shutter=spin=0;
     for(const part of rotors)poseRotor(part)
    }
    weather.travel(0,0,0);
    if(inBay)$('bayBtn').textContent=(boat?'海港水面':'机场停机坪')+' ▾';
    if(S.fog)S.fog.density=.083/(boat?5:9);
    throttle=power=0;stage=0;delete V.dataset.phase;reflectDirty=true;
    return
   }
   env=boat?(ocean??=scenery(true)):(airfield??=scenery(false));
   env.show(true);
   for(const u of driveUnit.units){u.rpm=u.e.idle;u.pitch=u.p?.pitch||0}
   $('bayBtn').textContent=(boat?'海上航线':'机场航线')+' ▾';
   stats.hidden=info.hidden=false;
   heading=dist=timer=px=pz=spin=angularSpeed=shutter=rudder=bank=vertical=alt=nose=power=throttle=trim=flaps=heat=0;
   impact='';brake=stall=false;
   stage=boat&&!blocked?4:0;parked=!profile.ia&&!boat;
   if(boat){marine=driveUnit.marineState();$('roadGear').textContent='航'}
   else $('roadGear').textContent='';
   if(!boat&&S.fog)S.fog.density=.0048;
   place();display()
  }
  function action(){
   if(blocked){stopDriving();$('edit').click();return}
   if(boat)return;
   if(stage===0){
    if(profile.ia){
     if(pedal)return;
     stage=4;dash.start()
    }else stage=1
   }else if(stage===1){
    stage=2;timer=heli?2.15:1.15;dash.start()
   }else if(stage===3){parked=false;stage=4}
   else if(stage===4){
    if(fixed&&alt<.05){brake=!brake;if(brake)throttle=0}
    else if(fixed){trim=1-trim}
    else{throttle=0;vertical=0}
   }
   display()
  }
  // Immersive Vehicles' wing coefficient has a sharp break at 18.75°.
  function coeff(a,max){
   if(Math.abs(a)<=18.75)return max*Math.sin(Math.PI*a/30);
   if(Math.abs(a)<=22.5)return Math.sign(a)*max*(.4+1/(Math.abs(a)-15));
   return max*Math.sin(Math.PI*a/90)
  }
  function rotateSpeed(){
   return driveUnit.ia?Math.min(13.4,driveUnit.top*.88):driveUnit.rotate(flaps)
  }
  function fixedStep(dt,lever,stick){
   const m=driveUnit,ia=m.ia,ground=alt<=0,vref=rotateSpeed();
   const rho=1.225*Math.pow(2,-alt/625);
   let cruisePitch=ia?m.levelPitch(speed,power)/deg:2.6;
   if(!ia&&speed>0){
    const lift=m.lift(speed,rho,m.c.wing*(1+.15*flaps),2+flaps);
    cruisePitch=Math.asin(clamp(m.gravity/lift,0,.99))*30/Math.PI
   }
   const target=ground?stick>0?13*clamp(speed/vref,.12,1):0:stick>0?29:stick<0?-17:cruisePitch+(trim?3:0);
   nose+=(target-nose)*(1-Math.exp(-dt*(ground?3.6:1.85)));
   const a=nose*deg,path=Math.atan2(vertical,Math.max(3,speed))/deg,incidence=nose-path;
   if(ia){
    heat+=dt;
    while(heat>=.05){heat-=.05;throttle=clamp(throttle+lever*.1,0,1)}
    const thrust=ground&&throttle<.995?0:power*power*ia.engineSpeed*400;
    const gravity=clamp(1-1.5*Math.hypot(speed,vertical)/20*(1-Math.abs(Math.sin(a))),0,1);
    const decay=(ground?1-(1-ia.groundFriction)*gravity*(1-Math.min(1,ia.acceleration*.5)):1-ia.friction);
    const k=decay*ia.horizontalDecay*(lever<0?ia.brakeFactor:1);
    const f=1-k**(dt*20);
    const diff=incidence*deg;
    const aligned=Math.max(0,1-ia.lift*(1-Math.cos(diff)));
    speed=Math.max(0,speed*(1-f)*Math.pow(aligned,dt*20)+f*k/(1-k)*.05*(thrust*Math.cos(a)-vertical*20*ia.glideFactor*(1-Math.abs(Math.sin(a)))));
    vertical+=(speed*Math.sin(a)-vertical)*(1-Math.exp(-20*ia.lift*dt))+(thrust*Math.sin(a)-16*gravity)*dt;
    vertical*=Math.pow(decay*ia.verticalDecay,20*dt);
    stall=!ground&&speed<vref*.78&&vertical< -1
   }else{
    throttle=clamp(throttle+lever*dt*.54,0,1);
    const area=m.c.wing*(1+.15*flaps);
    const cl=coeff(incidence,2+flaps),axial=Math.max(0,speed*Math.cos(a)+vertical*Math.sin(a));
    const lift=m.lift(axial,rho,area,cl);
    const drag=m.drag(Math.hypot(speed,vertical),rho,m.c.drag+.0004*incidence*incidence+cl*cl*area/(Math.PI*m.c.span*m.c.span*.8),m.c.area||area);
    const acceleration=m.thrust(dt,throttle,axial,rho);
    speed=Math.max(0,speed+dt*(acceleration*Math.cos(a)-drag*Math.cos(path*deg)-Math.sin(a)*lift));
    vertical+=dt*(lift*Math.cos(a)*Math.cos(bank*deg)+acceleration*Math.sin(a)-m.gravity-drag*Math.sin(path*deg));
    stall=!ground&&(Math.abs(incidence)>18.75||speed<vref*.71&&vertical<0)
   }
   if(ground&&(brake||parked)){speed=Math.max(0,speed-Math.max(m.brake||0,m.gravity||6)*dt);throttle=0}
   if(ground&&speed<vref*.84)vertical=Math.min(0,vertical);
   if(ground&&vertical>0)brake=false;
   if(ground&&throttle===0)speed=Math.max(0,speed-2.4*dt);
   if(stall)nose-=dt*16;
   bank+=((ground?0:-(ia?.rollFactor||34)*rudder)-bank)*(1-Math.exp(-dt*3.2));
   heading+=rudder*dt*(ground?Math.min(.47,speed/24):Math.min(.58,12/Math.max(speed,8)))
  }
  function rotorStep(dt,lever,stick){
   const m=driveUnit,props=m.ia;
   throttle=clamp(throttle+lever*dt*1.1,0,1);
   if(heli){
    const rho=1.225*Math.pow(2,-alt/625);
    const angle=alt>.1?throttle*m.tilt(speed,rho,bank*deg):0;
    nose+=(-angle/deg-nose)*dt*2.5;
    const max=m.thrust(dt,1,speed*Math.sin(angle)+vertical*Math.cos(angle),rho);
    const thrust=Math.min(max,Math.max(0,(m.gravity+stick*m.gravity-vertical*.8)/(Math.cos(angle)*Math.cos(bank*deg))));
    vertical+=(thrust*Math.cos(angle)*Math.cos(bank*deg)-m.gravity)*dt;
    speed=Math.max(0,speed+(thrust*Math.sin(angle)-m.drag(speed,rho)-(lever<0?m.gravity*.65:0))*dt)
   }else{
    const k=props.verticalDecay*(1-props.friction),eff=power**(pedal?2:5);
    speed+=(m.top*throttle*eff-speed)*(1-Math.pow(m.decay*(lever<0?props.brakeFactor:1),20*dt));
    vertical+=(stick*props.verticalSpeed*power*20*k/(1-k)-(1-power)*8-vertical)*(1-Math.pow(k,20*dt))
   }
   heading+=rudder*dt*(heli?.87:pedal?.83:profile.kind==='copter'?1.09:.68)*power;
   if(!heli)nose+=(-(pedal?15:5)*throttle-nose)*dt*2.5;
   bank+=(-rudder*(heli?16:props.rollFactor||6)-bank)*dt*3.5
  }
  function advance(dt){
   const {gas,brake:down,left,right,raise,lower}=keyState;
   const lever=(gas?1:0)-(down?1:0),stick=(raise?1:0)-(lower?1:0),turn=(left?1:0)-(right?1:0);
   rudder+=(turn-rudder)*(1-Math.exp(-dt*4));
   if(blocked)return;
   if(boat){
    const m=driveUnit;
    const goal=gas?1:down?0:heldSpeed?clamp(heldSpeed/m.top+(heldSpeed-speed)*.17,0,1):0;
    throttle+=(goal-throttle)*(1-Math.exp(-dt*7));
    speed=m.sail(speed,dt,gas||heldSpeed?throttle:0,down,marine);
    if(!gas&&!heldSpeed&&speed<.06)speed=0;
    power=m.units.reduce((v,u)=>v+u.rpm/u.e.max,0)/m.units.length;
    heading+=dt*rudder*Math.min(.77,speed*.123)*(.67+halfW*.12);
    bank+=(-rudder*profile.bank*power-bank)*dt*3;
   }else{
    if(stage===0&&profile.ia){
     if(pedal){
      heat+=dt;
      while(heat>=.05){heat-=.05;power=clamp(power+.05*(gas?1:0)-.035,0,1)}
      if(power>=.999){stage=4;dash.start()}
     }else if(lever>0||stick>0){stage=4;dash.start()}
    }
    if(stage===2&&(timer-=dt)<=0)stage=3;
    if(stage!==4){if(stage>=2)driveRotor(dt);return}
    power+=((fixed?throttle:1)-power)*(1-Math.exp(-dt*(driveUnit.ia?2.35*driveUnit.ia.acceleration:heli?1.2:2.35)));
    if(fixed)fixedStep(dt,lever,stick);else rotorStep(dt,lever,stick);
    vertical=clamp(vertical,-32,27);
    alt=Math.max(0,alt+dt*vertical);
    if(!alt){
     if(vertical< -5.4){impact='重着陆 · 重新加速';speed*=.32;throttle=0;timer=1.7}
     vertical=Math.max(0,vertical);stall=false
    }
    if(alt>380){alt=380;vertical=Math.min(0,vertical)}
   }
   const ds=dt*speed;
   const x=px+ds*Math.sin(heading),z=pz+ds*Math.cos(heading);
   if(env.block(x,z)){speed=0;heldSpeed=0;impact='靠岸 · 转舵驶离';timer=1.3;heading+=dt*turn}
   else{px=x;pz=z;dist+=ds}
   if(impact&&(timer-=dt)<=0)impact='';
   driveRotor(dt)
  }
  const hullAttitude=new T.Quaternion(),hullOrigin=new T.Vector3();
  function place(dt=0){
   if(!env)return;
   env.move(px,pz,heading,alt);
   if(boat){
    weather.travel(px,pz,heading);
    root.rotateZ(bank*deg);root.rotateX(-power*.055);
    // Damp only the rapid, short waves. The helm, hull and first-person
    // eye still use the same transformed frame.
    if(dt>0){
     const ease=1-Math.exp(-dt*12);
     root.quaternion.copy(hullAttitude.slerp(root.quaternion,ease));
     root.position.copy(hullOrigin.lerp(root.position,ease))
    }else{hullAttitude.copy(root.quaternion);hullOrigin.copy(root.position)}
   }else{
    posture(nose*deg,bank*deg,alt,fixed?Math.abs(speed)/Math.max(.1,rotateSpeed()):0);
    shutter+=(angularSpeed*dt-shutter)*(1-Math.exp(-dt*12));
    for(const r of rotors)poseRotor(r)
   }
  }
  function display(){
   const dir=(360-Math.round(heading/deg)%360)%360;
   const state=blocked?'缺少动力部件':boat?'航行':stage<4?['未启动','已点火','启动中','已启动'][stage]:
    stall?'失速':alt>.05?vertical>1?'爬升':vertical< -1?'下降':'平飞':brake?'制动':speed>.3?'滑跑':'就绪';
   const data=[state,dir.toString().padStart(3,'0')+'°',boat?'航程 '+Math.floor(dist)+' m':'高度 '+Math.round(alt)+' m',
    boat?'推力 '+Math.round(power*100)+'%':(pedal&&stage===0?'蓄力 ':fixed?'油门 ':'动力 ')+Math.round((fixed?throttle:power)*100)+'%'];
   for(let i=0;i<data.length;i++)set(stats.children[i],data[i]);
   if(V.dataset.phase!==state)V.dataset.phase=state;
   const command=blocked?'检查组装':stage===0?pedal?'踩踏':profile.ia?'启动':'接通点火':stage===1?'启动引擎':stage===2?'启动中':stage===3?'松驻车':fixed?alt>.05?trim?'取消配平':'配平':brake?'松刹车':'刹车':'悬停';
   if(!boat&&hold.lastElementChild.textContent!==command){
    set(hold.lastElementChild,command);hold.title=command+' · 空格';hold.setAttribute('aria-label',command)
   }
   const tip=blocked?'退出驾驶，检查发动机和螺旋桨':impact?impact:boat?'静水参考 '+Math.round(driveUnit.top*3.6)+' km/h · 点速度巡航':stage===0?
    pedal?'按住踩踏蓄力，满格后升空':profile.ia?'燃料已装入 · 点击启动': '点下方「接通点火」开启磁电机':
    stage===1?'点击启动引擎 · 保持驻车':stage===2?'引擎正在启动':stage===3?'松开驻车制动再加油门':
    fixed?stall?'失速 · 压低机头恢复空速':alt>.05?'俯仰 '+Math.round(nose)+'°　垂速 '+vertical.toFixed(1)+' m/s':
      brake?'制动中 · 点击松刹车':profile.ia&&throttle<.98?'加到满油门开始滑跑':speed>=rotateSpeed()?'按住抬头离地':'滑跑至约 '+Math.ceil(rotateSpeed()*3.6)+' km/h 再抬头':
    power<.85?'等待动力就绪':alt<.1?'按住上升离地，再向前推':'垂速 '+vertical.toFixed(1)+' m/s';
   if(pedal&&stage===4){
    const b=controls.querySelector('[data-drive=gas]');set(b,'前进')
   }
   set(info,tip);info.classList.toggle('risk',!!impact||stall||blocked);
   const flap=$('flaps');
   const hideFlaps=!fixed||!!profile.ia;
   if(flap.hidden!==hideFlaps)flap.hidden=hideFlaps;
   if(!flap.hidden)set(flap,'襟翼 '+Math.round(flaps*100)+'%')
  }
  function toggleFlaps(){if(!fixed||profile.ia)return;flaps=flaps===0?.5:flaps===.5?1:0;display()}
  $('flaps').onclick=toggleFlaps;
  function pilot(){
   C.position.copy(eye).sub(origin).applyQuaternion(root.quaternion).add(root.position);
   C.fov=C.aspect<1?81:74;C.near=.029;
   C.rotation.set((boat?-.13:-.065)+pitch,Math.PI+yaw,0,'YXZ');
   C.quaternion.premultiply(root.quaternion);
   C.updateProjectionMatrix();sky.position.copy(C.position)
  }
  function indicated(){
   if(boat||profile.ia)return Math.abs(speed);
   return Math.abs(speed*Math.cos(nose*deg)+vertical*Math.sin(nose*deg))
  }
  return {indicated,get charging(){return running&&pedal&&stage===0},configure,prepare,action,advance,place,display,pilot,toggleFlaps,cull:()=>env?.cull(),get power(){return power},get powered(){return stage>=2&&!blocked}}
 })();

 const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'brake'};
 const keyState={left:false,right:false,gas:false,brake:false,raise:false,lower:false};
 function refreshInputs(){
  for(const el of buttons){
   const action=el.dataset.drive;
   keyState[action]=[...inputs.values()].includes(action);
   el.classList.toggle('down',keyState[action]);
  }
  if(keyState.brake||keyState.gas)heldSpeed=0;
  meter()
 }
 function meter(){
  const n=String(Math.round(indicatedKph));if(gauge.textContent!==n)gauge.textContent=n;
  if(profile&&profile.kind!=='boat'){if(running)voyage.display();return}
  if(profile&&running)voyage.display();
  const cruise=heldSpeed>0,txt=roadEdge?'路肩':cruise?'巡航中':'巡航';
  if(hold.lastElementChild.textContent!==txt)hold.lastElementChild.textContent=txt;
  if(hold.getAttribute('aria-pressed')!==String(cruise))hold.setAttribute('aria-pressed',String(cruise));
  controls.classList.toggle('edge',roadEdge)
 }
 const taps=new Set();
 function releaseAll(){taps.clear();inputs.clear();heldSpeed=0;refreshInputs()}
 function stopDriving(park=false){
  const hadMotor=!profile||voyage.powered;
  if(profile)voyage.configure(false);
  else if(running)roadScene(false);
  if(running)travelQuality(false);
  dash.show(false);if(park&&hadMotor)dash.park();
  running=false;indicatedKph=interval=speed=steer=heldSpeed=delta=0;last=0;roadEdge=false;
  releaseAll();update();moveWheels(0)
 }
 function drive(){
  if(viewer.hidden||!seats[key]||running||powerDialog.open)return;
  if(driveUnit.problem){showPower();return}
  if(!first)back();disableSpin();running=true;indicatedKph=interval=0;travelQuality(true);delta=last=0;update();if(profile)voyage.configure(true);else roadScene(true);meter();dash.show(true)
 }
 function cruise(){
  if(!running)return;
  if(profile&&profile.kind!=='boat'){voyage.action();return}
  if(keyState.brake||!profile&&!dash.canCruise)return;
  heldSpeed=heldSpeed?0:speed>1?speed:hull?6:10;meter()
 }
 function release(id,canceled=false){
  if(canceled)taps.delete(id);
  if(inputs.delete(id))refreshInputs()
 }
 function press(id,action){
  if(!running||inputs.has(id))return;
  if(action==='brake'&&!keyState.brake)dash.brake();
  inputs.set(id,action);taps.add(id);refreshInputs()
 }
 function pulse(action){
  const id=Symbol(action);press(id,action);setTimeout(()=>release(id,true),100)
 }
 // When a pedal-powered rotor is charging, either pedal control can be held.
 let pedaling=false;
 hold.addEventListener('pointerdown',e=>{
  pedaling=!!(profile&&voyage.charging&&e.button===0);
  if(!pedaling)return;
  hold.setPointerCapture(e.pointerId);press(e.pointerId,'gas')
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])hold.addEventListener(type,e=>release(e.pointerId,true));
 hold.onclick=e=>{if(pedaling&&e.detail){pedaling=false;return}cruise()};
 controls.addEventListener('contextmenu',e=>e.preventDefault());
 for(const b of buttons){
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0||!running)return;
   e.preventDefault();b.setPointerCapture(e.pointerId);
   press(e.pointerId,b.dataset.drive)
  });
  b.addEventListener('pointerup',e=>{
   // Apply taps that begin and end between two rendered frames.
   const action=inputs.get(e.pointerId);
   if(action&&taps.has(e.pointerId))pulse(action);
   release(e.pointerId,true)
  });
  for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>release(e.pointerId,true));
  b.addEventListener('click',e=>{
   if(e.detail!==0||e.pointerType)return;
   const id='tap-'+b.dataset.drive;press(id,b.dataset.drive);setTimeout(()=>release(id),240)
  })
 }
 function keydown(e){
  if(viewer.hidden||powerDialog.open||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('#carBook[open]')||
    /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||e.target?.isContentEditable)return;
  if(e.code==='Escape'&&running){stopDriving();e.preventDefault();return}
  if(e.code==='KeyC'&&running){if(!e.repeat)cruise();e.preventDefault();return}
  if(running&&!profile&&['KeyQ','KeyE','KeyM'].includes(e.code)){
   e.preventDefault();if(!e.repeat)dash.shift(e.code==='KeyQ'?-1:e.code==='KeyE'?1:0);return
  }
  const airborne=profile&&profile.kind!=='boat';
  if(airborne&&voyage.charging&&e.code==='Space'){
   e.preventDefault();if(!e.repeat)press(e.code,'gas');return
  }
  if(airborne&&running&&['Space','KeyF'].includes(e.code)){
   e.preventDefault();if(!e.repeat){if(e.code==='KeyF')voyage.toggleFlaps();else cruise()}return
  }
  const action=(airborne&&({ArrowUp:'raise',ArrowDown:'lower',KeyI:'raise',KeyK:'lower'})[e.code])||actions[e.code];if(!action)return;
  if(!running&&action!=='gas')return;
  e.preventDefault();if(e.repeat)return;
  drive();if(running)press(e.code,action)
 }
 window.addEventListener('keydown',keydown,true);
 window.addEventListener('keyup',e=>release(e.code,true),true);
 function stopIfDriving(){if(running)stopDriving();else dash.silence();drag=null}
 window.addEventListener('blur',stopIfDriving);
 window.addEventListener('pagehide',stopIfDriving);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopIfDriving()});
 for(const id of ['choose','edit','craftVehicle','part','spin','home','topv','side']){
  $(id)?.addEventListener('click',stopIfDriving,true)
 }
 V.addEventListener('click',e=>{if(e.target.closest('#craftVehicle'))stopIfDriving()},true);
 $('home').addEventListener('click',()=>{resetDrive();moveWheels(0);update()});
 function placeRoad(){
  const sn=Math.sin(heading),cs=Math.cos(heading);
  body.position.set(-lane*cs*.25,0,-lane*sn*.25);body.rotation.y=-heading;
  for(let i=0;i<segments.length;i++)segments[i].position.z=span*(i-1)-(offset-span*Math.floor(offset/span+.5))
 }
 function resetDrive(){
  if(running)stopDriving();
  running=false;lane=heading=steer=offset=speed=dist=delta=last=0;roadEdge=false;releaseAll();
  placeRoad()
 }
 function advance(dt){
  const {left,right,gas,brake}=keyState;
  if(profile){voyage.advance(dt);return}
  const {gear}=dash.gearStep(dt),old=speed;
  const sign=gear<0?-1:gear>0?1:Math.sign(speed);
  const throttle=!brake&&(gas||heldSpeed>0&&Math.abs(speed)<=heldSpeed);
  let v=driveUnit.road(Math.abs(speed),gear,dt,throttle,driveUnit.units[0]);
  if(brake){heldSpeed=0;v=Math.max(0,v-driveUnit.brake*dt)}
  if(heldSpeed&&throttle)v=Math.min(v,heldSpeed);
  speed=sign*v;
  const ds=(old+speed)*.5*dt;
  const axis=(left?1:0)-(right?1:0);
  steer+=(axis-steer)*(1-Math.exp(-dt*(axis?8:12)));
  const angle=.49/(1+.008*speed*speed);
  const yawStep=ds*Math.tan(angle*steer)/wheelbase;
  // Lane steering has a return spring. A held key builds a turn and
  // releasing it settles the car parallel to the road in its new lane.
  let course=T.MathUtils.clamp(heading+yawStep,-.48,.48);
  if(!axis)course*=Math.exp(-Math.abs(ds)*.63);
  const margin=h=>Math.max(0,5.72-halfW*Math.cos(h)-halfL*Math.abs(Math.sin(h)));
  const lateral=lane+ds*Math.sin((heading+course)*.5);
  // Check the swept corners at the kerb. Keep the chassis inside the
  // carriageway without teleporting the driver when the heading changes.
  const max=margin(course);
  if(Math.abs(lateral)>max&&Math.abs(course)>Math.abs(heading)&&lane*axis>=0){
   let a=heading,b=course;
   for(let i=0;i<8;i++){const h=(a+b)/2;if(margin(h)>=Math.abs(lane))a=h;else b=h}
   course=a
  }
  const edge=margin(course);
  roadEdge=Math.abs(lateral)>edge-.008&&((lane>=0&&axis>0)||(lane<=0&&axis<0));
  lane=T.MathUtils.clamp(lateral,-edge,edge);
  if(roadEdge){
   course*=Math.exp(-3.25*dt);
   // Rolling along the shoulder should not stall a heavy motor under throttle.
   const drag=gas?Math.min(Math.abs(speed)*.56,hull?2.25:4.2):5;
   speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*drag);heldSpeed=0
  }
  heading=course;offset+=ds*Math.cos(heading);dist+=ds
 }
 const steerAxis=new T.Vector3(0,1,0),tangent=new T.Vector3();
 function sampleTread(track){
  const {path,n}=track,steps=Math.max(n*4,256);
  track.length=path.getLength();track.steps=steps;
  track.points=Array.from({length:steps+1},(_,i)=>path.getPoint(i/steps));
  track.dirs=Array.from({length:steps+1},(_,i)=>path.getTangent(i/steps));
  // The lower run is stationary relative to the road. Infer the winding
  // per side so mirrored belts and reverse gear also move correctly.
  const floor=Math.min(...track.points.map(p=>p.y));
  let contact=0;
  track.points.forEach((p,i)=>{if(p.y<=floor+.025)contact+=track.dirs[i].z});
  track.sign=contact>0?-1:1
 }
 function moveWheels(turn){
  for(const {o,r,rot,sign,front} of wheels){
   o.quaternion.copy(rot).multiply(q.setFromAxisAngle(axis,sign*dist/r));
   if(front)o.quaternion.premultiply(q.setFromAxisAngle(steerAxis,turn))
  }
  for(const o of tracks){
   const tread=o.userData.tread;
   if(!tread.points)sampleTread(tread);
   const {points,dirs,n,scale,length:len,steps}=tread;
   for(let j=0;j<n;j++){
    const wrap=j/n+tread.sign*dist/len,t=(wrap-Math.floor(wrap))*steps,i=Math.floor(t),f=t-i;
    tangent.lerpVectors(dirs[i],dirs[i+1],f);
    tmp.position.lerpVectors(points[i],points[i+1],f);tmp.rotation.x=-Math.atan2(tangent.y,tangent.z);tmp.scale.copy(scale);tmp.updateMatrix();o.setMatrixAt(j,tmp.matrix)
   }
   o.instanceMatrix.needsUpdate=true
  }
 }
  // The live camera, vehicle and world consume exactly the same time.
 // Never discard a fractional display interval to implement a frame cap.
 let frameAverage=0,carry=0;
 function travelQuality(active){
  frameAverage=carry=0;
  resetGarageSample();
  applyGarageQuality(active);
 }
 function frameTime(raw){
  if(!raw)return 0;
  // Spread isolated long frames over a few renders without changing normal
  // 30/60/90/120/144 Hz timing. Bound backlog after tab or GPU stalls.
  if(!frameAverage)frameAverage=raw;
  const typical=frameAverage;
  frameAverage+=(raw-frameAverage)*.11;

  const elapsed=Math.min(.125,raw+carry);
  const dt=Math.min(elapsed,Math.max(.012,typical*1.55),raw+typical*.16);
  carry=Math.min(.075,elapsed-dt);return dt
 }
 function step(now){
  if(!running||viewer.hidden||!root){weather.step(now);return}
  if($('carBook')?.open){stopDriving();return}
  const dt=frameTime(last?Math.max(0,Math.min(.125,(now-last)*.001)):0);
  last=now;
  weather.step(now,dt);
  if(dt<=0)return;
  if(!profile&&!keyState.gas&&!heldSpeed&&!speed&&!roadEdge&&!keyState.left&&!keyState.right&&Math.abs(steer)<.0005){
   dash.gearStep();dash.step(dt);return
  }
  taps.clear();
  const steps=Math.ceil(dt*90);
  for(let j=0;j<steps;j++){advance(dt/steps);sampleMeter(dt/steps)}
  if(profile)voyage.place(dt);else placeRoad();
  moveWheels(.48*steer/(1+.008*speed*speed));
  dash.step(dt);meter();
  bliss.dirty();dirty=true
 }


 function update(){
  controls.hidden=viewer.hidden||!running;
  const flight=profile&&profile.kind!=='boat';
  V.dataset.route=flight?'air':profile?'sea':'land';
  const caption=(k,label,title)=>{const b=controls.querySelector('[data-drive='+k+']');b.textContent=label;b.title=title};
  caption('raise',profile?.kind==='fixed'?'抬头':'上升','↑ / I');
  caption('lower',profile?.kind==='fixed'?'低头':'下降','↓ / K');
  caption('gas',flight?profile.kind==='fixed'?'加油':profile.kind==='pedal'&&!voyage.powered?'踩踏':'前进':'加速',flight?'W':'W / ↑');
  caption('brake',flight?profile.kind==='fixed'?'收油':'减速':profile?'减速':'刹车',flight?'S':'S / ↓ / 空格');
  $('cruise').title=running?'退出驾驶':'驾驶 · 方向键或 WASD';
  if(!flight){
   $('roadGear').textContent=profile?'航':running?$('roadGear').textContent:'N';
   hold.setAttribute('aria-label','定速巡航');hold.title='定速巡航 · C'
  }
  if(!running){$('flaps').hidden=true;hold.setAttribute('aria-pressed','false')}

  $('cockpit').setAttribute('aria-pressed',String(first));$('chase').setAttribute('aria-pressed',String(!first));
  $('cruise').setAttribute('aria-pressed',String(running));$('cruise').textContent=running?(profile?'退出':'停车'):driveUnit?.problem?'检查动力':'驾驶';
  V.dataset.eye=first?(hull?'periscope':'driver'):'body';
  V.dataset.camera=first?'first':'third';V.dataset.travel=running?'on':'off';dirty=true
 }
 function exit(){
  if(first){C.fov=fov;C.near=.01;C.updateProjectionMatrix();first=false;O.enabled=true;drag=null;update()}
 }
 function disableSpin(){
  auto=O.autoRotate=false;$('spin').classList.remove('on')
 }
 function back(){
  disableSpin();exit();if(profile)view(.22,.59,-1.96);else view(.46,.58,-1.8);update()
 }
 function enter(){
  if(!seats[key])return;
  disableSpin();if(!first)fov=C.fov;
  first=true;O.enabled=false;yaw=0;pitch=0;update()
 }
 $('cockpit').onclick=enter;$('chase').onclick=back;
 $('cruise').onclick=()=>{if(running)stopDriving(true);else drive()};
 const canvas=R.domElement;
 canvas.addEventListener('pointerdown',e=>{
  if(!first||drag)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!first||drag?.id!==e.pointerId)return;
  yaw=T.MathUtils.clamp(yaw-(e.clientX-drag.x)*.005,-.94,.94);
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-.34,.45);
  drag.x=e.clientX;drag.y=e.clientY;orbitUntil=performance.now()+150;dirty=true
 });
 for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(e.pointerId===drag?.id)drag=null});
 function prepare(car,box){
  if(mode===bay)roadScene(false);
  if(running)stopDriving();
  if(key!==car.id){exit();resetDrive();key=car.id}
  profile=travelData.profiles[key]||null;hull=false;
  refreshPower();dash.prepare();
  if(!profile)voyage.prepare();
  const dims=box.getSize(v);
  halfW=dims.x/2;halfL=dims.z/2;wheelbase=T.MathUtils.clamp(dims.z*.53,1.55,4.5);
  wheels=[];tracks=[];update();
  if(!seats[key])return;
  root.traverse(o=>{
   if(o.userData.tread)tracks.push(o);
   if(!o.userData.wheel)return;
   const b=o.geometry.boundingBox,r=b.getSize(v).y*o.scale.y*.5;
   if(r>.06&&Math.abs(b.getCenter(v).y)<r*.34)wheels.push({o,r,rot:o.quaternion.clone(),sign:v.copy(axis).applyQuaternion(o.quaternion).x>=0?1:-1})
  });
  const axle=Math.max(...wheels.map(w=>w.o.position.z));
  for(const wheel of wheels)wheel.front=wheel.o.position.z>=axle-.12;
  moveWheels(0);
  if(profile){voyage.prepare(box);update();return}
  eye.fromArray(seats[key]);
  hull=key.startsWith('qmp_')&&!/humvee|ural|gaz|brdm2|btr80|varta2|maxxpro|sprutb/.test(key)||key.endsWith(':ft17');
  eye.y+=key.endsWith(':quad')||key.endsWith(':silver')?.9:/humvee/.test(key)?.78:.86;
  eye.z+=.18;
  if(/brdm2|btr80/.test(key)){eye.z+=.34;eye.y+=.012}
  if(/maxxpro/.test(key))eye.y-=.06;
  if(hull){eye.y=box.max.y+.10;eye.z=Math.min(eye.z-.74,box.max.z-1.4)}
  eye.add(root.position);
  update();
  $('cockpit').title=hull?'装甲车顶部观察位':'驾驶座 · 拖动环顾'
 }
 function camera(){
  if(running&&mode===air&&S.fog)S.fog.density=.0048;
  if(!first){
   const near=running?Math.min(profile?.24:.16,C.position.distanceTo(O.target)*.028):.01;
   if(C.near!==near){C.near=near;C.updateProjectionMatrix()}
  }
  if(profile){if(first)voyage.pilot();if(running)voyage.cull();return}
  if(!first)return;
  C.position.copy(eye);
  C.fov=C.aspect<1?80:72;C.near=.037;
  C.rotation.set((hull?-.39:/humvee|brdm2|btr80|maxxpro/.test(key)?-.068:-.14)+pitch,Math.PI+yaw,0,'YXZ');
  C.updateProjectionMatrix();sky.position.copy(C.position)
 }
 function visible(active){
  viewer.hidden=!(active&&seats[key]);
  powerBtn.hidden=viewer.hidden;
  controls.hidden=viewer.hidden||!running;
  if(active&&running&&profile)$('bayBtn').textContent=(profile.kind==='boat'?'海上航线':'机场航线')+' ▾';
  if(viewer.hidden)dash.silence();
  if(viewer.hidden&&(first||running)){
   stopDriving();if(first){exit();view()}update()
  }
 }
 return {align,prepare,visible,step,camera,exit,get driving(){return running},get first(){return first}}
})();

/*drive-end*/
function setBay(){
 let active=inBay
 O.maxPolarAngle=active?Math.PI*.5:Math.PI
 if(active&&root&&C.position.y<mode.position.y+.08){
  C.position.y=mode.position.y+.08;C.lookAt(O.target)
 }
for(let g of [bay,air,sea])g.visible=active&&mode===g
 sky.visible=active;reflectDirty=true;sky.position.copy(C.position);sky.scale.setScalar(Math.min(1400,rad*110))
 key.visible=active;R.shadowMap.enabled=active;depot.update(active);if(active&&wasActive!==active)bliss.dirty();wasActive=active
 
$('bayBtn').textContent=(!inBay?'纯色背景':mode===air?'机场停机坪':mode===sea?'海港水面':road.driving?'城市公路':'维修车库')+' ▾'
 road.visible(active);if(ring)ring.visible=!inBay
 if(active!==weatherActive){weatherActive=active;weather.scene(active)}
}
let weatherActive=null
function park(y,box){
 let car=cars[cur]
 mode=car.group==='船只'?sea:car.group.endsWith('飞机')?air:bay
 depot.build(mode);road.prepare(car,box);weather.fit(box);key.color.set(mode===bay?0xffd392:0xffebc3);mode.position.y=y;occlusion()
 if(mode===sea)mode.position.y+=rad*({starfish:.25,corallum:.24,corallum_police:.24,fisker_type_a:.224,fisker_type_b:.224}[car.id.split(':')[1]]||.2)
 root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=!o.userData.noRotorShadow;bliss.shade(o.material)}})
 bliss.fit(new T.Vector3(0,0,0),Math.max(rad,mode.scale.x*.72)*4.3);setLight()
 Object.assign(key.shadow.camera,{left:-rad*4,right:rad*4,top:rad*4,bottom:-rad*4,near:.01,far:rad*10});key.shadow.camera.updateProjectionMatrix()
 weather.scene(inBay);setBay()
}
$('bayBtn').onclick=()=>{inBay=!inBay;setBay();dirty=true}
function setupGarageQuality() {
    const controls = document.createElement('div');
    controls.id = 'garage-settings';
    const picker = document.createElement('select');
    picker.id = 'garage-quality';
    picker.setAttribute('aria-label','画质');
    picker.title = '自动根据帧率调节，手动选择后固定画质';
    picker.add(new Option('画质：自动','auto'));
    for (const quality of [...garageQuality].reverse()) {
        picker.add(new Option('画质：' + quality.name,quality.id));
    }
    const style = document.createElement('style');
    style.textContent = `
        #garage-settings{position:absolute;top:10px;right:10px;z-index:2;display:grid;grid-auto-flow:column;gap:7px;pointer-events:none}
        #garage-settings > *{position:static;pointer-events:auto;min-height:30px}
        #garage-settings #garage-quality{font-size:12px;padding:5px 6px;border:1px solid #fff4;background:var(--dusk,#172121db);color:var(--beam,#fff6df)}
        #garage-settings #garage-quality option{background:#18242c;color:#fff6df}
        #garage-settings #garage-quality:focus-visible{outline:2px solid var(--tone,#ffb970)}
        body.working #garage-quality{display:none}
        #viewer[data-travel=on] #garage-settings{grid-template-columns:auto;grid-auto-flow:row;justify-items:end}
        #viewer[data-travel=on] #garage-quality{grid-row:2;grid-column:1}
        @media (max-width:850px){
            #garage-settings{top:7px;right:7px;gap:5px}
            #garage-settings #garage-quality{font-size:11px;padding:5px 2px}
        }
        @media (max-width:540px),(min-width:851px) and (max-width:910px){
            #garage-settings{grid-auto-flow:row;grid-template-columns:auto auto}
            #garage-settings #garage-quality{grid-row:2;grid-column:2}
        }`;
    document.head.append(style);
    controls.append(picker,$('photoTime'),$('bayBtn'));
    V.append(controls);

    const key='atlas-garage-quality';
    try {
        const saved=localStorage.getItem(key);
        if(saved && chooseGarageQuality(saved)) picker.value=saved;
    } catch {}
    picker.addEventListener('change',()=>{
        try { localStorage.setItem(key,picker.value); } catch {}
    });
    // A delayed response must not overwrite a selection the player already made.
    function restore(e) {
        if (e.source !== parent || e.data?.kind !== 'atlas-quality-saved') return;
        window.removeEventListener('message',restore);
        if (chooseGarageQuality(e.data.value)) picker.value = e.data.value;
    }
    picker.addEventListener('change',()=>{
        window.removeEventListener('message',restore);
        if (chooseGarageQuality(picker.value)) parent.postMessage({kind:'atlas-quality-set',value:picker.value},'*');
        // Driving hotkeys ignore focused form fields.
        if (road.driving) picker.blur();
    });
    window.addEventListener('message',restore);
    parent.postMessage({kind:'atlas-quality-get'},'*');
}

// Optional local readout. Do not run a second animation loop or query the GPU.
let fpsTimer = 0, fpsFrames = 0;
{
    const badge = document.createElement('span');
    badge.id = 'atlas-fps';
    badge.style.cssText = 'position:absolute;left:10px;bottom:54px;z-index:5;pointer-events:none;padding:4px 7px;background:#09111ddb;color:#baf8c6;font-size:12px;line-height:1.3;white-space:nowrap';
    const version = new URLSearchParams(location.search).get('atlasf')?.slice(0,6) || 'local';
    let since;
    function resetMeter() {
        clearInterval(fpsTimer);
        fpsTimer = fpsFrames = 0;
        if (!badge.isConnected || document.hidden) return;
        badge.textContent = 'FPS … · ' + version;
        since = performance.now();
        fpsTimer = setInterval(() => {
            const now = performance.now();
            const rate = (fpsFrames * 1000 / (now - since)).toFixed(1);
            const quality = garageQuality[tier];
            const car = Math.round(100*(road.driving?quality.drive:quality.car));
            const scene = inBay && !road.driving ? Math.round(100*quality.scene) : car;
            badge.textContent = 'FPS ' + rate + ' · ' + quality.name + ' · ' + car + '% / ' + scene + '% · ' + version + (softwareGPU ? ' · SW' : '');
            since = now;
            fpsFrames = 0;
        },1000);
    }
    function toggleMeter() {
        if (badge.isConnected) badge.remove();
        else V.append(badge);
        resetMeter();
    }
    document.addEventListener('visibilitychange',resetMeter);
    window.addEventListener('garage-rendered',resetMeter);
    window.addEventListener('keydown',e => {
        if (e.code === 'KeyP' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat
            && !e.target.isContentEditable && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) toggleMeter();
    });
    // The status panel passes pointer events through to the orbit controls.
    let taps = 0, firstTap = 0;
    V.addEventListener('pointerdown',e => {
        if (!e.isPrimary || e.button !== 0) return;
        // Orbit controls suppress native focus in the nested garage frame.
        if (e.target === renderCanvas) window.focus();
        const r = $('status').getBoundingClientRect();
        if (e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom) {
            taps = 0;
            return;
        }
        if (e.timeStamp - firstTap > 1000) taps = 0;
        if (!taps) firstTap = e.timeStamp;
        if (++taps === 3) {
            taps = 0;
            toggleMeter();
        }
    },{capture:true,passive:true});
}

setupGarageQuality();
let orbitActive=false, orbitUntil=0;
O.addEventListener('start',()=>{orbitActive=true});
O.addEventListener('end',()=>{orbitActive=false});
O.addEventListener('change',()=>{
    if(orbitActive)orbitUntil=performance.now()+150;
    // Updating the entire toolbar on every pointer event forces unnecessary layout.
    if(inBay && root && C.position.y<mode.position.y+.08){
        C.position.y=mode.position.y+.08;
        C.lookAt(O.target);
    }
    sky.position.copy(C.position);
    reflectDirty=true;
});
function updateOrbitQuality(now){
    const moving=road.driving || auto || now<orbitUntil;
    cameraMoving=moving;
    adaptGarage(now,moving);
    const light=moving || tier>0;
    if(light===atlasOrbit.value)return;
    atlasOrbit.value=light;
    dirty=true;
    reflectDirty=true;
}

let points=[];function view(x=1.18,y=.409,z=1.34){road.exit();let v=new T.Vector3(x,y,z);C.position.copy(v.normalize().multiplyScalar(rad*1.15/Math.sin(Math.atan(Math.tan(C.fov*Math.PI/360)*Math.min(1,C.aspect)))));O.target.set(0,0,0);O.maxDistance=rad*15;O.minDistance=rad*.1;O.update();if(points.length){let u=new T.Vector3(1,0,0).applyQuaternion(C.quaternion),w=new T.Vector3(0,1,0).applyQuaternion(C.quaternion),f=C.position.clone().normalize(),tan=Math.tan(C.fov*Math.PI/360),d=0;for(let p of points)d=Math.max(d,p.dot(f)+(innerWidth<850?1.066:1.19)*Math.max(Math.abs(p.dot(u))/C.aspect,Math.abs(p.dot(w)))/tan);if(inBay&&mode===bay)d=Math.max(d,Math.max(1.78,2.16/C.aspect)/tan);C.position.copy(f.multiplyScalar(d));O.update()}dirty=true}
function size(){let w=Math.max(1,V.clientWidth),h=Math.max(1,V.clientHeight);const old=C.aspect;R.setDrawingBufferSize(w,h,garageRatio(w,h,road.driving));C.aspect=w/h;C.updateProjectionMatrix();
 if(road.first){dirty=true;return}
 if(!root)view();
 else{
  const f=C.position.clone().sub(O.target).normalize(),u=new T.Vector3(1,0,0).applyQuaternion(C.quaternion),v=new T.Vector3(0,1,0).applyQuaternion(C.quaternion);
  function frame(aspect){
   const tan=Math.tan(C.fov*Math.PI/360);
   let d=inBay&&mode===bay?Math.max(1.78,2.16/aspect)/tan:0;
   for(const p of points)d=Math.max(d,p.dot(f)+1.11*Math.max(Math.abs(p.dot(u))/aspect,Math.abs(p.dot(v)))/tan);
   return Math.max(.01,d)
  }
  const ratio=frame(C.aspect)/frame(old);
  C.position.sub(O.target).multiplyScalar(ratio).add(O.target);O.update();setBay();dirty=true
 }}
new ResizeObserver(()=>{if(V.clientWidth&&V.clientHeight)size()}).observe(V);size()
O.addEventListener('change',()=>dirty=true)
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||document.querySelector('#carBook[open]'))return;
 if(mountGuide?.animate(now)!==false)road.step(now);/*synchronized travel*/
 if(auto)O.update(); updateOrbitQuality(now);
 if(dirty){draw();dirty=false}
}
requestAnimationFrame(loop)
const storage='garage-kit-v2';let kits={},pageRows=[],pendingFocus='',historyStack=[],currentSkin=0,focusPoints={},lastCar=-1
try{kits=JSON.parse(localStorage.getItem(storage)||'{}')||{}}catch{}
const names={ground_wheel:'车轮',ground_tread:'履带',ground_maxpro_wheel:'车轮',ground_pontoon:'浮筒',seat:'座椅',generic_ornament_mirror:'后视镜挂件',generic_ornament_grille:'格栅装饰',generic_dashornament:'仪表台摆件',generic_steeringwheel:'方向盘',generic_sign_window:'车窗标牌',generic_bumpersticker:'保险杠贴花',interactable_crate:'货箱',interactable_barrel:'储罐',generic_kustararmor:'附加装甲',generic_cumshot:'伪装网',generic_cumshot2:'附加伪装网',propeller_rotor:'旋翼',propeller:'螺旋桨',ground_skid_helicopter:'直升机滑橇',ground_skid:'滑橇'}
const special={keeperroofrack:'车顶行李架',keeper_bullbar:'前防撞杠',scoutbedpickup:'皮卡货斗',scouthardtop:'硬顶车篷',scoutpickuproof:'皮卡顶篷',gloveboxscout:'手套箱',wheellarge:'大号车轮',wheelsmall:'小号车轮',wheelmedium:'中号车轮',wheelhuge:'重型车轮',wheelvintage:'复古车轮',wheeloffroad:'越野车轮',crate:'储物箱',brigbedtanker:'油罐车厢',brigbedbox:'封闭货厢',brigbedflat:'平板货台',brigbeddump:'自卸货斗',brigbedstake:'栏板车厢',brigbedlogs:'原木货架',brigbedtransport:'运输车厢'}
function partName(k){if(!k)return '未安装';let p=parts[k];if(p.cn)return p.cn;let s=special[p.base.split(':')[1]];return s?s+' · '+p.name:p.name}
function label(s){let t=s.types[0],k=parts[s.opts[0]].base.split(':')[1];return s.spare?'备用轮胎':special[k]&&t==='generic'?special[k]:names[t]||(t.startsWith('engine')?'发动机':t.includes('turret')?'炮塔 / 挂架':t.startsWith('gun')?'挂载件':t.startsWith('ground')?'行走部件':k.startsWith('brigbed')?'车厢':s.opts.length==1?partName(s.opts[0]):'选配件')}
function persist(){try{localStorage.setItem(storage,JSON.stringify(kits));$('saved').textContent='已保存到本机'}catch{$('saved').textContent='仅本次有效'}}
function kit(){let c=cars[cur];return kits[c.id]??={}}
/* MTS mount filter */
const compatibleSlots=window.WZModelData.compatibleSlots;
function compatibleSet(k,list){
 return (list||[]).flatMap(s=>{
  const rule=compatibleSlots[k+'/'+s.i];
  if(!rule)return [s];
  let [opts,fixed]=rule;
  if(fixed)opts=s.sel?[s.sel]:[];
  if(!opts.length)return [];
  return [{...s,opts,fixed,sel:opts.includes(s.sel)?s.sel:''}]
 })
}
for(const c of cars)if(c.slots)c.slots=compatibleSet(c.id,c.slots);
for(const k of Object.keys(mounts))mounts[k]=compatibleSet(k,mounts[k]);
function slotAllowed(row){
 return !row.s.fixed&&row.s.opts.length>0&&row.s.rules.every(n=>n<1||!row.by[n]||row.by[n].id)&&
 !row.list.some(a=>a!==row&&a.id&&(a.s.rules.includes(-row.s.i)||row.s.rules.includes(-a.s.i)||
 a.s.types[0]===row.s.types[0]&&a.s.p.every((v,i)=>Math.abs(v-row.s.p[i])<.001)))
}
function resolve(c){
 pageRows=[]
 function level(slots,prefix='',depth=0,parents=[]){
 let by={},rows=slots.map(s=>{let key=prefix+s.i,id=kit()[key]??(s.sel||((c.group.endsWith('飞机')&&s.types.some(t=>t.startsWith('engine_'))&&s.opts.length===1)?s.opts[0]:''));/*travel-bind*/if(s.fixed||id&&!s.opts.includes(id)){
   delete kit()[key];id=s.sel||''
  }let row={s,key,id,depth,prefix};by[s.i]=row;return row})
 for(const row of rows){row.list=rows;row.by=by}
 for(const row of [...rows].sort((a,b)=>Number(b.s.fixed)-Number(a.s.fixed))){
  if(!row.id||row.s.fixed)continue;
  for(const old of rows)if(old!==row&&old.id&&(old.s.fixed||old.s.i<row.s.i)&&
   (old.s.rules.includes(-row.s.i)||row.s.rules.includes(-old.s.i)||
   old.s.types[0]===row.s.types[0]&&old.s.p.every((p,j)=>Math.abs(p-row.s.p[j])<.001))){
    row.id='';if(Object.hasOwn(kit(),row.key))kit()[row.key]='';break
   }
 }
 for(let pass=0;pass<rows.length;pass++){
  let changed=false;
  for(const row of rows)if(row.id&&!row.s.fixed&&row.s.rules.some(n=>n>0&&by[n]&&!by[n].id)){
   row.id='';delete kit()[row.key];changed=true
  }
  if(!changed)break
 }
 for(let row of rows){pageRows.push(row)
 if(row.id&&depth<3){let p=parts[row.id];if(!parents.includes(p.base))row.children=level(mounts[p.base]||[],row.key+'/',depth+1,[...parents,p.base])}}
 return rows
 }
 const resolved=level(c.slots||[]),keys=new Set(pageRows.map(r=>r.key));
 for(const k of Object.keys(kit()))if(/^\d/.test(k)&&!keys.has(k)&&!(['oamp:ecoline','oamp:vwbus'].includes(c.id)&&k==='5'))delete kit()[k];
 return resolved
}
function selectPart(row,id,all=false){
 if(!row||all&&!id||!pageRows.includes(row)||row.s.fixed||id&&(!slotAllowed(row)||!row.s.opts.includes(id)))return
 let chosen=kit(),old={...chosen},msg=[]
 function change(r,key){
  if(r.id===key)return
  if(r.s.fixed)throw Error('该安装位为固定部件')
  if(r.id&&parts[r.id]?.base!==parts[key]?.base)for(let k in chosen)if(k.startsWith(r.key+'/'))delete chosen[k]
  chosen[r.key]=key;r.id=key
 }
 function install(r,key){
  if(key)for(let n of r.s.rules)if(n>0&&r.by[n]&&!r.by[n].id)throw Error('请先安装 '+r.prefix+n+' 号位的'+label(r.by[n].s))
  for(let a of r.list)if(a!==r&&a.id&&key&&(a.s.rules.includes(-r.s.i)||r.s.rules.includes(-a.s.i)||a.s.p.every((n,i)=>Math.abs(n-r.s.p[i])<.001)&&a.s.types[0]===r.s.types[0])){
   msg.push(a.key);change(a,'')
  }
  change(r,key)
  for(let a of r.list)if(a.id&&a.s.rules.some(n=>n>0&&r.by[n]&&!r.by[n].id)){msg.push(a.key);change(a,'')}
 }
 try{
 if(all){for(let a of row.list)if(a.s.types[0]===row.s.types[0]&&!a.s.spare&&slotAllowed(a)&&(!id||a.s.opts.includes(id)))install(a,id)}
 else install(row,id)
 }catch(e){kits[cars[cur].id]=old;resolve(cars[cur]);drawPanel();$('saved').textContent=e.message;return}
 historyStack.push(old);attached=true;$('part').classList.add('on');persist()
 if(!msg.length&&id&&mounts[parts[id].base]?.length)$('saved').textContent='已安装 · 返回全部位置查看子配件';if(msg.length)$('saved').textContent='已联动拆下 '+msg.join('、')+' 号位 · 可撤销'
 load(cur,currentSkin,true)
}
let picker='',savedScroll=0
function art(k){
 let p=parts[k],src=asset(previews[k])||(p.icon?'data:image/png;base64,'+p.icon:'')
 if(src){let img=new Image();img.src=src;img.alt=partName(k);img.loading='lazy';return img}
 let elem=document.createElement('div');elem.className='symbol'
 let paths=p.kind.startsWith('engine')?'M5 11h9V6h12v5h4v4h4v13h-8l-3 4H12l-3-5H5z M1 14v11 M16 2h8 M21 12l-6 9h8l-4 8':p.kind.includes('crate')?'M3 9h30v22H3zM3 15h30M11 8V5h14v3M14 14v5h8v-5':'M18 3l14 8v15l-14 8-14-8V11zM4 11l14 8 14-8M18 19v15'
 elem.innerHTML='<svg width="34" height="34" viewBox="0 0 36 36"><path d="'+paths+'" fill="none" stroke="#bdd4c7" stroke-width="2" stroke-linejoin="round"/></svg><small>功能件 · 无独立外观</small>'
 return elem
}
function makeBtn(name,cb){let e=document.createElement('button');e.textContent=name;e.onclick=cb;return e}
function drawPanel(){
 let box=$('mountList'),scroll=box.scrollTop,frag=document.createDocumentFragment()
 /* available slots */
 const available=pageRows.filter(slotAllowed);
 $('total').textContent=available.filter(a=>a.id).length+' / '+available.length+' 已装'
 $('edit').hidden=$('edit').disabled=!available.length;
 if(!available.length&&!$('toolbox').hidden)$('close').click()
 $('undo').disabled=!historyStack.length
 let selected=pageRows.find(a=>a.key===picker&&slotAllowed(a))
 if(!selected)picker=''
 $('used').parentElement.hidden=!!picker
 function insert(row,id){
 let el=document.createElement('div');el.className='pCard'+(row.depth?' child':'')
 let head=document.createElement('div');head.className='pHead'
 head.textContent=selected?(row.s.fixed?'固定件':id===row.id?'已装配':'点击安装'):(row.key+' · '+(row.s.fixed?'固定件':row.id?'已装':'可选 '+row.s.opts.length))
 if(!selected)head.append(makeBtn('定位',()=>locate(row.key)))
 el.append(head)
 let pick=makeBtn('',()=>{
  if(!selected){savedScroll=box.scrollTop;picker=row.key;drawPanel();box.scrollTop=0}
  else if(id!==row.id&&!row.s.fixed)selectPart(row,id)
 })
 pick.className='pPick'+(selected&&id===row.id?' active':'')
 pick.dataset.key=row.key;pick.dataset.id=id;pick.title=parts[id].name+' · '+id
 let labelEl=document.createElement('strong');labelEl.textContent=partName(id)
 pick.append(art(id),labelEl)
 if(!selected){
 let slot=document.createElement('small');slot.textContent=label(row.s)+(row.s.fixed?' · 固定':'');pick.append(slot)
 }else if(parts[id].cn){let sub=document.createElement('small');sub.textContent=parts[id].name;pick.append(sub)}
 el.append(pick);frag.append(el)
 }
 if(selected){
 let h=document.createElement('div');h.className='actions'
 let b=makeBtn('‹ 全部位置',()=>{picker='';drawPanel();box.scrollTop=savedScroll});b.id='backSlots';h.append(b)
 h.append(makeBtn('定位',()=>locate(selected.key)))
 if(!selected.s.fixed&&selected.id){let off=makeBtn('拆下',()=>selectPart(selected,''));off.id='takeOff';h.append(off)}
 if(selected.id&&!selected.depth&&!selected.s.spare&&selected.s.types[0].includes('wheel')&&
  selected.list.some(a=>a!==selected&&slotAllowed(a)&&!a.s.spare&&a.s.types[0]===selected.s.types[0]&&a.id!==selected.id&&a.s.opts.includes(selected.id)))h.append(makeBtn('应用整组',()=>selectPart(selected,selected.id,true)))
 if(selected.children?.some(slotAllowed)){let sub=makeBtn('子配件',()=>{let key=selected.children.find(slotAllowed).key;picker='';$('used').checked=false;drawPanel();box.querySelector('[data-key="'+key+'"]')?.scrollIntoView({block:'center'})});h.append(sub)}
 let t=document.createElement('div');t.textContent=selected.key+' 号位 · '+label(selected.s)+'　'+selected.s.opts.length+' 款';h.append(t);frag.append(h)
 for(let id of selected.s.opts)insert(selected,id)
 }else{
 let rows=pageRows.filter(a=>slotAllowed(a)&&(!$('used').checked||a.id))
 function priority(a){let s=a.s;return s.types.some(t=>/turret|^generic$|kustar|cumshot|^propeller/.test(t))?0:s.types[0].startsWith('ground')?1:3}
 let order=rows.filter(a=>!a.depth).sort((a,b)=>priority(a)-priority(b))
 for(let r of order)insert(r,r.id||r.s.opts[0])
 for(let r of rows.filter(a=>a.depth))insert(r,r.id||r.s.opts[0])
 }
 box.replaceChildren(frag);box.scrollTop=scroll;mountGuide?.changed()
 if(!frag.childNodes.length&&!box.children.length){let p=document.createElement('p');p.className='actions';p.textContent=!pageRows.length?'独立飞行器模型，暂无 MTS 装配位。':'暂无已装配件';box.append(p)}
}
let mark
function locate(k){
 if(!focusPoints[k])return
 let {parent,p}=focusPoints[k],v=parent.localToWorld(new T.Vector3(...p)),dir=C.position.clone().sub(O.target).normalize()
 O.target.copy(v);C.position.copy(v).addScaledVector(dir,Math.max(2.8,rad*.87));O.update()
 if(!mark){mark=new T.Mesh(new T.SphereGeometry(.08,16,12),new T.MeshBasicMaterial({color:0xbff576,depthTest:false,transparent:true}));mark.renderOrder=100;S.add(mark)}
 weather.track(v);mark.visible=true;mark.position.copy(v);clearTimeout(mark.timer);mark.timer=setTimeout(()=>{mark.visible=false;dirty=true},1500);dirty=true
}
$('undo').onclick=()=>{if(historyStack.length){kits[cars[cur].id]=historyStack.pop();persist();load(cur,currentSkin,true)}}
$('reset').onclick=()=>{historyStack.push({...kit()});kits[cars[cur].id]={};persist();attached=true;$('part').classList.add('on');load(cur,currentSkin)}
$('used').onchange=drawPanel
$('edit').onclick=()=>{let open=$('toolbox').hidden;$('toolbox').hidden=!open;$('edit').classList.toggle('on',open)}
$('close').onclick=()=>$('edit').click()
function compose(rows,v){
 let result=[]
 for(let row of rows){
  if(!row.id)continue
  let a=row.s,p=parts[row.id],children=compose(row.children||[],v)
  result.push({...a,m:p.m,t:p.t,children,key:row.key,childRows:row.children||[]})
 }
 return result
}

async function load(i,s=0,preserve=false){
 if(mark)mark.visible=false
 let stay=preserve&&lastCar===i
 if(lastCar!==i){picker='';$('mountList').scrollTop=0;historyStack=[];$('saved').textContent='更改自动保存 · 冲突位自动拆下';$('used').checked=false}
 lastCar=i;currentSkin=s;focusPoints={};const anchors={};window.readyModel=-1
 
 const no=++seq;cur=i;let c=cars[i],v=c.skins[s];$('status').textContent='正在载入…'
 selected(i,s);let rows=resolve(c);drawPanel();let mounted=compose(rows,v)
 $('title').textContent=c.title;$('tag').textContent=c.group+'   /   '+c.id;$('navsel').value=i
 $('list').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.value===i))
 $('skin').replaceChildren(...c.skins.map((v,j)=>new Option((j+1)+' · '+v[0],j)));$('skin').value=s
 let cache={},mats={},model=new T.Group(),extras=new T.Group();model.add(extras)
 async function mesh(m,t){
 let a=cache[m]??=(async()=>{let raw=Uint8Array.from(atob(await getData(geom[m])),z=>z.charCodeAt(0)),ds=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),f=new Float32Array(await new Response(ds).arrayBuffer()),p=[],u=[];for(let i=0;i<f.length;i+=5){p.push(f[i],f[i+1],f[i+2]);u.push(f[i+3],f[i+4])}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();g.computeBoundingBox();return g})()
 let b=mats[t]??=(async()=>{let map=await new T.TextureLoader().loadAsync('data:image/png;base64,'+await getData(tex[t]));map.encoding=T.sRGBEncoding;map.magFilter=T.NearestFilter;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.NearestMipmapLinearFilter;map.anisotropy=1;return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.36})})()
 return new T.Mesh(await a,await b)}
 async function add(a,parent){
 let obj=await mesh(a.m,a.t||v[2]);road.align(obj,c.id,a.m);if(a.types?.some(t=>t.startsWith('propeller')))obj.userData.rotor=true;if(!a.spare&&a.types?.some(n=>n.includes('wheel')))obj.userData.wheel=true;if(a.m.endsWith('/invisible.obj')){obj.userData.mountOnly=true;obj.layers.disableAll()}obj.position.fromArray(a.p);obj.rotation.set(...a.r.map(u=>u*Math.PI/180),'YXZ');obj.scale.fromArray(a.s)
 if(a.path){let pts=a.path.map(p=>new T.Vector3(...p)),path=new T.CurvePath();pts.forEach((p,i)=>path.add(new T.LineCurve3(p,pts[(i+1)%pts.length])));let z=obj.geometry.boundingBox.getSize(new T.Vector3()).z,n=Math.min(210,Math.max(5,Math.round(path.getLength()/z))),batch=new T.InstancedMesh(obj.geometry,obj.material,n)
 for(let j=0;j<n;j++){let t=j/n,d=path.getTangent(t);obj.position.copy(path.getPoint(t));obj.rotation.x=-Math.atan2(d.y,d.z);obj.updateMatrix();batch.setMatrixAt(j,obj.matrix)}batch.userData.tread={path,n,scale:obj.scale.clone()};batch.frustumCulled=false;parent.add(batch);return}
 parent.add(obj);for(let row of a.childRows||[])anchors[row.key]={parent:obj,p:row.s.p};await Promise.all(a.children.map(child=>add(child,obj)))
 }
 function clear(g){if(!g)return;S.remove(g);g.traverse(x=>{x.geometry?.dispose();x.material?.map?.dispose();x.material?.dispose();if(x.isInstancedMesh)x.dispose?.()})}
 try{
 let main=await mesh(v[1],v[2]);road.align(main,c.id,v[1]);model.add(main);if(no!==seq){clear(model);return}for(let row of rows)anchors[row.key]={parent:model,p:row.s.p}
 let flags=(layers[v[1]]||[]).filter(([n])=>Boolean(attached&&rows.find(a=>a.s.i===Math.abs(n))?.id)===(n>0))
 await Promise.all(flags.map(async ([n,m])=>{let obj=await mesh(m,v[2]);model.add(obj)}))
 await Promise.all([...c.parts,...mounted].map(p=>add(p,extras)));if(no!==seq){clear(model);return}
 clear(root);clear(ring);root=model;focusPoints=anchors;group=extras;extras.visible=attached
 let box;if(c.group==="船只"){box=new T.Box3();model.updateMatrixWorld(true);model.traverse(x=>{if(x.isMesh&&!x.isInstancedMesh)box.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))})}else box=parkedBounds(model)
 let center=box.getCenter(new T.Vector3());root.position.copy(center).multiplyScalar(-1);S.add(root)
 points=[];model.traverse(x=>{if(x.isMesh&&!x.isInstancedMesh&&!x.userData.mountOnly){let b=x.geometry.boundingBox; for(let j=0;j<8;j++)points.push(new T.Vector3(...[0,1,2].map(k=>(j&(1<<k)?b.max:b.min).getComponent(k))).applyMatrix4(x.matrixWorld).sub(center))}});rad=box.getSize(new T.Vector3()).length()*.47
 ring=new T.GridHelper(rad*5,36,0x859399,0x809397);ring.material.transparent=true;ring.material.opacity=.09;ring.position.y=box.min.y-center.y-.03;S.add(ring);park(box.min.y-center.y-(c.group==="船只"?.006*rad:0),box)
 $('status').textContent=String(visibleCars.indexOf(i)+1).padStart(3,'0')+' / '+visibleCars.length+'　·　'+c.skins.length+' 种外观';$('status').append(document.createElement('br'),weather.dimensions());$('status').title='当前模型外接尺寸，含显示中的配件，单位为方块'
 $('info').textContent=v[1].replace(/bbmodel\d+$/,'bbmodel')+'　｜　'+(c.slots?'可组装':'独立飞行器')+' · 共 '+(c.parts.length+mounted.length)+' 个附加组件'
 if(c.id==='oamp:ecoline')$('info').textContent='Ecoline · 模组原贴图包含未上色的彩色分区'
 if(!stay&&!road.first)view();setBay();draw();dirty=false;window.readyModel=i;window.dispatchEvent(new Event("garage-rendered"));$('fallback').hidden=true;return rad
 }catch(err){clear(model);if(no!==seq)return -1;showFallback(i,'模型加载失败，显示预览图');console.error(err);return -1}}
function filter(initial=false){
 ids=visibleCars.filter(i=>{let c=cars[i];return (!$('cat').value||c.group===$('cat').value)&&[c.title,c.id,...c.skins.map(a=>a[0])].join(' ').toLowerCase().includes($('q').value.trim().toLowerCase())})
 $('num').textContent=ids.length+' / '+visibleCars.length+' 个载具配置'
 $('list').replaceChildren(...ids.map(i=>{let c=cars[i],b=document.createElement('button');b.value=i;b.textContent=c.title;let icon=new Image();icon.loading='lazy';icon.src=asset(thumbs[i]);b.prepend(icon);let sub=document.createElement('small');sub.textContent=c.id.split(':')[1]+'  /  '+c.skins.length+' 款';b.append(sub);b.onclick=()=>load(i);return b}))
 $('navsel').replaceChildren(...ids.map(i=>new Option(cars[i].title+' · '+cars[i].id.split(':')[1],i)));if(ids.length){
  const n=initial===true&&ids.includes(startCar)?startCar:ids[0];load(n,initial===true?startSkin:0)
  if(initial===true)$('list').querySelector('.on')?.scrollIntoView({block:'nearest'})
 }else $('status').textContent='没有匹配项 · 仍显示上一辆' 
}
for(let v of new Set(visibleCars.map(i=>cars[i].group)))$('cat').add(new Option(v,v))
$('cat').onchange=$('q').oninput=filter;$('navsel').onchange=e=>load(+e.target.value);$('skin').onchange=e=>load(cur,+e.target.value,true)
for(let a of [-1,1])$(a<0?'prev':'next').onclick=()=>{if(!ids.length)return;load(ids[(ids.indexOf(cur)+a+ids.length)%ids.length]);$('list').querySelector('.on')?.scrollIntoView({block:'nearest'})}
$('home').onclick=()=>view();$('side').onclick=()=>view(1,0,0);$('topv').onclick=()=>view(0,1,.00001);$('part').onclick=()=>{attached=!attached;if(group)group.visible=attached;load(cur,currentSkin,true);$('part').classList.toggle('on',attached);dirty=true}
$('spin').onclick=()=>{if(road.first)view();auto=!auto;O.autoRotate=auto;$('spin').classList.toggle('on',auto)}
$('snap').onclick=()=>{draw();let a=document.createElement('a');a.download=cars[cur].title+'.png';a.href=R.domElement.toDataURL();a.click()};
$('q').setAttribute('aria-label','按车型、涂装或模组 ID 搜索');
$('skin').addEventListener('change',()=>drawer(false));
$('edit').addEventListener('click',()=>{
 drawer(false);document.body.classList.toggle('working',!$('toolbox').hidden)
});
$('snap').textContent='存图';
$('list').addEventListener('click',()=>drawer(false));
surface.addEventListener('webglcontextlost',()=>showFallback(cur,'图形资源不足，显示模型预览'));


window.liveKit=()=>pageRows.map(r=>r.id).filter(Boolean);
/*slot-map-start*/
// The garage's slot keys also identify nested parts; their anchors are local to the mounted parent.
var mountGuide=(()=>{
 const panel=$('toolbox'),list=$('mountList'),edit=$('edit'),ns='http://www.w3.org/2000/svg';
 const layer=document.createElement('div'),shortlist=document.createElement('div');
 layer.id='slotLayer';V.append(layer);
 layer.innerHTML='<div id="slotTools"><button id="slotReset">复位</button><span>点线尾选配件</span><button id="slotZoom" hidden>局部特写</button><div id="slotPager"><button id="slotPrev" aria-label="上一组标注">‹</button><b></b><button id="slotNext" aria-label="下一组标注">›</button></div></div><svg id="slotLines" aria-hidden="true"></svg><div id="slotPins"></div>';
 shortlist.id='slotIndex';panel.insertBefore(shortlist,list);
 const pins=$('slotPins'),lines=$('slotLines'),pager=$('slotPager'),info=pager.querySelector('b');
 const shortNames={seat:'座椅',ground_wheel:'车轮',ground_tread:'履带',interactable_crate:'储物箱',generic_dashornament:'台饰',generic_sign_window:'窗牌',generic_ornament_mirror:'后视镜',generic_ornament_grille:'格栅',generic_steeringwheel:'方向盘',generic_kustararmor:'装甲',generic_bortarmor:'侧甲'};
 const labelOf=r=>{
  const t=r.s.types[0],txt=label(r.s);
  if(/车顶行李架/.test(txt))return '行李架';
  if(/防撞杠/.test(txt))return '防撞杠';
  return r.s.spare?'备胎':shortNames[t]||(/^engine/.test(t)?'发动机':/propeller/.test(t)?'螺旋桨':/turret/.test(t)?'炮塔':/wheel/.test(t)?'车轮':/seat/.test(t)?'座椅':/gun/.test(t)?'挂载':txt.split(/[ ·/]/)[0])
 };
 const order=r=>r.s.fixed?5:/^engine|^propeller|turret/.test(r.s.types[0])?0:/^ground/.test(r.s.types[0])?1:r.depth?3:2;
 let active=false,page=0,total=1,items=[],width=0,height=0,per=1,top=0,foot=0,offset=0,need=true,layout=true,selected='',focused='',indexes=[],car=-1,zoom=1;
 const zoomBtn=$('slotZoom'),dest=new T.Vector3(),delta=new T.Vector3();
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let homeTarget=null,detail=1,panning=false,focusTime=0,turnKey='',turn=0;
 const homeEye=new T.Vector3(),arm=new T.Vector3(),sideDir=new T.Vector3(),upAxis=new T.Vector3(0,1,0);
 O.addEventListener('start',()=>{turn=0});
 function detailButton(){
  zoomBtn.hidden=!picker;zoomBtn.previousElementSibling.hidden=!!picker;
  zoomBtn.setAttribute('aria-pressed',String(!!homeTarget));
  zoomBtn.textContent=homeTarget?'返回全车':'局部特写';layer.classList.toggle('isolate',!!homeTarget)
 }
 function leaveDetail(restore){
  if(homeTarget&&restore){
   C.position.copy(homeEye);O.target.copy(homeTarget);O.update()
  }
  detail=1;homeTarget=null;panning=false;focusTime=0;scale();detailButton();dirty=true
 }
 zoomBtn.onclick=()=>{
  if(homeTarget)leaveDetail(true);
  else if(picker&&focusPoints[picker]){
   homeTarget=O.target.clone();homeEye.copy(C.position);turnKey='';panning=true;focusTime=0;detailButton();dirty=true
  }
 };
 function track(now){
  if(!homeTarget||window.readyModel!==cur||!root)return;
  const a=focusPoints[picker];if(!a){leaveDetail(true);return}
  a.parent.updateWorldMatrix(true,false);
  dest.fromArray(a.p).applyMatrix4(a.parent.matrixWorld);
  const t=reducedMotion?1:1-Math.exp(-.013*(focusTime?Math.min(110,now-focusTime):22));
  focusTime=now;
  delta.copy(dest).sub(O.target);
  if(turnKey!==picker){
   turnKey=picker;turn=0;
   const row=pageRows.find(v=>v.key===picker);
   if(row&&!row.s.spare&&/^ground_(?:wheel|tread|maxpro)/.test(row.s.types[0])){
    // Look at wheels from their exposed side, including those on the far axle.
    sideDir.set(1,0,0).transformDirection(root.matrixWorld);
    if(sideDir.dot(dest)<0)sideDir.negate();
    arm.copy(C.position).sub(O.target);
    const a=Math.atan2(sideDir.x,sideDir.z)-Math.atan2(arm.x,arm.z);
    turn=Math.atan2(Math.sin(a),Math.cos(a))
   }
  }
  if(Math.abs(turn)>.0003){
   const step=turn*t;turn-=step;
   C.position.sub(O.target).applyAxisAngle(upAxis,step).add(O.target)
  }
  const targetZoom=width<480?2.65:2.25;
  panning=Math.abs(turn)>.0003||delta.lengthSq()>.000005||Math.abs(detail-targetZoom)>.002;
  if(!panning&&detail===targetZoom)return;
  delta.multiplyScalar(panning?t:1);detail+=panning?(targetZoom-detail)*t:targetZoom-detail;
  O.target.add(delta);C.position.add(delta);scale();O.update();reflectDirty=true;dirty=true
 }
 function place(q){
  const a=focusPoints[q.key];if(!a)return false;
  q.world.fromArray(a.p).applyMatrix4(a.parent.matrixWorld).project(C);
  q.x=(1+q.world.x)*width*.5;q.y=(1-q.world.y)*height*.5;
  return q.world.z>-1&&q.world.z<1&&Number.isFinite(q.x)&&Number.isFinite(q.y)
 }
 function openSlot(key){
  const row=pageRows.find(r=>r.key===key&&slotAllowed(r));if(!row)return;
  if(!picker)savedScroll=list.scrollTop;
  picker=row.key;focused='';drawPanel();list.scrollTop=0;
  if(mark)mark.visible=false
 }
 function highlight(key){
  if(key===focused)return;focused=key;
  for(const q of items){
   q.wires.classList.toggle('peek',key===q.key);q.pin.classList.toggle('peek',key===q.key)
  }
 }
 function index(){
  shortlist.replaceChildren();panel.classList.toggle('pickSlot',!!picker);
  if(!picker)return;
  let scroll=0,i=0;
  for(const row of indexes){
   const btn=makeBtn(row.key+' '+labelOf(row),()=>openSlot(row.key));btn.dataset.slot=row.key;
   btn.title=row.key+' 号位 · '+label(row.s);btn.setAttribute('aria-pressed',String(row.key===picker));
   if(row.key===picker)scroll=i;
   shortlist.append(btn);i++
  }
  shortlist.scrollTop=Math.max(0,(scroll-1)*37)
 }
 function relink(){
  if(!active)return;
  if(car!==cur){if(homeTarget)leaveDetail(false);car=cur;page=0;selected=''}
  if(!picker&&homeTarget)leaveDetail(true);detailButton();
  width=V.clientWidth;height=V.clientHeight;if(!width||!height)return;
  const compact=width<490,low=height<260;
  top=low?34:40;foot=low?4:9;
  const count=Math.max(1,Math.min(compact?5:7,Math.floor((height-top-foot)/(low?34:compact?43:45))));
  per=count*2;offset=Math.max(49,Math.min(compact?85:120,Math.round(width*.212)));
  layer.style.setProperty('--pinW',offset+'px');
  indexes=pageRows.filter(r=>slotAllowed(r)&&(!$('used').checked||r.id||r.key===picker)).sort((a,b)=>order(a)-order(b));
  total=Math.max(1,Math.ceil(indexes.length/per));
  per=Math.max(1,Math.ceil(indexes.length/total));
  if(picker&&selected!==picker){const i=indexes.findIndex(r=>r.key===picker);if(i>=0)page=Math.floor(i/per)}
  selected=picker;page=Math.min(total-1,Math.max(0,page));
  pager.hidden=total<2;info.textContent=(page+1)+' / '+total;
  pins.replaceChildren();lines.replaceChildren();focused='';
  items=indexes.slice(page*per,(page+1)*per).map(r=>{
   const key=r.key,role=r.s.fixed?'fixed':r.id?'in':'out',picked=picker===key;
   const pin=makeBtn('',()=>openSlot(key));pin.dataset.slot=key;pin.className='slotTag '+role;
   pin.setAttribute('aria-pressed',String(picked));pin.title=key+' 号位 · '+label(r.s)+' · '+partName(r.id);
   pin.setAttribute('aria-label',pin.title);const n=document.createElement('b'),t=document.createElement('span');
   n.textContent=key;t.textContent=labelOf(r);pin.append(n,t);
   if(key.includes('/'))pin.classList.add('nested');
   pin.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(key)};pin.onfocus=()=>highlight(key);
   pin.onpointerleave=pin.onblur=()=>highlight('');
   pins.append(pin);
   const wires=document.createElementNS(ns,'g');wires.setAttribute('class',role+(picked?' selected':''));
   wires.innerHTML='<path/><path/><circle r="5.5"/><circle r="2.55"/>';
   lines.append(wires);
   return {key,pin,wires,world:new T.Vector3(),x:0,y:0,picked}
  });
  index();layout=true;need=false
 }
 function sortPins(){
  const mid=Math.ceil(items.length/2);
  const sorted=items.slice().sort((a,b)=>a.x-b.x);
  [sorted.slice(0,mid),sorted.slice(mid)].forEach((rows,side)=>{
   const step=Math.min(76,(height-top-foot)/Math.max(1,rows.length));
   rows.sort((a,b)=>a.y-b.y).forEach((q,i)=>{
    q.side=side;q.endX=side?width-offset-5:offset+5;
    q.endY=Math.round((height+top-foot)/2+(i-(rows.length-1)/2)*step);
    q.pin.style.left=(side?q.endX:5)+'px';q.pin.style.top=q.endY+'px'
   })
  });
  const focus=items.find(q=>q.picked);if(focus)lines.append(focus.wires);
  layout=false
 }
 function draw(){
  if(!active||!root||road.driving)return;
  if(need)relink();
  if(window.readyModel!==cur||!items.length)return;
  // Called after the WebGL pass, so the matrices already include wheel, boat and camera motion.
  for(const q of items)q.valid=place(q);
  if(layout)sortPins();
  for(const q of items){
   const a=Math.round(q.x*2)/2,b=Math.round(q.y*2)/2;
   if(!layout&&q.lastA===a&&q.lastB===b&&q.ok===q.valid)continue;
   q.lastA=a;q.lastB=b;q.ok=q.valid;
   const visible=q.valid&&a>0&&a<width&&b>0&&b<height;
   q.wires.style.display=visible?'':'none';q.pin.classList.toggle('beyond',!visible);
   if(!visible)continue;
   const [shadow,line,ring,dot]=q.wires.children;
   const delta=a-q.endX,elbow=q.endX+Math.sign(delta)*Math.min(Math.abs(delta)*.44,width*.067);
   const path='M'+a+' '+b+' L'+Math.round(elbow)+' '+q.endY+' H'+q.endX;
   line.setAttribute('d',path);shadow.setAttribute('d',path);
   for(const el of [ring,dot]){el.setAttribute('cx',a);el.setAttribute('cy',b)}
  }
 }
 function reset(){
  if(!active)return;if(homeTarget)leaveDetail(false);view();layout=true;for(const q of items)q.lastA=null;dirty=true
 }
 function scale(){
  if(!active)return;
  const w=V.clientWidth,h=V.clientHeight;
  C.zoom=zoom*detail*(w<470&&w/h<1.5?.69:w<820?.78:.84);
  C.updateProjectionMatrix()
 }
 // Let low-frame-rate devices hold the environment still while picking. Orbit and zoom
 // continue to redraw the vehicle, and driving never uses this idle gate.
 let lastFrame=0,stalls=0;
 function animate(now){
  if(!active||road.driving)return true;
  track(now);
  if(stalls>=3)return false;
  if(lastFrame)stalls=now-lastFrame>105?stalls+1:Math.max(0,stalls-1);
  lastFrame=now;return stalls<3
 }
 function toggle(){
  stalls=0;lastFrame=0;
  active=!panel.hidden;edit.setAttribute('aria-expanded',String(active));
  edit.textContent=active?'完成':'组装配件';layer.hidden=!active;
  document.body.classList.toggle('working',active);
  if(active){
   if(auto)$('spin').click();
   if(!attached)$('part').click();
   zoom=C.zoom;selected='';need=true;scale();reset()
  }else{
   if(homeTarget)leaveDetail(!road.driving);
   C.zoom=zoom;C.updateProjectionMatrix();layer.hidden=true;items=[];pins.replaceChildren();lines.replaceChildren();
   if(mark)mark.visible=false;dirty=true
  }
 }
 function changed(){
  if(!active)return;
  layer.classList.toggle('pending',window.readyModel!==cur);
  need=true;
  if(stalls>=3&&window.readyModel===cur&&active&&root){
   draw()
  }else dirty=true
 }
 function pageBy(by){if(homeTarget)leaveDetail(true);page=(page+by+total)%total;changed()}
 for(const id of ['home','side','topv'])$(id).addEventListener('click',()=>{if(homeTarget)leaveDetail(false)});
 $('slotPrev').onclick=()=>pageBy(-1);$('slotNext').onclick=()=>pageBy(1);$('slotReset').onclick=reset;
 layer.hidden=true;edit.setAttribute('aria-expanded','false');edit.setAttribute('aria-controls','toolbox');
 edit.addEventListener('click',toggle);
 $('used').addEventListener('change',()=>{page=0;changed()});
 list.addEventListener('pointerover',e=>{if(!active||picker)return;let k=e.target.closest('.pCard')?.querySelector('.pPick')?.dataset.key;if(k)highlight(k)});
 list.addEventListener('pointerleave',()=>highlight(''));
 O.addEventListener('end',()=>{if(active){layout=true;for(const q of items)q.lastA=null;dirty=true}});
 new ResizeObserver(()=>{if(active){scale();selected='';dirty=true;changed()}}).observe(V);
 window.addEventListener('garage-rendered',()=>{if(active){changed();layer.classList.remove('pending')}});
 return {draw,changed,animate}
})();

/*slot-map-end*/
depot.start();filter(true)

}else staticLibrary()
