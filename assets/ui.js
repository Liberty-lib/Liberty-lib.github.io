'use strict'
const $=s=>document.querySelector(s)
const $$=s=>document.querySelectorAll(s)
const root=document.documentElement
const modeKey='liberty-theme'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const atNight=()=>root.dataset.theme==='night'
const voice=(day,night)=>atNight()?night:day
try{if(localStorage.getItem(modeKey)==='day')root.dataset.theme='day'}catch{}

let noticeTimer
function say(text){
  const bubble=$('#bubble')
  if(!bubble || document.hidden)return
  clearTimeout(noticeTimer)
  bubble.querySelector('span').textContent=text
  bubble.hidden=false
  noticeTimer=setTimeout(()=>bubble.hidden=true,2900)
}

const welcome='欢迎你来到我的博客 (｡･ω･｡)ﾉ♡'
const away='†不要离开我†'
function setHeart(){
  const file=(document.hidden?'broken':'heart')+voice('','-night')
  $('link[rel=icon]').href='/assets/'+file+'.svg'
}
let blink,restore,wasAway=false
function updateTab(){
  clearInterval(blink)
  clearTimeout(restore)
  setHeart()
  if(document.hidden){
    wasAway=true
    document.title=away
    if(!reduced.matches)blink=setInterval(()=>{
      document.title=document.title===away?'†　　　　　†':away
    },300)
  }else if(wasAway){
    wasAway=false
    document.title='你终于回来啦！(╥﹏╥)'
    say(voice('欢迎回来！好想你！','还以为你不会回来了。'))
    restore=setTimeout(()=>document.title=welcome,3000)
  }else document.title=welcome
}
updateTab()
document.addEventListener('visibilitychange',updateTab)
window.addEventListener('pageshow',event=>{if(event.persisted)updateTab()})
reduced.addEventListener('change',updateTab)

function startSession(){
  let first=true
  try{
    first=!sessionStorage.getItem('liberty-visited')
    sessionStorage.setItem('liberty-visited','1')
  }catch{first=!document.referrer.startsWith(location.origin+'/')}
  if(!first || $('.error-window'))return
  const late=new Date().getHours()<5 && Math.random()<.4
  say(late?'凌晨的频道只剩我们了。看完这篇就去睡吧。':
      voice('今天也要元气满满哦！♡','这么晚了，还没睡吗……'))
}

// Count consecutive activations without delaying the ordinary controls.
function sequence(limit,interval,trigger){
  let count=0,last=-Infinity
  return ()=>{
    const now=performance.now()
    count=now-last<interval?count+1:1
    last=now
    if(count===limit){count=0;trigger()}
  }
}
console.info('%c  **   **     L      i b e r t y\n *********    L\n  *******     L___   BLOG\n    ***\n     *        谢谢你来看网页的另一面。','font:bold 13px monospace;color:#e75a99')

