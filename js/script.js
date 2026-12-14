/* Blender Lab - taller educativo con HTML5, CSS3 y JavaScript puro. */
'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Imágenes externas con respaldo local ---------- */
$$('img[data-fallback]').forEach(img => {
  const useFallback = () => {
    if (img.dataset.fallbackUsed) return;
    img.dataset.fallbackUsed = 'true';
    img.src = img.dataset.fallback;
  };
  img.addEventListener('error', useFallback, { once: true });
  if (img.complete && img.naturalWidth === 0) useFallback();
});

const TAU = Math.PI * 2;
const cameraDefaults = { yaw: 0.72, pitch: -0.62, zoom: 1, panX: 0, panY: 0 };
const canvasControllers = new Map();

function mesh(vertices, faces, name = 'Mesh') { return { vertices, faces, name }; }
function cubeMesh() {
  return mesh([
    [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
    [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]
  ], [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]], 'Cube');
}
function planeMesh() { return mesh([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]], [[0,1,2,3]], 'Plane'); }
function sphereMesh(segments = 24, rings = 14) {
  const v = [], f = [];
  for (let r=0; r<=rings; r++) {
    const phi = Math.PI * r / rings;
    for (let s=0; s<segments; s++) {
      const theta = TAU * s / segments;
      v.push([Math.sin(phi)*Math.cos(theta), Math.sin(phi)*Math.sin(theta), Math.cos(phi)]);
    }
  }
  for (let r=0; r<rings; r++) for (let s=0; s<segments; s++) {
    const a=r*segments+s, b=r*segments+(s+1)%segments, c=(r+1)*segments+(s+1)%segments, d=(r+1)*segments+s;
    f.push([a,b,c,d]);
  }
  return mesh(v,f,'UV Sphere');
}
function cylinderMesh(radius=1,height=2,segments=32) {
  const v=[],f=[];
  for (let z of [-height/2,height/2]) for (let i=0;i<segments;i++) { const a=TAU*i/segments;v.push([radius*Math.cos(a),radius*Math.sin(a),z]); }
  const bottom=v.length;v.push([0,0,-height/2]);const top=v.length;v.push([0,0,height/2]);
  for(let i=0;i<segments;i++){const n=(i+1)%segments;f.push([i,n,segments+n,segments+i]);f.push([bottom,n,i]);f.push([top,segments+i,segments+n]);}
  return mesh(v,f,'Cylinder');
}
function coneMesh(radius=1,height=2,segments=32) {
  const v=[],f=[];for(let i=0;i<segments;i++){const a=TAU*i/segments;v.push([radius*Math.cos(a),radius*Math.sin(a),-height/2]);}
  const apex=v.length;v.push([0,0,height/2]);const center=v.length;v.push([0,0,-height/2]);
  for(let i=0;i<segments;i++){const n=(i+1)%segments;f.push([i,n,apex]);f.push([center,n,i]);}
  return mesh(v,f,'Cone');
}
function torusMesh(major=.72, minor=.22, majorSeg=32, minorSeg=10) {
  const v=[],f=[];
  for(let i=0;i<majorSeg;i++){const u=TAU*i/majorSeg;for(let j=0;j<minorSeg;j++){const t=TAU*j/minorSeg;const r=major+minor*Math.cos(t);v.push([r*Math.cos(u),r*Math.sin(u),minor*Math.sin(t)]);}}
  for(let i=0;i<majorSeg;i++)for(let j=0;j<minorSeg;j++){const a=i*minorSeg+j,b=i*minorSeg+(j+1)%minorSeg,c=((i+1)%majorSeg)*minorSeg+(j+1)%minorSeg,d=((i+1)%majorSeg)*minorSeg+j;f.push([a,d,c,b]);}
  return mesh(v,f,'Torus');
}
function cupBodyMesh(segments=32) {
  const v=[],f=[];const rings=[[-.62,.62], [.62,.62], [.62,.43], [-.43,.43]];
  for(const [z,r] of rings)for(let i=0;i<segments;i++){const a=TAU*i/segments;v.push([r*Math.cos(a),r*Math.sin(a),z]);}
  const bottom=v.length;v.push([0,0,-.62]);const innerBottom=v.length;v.push([0,0,-.43]);
  for(let i=0;i<segments;i++){const n=(i+1)%segments;f.push([i,n,segments+n,segments+i]);f.push([segments+i,segments+n,2*segments+n,2*segments+i]);f.push([2*segments+i,2*segments+n,3*segments+n,3*segments+i]);f.push([bottom,n,i]);f.push([innerBottom,3*segments+i,3*segments+n]);}
  return mesh(v,f,'Cup Body');
}
function combineParts(parts,name='Combined Mesh') {
  const vertices=[],faces=[];
  for(const part of parts){
    const offset=vertices.length;
    const obj={mesh:part.mesh,position:part.pos||[0,0,0],scale:part.scale||[1,1,1],rotation:part.rot||[0,0,0]};
    for(const vertex of part.mesh.vertices) vertices.push(worldPoint(vertex,obj));
    for(const face of part.mesh.faces) faces.push(face.map(index=>index+offset));
  }
  return mesh(vertices,faces,name);
}
const MESHES = {
  cube: cubeMesh(), sphere: sphereMesh(), cylinder: cylinderMesh(), cone: coneMesh(), plane: planeMesh(), torus: torusMesh()
};
function objectOf(type, position=[0,0,0], scale=[1,1,1], rotation=[0,0,0], color='#e98951', customMesh=null) {
  return { mesh: customMesh || MESHES[type] || MESHES.cube, position, scale, rotation, color };
}
function rotatePoint(p, r) {
  let [x,y,z]=p;const [rx,ry,rz]=r;
  let c=Math.cos(rx),s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];
  c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];
  c=Math.cos(rz);s=Math.sin(rz);[x,y]=[x*c-y*s,x*s+y*c];
  return [x,y,z];
}
function worldPoint(p,obj) {
  const scaled=[p[0]*obj.scale[0],p[1]*obj.scale[1],p[2]*obj.scale[2]];
  const rotated=rotatePoint(scaled,obj.rotation);
  return [rotated[0]+obj.position[0],rotated[1]+obj.position[1],rotated[2]+obj.position[2]];
}
function cameraPoint(p,view) {
  const cy=Math.cos(view.yaw),sy=Math.sin(view.yaw);
  const x=p[0]*cy-p[1]*sy, y=p[0]*sy+p[1]*cy, z=p[2];
  const cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
  return [x,y*cp-z*sp,y*sp+z*cp];
}
function shadeColor(hex,shade) {
  const clean=hex.replace('#','');const num=parseInt(clean.length===3?clean.split('').map(x=>x+x).join(''):clean,16);
  let r=(num>>16)&255,g=(num>>8)&255,b=num&255;
  r=Math.max(0,Math.min(255,Math.round(r*shade)));g=Math.max(0,Math.min(255,Math.round(g*shade)));b=Math.max(0,Math.min(255,Math.round(b*shade)));
  return `rgb(${r},${g},${b})`;
}
function setupCanvas(canvas, getScene, options={}) {
  if(!canvas) return null;
  const view={...cameraDefaults};
  const ctrl={canvas,view,getScene,overlay:options.overlay||null,grid:options.grid!==false,axes:options.axes||false};
  canvasControllers.set(canvas,ctrl);
  const resize=()=>{
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);renderCanvas(ctrl);
  };
  if('ResizeObserver' in window){const ro=new ResizeObserver(resize);ro.observe(canvas);ctrl.ro=ro;}else window.addEventListener('resize',resize);
  let dragging=false,lastX=0,lastY=0;
  canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;view.yaw+=dx*.009;view.pitch=Math.max(-1.53,Math.min(.25,view.pitch+dy*.009));renderCanvas(ctrl);});
  const stop=()=>{dragging=false;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=Math.max(.55,Math.min(1.8,view.zoom*(e.deltaY>0?.92:1.08)));renderCanvas(ctrl);},{passive:false});
  canvas.addEventListener('dblclick',()=>{Object.assign(view,cameraDefaults);renderCanvas(ctrl);});
  requestAnimationFrame(()=>{resize();requestAnimationFrame(resize);});return ctrl;
}
function setCanvasView(canvas,kind) {
  const ctrl=canvasControllers.get(canvas);if(!ctrl)return;
  const presets={iso:{yaw:.72,pitch:-.62,zoom:1,panX:0,panY:0},front:{yaw:0,pitch:-1.56,zoom:1,panX:0,panY:0},side:{yaw:1.56,pitch:-1.56,zoom:1,panX:0,panY:0},top:{yaw:0,pitch:0,zoom:1,panX:0,panY:0}};
  Object.assign(ctrl.view,presets[kind]||presets.iso);renderCanvas(ctrl);
}
function resetCanvas(canvas){const ctrl=canvasControllers.get(canvas);if(ctrl){Object.assign(ctrl.view,cameraDefaults);renderCanvas(ctrl);}}
function renderCanvas(ctrl) {
  if(!ctrl || !ctrl.canvas) return;
  const {canvas,view}=ctrl,ctx=canvas.getContext('2d');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h) return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);
  if(canvas.width!==pixelWidth || canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'rgba(31,41,52,.2)');bg.addColorStop(1,'rgba(12,17,23,.12)');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);

  const scene=(ctrl.getScene&&ctrl.getScene())||[];
  const prepared=[];const allCameraPoints=[];
  for(const obj of scene){
    if(!obj||!obj.mesh||!Array.isArray(obj.mesh.vertices)) continue;
    const points=obj.mesh.vertices.map(v=>cameraPoint(worldPoint(v,obj),view));
    prepared.push({obj,points,faces:obj.mesh.faces||[]});
    allCameraPoints.push(...points);
  }
  let minX=0,maxX=0,minY=0,maxY=0,maxZ=0;
  if(allCameraPoints.length){
    minX=Math.min(...allCameraPoints.map(p=>p[0]));maxX=Math.max(...allCameraPoints.map(p=>p[0]));
    minY=Math.min(...allCameraPoints.map(p=>p[1]));maxY=Math.max(...allCameraPoints.map(p=>p[1]));
    maxZ=Math.max(...allCameraPoints.map(p=>p[2]));
  }
  const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
  const focal=Math.min(w,h)*1.45,dist=6.5/view.zoom;
  const depth=Math.max(2.2,dist-maxZ);
  const rawScale=focal/depth;
  const rangeX=Math.max(.8,maxX-minX),rangeY=Math.max(.8,maxY-minY);
  const fit=Math.min(1.35,Math.max(.35,Math.min((w*.68)/(rangeX*rawScale),(h*.66)/(rangeY*rawScale))));
  const project=p=>{
    const den=Math.max(1.8,dist-p[2]);const f=(focal/den)*fit;
    return [w/2+view.panX+(p[0]-centerX)*f,h/2+view.panY-(p[1]-centerY)*f];
  };
  const screenWorld=p=>project(cameraPoint(p,view));

  if(ctrl.grid){
    ctx.save();ctx.lineWidth=1;ctx.strokeStyle='rgba(155,171,188,.12)';
    for(let i=-5;i<=5;i++){
      const a=screenWorld([i,-5,-1.15]),b=screenWorld([i,5,-1.15]);
      const c=screenWorld([-5,i,-1.15]),d=screenWorld([5,i,-1.15]);
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.moveTo(...c);ctx.lineTo(...d);ctx.stroke();
    }ctx.restore();
  }
  if(ctrl.axes){
    const axisDefs=[[[0,0,0],[1.8,0,0],'#ef665b','X'],[[0,0,0],[0,1.8,0],'#65c997','Y'],[[0,0,0],[0,0,1.8],'#6f9eff','Z']];
    ctx.save();for(const [a,b,color,label] of axisDefs){const p=screenWorld(a),q=screenWorld(b);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();ctx.fillStyle=color;ctx.font='bold 11px ui-monospace';ctx.fillText(label,q[0]+5,q[1]-4);}ctx.restore();
  }
  const faceQueue=[],vertexSets=[];
  for(const entry of prepared){
    const {obj,points,faces}=entry;
    vertexSets.push({obj,points:points.map(project),faces});
    for(const face of faces){
      const pts=face.map(i=>points[i]);if(pts.some(p=>!p))continue;
      const avg=pts.reduce((sum,p)=>sum+p[2],0)/pts.length;
      const p0=pts[0],p1=pts[1],p2=pts[2];
      const u=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],v=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]];
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const len=Math.hypot(...n)||1;
      const light=[-.35,.55,.76];const dot=Math.abs((n[0]*light[0]+n[1]*light[1]+n[2]*light[2])/len);const shade=.58+Math.min(.38,dot*.38);
      faceQueue.push({pts:face.map(i=>project(points[i])),depth:avg,color:shadeColor(obj.color||'#e98951',shade),stroke:'rgba(10,16,22,.42)'});
    }
  }
  faceQueue.sort((a,b)=>a.depth-b.depth);
  for(const face of faceQueue){
    if(!face.pts.length)continue;
    ctx.beginPath();ctx.moveTo(...face.pts[0]);for(let i=1;i<face.pts.length;i++)ctx.lineTo(...face.pts[i]);ctx.closePath();
    ctx.fillStyle=face.color;ctx.fill();ctx.strokeStyle=face.stroke;ctx.lineWidth=1;ctx.stroke();
  }
  if(ctrl.overlay) drawMeshOverlay(ctx,vertexSets,ctrl.overlay);
}
function drawMeshOverlay(ctx,sets,mode){
  ctx.save();ctx.lineWidth=1.5;ctx.strokeStyle='#f7d38b';ctx.fillStyle='#fff0ba';
  for(const set of sets){
    if(mode==='edge'||mode==='all'){
      const edges=new Set();for(const f of set.faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];edges.add(a<b?`${a}-${b}`:`${b}-${a}`);}
      for(const e of edges){const [a,b]=e.split('-').map(Number),p=set.points[a],q=set.points[b];ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();}
    }
    if(mode==='vertex'||mode==='all')for(const p of set.points){ctx.beginPath();ctx.arc(p[0],p[1],3.2,0,TAU);ctx.fill();ctx.strokeStyle='#202a35';ctx.stroke();ctx.strokeStyle='#f7d38b';}
    if(mode==='face'){
      let best=null;for(const f of set.faces){const pts=f.map(i=>set.points[i]);const depth=pts.reduce((a,p)=>a+p[1],0)/pts.length;if(!best||depth>best.depth)best={pts,depth};}
      if(best){ctx.beginPath();ctx.moveTo(...best.pts[0]);best.pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle='rgba(255,193,112,.4)';ctx.fill();ctx.strokeStyle='#ffd18e';ctx.lineWidth=2;ctx.stroke();}
    }
  }
  ctx.restore();
}
function sceneOf(meshType='cube',color='#e98951') { return [objectOf(meshType,[0,0,0],[1,1,1],[0,0,0],color)]; }

