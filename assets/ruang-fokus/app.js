'use strict'
const $ = s => document.querySelector(s)
const key = 'ruang-fokus-v1'
const modes = ['Fokus','Jeda pendek','Jeda panjang']
const dialog = $('dialog')
const system = matchMedia('(prefers-color-scheme: dark)')
const defaults = {
  tasks:['Menyusun proposal proyek','Riset referensi desain','Membalas email'].map((name,id)=>({id,name,done:id===2})),
  active:0, log:[], minutes:[25,5,15], goal:4, cycle:4, theme:'light', streak:true,
  ambient:'', volume:40, sound:false, bellVolume:70, notify:false,
  mode:0, remaining:1500000, end:0, started:0, projects:[]
}
let state = structuredClone(defaults), day, timer, notice, memoryOnly=false
function tell(msg){
  clearTimeout(notice)
  const node=$('dialog[open] .message')||$('#status')
  node.textContent=msg
  notice=setTimeout(()=>node.textContent='',4500)
}
function read(){
  if(memoryOnly) return
  try{return JSON.parse(localStorage.getItem(key))}
  catch{memoryOnly=true; tell('Penyimpanan tidak tersedia. Gunakan ekspor sebelum menutup halaman.')}
}
function save(){
  if(memoryOnly) return
  try{localStorage.setItem(key,JSON.stringify(state))}
  catch{memoryOnly=true; tell('Perubahan hanya tersimpan di tab ini. Ekspor data untuk mencadangkan.')}
}
function validate(d){
  const int=(v,max,min=1)=>Number.isSafeInteger(v)&&v>=min&&v<=max
  const name=(v,n)=>typeof v==='string'&&v.length<=n
  const item=t=>name(t.name,120)&&t.name.trim()&&name(t.project??'',40)
  if(!Array.isArray(d.tasks)||!d.tasks.every(t=>item(t)&&int(t.id,Number.MAX_SAFE_INTEGER,0)&&typeof t.done==='boolean')||
    new Set(d.tasks.map(t=>t.id)).size!==d.tasks.length||!Array.isArray(d.log)||
    !d.log.every(l=>item(l)&&int(l.mode,2,0)&&int(l.min,180)&&int(l.at,8640000000000000)&&(!l.start||int(l.start,l.at)))||
    !Array.isArray(d.minutes)||d.minutes.length!==3||!d.minutes.every((v,i)=>int(v,[180,60,90][i]))||
    !int(d.goal,99)||!int(d.cycle??4,20)||!['dark','light','auto'].includes(d.theme)||!['','rain','surf'].includes(d.ambient)||
    !int(d.volume??40,100,0)||!int(d.bellVolume??70,100,0)||!Array.isArray(d.projects??[])||!(d.projects??[]).every(p=>name(p,40))) throw Error()
  const next={...defaults}
  for(const k of Object.keys(defaults)) if(d[k]!=null) next[k]=d[k]
  if(!int(next.mode,2,0)||!int(next.end,8640000000000000,0)) throw Error()
  if(d.remaining==null) next.remaining=Math.round(d.left*1000)
  const limit=next.minutes[next.mode]*60000
  if(!int(next.remaining,limit,0))next.remaining=limit
  if(!int(next.started,8640000000000000,0))next.started=0
  return next
}
function el(parent,tag,cls='',text=''){
  const node=document.createElement(tag)
  node.className=cls;node.textContent=text;parent.append(node)
  return node
}
function action(parent,cls,label,text,fn){
  const b=el(parent,'button',cls,text)
  b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=fn
  return b
}
const active=()=>state.tasks.find(t=>t.id===state.active&&!t.done)
const date=t=>new Date(t).toLocaleDateString('id-ID')
const time=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
const fmt=ms=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')
const lengthMs=()=>state.minutes[state.mode]*60000
const left=()=>state.end?Math.max(0,state.end-Date.now()):state.remaining
const stats=()=>{
  const days=new Map(), now=date(Date.now())
  let n=0
  for(const l of state.log) if(!l.mode){
    const d=date(l.at)
    days.set(d,(days.get(d)||0)+l.min)
    if(d===now)n++
  }
  const cursor=new Date(),week=[]
  for(let i=0;i<7;i++){
    week.unshift([cursor.toLocaleDateString('id-ID',{day:'numeric',month:'short'}),days.get(date(cursor))||0])
    cursor.setDate(cursor.getDate()-1)
  }
  const d=new Date()
  let streak=0
  if(!days.has(now))d.setDate(d.getDate()-1)
  while(days.has(date(d))){streak++;d.setDate(d.getDate()-1)}
  return {n,total:days.get(now)||0,week,streak}
}
function chooseActive(){
  if(!active())state.active=state.tasks.find(t=>!t.done)?.id??null
}
function drawTasks(){
  const projects=$('#projects'),list=$('#tasks')
  projects.replaceChildren();list.replaceChildren()
  for(const p of projectNames())el(projects,'option','',p)
  $('#count').textContent=state.tasks.filter(t=>t.done).length+' / '+state.tasks.length+' selesai'
  if(!state.tasks.length)el(list,'li','empty','Tambahkan tugas atau pilih template.')
  state.tasks.forEach((t,i)=>{
    const row=el(list,'li','row '+(t.done?'done':t===active()?'active':''))
    const refocus=()=>($('#tasks').children[Math.min(i,state.tasks.length-1)]?.querySelector('button')||$('#task')).focus()
    action(row,'check',(t.done?'Buka kembali ':'Selesaikan ')+t.name,'',()=>{
      t.done=!t.done;commit();refocus()
    }).setAttribute('aria-pressed',t.done)
    const b=action(row,'name','Fokus pada '+t.name,t.name,()=>{
      state.active=t.id;commit();$('#tasks').children[i].querySelector('.name').focus()
    })
    if(t.project)el(b,'small','',t.project)
    b.disabled=t.done;b.setAttribute('aria-pressed',t===active())
    action(row,'delete','Hapus '+t.name,'×',()=>{
      state.tasks.splice(i,1);commit();refocus();tell('Tugas dihapus.')
    })
  })
}
function projectNames(){return new Set([...state.projects,...state.tasks.map(t=>t.project).filter(Boolean)])}
function addTasks(names,project){
  const ids=new Set(state.tasks.map(t=>t.id))
  let id=Date.now()
  const added=names.map(name=>{
    while(ids.has(id))id++
    return {name,project,id:id++,done:false}
  })
  state.tasks.unshift(...added)
  if(!state.started)state.active=added[0].id
  commit()
  $('#tasks li').classList.add('new')
  tell(names.length+' tugas ditambahkan.')
}
$('#add').onsubmit=e=>{
  e.preventDefault()
  const input=$('#task'),name=input.value.trim()
  if(!name){tell('Isi nama tugas.');input.focus();return}
  addTasks([name],$('#project').value.trim())
  input.value='';input.focus()
}
const icons={
  rest:'<path d="M3 4h14v10a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 6h2a3 3 0 0 1 0 6h-2M2 22h17"/>',
  focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
  history:'<path d="M3 11a9 9 0 1 1 1 6M3 5v6h6m3-4v6l4 2"/>'
}
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>'
let historyLimit=10
function historyView(){
  day=date(Date.now())
  $('time').textContent=new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
  const list=$('#sessions'),{n,total}=stats(),track=$('.goal .track')
  $('#daily').textContent=n+' / '+state.goal+' sesi  ·  '+total+' menit'
  track.style.setProperty('--amount',Math.min(1,n/state.goal))
  track.setAttribute('aria-valuemax',state.goal);track.setAttribute('aria-valuenow',Math.min(n,state.goal))
  $('#total').textContent=total+' menit fokus'
  list.replaceChildren()
  if(!state.log.length)el(list,'li','empty').innerHTML=icon('history')+'Sesi akan muncul setelah timer selesai.'
  for(const l of state.log.slice(0,historyLimit)){
    const row=el(list,'li','session')
    el(row,'span','badge '+(l.mode?'rest':'')).innerHTML=icon(l.mode?'rest':'focus')
    const info=el(row,'div','',l.name)
    if(l.project)el(info,'small','',l.project)
    el(info,'small','',(day===date(l.at)?'':date(l.at)+' · ')+time(l.start||l.at-l.min*60000)+' – '+time(l.at))
    el(row,'span','',l.min+' mnt')
  }
  if(state.log.length>historyLimit)action(el(list,'li','row'),'link','Riwayat lainnya','Tampilkan lagi',()=>{historyLimit+=10;historyView()})
}
function controls(){
  const {mode,end,started}=state
  const running=!!end, paused=!!started&&!running
  document.querySelectorAll('.modes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  $('#hero').classList.toggle('rest',!!mode)
  $('#hero').classList.toggle('running',running)
  $('#play').textContent=running?'Jeda':paused?'Lanjutkan':mode?'Mulai jeda':'Mulai'
  const status=paused?'Dijeda':running?'Fokus':'Aktif'
  const hint=mode?(paused?'Jeda dihentikan sementara':running?'Istirahat sejenak, rilekskan bahu':'Istirahat sejenak selama '+state.minutes[mode]+' menit'):
    status+'　/　'+(active()?.name||'Fokus tanpa tugas')
  $('#current').textContent=hint;$('#current').title=hint
  const n=running?stats().n:0
  $('#hint').textContent=mode?'':paused?'Timer dijeda':running?'Sesi '+(n+1)+(n>=state.goal?' · Target tercapai':' dari '+state.goal):''
  $('#full').hidden=!!mode&&!document.fullscreenElement
  $('#back').hidden=!mode||!!document.fullscreenElement
  $('#full').setAttribute('aria-label',document.fullscreenElement?'Keluar dari layar penuh':'Layar penuh')
  $('#sound').classList.toggle('on',state.sound||!!state.ambient)
  $('#clock').setAttribute('aria-label','Atur durasi '+modes[mode]+', '+state.minutes[mode]+' menit')
  updateClock()
}
function updateClock(){
  const label=fmt(left())
  if($('#digits').textContent!==label)$('#digits').textContent=label
  $('#clock').classList.toggle('wide',label.length>5)
  document.title=(state.end?label+' · ':'')+'Ruang Fokus'
}
function theme(value=state.theme){
  document.documentElement.classList.toggle('dark',value==='dark'||value==='auto'&&system.matches)
}
system.onchange=()=>theme()
function render(){
  chooseActive();theme();drawTasks();historyView();controls();schedule()
}
function commit(){chooseActive();save();render()}
function reset(mode){
  state.mode=mode;state.remaining=lengthMs();state.started=state.end=0
}
function allowChange(){
  return !state.started||confirm('Hapus progres sesi ini dan atur ulang timer?')
}
function changeMode(mode){
  if(mode!==state.mode&&allowChange()){reset(mode);commit()}
}
document.querySelectorAll('.modes button').forEach((b,i)=>b.onclick=()=>changeMode(i))
$('#back').onclick=()=>changeMode(0)
$('#reset').onclick=()=>{if(allowChange()){reset(state.mode);commit();tell('Timer diatur ulang.')}}
$('#play').onclick=()=>{
  if(state.end&&Date.now()>=state.end){tick();return}
  unlock()
  if(state.end){state.remaining=left();state.end=0}
  else{state.started ||= Date.now();state.end=Date.now()+state.remaining}
  commit()
}
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#hero').requestFullscreen()}
  catch{tell('Layar penuh tidak tersedia di browser ini.')}
}
document.addEventListener('fullscreenchange',controls)
function schedule(){
  clearTimeout(timer)
  const now=new Date(),midnight=new Date(now).setHours(24,0,0,0)
  timer=setTimeout(tick,state.end?Math.max(0,(left()-1)%1000+1):midnight-Date.now()+10)
}
function tick(){
  if(state.end&&Date.now()>=state.end){finish(state.end);return}
  if(day!==date(Date.now())){historyView();controls()}
  else updateClock()
  schedule()
}
let finishing=false
async function finish(end){
  if(finishing)return
  finishing=true
  function record(){
    const saved=read()
    if(saved&&saved.end!==end){receive(saved);return}
    if(state.end!==end)return
    if(saved)state=validate(saved)
    const {mode,started}=state
    const name=mode?modes[mode]:active()?.name||'Fokus tanpa tugas'
    if(!state.log.some(l=>l.at===end))state.log.unshift({mode,name,at:end,start:started||end-lengthMs(),min:state.minutes[mode],project:mode?'':active()?.project||''})
    const n=state.log.filter(l=>!l.mode).length
    const next=mode?0:n%state.cycle===0?2:1
    reset(next);commit()
    const msg=mode?'Istirahat selesai. Siap untuk fokus lagi?':'Sesi fokus selesai. Saatnya '+modes[next].toLowerCase()+'.'
    bell();tell(msg)
    if(state.notify&&window.Notification?.permission==='granted'){
      const opts={tag:'sesi-'+end,icon:'192.png'}
      if(navigator.serviceWorker?.controller)navigator.serviceWorker.ready.then(r=>r.showNotification(msg,opts)).catch(()=>tell(msg))
      else try{new Notification(msg,opts)}catch{tell(msg)}
    }
    if(next===2&&!dialog.open&&!document.fullscreenElement)openPanel('long')
  }
  try{if(navigator.locks)await navigator.locks.request(key,record);else record()}
  finally{finishing=false}
}
function receive(latest){
  const wasFocusing=state.mode===0&&state.end
  state=validate(latest);render();syncNoise()
  if(dialog.open&&dialog.classList.contains('long')&&(state.mode!==2||state.started))dialog.close()
  if(wasFocusing&&state.mode===2&&!state.started&&state.log[0]?.at===wasFocusing&&!dialog.open&&!document.fullscreenElement)openPanel('long')
}
window.addEventListener('storage',e=>{
  if(e.key!==key||!e.newValue||memoryOnly)return
  const latest=read()
  if(latest)receive(latest)
})
document.addEventListener('visibilitychange',tick)
document.addEventListener('keydown',e=>{
  if(e.altKey||e.repeat||dialog.open||e.isComposing)return
  const k=e.key.toLowerCase()
  if((e.ctrlKey||e.metaKey)&&k==='enter'){
    e.preventDefault();if(!document.fullscreenElement)$('#task').focus()
    return
  }
  if(e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea')||e.target.matches('button')&&k===' ')return
  if(k===' '||e.shiftKey&&k==='r'){e.preventDefault();$(k===' '?'#play':'#reset').click()}
})
let audio,noise
function unlock(){
  if((state.sound||state.ambient)&&window.AudioContext){
    audio??=new AudioContext()
    audio.resume().catch(()=>tell('Suara tidak dapat dimulai.'))
    syncNoise()
  }
}
function bell(enabled=state.sound,volume=state.bellVolume){
  if(!enabled||!audio||!volume)return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.value=740
  gain.gain.setValueAtTime(volume*.002,t);gain.gain.exponentialRampToValueAtTime(.0001,t+1)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+1)
}
function syncNoise(kind=state.ambient,volume=state.volume){
  if(noise&&noise.kind!==kind){noise.source.stop();noise.wave.stop();noise=null}
  if(!kind||!audio)return
  if(!noise){
    const source=audio.createBufferSource(),buf=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const arr=buf.getChannelData(0)
    for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
    const filter=audio.createBiquadFilter(),gain=audio.createGain(),wave=audio.createOscillator(),depth=audio.createGain()
    filter.frequency.value=kind==='rain'?3800:620
    source.buffer=buf;source.loop=true;source.connect(filter).connect(gain).connect(audio.destination)
    wave.frequency.value=kind==='rain'?.32:.11
    wave.connect(depth).connect(gain.gain);wave.start();source.start()
    noise={source,wave,kind,depth,gain}
  }
  noise.gain.gain.value=volume*.002
  noise.depth.gain.value=volume*(kind==='rain'?.0002:.0014)
}
document.addEventListener('click',unlock,{once:true,capture:true})
try{
  const saved=read()
  if(saved)state=validate(saved)
  if(!state.started&&(state.end||state.remaining!==lengthMs()))state.started=state.end?state.end-lengthMs():Date.now()
}catch{memoryOnly=true;tell('Data lama tidak terbaca. Data asli tetap tersimpan.')}
render()
if(location.protocol!=='file:'&&navigator.serviceWorker)navigator.serviceWorker.register('sw.js').catch(()=>tell('Mode offline tidak tersedia.'))