document.addEventListener('DOMContentLoaded',()=>{
startSession()
const toggle=$('#theme-toggle')
const countSwitch=sequence(5,1800,()=>say('你到底喜欢哪一个我？'))
let switchTimer,settleTimer,targetNight=atNight()
function setMode(night){
  root.dataset.theme=night?'night':'day'
  toggle.title=night?'切换到日间模式':'切换到夜间模式'
  toggle.setAttribute('aria-label',toggle.title)
  setHeart()
  if($('#find').open)results()
  if(!$('#bubble').hidden && $('#bubble').textContent!=='你到底喜欢哪一个我？')$('#bubble').hidden=true
}
setMode(targetNight)
function stopTransition(){
  clearTimeout(switchTimer)
  clearTimeout(settleTimer)
  root.classList.remove('switching')
}
toggle.onclick=()=>{
  stopTransition()
  targetNight=!targetNight
  countSwitch()
  function apply(){
    setMode(targetNight)
    try{localStorage.setItem(modeKey,root.dataset.theme)}catch{}
  }
  if(reduced.matches)return apply()
  void root.offsetWidth
  root.classList.add('switching')
  switchTimer=setTimeout(apply,250)
  settleTimer=setTimeout(stopTransition,600)
}
window.addEventListener('storage',e=>{
  if(e.key===modeKey||e.key===null){
    stopTransition()
    targetNight=e.newValue!=='day'
    setMode(targetNight)
  }
})
if(root.hasAttribute('data-preview')){
 const reload=new EventSource('/__changes')
 reload.onmessage=()=>location.reload()
}
$('#menu').onclick=()=>{
 const open=$('nav').classList.toggle('open')
 $('#menu').setAttribute('aria-expanded',open)
}
bindDialog($('#find'))
let docs
const input=$('#find input')
function results(){
  const needle=input.value.trim().toLowerCase()
  const output=$('#results')
  output.replaceChildren()
  if(!docs)return
  for(const doc of docs){
    const pos=doc.body.toLowerCase().indexOf(needle)
    if(pos<0&&!doc.title.toLowerCase().includes(needle))continue
    const a=document.createElement('a')
    a.href=doc.url
    const label=document.createElement('strong')
    label.textContent=doc.title
    const text=document.createElement('p')
    const start=Math.max(0,pos-16)
    text.textContent=(start?'…':'')+doc.body.slice(start,start+74)+'…'
    a.append(label,text)
    output.append(a)
  }
  if(!output.children.length)output.textContent=voice('呜哇，找不到了！','什么都没有呢……')
}
input.oninput=results
$('#search').onclick=async()=>{
 $('#find').showModal()
 input.focus()
 try{
  if(!docs)docs=await (await fetch('/search.json')).json()
  results()
 }catch{$('#results').textContent='搜索暂时不可用，请刷新重试。'}
}
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault()
  if(!$$('dialog[open]'))$('#search').click()
 }
 if(e.key==='Escape'){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false)}
})
bindPage()
installNavigation()
installPointerEffects()
})

function bindDialog(dialog){
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
}

let pageEvents
function bindPage(){
  pageEvents?.abort()
  pageEvents=new AbortController()
  if($('#go-back'))$('#go-back').onclick=()=>history.length>1?history.back():$('.error-window a[href="/"]').click()
  if($('#photo'))bindDialog($('#photo'))
  const hero=$('.hero')
  if(hero){
    const {signal}=pageEvents
    const scene=hero.querySelector('.scene')
    const button=hero.querySelector('.motion-switch')
    const storageKey='liberty-pause-scenery'
    let paused=false, visible=true, portrait, loading=false
    try{paused=localStorage.getItem(storageKey)==='1'}catch{}
    function syncScene(){
      const off=paused || reduced.matches || !visible || document.hidden || hero.hidden || hero.classList.contains('compact')
      hero.classList.toggle('flowing',!off)
      if(!off && !loading){
        loading=true
        import('./portrait.js').then(({createPortrait})=>{
          if(signal.aborted)return
          portrait=createPortrait(scene,signal)
          portrait(hero.classList.contains('flowing'))
        }).catch(()=>{ /* The original images remain available without canvas. */ })
      }
      portrait?.(!off)
      button.hidden=reduced.matches
      button.title=paused?'继续人物和背景动画':'暂停人物和背景动画'
      button.setAttribute('aria-label',button.title)
      button.classList.toggle('paused',paused)
    }
    button.onclick=()=>{
      paused=!paused
      try{localStorage.setItem(storageKey,paused?'1':'0')}catch{}
      syncScene()
    }
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        visible=entries[entries.length-1].isIntersecting
        syncScene()
      })
      observer.observe(scene)
      signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
    }
    document.addEventListener('visibilitychange',syncScene,{signal})
    reduced.addEventListener('change',syncScene,{signal})
    syncScene()
    $('#min').onclick=()=>{hero.classList.toggle('compact');syncScene()}
    $('#max').onclick=()=>{hero.classList.remove('compact');hero.classList.toggle('large');syncScene()}
    $('#dismiss').onclick=()=>{hero.hidden=true;syncScene()}
    $('#reopen').onclick=()=>{hero.hidden=false;hero.classList.remove('compact');syncScene()}
  }
  $$('.branch-name button').forEach(button=>button.onclick=()=>{
    const open=button.getAttribute('aria-expanded')==='true'
    button.setAttribute('aria-expanded',String(!open))
    button.parentElement.nextElementSibling.hidden=open
  })
  $$('.copy').forEach(b=>b.onclick=async()=>{
   try{await navigator.clipboard.writeText(b.closest('.snippet').querySelector('code').textContent);b.textContent='✓ 已复制';b.classList.add('copied');say(voice('复制成功啦！✧','拿去吧，别弄丢了。'))}
   catch{b.textContent='请手动复制'}
   setTimeout(()=>{b.textContent='复制代码';b.classList.remove('copied')},1800)
  })
  $$('.prose img').forEach(img=>{
   img.tabIndex=0
   img.setAttribute('role','button')
   img.onclick=()=>{
    const large=$('#photo img')
    large.src=img.src
    large.alt=img.alt
    $('#photo').showModal()
   }
   img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
  })
  if($('#photo'))$('#photo img').onclick=()=>$('#photo').close()
  if($('#progress')){
   const {signal}=pageEvents
   const button=$('.toc-toggle')
   const toc=$('.toc')
   function expand(open){
     button.setAttribute('aria-expanded',String(open))
     toc.classList.toggle('expanded',open)
   }
   button.onclick=()=>expand(!toc.classList.contains('expanded'))
   document.addEventListener('click',e=>{
     if(!toc.contains(e.target) || e.target.closest('#chapters a'))expand(false)
   },{signal})
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape' && toc.classList.contains('expanded')){expand(false);button.focus()}
   },{signal})
   const links=[...$$('.toc a[href^="#section"]')]
   let finished=false
   const track=()=>{
    const height=Math.max(1,root.scrollHeight-innerHeight)
    $('#progress').style.width=Math.min(100,100*scrollY/height)+'%'
    if(!finished && scrollY>0 && $('.post-end').getBoundingClientRect().bottom<=innerHeight){
      finished=true
      say(voice('感谢看到最后！♡','居然真的看完了……'))
    }
    const active=scrollY>=height-2?links.at(-1):links.filter(a=>$(a.hash).getBoundingClientRect().top<160).pop()
    links.forEach(a=>a.classList.toggle('current',a===active))
   }
   addEventListener('scroll',track,{passive:true,signal})
   addEventListener('resize',track,{signal})
   track()
  }
}