/* ---------- Datos de áreas, primitivas y contenido ---------- */
const zones={
  toolbar:{n:'01',title:'Barra de herramientas',description:'Reúne herramientas para seleccionar, mover, rotar, escalar, medir y realizar otras acciones sobre los objetos.',tip:'Consejo: puedes alternar la visibilidad de esta barra con la tecla T.',zone:'Área 1 de 5'},
  viewport:{n:'02',title:'Vista 3D',description:'Es el área principal donde visualizas, seleccionas, transformas y editas los objetos de la escena.',tip:'Consejo: el botón central del ratón permite orbitar alrededor del objeto.',zone:'Área 2 de 5'},
  outliner:{n:'03',title:'Outliner',description:'Muestra la lista jerárquica de objetos y colecciones que forman parte de la escena. Facilita seleccionarlos y organizarlos.',tip:'Consejo: utiliza nombres claros para encontrar los objetos de proyectos grandes.',zone:'Área 3 de 5'},
  properties:{n:'04',title:'Editor de Propiedades',description:'Contiene paneles para configurar datos de objetos, modificadores, materiales, luces, cámaras y opciones de renderizado.',tip:'Consejo: las propiedades disponibles cambian según el objeto o elemento seleccionado.',zone:'Área 4 de 5'},
  timeline:{n:'05',title:'Línea de tiempo',description:'Permite desplazarse por los fotogramas y controlar la reproducción de una animación.',tip:'Consejo: en animación, los fotogramas clave guardan valores de una propiedad en un momento determinado.',zone:'Área 5 de 5'}
};
$$('.interface-zone').forEach(btn=>btn.addEventListener('click',()=>{
  $$('.interface-zone').forEach(b=>b.classList.remove('selected'));btn.classList.add('selected');const z=zones[btn.dataset.zone];
  $('#zoneNumber').textContent=z.n;$('#zoneTitle').textContent=z.title;$('#zoneDescription').textContent=z.description;$('#zoneTip').textContent=z.tip;$('#zoneCounter').textContent=z.zone;
}));

