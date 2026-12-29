const $ = selector => document.querySelector(selector)
const body = document.body
const clock = new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',timeStyle:'medium'})
function tick(){ $('time').textContent = clock.format(new Date()) }
tick()
setInterval(tick,1000)

let clicks = 0
$('.avatar').onclick = () => {
  if (++clicks % 5 === 0) $('dialog').showModal()
}
$('#compare').onclick = event => {
  const split = $('.screens').classList.toggle('split')
  document.querySelectorAll('.screens a').forEach(link=>link.inert=split)
  event.currentTarget.setAttribute('aria-pressed',split)
  event.currentTarget.textContent = split ? 'Показать рядом' : 'Сравнить ↔'
  if(split) $('input').focus({preventScroll:true})
}
$('input').oninput = event => $('.screens').style.setProperty('--pos',event.target.value+'%')

const canvas = $('canvas')
const ctx = canvas.getContext('2d')
const {sqrt,sin,cos,hypot,max,min} = Math
const stars = [[120,290,38],[331,115,22],[994,130,44],[1210,525,21],[1030,756,34],[211,814,28],[450,866,16],[114,443,14],[848,884,15],[1132,107,14],[526,63,12],[44,192,12]]

// Cache the ASCII projection. Transform whole glyphs to keep edges stable during motion.
const planet = document.createElement('canvas')
planet.width=1320
planet.height=canvas.height
const ink = planet.getContext('2d')
ink.font='bold 16px monospace'
const ramp=' .:;-~+=ox*%#@'
const c=cos(.39), s=sin(.39)
for(let y=-448;y<=448;y+=14){
  for(let x=-650;x<=650;x+=10){
    const u=x*c-y*s, v=x*s+y*c
    const r=hypot(u,v/.235)
    const z=sqrt(max(0,318**2-u*u-v*v))
    const noise=sin(x*131+y*73)*.07
    let light=0
    if(r>393 && r<650 && (v>0 || !z)){
      const band=sin(r*.17)*.09+sin(r*.87)*.12
      light=(r<415 ? .32 : r<472 ? .65 : r<544 ? .94 : r<565 ? .08 : r<625 ? .68 : .27)+band+noise
      if(v<0 && u>0 && v>-105) light*=.25
    } else if(z){
      const lat=v-.235*z
      const stripe=sin(lat*.044+.4*sin(u*.02))*.07+sin(lat*.18)*.04
      light=.27+.72*(z*.75-u*.32-v*.62)/318+stripe+noise
      if(lat>18 && lat<54)light*=.56
      if(z<75)light=max(light,.38)
    }
    if(light>.05){
      const tone=Math.round(min(1,light)*45+55)
      ink.fillStyle='hsl(0 0% '+tone+'%)'
      ink.fillText(ramp[Math.round(min(1,light)*(ramp.length-1))],655+x,484+y)
    }
  }
}

const target={x:0,y:0,hover:0}
const pose={...target}
function track(event){
  const box=canvas.getBoundingClientRect()
  target.x=2*(event.clientX-box.left)/box.width-1
  target.y=2*(event.clientY-box.top)/box.height-1
  target.hover=1
}
function reset(){Object.assign(target,{x:0,y:0,hover:0})}
canvas.onpointerdown=canvas.onpointermove=track
canvas.onpointerleave=canvas.onpointercancel=reset
window.addEventListener('blur',reset)

function draw(t){
  const {x,y,hover}=pose
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.save()
  ctx.translate(60,0)
  ctx.save()
  ctx.translate(660+26*x,480+22*y+10*sin(t*.8))
  ctx.rotate(.033*sin(t*.48)+.14*x+.055*y)
  ctx.scale(1+.045*hover,1+.045*hover-.06*y)
  ctx.drawImage(planet,-660,-480)
  ctx.restore()
  if(hover>.01){
    // Illuminate the characters under the pointer without lighting the sky.
    const px=660+720*x, py=480*(1+y)
    const glow=ctx.createRadialGradient(px,py,0,px,py,220)
    glow.addColorStop(0,'rgba(255,255,255,'+hover+')')
    glow.addColorStop(1,'rgba(255,255,255,0)')
    ctx.globalCompositeOperation='source-atop'
    ctx.fillStyle=glow
    ctx.fillRect(px-220,py-220,440,440)
    ctx.globalCompositeOperation='source-over'
  }
  ctx.fillStyle='#fff'
  for(const [sx,sy,size] of stars){
    ctx.globalAlpha=.72+.27*sin(t+sx)
    ctx.font=size+'px monospace'
    ctx.fillText(size>30?'✦':'+',sx-size*x,sy-size*y)
  }
  ctx.restore()
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const motion=$('#motion')
let paused=reduced.matches, visible=false, frame, last, phase=0
function render(now){
  const dt=min(.05,(now-last)/1000)
  last=now
  phase+=dt
  const ease=1-Math.exp(-dt*7)
  for(const key in pose)pose[key]+=(target[key]-pose[key])*ease
  draw(phase)
  frame=requestAnimationFrame(render)
}
function sync(){
  cancelAnimationFrame(frame)
  body.classList.toggle('paused',paused)
  motion.title=paused?'Включить анимацию':'Остановить анимацию'
  motion.setAttribute('aria-label',motion.title)
  if(visible && !paused && !document.hidden){
    last=performance.now()
    frame=requestAnimationFrame(render)
  }
}
motion.onclick=()=>{paused=!paused;sync()}
reduced.onchange=()=>{paused=reduced.matches;sync()}
document.addEventListener('visibilitychange',sync)
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  sync()
}).observe(canvas)
draw(0)
sync()
