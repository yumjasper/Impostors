import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import van from 'vanjs-core';
import sources from './modules.json';

const status=document.getElementById('status');
const updates=[], ready=[];
let delta=0;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x3c4149);
scene.fog=new THREE.Fog(0x3c4149,22,75);
const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,0.1,1000);
const renderer=new THREE.WebGPURenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.toneMapping=THREE.NeutralToneMapping;
const world={ctx:{scene,camera,renderer,on:(_,fn)=>updates.push(fn),getDeltaTime:()=>delta},events:{on:(_,fn)=>ready.push(fn)}};
const getUrl=path=>'./original/'+path.split('/').pop();
const cache={};
const zh={
  'Impostor':'图像替身','Mesh':'原始模型','Strips':'条带','Blend':'混合','Parallax':'视差','Wireframe':'线框',
  'Pause':'暂停','Play':'播放','Draw':'绘制方式','Camera orbit (Space)':'相机环绕（空格键）',
  '8 silhouette strips / full quad':'8条轮廓条带 / 完整矩形',
  '3 weighted frames / nearest frame':'三帧加权 / 最近帧',
  'Depth parallax correction / flat frame planes':'深度视差校正 / 平面投影',
  'Show the impostor triangles':'显示替身三角形',
  'Lower the article':'收起教程','Raise the article':'展开教程',
  'Copied':'已复制','Copy failed':'复制失败','Copy as Markdown':'复制为 Markdown',
  'source mesh':'原始模型','triangles':'三角形','Camera':'相机','Atlas':'图集','Depth':'深度',
  'Overlap':'重合度','Result':'结果','Capture dome':'捕获半球','Frame atlas':'帧图集',
  'Depth parallax':'深度视差','Frame agreement':'帧一致性','Strip result':'条带结果',
  'Capture dome: the camera ray and the 3 nearest baked directions':'捕获半球：相机射线和最近的三个烘焙方向',
  'Atlas: the view point on the frame grid and the blend weights':'图集：帧网格上的视点和混合权重',
  'Frame A depth: where the quad samples it, and the parallax shift':'A帧深度：卡片采样位置与视差偏移',
  "Frame agreement: the 3 frames\' coverage on the quad, added":'帧一致性：三帧在卡片上的覆盖率叠加',
  'Result: the blended quad and its strip mesh':'结果：混合卡片与条带网格',
  'nearest frame':'最近帧','flat plane':'平面','1 frame':'1帧','Frames':'帧','Loading…':'加载中…'
};
function localize(code){
  for(const [en,cn] of Object.entries(zh)) code=code.replaceAll(JSON.stringify(en),JSON.stringify(cn));
  code=code.replaceAll('`frame ', '`帧 ').replaceAll('`shift ≤ ', '`偏移 ≤ ').replaceAll('`overlap ', '`重合 ').replaceAll('`quad ', '`卡片面积 ').replaceAll('`filled ', '`覆盖 ').replaceAll('`el ', '`仰角 ').replaceAll('°  az ', '°  方位 ').replaceAll('`grid ', '`网格 ').replaceAll('} triangles`', '} 个三角形`').replaceAll('} frames`', '} 帧`');
  return code.replace('lang: "en"','lang: "zh-CN"');
}
function evaluate(name,uniforms={}){
  const key=name.split('/').pop();
  if(name==='three/addons/controls/OrbitControls.js') return {OrbitControls};
  if(cache[key]) return cache[key];
  if(!(key in sources)) throw Error('未知原版模块：'+name);
  if(typeof sources[key]!=='string' || key.endsWith('.txt')) return sources[key];
  const code=localize(sources[key]);
  const result=new Function('THREE','TSL','van','world','modules','getUrl','require','ThreeContextEvents','uniforms',
    'let output;\n'+code+'\nreturn output;')(THREE,TSL,van,world,{html:document.getElementById('ui')},getUrl,evaluate,{Update:'update'},uniforms);
  cache[key]=result;
  return result;
}
async function start(){
  await renderer.init();
  document.getElementById('scene').append(renderer.domElement);
  const loader=new THREE.TextureLoader();
  const [albedo,normalDepth,tree]=await Promise.all([
    loader.loadAsync('./original/impostor_albedo_alpha.webp'),
    loader.loadAsync('./original/impostor_normal_depth_dilated.webp'),
    new GLTFLoader().loadAsync('./original/CommonTree_1.glb')
  ]);
  albedo.colorSpace=THREE.SRGBColorSpace;
  normalDepth.colorSpace=THREE.LinearSRGBColorSpace;
  for(const t of [albedo,normalDepth]){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;}
  const data=sources['impostorData.json'];
  const geometry=new THREE.BufferGeometry();
  const positions=[],uv=[],indices=[];
  for(let row=0;row<8;row++){
    const base=row*4;
    for(const [side,top] of [[0,0],[1,0],[0,1],[1,1]]){
      positions.push((side-.5)*2*data.radius,((row+top)/8-.5)*2*data.radius,0);
      uv.push(side,row*2+top);
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  function makeMaterial(name){
    const uniforms={albedo:TSL.texture(albedo),normalDepth:TSL.texture(normalDepth),radius:TSL.uniform(data.radius),cutout:TSL.uniform(1),blend:TSL.uniform(1)};
    const nodes=evaluate(name,uniforms);
    const mat=new THREE.MeshStandardNodeMaterial({alphaTest:.5,side:THREE.DoubleSide});
    Object.assign(mat,nodes);
    cache[name]={setUniformValue:(key,value)=>{uniforms[key].value=value;}};
    return mat;
  }
  const flat=makeMaterial('ImpostorStrips');
  const corrected=makeMaterial('ImpostorStripsParallax');
  for(const [name,mat] of [['TreeImpostor',flat],['TreeImpostorParallax',corrected]]){
    const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;mesh.position.fromArray(data.center);mesh.castShadow=true;scene.add(mesh);
  }
  const wiremat=new THREE.MeshBasicNodeMaterial({wireframe:true,transparent:true,depthTest:false,depthWrite:false});
  wiremat.positionNode=flat.positionNode;wiremat.colorNode=TSL.vec4(.24,1,.6,1);
  const wire=new THREE.Mesh(geometry,wiremat);wire.name='TreeImpostorWire';wire.position.fromArray(data.center);wire.renderOrder=1;scene.add(wire);
  tree.scene.name='TreeReal';tree.scene.visible=false;scene.add(tree.scene);
  const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(8,12,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{near:1,far:60,top:8,right:8,bottom:-8,left:-8});sun.shadow.bias=-.0005;scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff,0x444444,1));
  const groundMat=new THREE.MeshBasicNodeMaterial();
  groundMat.colorNode=evaluate('GroundGrid',{baseColor:TSL.uniform(new THREE.Color('#2e323a')),lineColor:TSL.uniform(new THREE.Color('#4b5560')),minorLines:TSL.uniform(.17),majorLines:TSL.uniform(.6),axisLines:TSL.uniform(0),checker:TSL.uniform(0)});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),groundMat);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

  evaluate('main.ts');
  for(const fn of ready)fn();
  status.remove();
  let last=performance.now();
  renderer.setAnimationLoop(time=>{
    delta=Math.min((time-last)/1000,.1);last=time;
    for(const fn of updates)fn();
    renderer.render(scene,camera);
  });
  window.addEventListener('resize',()=>renderer.setSize(innerWidth,innerHeight));
  window.__impostors={scene,camera,renderer,ready:true};
}
start().catch(error=>{
  console.error(error);status.innerHTML='交互演示加载失败：'+error.message+'。请使用支持 WebGPU 的新版 Chrome / Edge，并通过本地 HTTP 打开。<a href="./article.zh.html">阅读完整中文教程</a>';
});