const primitiveInfo={
  cube:{label:'MALLA / CUBO',description:'Malla con ocho vértices, doce aristas y seis caras cuadradas.',application:'Bloques, bases, paredes, muebles y estructuras arquitectónicas.',shortcut:'Shift + A → Malla → Cubo',color:'#e98951'},
  sphere:{label:'MALLA / ESFERA UV',description:'Superficie curva formada por anillos de vértices y caras cuadriláteras.',application:'Cabezas, pelotas, planetas, articulaciones y formas redondeadas.',shortcut:'Shift + A → Malla → Esfera UV',color:'#77a9ef'},
  cylinder:{label:'MALLA / CILINDRO',description:'Tiene dos bases circulares paralelas unidas por una superficie lateral.',application:'Vasos, columnas, ruedas, recipientes y piezas mecánicas.',shortcut:'Shift + A → Malla → Cilindro',color:'#73c7a2'},
  cone:{label:'MALLA / CONO',description:'Tiene una base circular y una superficie lateral que termina en un vértice.',application:'Techados, puntas, embudos, conos de señalización y adornos.',shortcut:'Shift + A → Malla → Cono',color:'#e8b36b'},
  plane:{label:'MALLA / PLANO',description:'Superficie plana formada inicialmente por cuatro vértices y una cara.',application:'Suelos, paredes delgadas, fondos, superficies y bases.',shortcut:'Shift + A → Malla → Plano',color:'#8f9ee8'},
  torus:{label:'MALLA / TOROIDE',description:'Malla con forma de anillo, generada alrededor de un eje circular.',application:'Aros, asas, ruedas decorativas, anillos y juntas.',shortcut:'Shift + A → Malla → Toroide',color:'#d98bd1'}
};
let selectedPrimitive='cube';
function updatePrimitive(type){selectedPrimitive=type;const info=primitiveInfo[type];$$('.primitive-choice').forEach(b=>b.classList.toggle('active',b.dataset.primitive===type));$('#primitiveLabel').textContent=info.label;$('#primitiveDescription').textContent=info.description;$('#primitiveApplication').textContent=info.application;$('#primitiveShortcut').textContent=info.shortcut;$('#primitiveFeedback').textContent=`${info.label}: arrastra el modelo para inspeccionar su geometría.`;const c=canvasControllers.get($('#primitiveCanvas'));if(c)renderCanvas(c);}
$$('.primitive-choice').forEach(b=>b.addEventListener('click',()=>updatePrimitive(b.dataset.primitive)));

