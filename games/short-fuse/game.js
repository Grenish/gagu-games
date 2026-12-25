const $=id=>document.getElementById(id)
const names=['Wire Cut','Key Code','Echo Box']
const title=document.querySelector('h1')
const logo=title.innerHTML
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let type=0, state, streak=0, deadline, step, sequence, hints, replayAt, penaltyUntil, cleared
const random=n=>Math.floor(Math.random()*n)
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=random(i+1)
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}

function show(mode){
  state=mode
  document.body.className=mode
  const playing=mode==='play'
  title.hidden=$('tag').hidden=$('start').hidden=playing
  $('brief').hidden=!playing
  $('back').hidden=mode==='menu'
  $('back').textContent=playing?'Quit round':'Back to menu'
}
function menu(direction=0){
  type=(type+direction+3)%3
  show('menu')
  title.innerHTML=logo
  $('name').textContent=names[type]
  $('dots').innerHTML=names.map((_,i)=>i===type?'<i class="active"></i>':'<i></i>').join('')
  $('tag').textContent='Defuse the bomb in 30 seconds.'
  $('start').textContent='Start game'
  build(type,Array.from({length:[5,9,4][type]},(_,i)=>i+1))
}
function wireHint(n,remaining){
  const sorted=[...remaining].sort((a,b)=>a-b)
  const index=sorted.indexOf(n)
  const options=['the lowest number','the second lowest number','the third lowest number']
  if(index===sorted.length-1)return 'Cut the highest number'
  if(index===1 && sorted.length===3)return 'Cut the middle number'
  if(index===sorted.length-2 && index>1)return 'Cut the second highest number'
  return 'Cut '+options[index]
}
function equation(n){
  const a=1+random(8), b=1+random(Math.max(1,n-1))
  return random(2)&&n>1 ? (n-b)+" + "+b : (n+a)+' − '+a
}
function begin(){
  if(state==='result' && cleared)type=(type+1)%3
  else streak=0
  show('play')
  const order=shuffle(Array.from({length:[5,9,4][type]},(_,i)=>i+1))
  build(type,order)
  step=0
  penaltyUntil=0
  replayAt=0
  if(type===0){
    sequence=shuffle([...order])
    hints=sequence.map((n,i)=>wireHint(n,sequence.slice(i)))
    sequence.pop()
  }else if(type===1){
    sequence=shuffle([...order]).slice(0,6)
    hints=sequence.map(n=>'Press '+equation(n))
  }else{
    sequence=Array.from({length:5},()=>random(4)+1)
    replayAt=performance.now()+550
  }
  deadline=performance.now()+30000
  updateClue()
}
function updateClue(){
  $('step').textContent=names[type].toUpperCase()+' • '+(step+1)+' / '+sequence.length
  $('clue').textContent=type===2?(replayAt?'Watch the lights':'Repeat the pattern'):hints[step]
  $('feedback').textContent='Mistakes cost 5 seconds'
}
function finish(win){
  cleared=win
  if(type===2){
    for(const key of keys.values()){
      key.userData.cap.material.emissive.setHex(0)
      key.position.z=1.7
    }
  }
  show('result')
  burst(win)
  if(win){
    streak++
    parent.postMessage({type:'gagu:score',score:streak},location.origin)
  }
  const seconds=Math.max(0,Math.ceil((deadline-performance.now())/1000))
  clock(seconds,win)
  title.innerHTML=win?'DEFUSED!':'<span>BOOM!</span>'
  $('tag').textContent=(win?seconds+'s left':'Time ran out')+' • Streak '+streak
  $('start').textContent=win?'Next bomb':'Try again'
}
function press(n){
  const now=performance.now()
  if(state!=='play'||replayAt||!keys.get(n)?.visible)return
  if(now>=deadline)return finish(false)
  if(n!==sequence[step]){
    deadline-=5000
    if(deadline<=now)return finish(false)
    penaltyUntil=now+850
    if(type===2){
      step=0
      replayAt=now+900
      updateClue()
    }
    $('feedback').textContent='Wrong! −5 seconds'
    host.classList.add('hit')
    return
  }
  const key=keys.get(n)
  if(type===0)key.visible=false
  else if(type===1)key.userData.cap.material.color.setHex(0x49efa1)
  else key.userData.until=now+220
  if(++step===sequence.length)return finish(true)
  updateClue()
}
function echo(now){
  const elapsed=now-replayAt
  const index=Math.floor(elapsed/700)
  if(replayAt && index>=sequence.length){
    replayAt=0
    updateClue()
  }
  for(const [n,key] of keys){
    const flash=replayAt?sequence[index]===n && elapsed%700<455:key.userData.until>now
    key.userData.cap.material.emissive.setHex(flash?0xffffff:0)
    key.position.z=flash?1.91:1.7
  }
}
function frame(now){
  const play=state==='play'
  if(play){
    if(now>=deadline)finish(false)
    else{
      clock(Math.ceil((deadline-now)/1000))
      if(type===2)echo(now)
      if(penaltyUntil && now>=penaltyUntil){
        penaltyUntil=0
        updateClue()
      }
    }
  }
  const wave=reduced?0:Math.sin(now*.0018)
  bomb.rotation.set(play?0:.32,play?0:-.35+wave*.09,play?0:-.18)
  bomb.position.set(play?0:.46,play?0:.02+wave*.06,0)
  bomb.scale.setScalar(play?1.18:.93)
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
host.onanimationend=()=>host.classList.remove('hit')
host.onpointerdown=e=>press(pick(e))
host.onpointermove=e=>host.style.cursor=state==='play'&&pick(e)?'pointer':'default'
$('start').onclick=begin
$('back').onclick=()=>menu()
$('prev').onclick=()=>menu(-1)
$('next').onclick=()=>menu(1)
window.onkeydown=e=>{
  if(e.repeat)return
  if(e.key==="Enter" && state==="menu" && e.target!==$("start")){e.preventDefault();begin();return}
  if(state==='play')press(Number(e.key))
  else if(e.key==='Enter' && e.target===document.body)begin()
  else if(state==='menu' && e.key.startsWith('Arrow'))menu(e.key==='ArrowLeft'?-1:1)
}
menu()
requestAnimationFrame(frame)

function burst(win){
  if(reduced)return
  const palette=win?['#ffda39','#fffbed','#5bffca']:['#ff5727','#ffbf14','#192333']
  for(let i=0;i<42;i++){
    const chip=document.createElement('div')
    chip.className='burst'
    chip.style.background=palette[i%3]
    const radius=8+random(13)
    chip.style.setProperty('--x',Math.cos(i)*radius+'em')
    chip.style.setProperty('--y',Math.sin(i)*radius+'em')
    chip.onanimationend=()=>chip.remove()
    host.append(chip)
  }
}