// Keep the audio element, toolbar and search dialog alive while visiting static pages.
function installNavigation(){
  if(!/^https?:$/.test(location.protocol))return
  const pageKey=url=>url.pathname+url.search
  let rendered=pageKey(location)
  let pending
  let current=history.state?.libertyEntry || 1
  let serial=current
  const positions=new Map()
  history.replaceState({...history.state,libertyEntry:current},'')
  history.scrollRestoration='manual'

  function remember(){
    positions.set(current,scrollY)
  }
  function closeOverlays(){
    $$('dialog[open]').forEach(d=>d.close())
    $('.toc.expanded .toc-toggle')?.click()
    $('nav').classList.remove('open')
    $('#menu').setAttribute('aria-expanded','false')
  }
  function moveTo(url,restore,local){
    const y=positions.get(current)
    if(restore && y!==undefined){
      scrollTo({top:y,behavior:'instant'})
      return
    }
    let target
    try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)))}catch{}
    const behavior=local && !restore?'auto':'instant'
    if(target)target.scrollIntoView({behavior})
    else scrollTo({top:0,behavior})
  }
  async function visit(url,entry){
    pending?.abort()
    const controller=new AbortController()
    pending=controller
    const local=rendered===pageKey(url)
    let page
    if(!local){
      try{
        const response=await fetch(url,{signal:controller.signal,mode:'same-origin',headers:{Accept:'text/html'}})
        if((!response.ok && response.status!==404) || !response.headers.get('content-type')?.includes('text/html'))throw Error()
        page=new DOMParser().parseFromString(await response.text(),'text/html')
        if(!page.querySelector('body[data-liberty] > main.wrap') || !page.querySelector('#main-nav'))throw Error()
      }catch{
        if(controller.signal.aborted)return
        if(entry)location.reload()
        else say('页面加载失败，请稍后再试。')
        return
      }
    }
    if(controller.signal.aborted)return
    if(!entry){
      remember()
      current=++serial
      history.pushState({libertyEntry:current},'',url)
    }else current=entry
    closeOverlays()
    if(page){
      $('main').replaceWith(page.querySelector('main'))
      $('nav').replaceWith(page.querySelector('#main-nav'))
      document.body.className=page.body.className
      $('meta[name=description]').content=page.querySelector('meta[name=description]').content
      rendered=pageKey(url)
      const main=$('main')
      main.tabIndex=-1
      main.focus({preventScroll:true})
    }
    moveTo(url,!!entry,local)
    if(page)bindPage()
  }

  addEventListener('scroll',remember,{passive:true})
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return
    const link=event.target.closest('a[href]')
    if(!link || link.hasAttribute('download') || (link.target && link.target!=='_self'))return
    const url=new URL(link.href)
    if(url.origin!==location.origin || !/\/(?:index\.html|404\.html)?$/.test(url.pathname))return
    event.preventDefault()
    if(url.href===location.href && pageKey(url)===rendered){
      pending?.abort()
      closeOverlays()
      moveTo(url,false,true)
    }else visit(url)
  })
  addEventListener('popstate',event=>{
    const entry=event.state?.libertyEntry || ++serial
    if(!event.state?.libertyEntry)history.replaceState({libertyEntry:entry},'')
    visit(new URL(location.href),entry)
  })
}