/* ---------- Navegadores 3D y simuladores ---------- */
setupCanvas($('#heroCanvas'),()=>sceneOf('cube','#eb8a51'),{axes:true});
setupCanvas($('#interfaceCanvas'),()=>sceneOf('cube','#e98d59'),{grid:true});
setupCanvas($('#navigationCanvas'),()=>sceneOf('cube','#e98d59'),{grid:true,axes:true});
setupCanvas($('#primitiveCanvas'),()=>sceneOf(selectedPrimitive,primitiveInfo[selectedPrimitive].color),{grid:true,axes:true});
$$('[data-view]').forEach(btn=>btn.addEventListener('click',()=>{
  const target=btn.closest('.viewport-controls');if(!target)return;$$('button[data-view]',target).forEach(b=>b.classList.remove('active'));btn.classList.add('active');setCanvasView($('#navigationCanvas'),btn.dataset.view);
}));
$('#resetNavigation').addEventListener('click',()=>{resetCanvas($('#navigationCanvas'));$$('.viewport-controls [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view==='iso'));});
$('#resetPrimitive').addEventListener('click',()=>resetCanvas($('#primitiveCanvas')));

function updateCoordinates(){const x=Number($('#coordX').value),y=Number($('#coordY').value),z=Number($('#coordZ').value);$('#coordXValue').textContent=x.toFixed(1);$('#coordYValue').textContent=y.toFixed(1);$('#coordZValue').textContent=z.toFixed(1);$('#coordText').textContent=`${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`;const sx=270+x*45-y*35,sy=190-z*48-y*27;$('#axisPoint').setAttribute('transform',`translate(${sx} ${sy})`);}
['coordX','coordY','coordZ'].forEach(id=>$('#'+id).addEventListener('input',updateCoordinates));updateCoordinates();

function currentTransformObject(){return objectOf('cube',[$('#moveX').valueAsNumber,$('#moveY').valueAsNumber,$('#moveZ').valueAsNumber],[Number($('#scaleAll').value),Number($('#scaleAll').value),Number($('#scaleAll').value)],[0,0,Number($('#rotateZ').value)*Math.PI/180],'#e98951');}
setupCanvas($('#transformCanvas'),()=>[currentTransformObject()],{grid:true,axes:true});
function updateTransform(){const x=$('#moveX').valueAsNumber,y=$('#moveY').valueAsNumber,z=$('#moveZ').valueAsNumber,r=$('#rotateZ').valueAsNumber,s=Number($('#scaleAll').value);$('#moveXVal').textContent=x.toFixed(1);$('#moveYVal').textContent=y.toFixed(1);$('#moveZVal').textContent=z.toFixed(1);$('#rotateZVal').textContent=r+'°';$('#scaleAllVal').textContent=s.toFixed(1);$('#positionReadout').textContent=`${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`;$('#rotationReadout').textContent=r+'°';$('#scaleReadout').textContent=s.toFixed(1);renderCanvas(canvasControllers.get($('#transformCanvas')));$('#transformFeedback').textContent='Transformación actualizada. Prueba otra operación.';}
['moveX','moveY','moveZ','rotateZ','scaleAll'].forEach(id=>$('#'+id).addEventListener('input',updateTransform));
$('#resetTransform').addEventListener('click',()=>{[['moveX',0],['moveY',0],['moveZ',0],['rotateZ',0],['scaleAll',1]].forEach(([id,v])=>$('#'+id).value=v);updateTransform();$('#transformFeedback').textContent='Práctica reiniciada. El cubo volvió a su estado inicial.';});

let selectedMode='object',selectedComponent='vertex';
setupCanvas($('#modeCanvas'),()=>sceneOf('cube','#e98951'),{grid:true,overlay:null});
setupCanvas($('#componentCanvas'),()=>sceneOf('cube','#e98951'),{grid:true,overlay:'vertex'});
function updateMode(mode){selectedMode=mode;$$('.mode-button').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});$('#modeCanvasLabel').textContent=mode==='object'?'MODO OBJETO':'MODO EDICIÓN';$('#modeTag').textContent=mode==='object'?'OBJETO COMPLETO':'COMPONENTES DE LA MALLA';$('#modeTitle').textContent=mode==='object'?'Modo Objeto':'Modo Edición';$('#modeDescription').textContent=mode==='object'?'Permite seleccionar objetos completos y cambiar su ubicación, rotación y escala sin editar directamente sus vértices.':'Permite modificar la geometría de una malla mediante la selección y transformación de vértices, aristas y caras.';$('#modeExample').textContent=mode==='object'?'Ejemplo: mover una mesa completa dentro de una habitación.':'Ejemplo: seleccionar una cara de la mesa para ajustar el tamaño de su superficie.';const ctrl=canvasControllers.get($('#modeCanvas'));ctrl.overlay=mode==='edit'?'all':null;renderCanvas(ctrl);}
$$('.mode-button').forEach(b=>b.addEventListener('click',()=>updateMode(b.dataset.mode)));
const components={vertex:{title:'Vértice',desc:'Es un punto del espacio 3D. Los vértices definen las esquinas y la forma de la malla.',caption:'PUNTOS DE LA MALLA'},edge:{title:'Arista',desc:'Es el segmento que conecta dos vértices. Las aristas forman los límites de las caras.',caption:'LÍNEAS QUE CONECTAN VÉRTICES'},face:{title:'Cara',desc:'Es la superficie delimitada por aristas. Puede ser triangular, cuadrilátera o tener más lados.',caption:'SUPERFICIE DE LA MALLA'}};
function updateComponent(component){selectedComponent=component;$$('.component-button').forEach(b=>b.classList.toggle('active',b.dataset.component===component));const d=components[component];$('#componentTitle').textContent=d.title;$('#componentDescription').textContent=d.desc;$('#componentCaption').textContent=d.caption;const ctrl=canvasControllers.get($('#componentCanvas'));ctrl.overlay=component;renderCanvas(ctrl);}
$$('.component-button').forEach(b=>b.addEventListener('click',()=>updateComponent(b.dataset.component)));

const shortcuts=[
 ['MMB + arrastrar','Orbitar la vista','Navegar alrededor del punto de interés.'],
 ['Shift + MMB','Desplazar la vista','Mover el encuadre sin cambiar su orientación.'],
 ['Rueda del ratón','Acercar / alejar','Cambiar el zoom de la Vista 3D.'],
 ['G','Mover (Grab)','Trasladar un objeto o componente seleccionado.'],
 ['R','Rotar (Rotate)','Girar un objeto o componente seleccionado.'],
 ['S','Escalar (Scale)','Cambiar el tamaño del objeto o componente.'],
 ['Tab','Cambiar de modo','Alternar entre Modo Objeto y Modo Edición.'],
 ['Shift + A','Añadir','Abrir el menú para añadir objetos a la escena.'],
 ['A','Seleccionar todo','Seleccionar todos los elementos visibles del contexto.'],
 ['X','Eliminar','Eliminar el objeto o elemento seleccionado.'],
 ['Shift + D','Duplicar','Crear una copia del objeto seleccionado.'],
 ['1 / 2 / 3','Selección de malla','En Modo Edición: vértices, aristas o caras.'],
 ['Ctrl + S','Guardar','Guardar los cambios del proyecto.'],
 ['N','Panel lateral','Mostrar u ocultar la barra lateral de la Vista 3D.']
];
function renderShortcuts(filter=''){const rows=shortcuts.filter(row=>row.join(' ').toLowerCase().includes(filter.toLowerCase()));$('#shortcutRows').innerHTML=rows.length?rows.map(row=>`<tr><td><kbd>${row[0]}</kbd></td><td>${row[1]}</td><td>${row[2]}</td></tr>`).join(''):'<tr><td colspan="3" class="empty-row">No se encontraron comandos.</td></tr>';$('#shortcutCount').textContent=`${rows.length} ${rows.length===1?'comando':'comandos'}`;}
$('#shortcutSearch').addEventListener('input',e=>renderShortcuts(e.target.value.trim()));renderShortcuts();

/* ---------- Actividad práctica independiente del cuestionario ---------- */
function activityObject(){return objectOf('cube',[$('#activityX').valueAsNumber,0,0],[Number($('#activityScale').value),Number($('#activityScale').value),Number($('#activityScale').value)],[0,0,$('#activityRot').valueAsNumber*Math.PI/180],'#e98951');}
setupCanvas($('#activityCanvas'),()=>[activityObject()],{grid:true,axes:true});
function updateActivity(){const x=$('#activityX').valueAsNumber,r=$('#activityRot').valueAsNumber,s=Number($('#activityScale').value);$('#activityXValue').textContent=x.toFixed(1);$('#activityRotValue').textContent=r+'°';$('#activityScaleValue').textContent=s.toFixed(1);const checks=[x>=.9&&x<=1.1,r>=40&&r<=50,s>=1.9&&s<=2.0];const count=checks.filter(Boolean).length;const goalIds=['move','rotate','scale'];goalIds.forEach((id,index)=>{const card=$(`.activity-goal[data-goal="${id}"]`);const done=checks[index];card.classList.toggle('completed',done);$('.goal-state-marker',card).textContent=done?'✓':'○';$('.goal-state',card).textContent=done?'Logrado':'Pendiente';card.setAttribute('aria-label',`${id}: ${done?'meta lograda':'meta pendiente'}`);});$('#activityScore').textContent=`${count} / 3 metas cumplidas`;$('#activityStatus').textContent=count===3?'● RETO COMPLETADO':'● EN PRÁCTICA';$('#activityFeedback').classList.toggle('success',count===3);$('#activityFeedback').textContent=count===3?'¡Objetivo conseguido! Has aplicado mover, rotar y escalar con los valores solicitados.':!checks[0]?'Primera meta: coloca el cubo en X = 1.0.':!checks[1]?'¡Movimiento conseguido! Ahora gira el cubo hasta 45° en Z.':'¡Movimiento y rotación conseguidos! Ajusta la escala a 2.0.';renderCanvas(canvasControllers.get($('#activityCanvas')));}
['activityX','activityRot','activityScale'].forEach(id=>$('#'+id).addEventListener('input',updateActivity));
$('#resetActivity').addEventListener('click',()=>{[['activityX',0],['activityRot',0],['activityScale',1]].forEach(([id,v])=>$('#'+id).value=v);updateActivity();});updateActivity();

/* ---------- Tres proyectos: cada uno tiene anticipación, construcción y consolidación ---------- */
const projectData={
 cup:{
  name:'TAZA',base:'Cilindro + toroide',parts:[
   {name:'Cuerpo',mesh:cupBodyMesh(),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#df8250'},
   {name:'Borde',mesh:torusMesh(.52,.055,32,8),pos:[0,0,.61],scale:[1,1,1],rot:[0,0,0],color:'#f2b27e'},
   {name:'Asa',mesh:torusMesh(.45,.105,32,10),pos:[.68,-.46,.02],scale:[.95,.95,.95],rot:[Math.PI/2,0,0],color:'#df8250'}
  ],
  anticipation:{title:'¿Qué formas reconoces en una taza?',text:'Observa el objeto y piensa cómo separarías su cuerpo, el borde y el asa en piezas geométricas.',question:'¿Qué combinación representa mejor una taza sencilla?',options:['Cilindro + toroide','Cubo + cono','Esfera + plano'],correct:0,feedback:'El cuerpo puede iniciarse con un cilindro y el asa con un toroide. En un modelo más detallado, el cuerpo se ahueca en Modo Edición.'},
  steps:[
   {title:'Construye el cuerpo',text:'Añade un cilindro. Escálalo ligeramente en X e Y si hace falta y mantén una altura suficiente. Para una taza hueca, entra en Modo Edición, selecciona la cara superior, usa Inset (I) y Extrude (E) hacia abajo.',code:'Shift + A → Malla → Cilindro\nTab → Modo Edición\nCara superior → I → E'},
   {title:'Define el borde',text:'Añade un toroide fino y colócalo en el contorno superior. Ajusta su escala para que coincida con el diámetro del cuerpo.',code:'Shift + A → Malla → Toroide\nS → ajustar tamaño\nG → Z → ubicar en el borde'},
   {title:'Añade el asa',text:'Añade otro toroide. Rótalo 90° sobre X para ponerlo vertical y muévelo al costado. El asa debe atravesar ligeramente la pared para que parezca unida.',code:'Shift + A → Malla → Toroide\nR → X → 90\nG → X → ubicar el asa\nCtrl + S → Guardar'}
  ],
  consolidation:{question:'¿Qué operación usarías para ahuecar el cilindro en Modo Edición?',options:['Inset (I) y Extrude (E)','Solo mover (G)','Duplicar (Shift + D)'],correct:0,feedback:'Inset crea un borde interior en la cara seleccionada y Extrude desplaza la nueva región para formar el hueco.'}
 },
 snowman:{
  name:'MUÑECO DE NIEVE',base:'Esferas + cono + cilindros',parts:[
   {name:'Cuerpo',mesh:combineParts([
    {mesh:sphereMesh(24,14),pos:[0,0,-.40],scale:[.62,.62,.62]},
    {mesh:sphereMesh(24,14),pos:[0,0,.34],scale:[.46,.46,.46]},
    {mesh:sphereMesh(24,14),pos:[0,0,.94],scale:[.35,.35,.35]}
   ],'Snowman Body'),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#e6edf2'},
   {name:'Ojos y sonrisa',mesh:combineParts([
    {mesh:sphereMesh(12,8),pos:[-.20,-.445,1.02],scale:[.068,.068,.068]},
    {mesh:sphereMesh(12,8),pos:[.20,-.445,1.02],scale:[.068,.068,.068]},
    {mesh:sphereMesh(8,6),pos:[-.09,-.42,.80],scale:[.026,.026,.026]},
    {mesh:sphereMesh(8,6),pos:[0,-.43,.78],scale:[.026,.026,.026]},
    {mesh:sphereMesh(8,6),pos:[.09,-.42,.80],scale:[.026,.026,.026]}
   ],'Snowman Face Details'),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#25313b'},
   {name:'Nariz',mesh:coneMesh(.11,.38,20),pos:[0,-.46,.91],scale:[1,1,1],rot:[Math.PI/2,0,0],color:'#e98945'},
   {name:'Sombrero',mesh:combineParts([
    {mesh:cylinderMesh(.43,.10,32),pos:[0,0,1.23]},
    {mesh:cylinderMesh(.27,.36,32),pos:[0,0,1.45]}
   ],'Top Hat'),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#526b83'}
  ],
  anticipation:{title:'Descompón el muñeco en volúmenes',text:'Un personaje sencillo puede construirse apilando tres esferas de distintos tamaños y añadiendo detalles de rostro y un sombrero.',question:'¿Qué primitiva conviene usar para el cuerpo y la cabeza?',options:['Esferas UV','Planos','Toroides'],correct:0,feedback:'Las esferas UV permiten crear volúmenes redondeados. Puedes cambiar su tamaño con S y ubicarlas con G.'},
  steps:[
   {title:'Apila las esferas',text:'Añade tres esferas UV: una grande para la base, una mediana para el torso y una pequeña para la cabeza. Muévelas sobre el eje Z para que se superpongan ligeramente.',code:'Shift + A → Malla → Esfera UV\nS → ajustar tamaño\nG → Z → apilar las tres esferas'},
   {title:'Coloca los ojos y la sonrisa',text:'Añade dos esferas pequeñas como ojos y tres puntos pequeños para representar la sonrisa. Colócalos sobre la superficie frontal de la cabeza.',code:'Shift + A → Malla → Esfera UV\nS → reducir tamaño\nG → X / Y / Z → distribuir ojos y boca\nShift + D → duplicar'},
   {title:'Añade la nariz y el sombrero',text:'Orienta un cono corto hacia delante para formar la nariz. Después crea el ala del sombrero con un cilindro bajo y la copa con otro cilindro más estrecho y alto.',code:'Shift + A → Malla → Cono\nR → X → 90° → orientar nariz\nShift + A → Malla → Cilindro\nS / G → formar sombrero\nCtrl + S → Guardar'}
  ],
  consolidation:{question:'¿Qué transformación permite hacer más pequeña la esfera de la cabeza?',options:['Rotar (R)','Escalar (S)','Mover (G)'],correct:1,feedback:'Escalar (S) cambia las dimensiones de un objeto. Para reducirlo, aplica un valor menor que 1.'}
 },
 house:{
  name:'CASA',base:'Cubo + dos planos inclinados',parts:[
   {name:'Cuerpo',mesh:cubeMesh(),pos:[0,0,-.05],scale:[.92,.72,.7],rot:[0,0,0],color:'#d98b5c'},
   {name:'Techo',mesh:combineParts([
    {mesh:cubeMesh(),pos:[-.44,0,.94],scale:[.64,.84,.075],rot:[0,-.60,0]},
    {mesh:cubeMesh(),pos:[.44,0,.94],scale:[.64,.84,.075],rot:[0,.60,0]}
   ],'Gable Roof'),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#a9573f'},
   {name:'Puerta y ventanas',mesh:combineParts([
    {mesh:cubeMesh(),pos:[0,-.75,-.42],scale:[.20,.035,.33]},
    {mesh:cubeMesh(),pos:[-.53,-.75,.0],scale:[.17,.035,.17]},
    {mesh:cubeMesh(),pos:[.53,-.75,.0],scale:[.17,.035,.17]}
   ],'Facade Details'),pos:[0,0,0],scale:[1,1,1],rot:[0,0,0],color:'#79a8c4'}
  ],
  anticipation:{title:'Identifica las partes de una casa',text:'Observa el cuerpo, el techo, la puerta y las ventanas. Piensa qué formas base pueden representar cada parte.',question:'¿Qué combinación forma el volumen principal y el techo?',options:['Cubo + dos planos inclinados','Esfera + toroide','Cono + plano'],correct:0,feedback:'El cuerpo puede partir de un cubo y el tejado puede construirse con dos piezas planas inclinadas. Puerta y ventanas se añaden con cubos aplanados.'},
  steps:[
   {title:'Construye el cuerpo',text:'Añade un cubo y escálalo para formar el volumen principal de la casa. Conserva una base rectangular y una altura moderada.',code:'Shift + A → Malla → Cubo\nS → X / Y / Z → ajustar dimensiones\nG → Z → ubicar sobre el suelo'},
   {title:'Forma el tejado a dos aguas',text:'Crea dos cubos muy delgados y alargados. Rota uno hacia la izquierda y otro hacia la derecha, de modo que sus bordes superiores se encuentren en el centro formando una cumbrera.',code:'Shift + A → Malla → Cubo\nS → aplanar y alargar\nR → Y → -35° / +35°\nG → X / Z → colocar ambos faldones'},
   {title:'Agrega puerta y ventanas',text:'Añade cubos pequeños, aplánalos y colócalos en la fachada. Duplica una ventana para el otro lado y comprueba la alineación.',code:'Shift + A → Malla → Cubo\nS → reducir y aplanar\nG → X / Y / Z → ubicar\nShift + D → duplicar ventanas'}
  ],
  consolidation:{question:'¿Qué herramienta permite crear una copia de una ventana para colocarla al otro lado?',options:['Duplicar (Shift + D)','Escalar (S)','Tab'],correct:0,feedback:'Shift + D duplica el objeto seleccionado y permite desplazar la copia a otra posición.'}
 }
};

let currentProject='cup',projectPhase=0,projectStep=0;
function projectScene(){const p=projectData[currentProject];let count=projectPhase===0?p.parts.length:projectPhase===1?Math.min(p.parts.length,Math.max(1,projectStep+1)):p.parts.length;return p.parts.slice(0,count).map(item=>({mesh:item.mesh,position:item.pos,scale:item.scale,rotation:item.rot,color:item.color}));}
function updateProjectScene(){const p=projectData[currentProject];const count=projectPhase===0?p.parts.length:projectPhase===1?Math.min(p.parts.length,Math.max(1,projectStep+1)):p.parts.length;$('#projectName').textContent=`PROYECTO 0${Object.keys(projectData).indexOf(currentProject)+1} / ${p.name}`;$('#projectBuildLabel').textContent=projectPhase===0?'MODELO DE REFERENCIA':projectPhase===1?`CONSTRUCCIÓN ${count}/${p.parts.length}`:'MODELO TERMINADO';$('#projectBuildCount').textContent=`${count} / ${p.parts.length}`;$('#projectBuildProgress').style.width=`${count/p.parts.length*100}%`;renderCanvas(canvasControllers.get($('#projectCanvas')));}
function setProject(project){currentProject=project;projectPhase=0;projectStep=0;const camera=canvasControllers.get($('#projectCanvas'));if(camera){Object.assign(camera.view,cameraDefaults);if(project==='snowman'){camera.view.yaw=.18;camera.view.pitch=-.50;}}$$('.project-selector').forEach(b=>{const on=b.dataset.project===project;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});$$('.project-phase-tab').forEach(b=>{const on=Number(b.dataset.phase)===0;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});renderProjectPhase();}
function setProjectPhase(phase){projectPhase=phase;if(phase===1)projectStep=0;$$('.project-phase-tab').forEach(b=>{const on=Number(b.dataset.phase)===phase;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});renderProjectPhase();}
function renderProjectPhase(){const p=projectData[currentProject],host=$('#projectPhaseContent');updateProjectScene();
  if(projectPhase===0){const a=p.anticipation;host.innerHTML=`<span class="phase-tag">FASE 01 / ANTICIPACIÓN</span><h3>${a.title}</h3><p>${a.text}</p><p><b>${a.question}</b></p><div class="project-choice-list">${a.options.map((v,i)=>`<button type="button" data-project-answer="${i}">${String.fromCharCode(65+i)}. ${v}</button>`).join('')}</div><div class="project-feedback" id="projectFeedback" aria-live="polite"></div><button class="button button-primary button-small" id="goBuild" type="button">Continuar a construcción →</button>`;
    $$('[data-project-answer]',host).forEach(btn=>btn.addEventListener('click',()=>{const ok=Number(btn.dataset.projectAnswer)===a.correct;$$('[data-project-answer]',host).forEach(b=>b.classList.toggle('selected',b===btn));$('#projectFeedback').textContent=(ok?'¡Correcto! ':'Revisa la forma elegida. ')+a.feedback;$('#projectFeedback').style.color=ok?'var(--green)':'var(--orange-2)';}));$('#goBuild').addEventListener('click',()=>setProjectPhase(1));
  } else if(projectPhase===1){const st=p.steps[projectStep];host.innerHTML=`<span class="phase-tag">FASE 02 / CONSTRUCCIÓN · PASO ${projectStep+1} DE ${p.steps.length}</span><h3>${st.title}</h3><p>${st.text}</p><div class="construction-box"><b>Acciones sugeridas en Blender</b><p>${st.code.replace(/\n/g,'<br>')}</p></div><div class="construction-controls"><button class="button button-outline button-small" id="projectPrev" type="button" ${projectStep===0?'disabled':''}>← Anterior</button><span>Parte ${projectStep+1}/${p.steps.length}</span><button class="button button-primary button-small" id="projectNext" type="button">${projectStep===p.steps.length-1?'Consolidar →':'Siguiente →'}</button></div>`;
    $('#projectPrev').addEventListener('click',()=>{projectStep=Math.max(0,projectStep-1);renderProjectPhase();});$('#projectNext').addEventListener('click',()=>{if(projectStep<p.steps.length-1){projectStep++;renderProjectPhase();}else setProjectPhase(2);});
  } else {const c=p.consolidation;host.innerHTML=`<span class="phase-tag">FASE 03 / CONSOLIDACIÓN</span><h3>Comprueba lo que construiste</h3><p>${c.question}</p><div class="project-choice-list">${c.options.map((v,i)=>`<button type="button" data-project-check="${i}">${String.fromCharCode(65+i)}. ${v}</button>`).join('')}</div><div class="project-feedback" id="projectFeedback" aria-live="polite"></div><button class="button button-outline button-small" id="restartProject" type="button">Repetir este ejemplo ↺</button>`;
    $$('[data-project-check]',host).forEach(btn=>btn.addEventListener('click',()=>{const ok=Number(btn.dataset.projectCheck)===c.correct;$$('[data-project-check]',host).forEach(b=>b.classList.toggle('selected',b===btn));$('#projectFeedback').textContent=(ok?'¡Muy bien! ':'Respuesta no correcta. ')+c.feedback;$('#projectFeedback').style.color=ok?'var(--green)':'var(--orange-2)';}));$('#restartProject').addEventListener('click',()=>setProject(currentProject));
  }
}
setupCanvas($('#projectCanvas'),projectScene,{grid:true,axes:true});$$('.project-selector').forEach(b=>b.addEventListener('click',()=>setProject(b.dataset.project)));$$('.project-phase-tab').forEach(b=>b.addEventListener('click',()=>setProjectPhase(Number(b.dataset.phase))));$('#resetProjectView').addEventListener('click',()=>{const camera=canvasControllers.get($('#projectCanvas'));if(camera){Object.assign(camera.view,cameraDefaults);if(currentProject==='snowman'){camera.view.yaw=.18;camera.view.pitch=-.50;}renderCanvas(camera);}});renderProjectPhase();

/* ---------- Evaluación independiente: 10 preguntas, 10 puntos ---------- */
const quizAnswers={0:{answer:'b',why:'Blender es una suite gratuita y de código abierto para creación 3D.'},1:{answer:'a',why:'La Vista 3D permite visualizar y manipular objetos.'},2:{answer:'b',why:'MMB y arrastrar se utiliza para orbitar la Vista 3D.'},3:{answer:'c',why:'El eje Z representa la altura.'},4:{answer:'a',why:'El cilindro tiene dos bases circulares paralelas.'},5:{answer:'b',why:'G activa el movimiento (Grab).'},6:{answer:'a',why:'En Modo Edición se cambia la geometría de la malla.'},7:{answer:'c',why:'El vértice es un punto del espacio 3D.'},8:{answer:'a',why:'Tab alterna entre Modo Objeto y Modo Edición.'},9:{answer:'b',why:'Los proyectos editables de Blender se guardan habitualmente como archivos .blend.'}};
function updateQuizCount(){let n=0;for(let i=0;i<10;i++)if($(`input[name="q${i}"]:checked`))n++;$('#quizAnswered').textContent=`${n} / 10 respondidas`;}
$$('#quizQuestions input').forEach(input=>input.addEventListener('change',updateQuizCount));
$('#finishQuiz').addEventListener('click',()=>{
  const unanswered=[];for(let i=0;i<10;i++)if(!$(`input[name="q${i}"]:checked`))unanswered.push(i);
  if(unanswered.length){$('#quizValidation').textContent=`Faltan ${unanswered.length} pregunta(s). Responde todas antes de finalizar.`;const field=$(`.quiz-question[data-q="${unanswered[0]}"]`);field.scrollIntoView({behavior:'smooth',block:'center'});field.style.outline='2px solid var(--orange)';setTimeout(()=>field.style.outline='',1300);return;}
  let score=0;
  for(let i=0;i<10;i++){const chosen=$(`input[name="q${i}"]:checked`).value;const correct=quizAnswers[i].answer;const field=$(`.quiz-question[data-q="${i}"]`);const feedback=$('.question-feedback',field);const isCorrect=chosen===correct;if(isCorrect)score++;field.classList.toggle('correct',isCorrect);field.classList.toggle('incorrect',!isCorrect);feedback.textContent=(isCorrect?'Correcto. ':'Incorrecto. ')+quizAnswers[i].why;$$('input',field).forEach(inp=>inp.disabled=true);}
  const titles=score>=9?['Excelente','Dominas los fundamentos de Blender.']:score>=7?['Muy bien','Has comprendido los principales conceptos.']:score>=5?['Debes reforzar algunos contenidos.','Repasa las secciones indicadas en la retroalimentación.']:['Vuelve a intentarlo','Revisa los contenidos y vuelve a intentarlo.'];
  $('#finalScore').textContent=score.toFixed(0);$('#resultTitle').textContent=titles[0];$('#resultMessage').textContent=titles[1];$('#resultDetail').textContent=`Respuestas correctas: ${score} de 10. Calificación: ${score}/10 puntos.`;$('#quizResult').hidden=false;$('#quizValidation').textContent='Evaluación finalizada. Las respuestas correctas e incorrectas están marcadas en cada pregunta.';$('#finishQuiz').disabled=true;$('#quizResult').scrollIntoView({behavior:'smooth',block:'nearest'});
});
$('#resetQuiz').addEventListener('click',()=>{$$('#quizQuestions input').forEach(input=>{input.checked=false;input.disabled=false;});$$('.quiz-question').forEach(field=>{field.classList.remove('correct','incorrect');$('.question-feedback',field).textContent='';});$('#quizResult').hidden=true;$('#quizValidation').textContent='Evaluación reiniciada. Puedes volver a responder.';$('#finishQuiz').disabled=false;updateQuizCount();});

/* ---------- Tema, menú móvil y progreso de lectura ---------- */
let savedTheme=null;try{savedTheme=localStorage.getItem('blenderLabTheme');}catch(err){savedTheme=null;}if(savedTheme==='light')document.body.classList.add('light-theme');
$('#themeToggle').addEventListener('click',()=>{document.body.classList.toggle('light-theme');try{localStorage.setItem('blenderLabTheme',document.body.classList.contains('light-theme')?'light':'dark');}catch(err){}$('#themeToggle').textContent=document.body.classList.contains('light-theme')?'☾':'☼';});
$('#menuToggle').addEventListener('click',()=>{const open=$('.main-nav').classList.toggle('open');$('#menuToggle').setAttribute('aria-expanded',String(open));$('#menuToggle').textContent=open?'×':'☰';});
$$('.main-nav a').forEach(link=>link.addEventListener('click',()=>{$('.main-nav').classList.remove('open');$('#menuToggle').setAttribute('aria-expanded','false');$('#menuToggle').textContent='☰';}));
function updateReadingProgress(){const max=document.documentElement.scrollHeight-window.innerHeight;const pct=max>0?window.scrollY/max*100:0;$('#readingProgress').style.width=`${pct}%`;}
window.addEventListener('scroll',updateReadingProgress,{passive:true});updateReadingProgress();

/* ---------- Actividades de las fases de Anticipación y Consolidación ---------- */
const anticipationHints={
  games:'En los videojuegos, los modelos 3D representan personajes, escenarios y objetos que pueden observarse desde distintos ángulos.',
  architecture:'En arquitectura, el modelado 3D ayuda a visualizar volúmenes, espacios y proporciones antes de construir.',
  animation:'En animación y cine, los modelos 3D pueden convertirse en personajes, escenarios y elementos para contar historias.',
  design:'En diseño de productos, los modelos 3D permiten estudiar la forma y proporción de objetos antes de fabricarlos.',
  printing:'En impresión 3D, el modelo digital sirve como base para fabricar una pieza física.'
};
const anticipationSelected=new Set();
$$('.anticipation-choice').forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.context;
  if(anticipationSelected.has(key)){anticipationSelected.delete(key);button.classList.remove('selected');button.setAttribute('aria-pressed','false');}
  else{anticipationSelected.add(key);button.classList.add('selected');button.setAttribute('aria-pressed','true');}
  const feedback=$('#anticipationFeedback');
  if(anticipationSelected.size===0){feedback.textContent='Selecciona al menos un ámbito para descubrir la relación con el modelado 3D.';return;}
  feedback.textContent=[...anticipationSelected].map(k=>anticipationHints[k]).join(' ');
}));
$('#anticipationNote')?.addEventListener('input',()=>{
  const status=$('#anticipationNoteStatus');
  status.textContent=$('#anticipationNote').value.trim()?'Idea inicial registrada en esta sesión.':'Tu reflexión permanece en esta sesión.';
});
$$('.self-check-box').forEach(box=>box.addEventListener('change',()=>{
  const total=$$('.self-check-box:checked').length;
  $('#selfCheckProgress').textContent=`${total} / 6 logrados`;
}));

/* ---------- Navegación por fases en la misma página + refresco de modelos 3D ---------- */
const pageViews = $$('.page-view');

function refreshVisibleCanvases() {
  canvasControllers.forEach((ctrl, canvas) => {
    if (canvas && canvas.offsetParent !== null) {
      requestAnimationFrame(() => renderCanvas(ctrl));
    }
  });
}

function showPageView(targetId, shouldScroll = true) {
  const cleanId = (targetId || '').replace(/^#/, '');
  if (!cleanId) return;

  const targetEl = document.getElementById(cleanId);
  if (!targetEl) return;

  const parentView = targetEl.classList.contains('page-view')
    ? targetEl
    : targetEl.closest('.page-view');

  if (parentView && pageViews.length) {
    pageViews.forEach(view => view.classList.toggle('is-active', view === parentView));
  }

  $$('.main-nav a').forEach(link => {
    link.classList.toggle('is-active', link.getAttribute('href') === `#${parentView ? parentView.id : cleanId}`);
  });
  $$('.roadmap-step').forEach(step => {
    step.classList.toggle('is-active', step.getAttribute('href') === `#${parentView ? parentView.id : cleanId}`);
  });

  refreshVisibleCanvases();
  if (typeof updateActivity === 'function') updateActivity();
  if (typeof updateProjectScene === 'function') updateProjectScene();

  if (shouldScroll) {
    if (parentView && targetEl === parentView) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (!anchor) return;
  const href = anchor.getAttribute('href');
  if (!href || href === '#') return;
  const target = document.querySelector(href);
  if (!target) return;

  event.preventDefault();
  showPageView(href, true);
});

const initialHash = window.location.hash && document.querySelector(window.location.hash)
  ? window.location.hash
  : '#inicio';
showPageView(initialHash, false);