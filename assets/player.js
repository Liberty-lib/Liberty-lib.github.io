'use strict'
// Load remote audio only on a play action.
;(()=>{
  const el=id=>document.getElementById(id)
  const panel=el('player')
  const tracks=[...panel.querySelectorAll('[data-song]')].map(button=>({
    button,id:button.dataset.song,mv:button.dataset.mv,name:button.lastChild.textContent
  }))
  const memory='liberty-music-v1'
  let saved={}
  try{saved=JSON.parse(localStorage.getItem(memory))||{}}catch{}
  let index=Number.isInteger(saved.index)&&tracks[saved.index]?saved.index:0
  const current=()=>tracks[index]
  const audio=new Audio()
  const volume=el('volume'),seek=el('seek')
  if(Number.isFinite(saved.volume))volume.value=saved.volume
  let firstPlay=true,playing=false,position=0,lastSave=0
  audio.preload='none'
  audio.muted=true
  const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
  const note=text=>el('now').textContent=text
  function save(){
    try{localStorage.setItem(memory,JSON.stringify({index,time:position,volume:volume.valueAsNumber}))}catch{}
  }
  function adjust(){
    el('mute').setAttribute('aria-pressed',String(audio.muted))
    el('mute').setAttribute('aria-label',audio.muted?'取消静音':'静音')
    audio.volume=volume.valueAsNumber/100
  }
  function showPosition(seconds,duration){
    position=Number.isFinite(seconds)?seconds:0
    const known=Number.isFinite(duration)&&duration>0
    seek.disabled=!known
    seek.max=known?duration:Math.max(position,1)
    seek.value=position
    el('elapsed').textContent=clock(position)
    el('duration').textContent=known?clock(duration):'–:––'
  }
  function tick(){
    if(!audio.readyState || audio.error)return
    showPosition(audio.currentTime,audio.duration)
    if(performance.now()-lastSave>5000){lastSave=performance.now();save()}
  }
  function setPlaying(active){
    playing=active
    for(const item of [panel,el('music')])item.classList.toggle('playing',active)
    el('play').setAttribute('aria-label',active?'暂停':'播放')
    if(!active)save()
  }
  function pause(){
    tick()
    audio.pause()
    setPlaying(false)
    if(audio.hasAttribute('src') && !audio.error)note('已暂停 · 点击播放继续。')
  }
  function select(i,time=0){
    if(audio.hasAttribute('src')){
      setPlaying(false)
      audio.removeAttribute('src')
      audio.load()
    }
    index=(i+tracks.length)%tracks.length
    const track=current()
    tracks.forEach((t,j)=>t.button.setAttribute('aria-current',String(index===j)))
    el('side').textContent=index===0?'A':'B'
    el('track').textContent=track.name
    el('official').href='https://www.bilibili.com/video/'+track.mv+'/'
    showPosition(time,0)
    note('')
    save()
  }
  function failed(){
    setPlaying(false)
    note('网易云暂时无法播放。可重试或打开 B 站 MV。')
  }
  function play(){
    if(firstPlay){
      audio.muted=!volume.valueAsNumber
      firstPlay=false
      adjust()
    }
    if(!audio.hasAttribute('src') || audio.error){
      audio.src='https://music.163.com/song/media/outer/url?id='+current().id+'.mp3'
      if(position>0)audio.currentTime=position
    }
    note('正在载入…')
    setPlaying(true)
    audio.play().catch(error=>{if(error.name!=='AbortError')failed()})
  }
  function change(i){
    const resume=playing
    select(i)
    if(resume)play()
  }
  function show(open){
    if(!open)el('music').focus({preventScroll:true})
    panel.hidden=!open
    el('music').setAttribute('aria-expanded',String(open))
    if(open)panel.scrollTop=0
  }
  el('music').onclick=()=>show(panel.hidden)
  el('tuck').onclick=el('close-player').onclick=()=>show(false)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !panel.hidden && !document.querySelector('dialog[open]'))show(false)
  })
  el('play').onclick=()=>playing?pause():play()
  el('prev').onclick=()=>change(index-1)
  el('next').onclick=()=>change(index+1)
  tracks.forEach((track,i)=>track.button.onclick=()=>{if(i!==index)change(i)})
  volume.oninput=()=>{
    firstPlay=false
    audio.muted=!volume.valueAsNumber
    adjust()
    save()
  }
  el('mute').onclick=()=>{
    firstPlay=false
    audio.muted=!audio.muted
    if(!audio.muted && !volume.valueAsNumber)volume.value=35
    adjust()
  }
  seek.oninput=()=>{
    audio.currentTime=seek.valueAsNumber
    showPosition(audio.currentTime,audio.duration)
    save()
  }
  audio.ontimeupdate=audio.onloadedmetadata=tick
  audio.onplaying=()=>{
    if(audio.paused)return
    setPlaying(true)
    note('')
  }
  audio.onended=()=>{
    if(playing && audio.ended)change(index+1)
  }
  audio.onerror=failed
  window.addEventListener('pagehide',()=>{tick();save()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){tick();save()}})
  adjust()
  select(index,Number.isFinite(saved.time)?Math.max(0,saved.time):0)
})()
