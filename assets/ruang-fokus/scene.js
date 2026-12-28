// Lathed meshes adapted from the original Ruang Fokus desk. Millimetres, Y up.
;(()=>{
const desk=document.querySelector('#desk'),canvas=desk.querySelector('canvas'),poster=desk.querySelector('img')
const motion=matchMedia('(prefers-reduced-motion: no-preference)')
let visible=false,frame=0,gl,uniform,total,failed=false
let yaw=0,pitch=.31,light=0,x=0,y=.31
const hero=document.querySelector('#hero')
function init(){
 gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true})
 if(!gl)throw Error('WebGL')
 const program=gl.createProgram()
 function shader(type,source){
   const sh=gl.createShader(type)
   gl.shaderSource(sh,source);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`attribute vec3 pos,normal,pigment;
attribute float material;
uniform vec3 camera;
varying vec3 P,N,C;
varying float M;
void main(){
 float a=camera.x,b=camera.y;
 float x=pos.x*cos(a)-pos.z*sin(a),z=pos.z*cos(a)+pos.x*sin(a);
 gl_Position=vec4(x/300.,(pos.y*cos(b)-z*sin(b)-104.)/180.,-(z*cos(b)+pos.y*sin(b))/550.,1.);
 P=pos;N=normal;C=pigment;M=material;
}`)
 shader(gl.FRAGMENT_SHADER,`precision highp float;
varying vec3 P,N,C;
varying float M;
uniform vec3 camera;
float shade(vec2 center,vec2 radius){
 vec2 d=(P.xz-center)/radius;
 return exp(-dot(d,d)*1.45);
}
void main(){
 vec3 n=normalize(N);
 vec3 l=normalize(vec3(-.62,.8,.32)),v=normalize(vec3(sin(camera.x),.32,cos(camera.x)));
 float diffuse=.70+.33*max(0.,dot(n,l))+.09*n.y+.10*max(0.,n.x);
 float spec=.38*pow(max(0.,dot(n,normalize(l+v))),36.)+.12*pow(max(0.,dot(n,normalize(vec3(.89,.3,.34)))),18.);
 float ao=1.;
 if(M>.5&&M<1.5){
   diffuse+=.023*sin(P.z*2.+sin(P.x*.045)+sin(P.z*.32))+.012*cos(P.z*6.+P.x*.03);
   ao-=.55*shade(vec2(-147.,-25.),vec2(92.,70.))+.46*shade(vec2(-53.,66.),vec2(62.,44.))+.60*shade(vec2(116.,0.),vec2(138.,100.));
 }else{
   ao-=.24*exp(-max(0.,P.y)/7.);
   if(P.x>5.&&P.y<=96.2&&P.y>94.)ao-=.5*shade(vec2(124.,-22.),vec2(52.,46.));
   if(M>3.5&&M<4.5)ao*=.56+.44*smoothstep(160.,222.,P.y);
   if(M>4.5&&M<5.5)diffuse+=.027*sin(P.y*3.1);
 }
 vec3 rgb=(C*diffuse+spec+vec3(.04,.008,0.))*ao;
 if(M>2.5&&M<3.5)rgb=vec3(1.,.83,.51)+camera.z*vec3(0.,.12,.32);
 if(P.y<158.)rgb+=vec3(1.,.62,.18)*(.10+.28*camera.z)*exp(-distance(P,vec3(-138.,136.,-16.))/120.);
 gl_FragColor=vec4(rgb,1.);
}`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link')
 gl.useProgram(program)
 uniform=gl.getUniformLocation(program,'camera')
 const {sin,cos,pow,hypot,PI,max,min}=Math,points=[],indices=[]
 const tri=(a,b,c)=>indices.push(a,b,c)
const red='f75c2e',ivory='fff4d9',pine='24725e'
function mesh(name,X,Y,B,hex,profile,depth=1,angle=0,box=1,tilt=0){
 let col=hex.match(/../g).map(v=>parseInt(v,16)),prev=[],n=name==='Handle'?12:name==='Leaf'?20:box===1?64:48
 let p=(v,q=box)=>Math.sign(v)*pow(Math.abs(v),q)
 profile.forEach(([r,h],i)=>{
 let row=[],[r0,h0]=profile[max(0,i-1)],[r1,h1]=profile[min(i+1,profile.length-1)]
 for(let j=0;j<=n;j++){
 let t=j*2*PI/n,u=p(cos(t)),v=p(sin(t)),A=r*u,D=r*v*depth
 let xx=A*cos(tilt)-h*sin(tilt),y=Y+h*cos(tilt)+A*sin(tilt),x=X+xx*cos(angle)-D*sin(angle),z=B+xx*sin(angle)+D*cos(angle)
 let a=p(cos(t),2-box)*(h1-h0),b=r0-r1,c=p(sin(t),2-box)*(h1-h0)/depth
 let k=hypot(a,b,c)||1,L=(a*cos(tilt)-b*sin(tilt))/k,N=(a*sin(tilt)+b*cos(tilt))/k,M=c/k
 let nx=L*cos(angle)-M*sin(angle),nz=L*sin(angle)+M*cos(angle)
 const kind={Oak:1,Shade:2,Glow:3,Leaf:4,Paper:5,Coffee:6,Base:2,Stem:2}[name]||0
 row.push(points.length/10)
 points.push(x,y,z,nx,N,nz,col[0]/255,col[1]/255,col[2]/255,kind)
 if(i&&j){tri(prev[j-1],row[j-1],row[j]);tri(prev[j-1],row[j],prev[j])}
 }prev=row
 })
}
function disc(n,x,y,z,r,h,c,d=1,a=0,b=1,f=2){mesh(n,x,y,z,c,[[0,0],[r-f,0],[r,.4*f],[r,h-f],[r-.3*f,h-.3*f],[r-f,h],[0,h]],d,a,b)}
disc('Oak',0,-27,0,283,27,'e9b17b',.49,0,.32,7)
disc('Base',-156,0,-33,67,11,red,1,0,1,5)
disc('Stem',-156,10,-33,8,159,red)
disc('Glow',-156,154,-33,100,9,'ffcf73')
mesh('Shade',-156,159,-33,red,Array.from({length:27},(_,i)=>[103*cos(i*PI/52),100*sin(i*PI/52)]))
for(let i=0;i<3;i++){
 let a=[-.14,.09,-.24][i],x=115+[0,6,-4][i],h=i*32,r=104-i*6,c=[pine,'eda552','c65530'][i]
 disc('Cover',x,h,-9,r,4,c,.64,a,.07,1)
 disc('Paper',x,h+4,-9,r-3,24,ivory,.63,a,.06,1)
 disc('Cover',x,h+28,-9,r,4,c,.64,a,.07,1)
}
mesh('Pot',123,96,-22,ivory,[[0,0],[33,0],[38,5],[44,68],[43,70],[39,70],[38,64],[0,64]])
disc('Soil',123,159,-22,38,3,'443022')
for(let i=0;i<16;i++){
 let a=i*2.4,h=68+35*cos(i*4),t=.14+i*.072
 mesh('Leaf',123,160,-22,['2b7450','449465','247d5e','175845'][i%4],Array.from({length:17},(_,j)=>[17*pow(sin(j*PI/16),.7),j*h/16]),.38,a,1,t)
}
// Continuous ceramic handle, with shared normals across the full circle.
for(let i=0;i<=48;i++){
 const a=i*PI/24
 for(let j=0;j<=16;j++){
   const b=j*PI/8,r=23+6*cos(b),v=points.length/10
   points.push(-13+r*cos(a),43+r*sin(a),65+6*sin(b),cos(a)*cos(b),sin(a)*cos(b),sin(b),1,.957,.851,0)
   if(i&&j){tri(v-18,v-17,v);tri(v-18,v,v-1)}
 }
}
mesh('Cup',-62,0,65,ivory,[[0,0],[33,0],[39,4],[44,15],[46,78],[45,81],[42,81],[41,78],[40,71],[0,71]])
disc('Coffee',-62,72,65,41,2,'542916')

 total=indices.length
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 for(const [i,key] of ['pos','normal','pigment','material'].entries()){
   const loc=gl.getAttribLocation(program,key)
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,i===3?1:3,gl.FLOAT,false,40,i*12)
 }
 gl.enable(gl.DEPTH_TEST)
}
function fallback(){poster.hidden=false;canvas.hidden=true}
function queue(){
 if(!motion.matches||document.hidden||!visible||failed){
   cancelAnimationFrame(frame);frame=0
   if(!motion.matches||failed)fallback()
   return
 }
 if(!frame)frame=requestAnimationFrame(draw)
}
function draw(){
 frame=0
 if(!gl)try{init()}catch{failed=true;fallback();return}
 const w=Math.min(1200,Math.round(desk.clientWidth*Math.min(2,Math.max(1.5,devicePixelRatio||1))))
 if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*.6);gl.viewport(0,0,w,canvas.height)}
 const target=hero.matches('.running:not(.rest)')?1:0
 yaw+=(x-yaw)*.2;pitch+=(y-pitch)*.2;light+=(target-light)*.16
 gl.uniform3f(uniform,yaw,pitch,light)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_SHORT,0)
 canvas.hidden=false;poster.hidden=true
 if(Math.abs(yaw-x)+Math.abs(pitch-y)+Math.abs(light-target)>.0008)queue()
}
desk.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!motion.matches)return
 const r=desk.getBoundingClientRect()
 x=((e.clientX-r.left)/r.width-.5)*.26;y=.31+(.5-(e.clientY-r.top)/r.height)*.11
 queue()
})
desk.addEventListener('pointerleave',()=>{x=0;y=.31;queue()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;queue()})
canvas.addEventListener('webglcontextrestored',()=>{gl=null;failed=false;queue()})
motion.addEventListener('change',queue)
document.addEventListener('visibilitychange',queue)
new ResizeObserver(queue).observe(desk)
new MutationObserver(queue).observe(hero,{attributeFilter:['class']})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue()}).observe(desk)
})()
