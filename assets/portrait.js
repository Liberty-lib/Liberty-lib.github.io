// Coordinates are in the two approved PNGs' native pixel grids.
// Each pair of columns shares a lid. Preserve the iris and lower lashes until
// the closing frame, including the different heights of the two blue eyes.
const blueLeft={
  x:164, top:[110,108,110,110,110,110,110,110,110,110,112,112,114,116,118],
  shut:[120,121,122,123,124,124,125,125,125,125,125,124,124,123,122],
  base:[129,129,129,129,131,131,131,131,131,131,131,129,128,125,123]
}
const blueRight={
  x:218, top:[116,114,112,110,108,106,104,104,104,104,104,104,104,104,104],
  shut:[117,117,118,118,119,119,119,119,119,119,118,118,117,116,114],
  base:[119,119,119,119,123,125,125,125,125,125,125,123,123,122,121]
}
const violet={
  x:118, top:[120,120,120,120,120,120,120,120,120,122,122,124,126,126,128,130],
  shut:[130,131,132,133,134,134,135,135,135,135,135,134,134,133,132,131],
  base:[141,141,141,141,141,143,143,143,143,141,141,139,138,136,134,132]
}

function blinkFrames(ctx,night){
  const box=night?[110,116,42,29]:[161,102,90,31]
  const [x,y]=box
  const open=ctx.getImageData(...box)
  const frames=[open]
  const ink=night?'#1e1e26':'#34316a'
  function block(color,left,top,w,h){
    ctx.fillStyle=color
    ctx.fillRect(left,top,w,h)
  }
  for(const closure of [.38,.74,1]){
    ctx.putImageData(open,x,y)
    if(night){
      // The open upper lash projects across the dark fringe.
      block('#454355',112,122,5,4)
      block(ink,117,120,1,16)
    }
    for(const eye of night?[violet]:[blueLeft,blueRight]){
      const reverse=eye===blueRight
      eye.top.forEach((top,i)=>{
        const px=eye.x+i*2
        const outer=reverse?eye.top.length-1-i:i
        const lid=Math.round(top+(eye.shut[i]-top)*closure)
        const end=closure===1?eye.base[i]:lid
        block(outer<2?'#f4b7d9':'#ffebfa',px,top,2,end-top)
        if(lid-top>=2)block('#f4b7d9',px,top,2,Math.min(3,lid-top))
        const thick=outer<3?4:outer>12?2:3
        block('#f4b7d9',px,lid-2,2,2)
        block(outer===eye.top.length-1?'#9a649a':ink,px,lid,2,thick)
        if(closure===1 && outer>=3 && outer<=10)block('#f4b7d9',px,lid+thick,2,1)
      })
      const end=reverse?eye.top.length-1:0
      const edge=Math.round(eye.top[end]+(eye.shut[end]-eye.top[end])*closure)
      block(ink,reverse?246:eye.x,edge-2,2,3)
      block(ink,reverse?242:eye.x+4,edge,2,3)
      if(night){
        // Continue the diagonal cut of the bangs above the lowering lash.
        for(let j=0;j<3;j++){
          block('#454355',118+j*2,120,2,4-j*2)
          block(ink,118+j*2,124-j*2,2,2)
        }
        block(ink,114,edge-1,4,2)
      }
      if(closure===1){
        block('#ea5276',reverse?244:eye.x+1,edge+4,3,2)
        block('#f4b7d9',reverse?240:eye.x+4,edge+6,4,2)
      }
    }
    frames.push(ctx.getImageData(...box))
  }
  ctx.putImageData(open,x,y)
  return step=>{if(step)ctx.putImageData(frames[step],x,y)}
}

// Local bends along the hair, with a lag from root to tip. Each control is
// [centre x/y, horizontal/vertical radius, travel x/y, phase lag]. Influence
// falls smoothly to zero before the face, neck and clothes.
const dayBends=[
  [97,70,34,55,2.6,1,0], [123,116,21,62,1.9,.7,.35],
  [91,175,49,60,4,-2,.8], [60,221,52,63,7,-2,1.3],
  [150,183,23,48,2.5,0,.68], [26,329,58,70,8,1,2.25],
  [48,290,47,38,3,-3,1.82], [36,374,36,34,3,1,2.6],
  [314,71,31,57,2.4,-1,.35], [305,120,35,50,2.3,1,.8],
  [293,172,25,64,3.4,1,1.16], [354,155,57,34,3,3,1.08],
  [399,201,80,63,8,2,1.5], [365,254,47,49,4,2,1.92],
  [343,279,20,30,2,1,2.25], [425,292,49,51,4,-2,2.33],
  [429,331,60,52,7,1,2.7], [393,366,43,29,2,3,3.15],
  [180,188,17,14,1.8,.4,1.04], [250,176,15,24,2.2,.5,1.25]
]
const nightBends=[
  [88,10,36,27,2.4,-1,.05], [60,28,35,17,2,1,.3],
  [49,110,45,85,3.8,1,.58], [65,163,36,61,3,-1,1.02],
  [32,199,63,36,5.5,-4,1.42], [16,218,54,18,3,-2,1.9],
  [113,185,17,31,2.1,.3,1.12], [195,201,29,17,2.6,-1,1.38],
  [227,12,34,27,2.3,.6,.32], [249,26,24,19,2,-1,.52],
  [251,119,37,86,3.9,1,.86], [248,182,32,52,5,1,1.32],
  [269,223,28,37,3.5,-2,1.72], [284,242,18,15,1.2,-3.8,2.15]
]