// The browser handles the real pointer. These short-lived decorations never receive input.
function installPointerEffects(){
  const enabled=matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)')
  if(!Element.prototype.animate)return
  const palette=['var(--star-b)','var(--star-a)','var(--star-c)']
  const live=new Set()
  let lastX=0,lastY=0,lastTime=-Infinity,step=0
  function spawn(x,y,size,dx,dy,duration,heart=false){
    if(live.size>=24){
      const oldest=live.values().next().value
      live.delete(oldest)
      oldest.cancel()
    }
    const el=document.createElement('span')
    el.className='pointer-pixel'+(heart?' love':atNight() && step%2?' shard':'')
    el.setAttribute('aria-hidden','true')
    el.style.left=Math.round(x-size/2)+'px'
    el.style.top=Math.round(y-size/2)+'px'
    el.style.setProperty('--size',size+'px')
    el.style.setProperty('--tint',palette[step++%palette.length])
    document.body.append(el)
    const motion=el.animate([
      {transform:'scale(.6)',opacity:.85},
      {transform:'translate('+dx*.42+'px,'+dy*.42+'px) scale(1)',opacity:1,offset:.32},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:0}
    ],{duration,easing:'ease-out'})
    live.add(motion)
    motion.onfinish=motion.oncancel=()=>{el.remove();live.delete(motion)}
  }
  function allowed(event){
    return enabled.matches && event.pointerType==='mouse' &&
      window.getSelection()?.isCollapsed &&
      !event.target.closest('dialog,input,textarea,select,[contenteditable=true],pre,code,.prose,#player')
  }
  document.addEventListener('pointerover',e=>{
    if(!allowed(e))return
    const link=e.target.closest('a[href]')
    if(link && !link.contains(e.relatedTarget))spawn(e.clientX+16,e.clientY-8,13,2,-9,480)
  },{passive:true})
  document.addEventListener('pointermove',event=>{
    if(event.buttons || !allowed(event))return
    const dt=event.timeStamp-lastTime
    if(dt<32)return
    const {clientX:x,clientY:y}=event
    const dist=Math.hypot(x-lastX,y-lastY)
    lastTime=event.timeStamp
    lastX=x
    lastY=y
    if(dt>180 || dist/dt<.48)return
    const side=step%2===0?1:-1
    spawn(x+side*4,y+5,step%3===0?10:7,side*5,10,330)
  },{passive:true})
  document.addEventListener('click',event=>{
    if(event.button!==0 || !allowed(event) || event.target.closest('a,button,label,[role=button]'))return
    const {clientX:x,clientY:y}=event
    spawn(x,y-9,16,2,-39,550,true)
    spawn(x-3,y-3,11,-24,-22,430,true)
    spawn(x+3,y-3,10,26,-17,460,true)
    spawn(x-2,y+2,7,-16,12,320)
    spawn(x+3,y+2,8,17,9,340)
  },{passive:true})
  function clear(){
    for(const motion of live)motion.cancel()
    live.clear()
  }
  enabled.addEventListener('change',clear)
  window.addEventListener('pagehide',clear)
}
