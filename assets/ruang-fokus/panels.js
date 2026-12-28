'use strict'
const titles={settings:'Pengaturan',stats:'Statistik 7 hari',duration:'Durasi kustom',project:'Proyek & template',sound:'Suara & notifikasi',theme:'Tema & streak',data:'Data & pintasan',ai:'AI lokal',long:'Jeda panjang'}
const templates={
  riset:['Tentukan pertanyaan riset','Kumpulkan referensi','Rangkum temuan'],
  proposal:['Tentukan tujuan proyek','Susun kerangka proposal','Tulis draf proposal','Hitung anggaran','Tinjau proposal']
}
const themes={light:'Terang',dark:'Gelap',auto:'Ikuti perangkat'}
const sounds={'':'Hening',rain:'Hujan ringan',surf:'Ombak'}
const closePanel=()=>dialog.close()
function openPanel(id){
  if(dialog.open){theme();syncNoise()}
  dialog.replaceChildren()
  dialog.className=id
  const top=el(dialog,'div','panelTop')
  if(id==='settings'||id==='stats')el(top,'h2','',titles[id]).id='heading'
  else el(top,'span','','Ruang Fokus')
  if(id!=='stats')action(top,'link','Tutup','Tutup',closePanel)
  if(!$('#heading'))el(dialog,'h2','',titles[id]).id='heading'
  const lines=el(dialog,'div','lines')
  const message=el(dialog,'div','message')
  message.setAttribute('role','status')
  const submit=action(dialog,'primary submit','Simpan','Simpan',closePanel)
  function cta(label,fn=closePanel){
    submit.title=submit.textContent=label;submit.setAttribute('aria-label',label);submit.onclick=fn
  }
  function preview(label,value,note){
    const card=el(dialog,'div','preview')
    lines.before(card)
    const tag=el(card,'strong','',label),big=el(card,'b','',value)
    el(card,'i','wave')
    const text=el(card,'p','',note)
    return {tag,big,text,card}
  }
  function line(label,value,fn){
    const row=el(lines,fn?'button':'div','line')
    el(row,'span','',label);el(row,'strong','',value)
    if(fn)row.onclick=fn
    return row
  }
  function step(label,value,max,change,min=1,inc=1){
    const row=el(lines,'div','line')
    const caption=el(row,'label','',label)
    const wrap=el(row,'div','step')
    const adjust=delta=>{input.value=Math.max(min,Math.min(max,+input.value+delta));change(+input.value)}
    action(wrap,'','Kurangi '+label,'−',e=>{e.preventDefault();adjust(-inc)})
    const input=el(wrap,'input')
    input.id='number-'+lines.childElementCount;caption.htmlFor=input.id
    input.type='number';input.inputMode='numeric';input.required=true;input.min=min;input.max=max;input.value=value
    input.setAttribute('aria-label',label)
    input.oninput=()=>{if(input.validity.valid)change(+input.value)}
    if(min===0)el(wrap,'span','','%')
    action(wrap,'','Tambah '+label,'+',e=>{e.preventDefault();adjust(inc)})
  }
  function valid(){
    return [...lines.querySelectorAll('input')].every(input=>input.reportValidity())
  }
  function select(label,choices,value,onChange){
    const row=el(lines,'label','line')
    el(row,'span','',label)
    const field=el(row,'select')
    field.setAttribute('aria-label',label)
    for(const [k,v] of Object.entries(choices))el(field,'option','',v).value=k
    field.value=value;field.onchange=()=>onChange(field.value)
    return field
  }
  if(id==='settings'){
    modes.forEach((m,i)=>line(m,state.minutes[i]+' menit',()=>openPanel('duration')))
    line('Target harian',state.goal+' sesi',()=>openPanel('duration'))
    line('Tema',themes[state.theme],()=>openPanel('theme'))
    line('Suara & alarm',state.ambient?sounds[state.ambient]:state.sound?'Lonceng':'Hening',()=>openPanel('sound'))
    line('Notifikasi',state.notify&&window.Notification?.permission==='granted'?'Aktif':'Nonaktif',()=>openPanel('sound'))
    line('Streak',state.streak?'Aktif':'Nonaktif',()=>openPanel('theme'))
    const more=el(dialog,'div','between')
    message.before(more)
    for(const k of ['data','ai'])action(more,'link',titles[k],titles[k],()=>openPanel(k))
    cta('Simpan',()=>{save();closePanel()})
  }
  if(id==='duration'){
    const minutes=[...state.minutes]
    let cycle=state.cycle,goal=state.goal
    const p=preview('Siklus fokus')
    function update(){
      p.big.textContent=minutes[0]+' menit'
      p.text.textContent='Jeda '+minutes[1]+' menit  ·  Jeda panjang '+minutes[2]+' menit'
    }
    update()
    modes.forEach((m,i)=>step(m,minutes[i],[180,60,90][i],v=>{minutes[i]=v;update()}))
    step('Jeda panjang tiap',cycle,20,v=>cycle=v)
    step('Target harian',goal,99,v=>goal=v)
    cta('Terapkan durasi',()=>{
      if(!valid())return
      const changed=minutes[state.mode]!==state.minutes[state.mode]
      if(changed&&!allowChange())return
      Object.assign(state,{cycle,goal,minutes})
      if(changed)reset(state.mode)
      closePanel();commit();tell('Durasi dan target disimpan.')
    })
  }
  if(id==='stats'){
    const {week,streak}=stats()
    const max=Math.max(1,...week.map(d=>d[1]))
    let sum=0
    for(const [label,v] of week){
      const row=el(lines,'div','chartRow')
      el(row,'span','',label)
      el(el(row,'div','track'),'i').style.setProperty('--amount',v/max)
      el(row,'span','',v+' mnt');sum+=v
    }
    el(lines,'p','',(sum>=60?Math.floor(sum/60)+' jam ':'')+(sum%60)+' menit'+(state.streak?' · '+streak+' hari beruntun':''))
    cta('Tutup')
  }
  if(id==='project'){
    const field=$('#project')
    const p=preview('Tugas aktif',active()?.name||'Belum ada tugas',active()?.project||'Tanpa proyek')
    const current=field.value.trim()
    const list=select('Proyek aktif',Object.fromEntries(['',...projectNames(),current].map(v=>[v,v||'Tanpa proyek'])),current,v=>field.value=v)
    const newProject=line('Proyek baru','+ Buat',()=>{
      const field=el(lines,'input')
      field.maxLength=40;field.placeholder='Nama proyek';field.setAttribute('aria-label','Nama proyek')
      const wrap=el(lines,'div','line')
      wrap.append(field)
      action(wrap,'link','Buat proyek','Buat',()=>{
        const name=field.value.trim()
        if(!name){field.focus();tell('Isi nama proyek.');return}
        if(!state.projects.includes(name))state.projects.push(name)
        $('#project').value=name;commit();openPanel('project')
      })
      newProject.replaceWith(wrap);field.focus()
    })
    const choices=[]
    function choose(k){
      choices.forEach(([name,b])=>b.setAttribute('aria-pressed',name===k))
      p.tag.textContent='Template '+k
      p.big.textContent=templates[k].length+' tugas'
      p.text.textContent=templates[k].join(' · ')
      cta('Pakai template '+k,()=>{
        addTasks(templates[k],list.value)
        closePanel();$('#task').focus()
      })
    }
    for(const [k,v] of Object.entries(templates))choices.push([k,line('Template '+k,v.length+' tugas',()=>choose(k))])
    line('Tugas baru','Tulis sendiri',()=>{closePanel();$('#task').focus()})
    cta('Pakai template proposal',()=>{addTasks(templates.proposal,list.value);closePanel()})
  }
  if(id==='theme'){
    let selected=state.theme,streak=state.streak,goal=state.goal
    const today=stats()
    const p=preview('',today.streak+' hari beruntun',today.total+' menit fokus hari ini')
    const entries=Object.entries(themes).map(([k,v])=>[k,line(k==='auto'?v:'Tema '+v.toLowerCase(),'',()=>{selected=k;update()})])
    const toggle=line('Tampilkan streak','',()=>{streak=!streak;update()})
    function update(){
      theme(selected)
      p.tag.textContent=themes[selected]
      p.big.textContent=streak?today.streak+' hari beruntun':'Streak disembunyikan'
      for(const [k,b] of entries){
        b.setAttribute('aria-pressed',k===selected)
        b.lastChild.textContent=k===selected?'Terpilih':'Pilih'
      }
      toggle.lastChild.textContent=streak?'Aktif':'Nonaktif'
      toggle.setAttribute('aria-pressed',streak)
    }
    update()
    step('Target harian',goal,99,v=>goal=v)
    cta('Simpan tampilan',()=>{
      if(!valid())return
      Object.assign(state,{theme:selected,streak,goal});commit();closePanel()
    })
  }
  if(id==='sound'){
    let {ambient,volume,sound,bellVolume,notify}=state
    notify=notify&&window.Notification?.permission==='granted'
    const p=preview('Suara latar',sounds[ambient],'Volume '+volume+'%')
    function test(alarm=false){
      if(!window.AudioContext){tell('Audio tidak tersedia di browser ini.');return}
      audio??=new AudioContext();audio.resume().catch(()=>tell('Audio diblokir browser.'))
      p.big.textContent=sounds[ambient]
      p.text.textContent='Pratinjau  ·  Volume '+volume+'%'
      syncNoise(ambient,volume)
      if(alarm)bell(sound,bellVolume)
    }
    select('Suara ambient',sounds,ambient,v=>{ambient=v;test()})
    step('Volume latar',volume,100,v=>{volume=v;test()},0,5)
    select('Alarm akhir sesi',{off:'Hening',on:'Lonceng'},sound?'on':'off',v=>{sound=v==='on';test(true)})
    step('Volume alarm',bellVolume,100,v=>{bellVolume=v;test(true)},0,5)
    const notification=line('Notifikasi',notify?'Aktif':'Nonaktif',async()=>{
      if(!notify){
        if(!window.Notification||Notification.permission==='denied'||await Notification.requestPermission().catch(()=>false)!=='granted'){
          tell('Notifikasi tidak diizinkan. Periksa izin situs di browser.');return
        }
      }
      notify=!notify
      notification.lastChild.textContent=notify?'Aktif':'Nonaktif'
      notification.setAttribute('aria-pressed',notify)
    })
    notification.setAttribute('aria-pressed',notify)
    cta('Simpan suara & notifikasi',()=>{
      if(!valid())return
      Object.assign(state,{ambient,volume,sound,bellVolume,notify});unlock();syncNoise();commit();closePanel()
    })
  }
  if(id==='long'){
    const {n,total}=stats()
    preview('Sesi fokus selesai',fmt(lengthMs()),'Istirahat sejenak sebelum sesi berikutnya.')
    line('Fokus hari ini',total+' menit')
    line(n>=state.goal?'Target tercapai':'Target harian',n+' dari '+state.goal)
    line('Berikutnya',active()?.name||'Fokus tanpa tugas')
    line('Durasi berikutnya',state.minutes[0]+' menit')
    line('Lewati jeda','Ke fokus',()=>{closePanel();changeMode(0)})
    cta('Mulai jeda panjang',()=>{closePanel();if(state.mode===2&&!state.end)$('#play').click()})
  }
  if(id==='ai'){
    preview('AI lokal  /  Nonaktif','Belum tersedia','Model AI belum terhubung di perangkat ini.')
    for(const name of ['Prioritas tugas','Pecah tugas','Ringkasan sesi'])line(name,'Tidak aktif')
    line('Data dikirim','Tidak ada')
    line('Alternatif manual','Template',()=>openPanel('project'))
    cta('Kembali ke tugas',()=>{closePanel();$('#task').focus()})
  }
  if(id==='data'){
    const p=preview('Cadangan perangkat','Impor data','Tinjau isi berkas sebelum mengimpor.')
    line('Ekspor sesi','Unduh CSV',exportCsv)
    line('Cadangan penuh','Unduh JSON',()=>download('json',JSON.stringify(state)))
    line('Mulai atau jeda','Spasi')
    line('Atur ulang','Shift + R')
    line('Tugas baru','Ctrl + Enter')
    const file=el(dialog,'input')
    file.type='file';file.hidden=true;file.accept='.json,application/json'
    const choose=()=>cta('Pilih berkas JSON',()=>file.click())
    choose()
    file.onchange=async()=>{
      const f=file.files[0]
      if(!f)return
      file.value=''
      try{
        if(f.size>5000000)throw Error()
        const next=validate(JSON.parse(await f.text()))
        p.big.textContent=next.tasks.length+' tugas · '+next.log.length+' sesi'
        p.text.textContent='Ganti semua data lokal dengan '+f.name+'? Timer diatur ulang dan notifikasi dimatikan.'
        cta('Ganti data lokal',()=>{
          if(!confirm('Ganti semua tugas, pengaturan, dan riwayat di browser ini?'))return
          next.notify=false;state=next;reset(0);historyLimit=10
          $('#project').value='';$('#task').value=''
          memoryOnly=false;closePanel();commit();syncNoise()
          if(!memoryOnly)tell('Cadangan dipulihkan.')
        })
      }catch{choose();tell('Cadangan tidak valid atau lebih dari 5 MB.')}
    }
  }
  if(!dialog.open)dialog.showModal()
  $('#heading').tabIndex=-1;$('#heading').focus();dialog.scrollTop=0
}
dialog.onclose=()=>{theme();syncNoise()}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()
}
function download(ext,data){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:ext==='csv'?'text/csv;charset=utf-8':'application/json'}))
  a.download='ruang-fokus.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function exportCsv(){
  const quote=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
  const rows=[['Selesai (ISO)','Mode','Tugas','Proyek','Menit'],...state.log.map(l=>[new Date(l.at).toISOString(),modes[l.mode],l.name,l.project||'',l.min])]
  download('csv','\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n'))
}
for(const [button,panel] of Object.entries({sound:'sound',settings:'settings',stats:'stats',report:'stats',template:'project',clock:'duration',goal:'duration'})){
  $('#'+button).onclick=()=>openPanel(panel)
}
