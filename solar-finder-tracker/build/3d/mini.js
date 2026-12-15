// Small 3D view of the finder for the SFT page's Build it section (the full view is build/3d/).
// Put <div class="mini3d"></div> on the page and load this script with defer. It waits until the
// box is near the screen, then loads three.js and models.js (beside this file), and shows the finder
// turning slowly until someone drags it. Without WebGL it leaves the box's still picture as it is.
(function(){
const boxes=[...document.querySelectorAll('.mini3d')];if(!boxes.length)return;
const here=document.currentScript.src.replace(/[^/]*$/,'');
const glOK=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl')||c.getContext('experimental-webgl'))}catch(e){return false}})();
if(!glOK)return;
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
let ready=null;
const need=()=>ready||(ready=(window.THREE?Promise.resolve():load('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js'))
 .then(()=>window.THREE.OrbitControls?0:load('https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js'))
 .then(()=>window.SFT_PARTS?0:load(here+'models.js?v=2eb718e')));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
 const el=e.target;el.classList.add('loading');
 need().then(()=>{el.classList.remove('loading');start(el)}).catch(()=>el.classList.remove('loading'))}),{rootMargin:'400px 0px'});
boxes.forEach(b=>io.observe(b));

function start(el){
const T=THREE;
const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
el.textContent='';el.classList.add('live');el.append(r.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,1,5000);
scene.add(new T.HemisphereLight(0xffffff,0x334455,0.75));
const sun=new T.DirectionalLight(0xffffff,0.75);sun.position.set(80,140,120);scene.add(sun);
const fill=new T.DirectionalLight(0xffffff,0.3);fill.position.set(-120,40,-80);scene.add(fill);
const root=new T.Group();root.rotation.x=-Math.PI/2;scene.add(root);  // model: z up, looks along +y
for(const p of SFT_PARTS){ if(p.hidden)continue;
 let g;
 if(p.standin){
  if(p.kind==='cyl')g=new T.CylinderGeometry(p.size[0],p.size[0],p.size[1],40);
  else g=new T.BoxGeometry(p.size[0],p.size[1],p.size[2]);
  g.translate(p.at[0],p.at[1],p.at[2]);
 }else{g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.v,3));g.setIndex(p.i)}
 g.computeVertexNormals();
 root.add(new T.Mesh(g,new T.MeshStandardMaterial({color:p.colour,roughness:p.standin?0.5:0.75,metalness:p.key==='lens'?0.3:0,
  transparent:p.key==='film',opacity:p.key==='film'?0.88:1,side:T.DoubleSide,flatShading:!p.standin})));
}
root.updateMatrixWorld(true);
const box=new T.Box3().setFromObject(root),centre=box.getCenter(new T.Vector3()),radius=box.getSize(new T.Vector3()).length()/2;
const ctl=new T.OrbitControls(cam,r.domElement);
ctl.enableDamping=true;ctl.enablePan=false;ctl.enableZoom=false;ctl.autoRotate=!('still' in el.dataset);ctl.autoRotateSpeed=1.2;
r.domElement.style.touchAction='pan-y';           // a vertical swipe still scrolls the page
ctl.addEventListener('start',()=>{ctl.autoRotate=false});
ctl.target.copy(centre);cam.near=radius/60;cam.far=radius*60;
function fit(){const d=radius*Math.max(3,3.6/Math.sqrt(cam.aspect))/Math.min(1,Math.pow(cam.aspect,0.85));
 cam.position.copy(centre).add(new T.Vector3(0.75,0.45,-0.95).normalize().multiplyScalar(d));cam.updateProjectionMatrix();ctl.update()}
let fitted=false;
new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(!fitted){fitted=true;fit()}}).observe(el);
let shown=true;new IntersectionObserver(es=>{shown=es[0].isIntersecting}).observe(el);
(function loop(){requestAnimationFrame(loop);if(!shown||document.hidden)return;ctl.update();r.render(scene,cam)})();
}
})();