function windField(width,height,bends){
  const field=new Float32Array(width*height*4)
  for(const [cx,cy,rx,ry,dx,dy,lag] of bends){
    const c=Math.cos(lag),s=Math.sin(lag)
    for(let y=Math.max(0,cy-ry);y<Math.min(height,cy+ry);y++){
      for(let x=Math.max(0,cx-rx);x<Math.min(width,cx+rx);x++){
        const radius=((x-cx)/rx)**2+((y-cy)/ry)**2
        if(radius>=1)continue
        const weight=(1-radius)**2
        const j=(y*width+x)*4
        field[j]+=dx*c*weight
        field[j+1]-=dx*s*weight
        field[j+2]+=dy*s*weight
        field[j+3]+=dy*c*weight
      }
    }
  }
  // Keep only moving pixels in the per-frame loop, including transparent
  // borders so the old silhouette is cleared as each curl passes.
  const positions=new Uint32Array(width*height)
  let n=0
  for(let i=0;i<positions.length;i++){
    const j=i*4
    if(Math.abs(field[j])+Math.abs(field[j+1])+Math.abs(field[j+2])+Math.abs(field[j+3])<.49)continue
    positions[n]=i
    field.copyWithin(n*4,j,j+4)
    n++
  }
  return {positions:positions.slice(0,n),field:field.slice(0,n*4)}
}

function makePainter(canvas,img,night){
  const width=canvas.width=img.naturalWidth
  const height=canvas.height=img.naturalHeight
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0)
  const frame=ctx.getImageData(0,0,width,height)
  const pixels=new Uint32Array(frame.data.buffer)
  const source=pixels.slice()
  const drawEyes=blinkFrames(ctx,night)
  const {positions,field}=windField(width,height,night?nightBends:dayBends)
  return (seconds,step)=>{
    const phase=seconds*(night?1.36:1.56)+.22*Math.sin(seconds*.87)
    const breeze=.84+.14*Math.sin(seconds*.93)+.09*Math.sin(seconds*2.28)
    const a=Math.sin(phase)*breeze,b=Math.cos(phase)*breeze
    for(let j=0;j<positions.length;j++){
      const i=positions[j],k=j*4
      const dx=Math.round(field[k]*a+field[k+1]*b)
      const dy=Math.round(field[k+2]*a+field[k+3]*b)
      const x=i%width-dx,index=i-dy*width-dx
      pixels[i]=x<0 || x>=width || index<0 || index>=source.length?0:source[index]
    }
    ctx.putImageData(frame,0,0)
    drawEyes(step)
  }
}

export function createPortrait(scene,signal){
  const canvas=document.createElement('canvas')
  canvas.className='angel'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.pointerEvents='none'
  const root=document.documentElement
  let active=false, ticket, current, paint, last, elapsed=0, nextBlink=0
  function tick(now){
    if(now-last>=1000/24){
      elapsed+=Math.min(100,now-last)
      last=now
      const night=current.classList.contains('night-only')
      const age=(elapsed-nextBlink)/(night?1.16:1)
      const step=age<0?0:age<45?1:age<90?2:age<154?3:age<205?2:age<260?1:0
      if(age>=260)nextBlink=elapsed+2800+Math.random()*3100
      paint(elapsed/1000,step)
    }
    ticket=requestAnimationFrame(tick)
  }
  function refresh(){
    cancelAnimationFrame(ticket)
    canvas.remove()
    if(current)current.style.removeProperty('opacity')
    if(!active)return
    const night=root.dataset.theme==='night'
    const img=scene.querySelector(night?'img.angel.night-only':'img.angel.day-only')
    if(!img?.complete || !img.naturalWidth)return
    if(img!==current){
      paint=makePainter(canvas,img,night)
      current=img
    }
    last=performance.now()
    nextBlink=elapsed+1350+Math.random()*1050
    paint(elapsed/1000,0)
    scene.append(canvas)
    img.style.opacity='0'
    ticket=requestAnimationFrame(tick)
  }
  const mode=new MutationObserver(refresh)
  mode.observe(root,{attributes:true,attributeFilter:['data-theme']})
  for(const img of scene.querySelectorAll('img.angel')){
    if(!img.complete)img.addEventListener('load',()=>{if(img!==current)refresh()},{once:true,signal})
  }
  signal.addEventListener('abort',()=>{
    active=false
    mode.disconnect()
    refresh()
  },{once:true})
  return running=>{
    if(active===running)return
    active=running
    refresh()
  }
}
