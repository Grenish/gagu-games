const host = document.querySelector('#model')
const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
host.append(renderer.domElement)
const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-4,4,4,-4,.1,80)
camera.position.z = 25
const bomb = new THREE.Group()
const sun = new THREE.DirectionalLight(0xfff5db,2.15)
sun.position.set(-5,9,6)
scene.add(bomb,sun,new THREE.HemisphereLight(0xffffff,0xb5c8ff,1.65))
const ink=0x172131, steel=0x566378, silver=0xb6cee0, gold=0xffbd19
const colors=[0xff3840,0x239aff,0xffd422,0x39e895,0xd77aff]
const keys = new Map()
let timer, lastTime

function part(shape,color,x,y,z,parent=bomb){
  const material = color.isMaterial ? color : new THREE.MeshStandardMaterial({color,flatShading:true})
  const mesh=new THREE.Mesh(shape,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function box(w,h,d,...args){return part(new THREE.BoxGeometry(w,h,d),...args)}
function rod(r,h,color,x,y,z,parent){
  return part(new THREE.CylinderGeometry(r,r,h,12),color,x,y,z,parent)
}
function cable(points,r,color,parent){
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
  return part(new THREE.TubeGeometry(path,18,r,7),color,0,0,0,parent)
}
function screen(w,h,x,y,z,parent,draw){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=Math.round(512*h/w)
  const ctx=canvas.getContext('2d')
  draw?.(ctx,canvas.height)
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  const mesh=part(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true}),x,y,z,parent)
  return {ctx,map,mesh}
}
function label(value,x,y,z,parent,size=.43){
  screen(size,size,x,y,z,parent,c=>{
    c.fillStyle='#101927'
    c.textAlign='center'
    c.font='bold 470px sans-serif'
    c.fillText(value,256,426)
  })
}
function clock(seconds,safe=false){
  const value='00:'+String(seconds).padStart(2,'0')
  if(lastTime===value+safe)return
  lastTime=value+safe
  const {ctx:c,map}=timer
  c.fillStyle='#1b101b'
  c.fillRect(0,0,512,200)
  const glow=safe?'#42ffac':'#ff3a32'
  c.shadowColor=glow
  const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
  let x=33
  for(const digit of value){
    if(digit===':'){
      c.fillStyle=glow
      c.shadowBlur=12
      for(const y of [53,98])c.fillRect(x+6,y,17,17)
      x+=30
      continue
    }
    const lines=[[9,0,60,13],[70,8,14,48],[70,68,14,48],[9,111,60,13],[0,68,14,48],[0,8,14,48],[9,55,60,14]]
    lines.forEach(([a,b,w,h],i)=>{
      const on=segments[digit].includes('abcdefg'[i])
      c.shadowBlur=on?13:0
      c.fillStyle=on?glow:'#361923'
      c.fillRect(x+a,19+b,w,h)
    })
    x+=104
  }
  map.needsUpdate=true
}

function build(type,order){
  bomb.traverse(m=>{
    m.geometry?.dispose()
    m.material?.map?.dispose()
    m.material?.dispose()
  })
  bomb.clear()
  keys.clear()
  if(type===0){
    for(let i=-2;i<=2;i++){
      const x=i*1.03
      rod(.56,6,0xe62830,x,0,0)
      rod(.46,6.04,0x91182b,x,0,0)
      rod(.36,6.08,0xf14339,x,0,0)
      rod(.54,5.8,0xa7172a,x,0,-.92)
    }
    for(const y of [-1.85,1.85]){
      box(5.33,.68,2.44,ink,0,y,-.34)
      box(5.36,.39,2.47,0x394255,0,y,-.34)
    }
  }else{
    const shell=type===1?0x226fe8:0x16b099
    box(5,5.9,1.95,shell,0,0,-.25)
    for(const side of [-1,1]){
      box(.31,5.94,2,ink,side*2.1,0,-.25)
      for(const y of [-2.57,2.57])box(.96,.88,2.25,steel,side*2.07,y,-.25)
      for(let i=-3;i<=3;i++)box(.32,.14,.1,ink,side*2.31,i*.39,.74)
    }
  }
  for(const s of [-1,1]){
    cable([[s*1.5,2,.88],[s*2.25,3.4,.96],[s*2.93,2.64,1],[s*2.66,1.46,1.24],[s*1.68,.82,1.15]],.105,s===1?gold:ink)
    cable([[s*1.7,-1.5,1],[s*2.73,-1.9,1.15],[s*2.66,-2.62,.92],[s*1.55,-2.2,.56]],.09,s===1?ink:0x248cff)
  }
  box(3.94,4.96,.56,ink,0,0,1.1)
  box(3.74,4.76,.14,steel,0,0,1.42)
  for(const x of [-1.73,1.73])for(const y of [-2.22,2.22]){
    rod(.09,.09,silver,x,y,1.53).rotation.x=Math.PI/2
    box(.12,.023,.02,ink,x,y,1.58).rotation.z=.7
  }
  box(3.44,1.29,.2,ink,0,1.58,1.58)
  timer=screen(3.21,1.02,0,1.58,1.69)
  lastTime=null
  clock(30)
  screen(3.36,.23,0,.66,1.53,bomb,c=>{
    c.fillStyle='#ffcd27'
    c.fillRect(0,0,512,40)
    c.transform(1,0,-.64,1,0,0)
    c.fillStyle='#192233'
    for(let i=0;i<550;i+=48)c.fillRect(i,0,24,40)
  })
  box(3.39,2.57,.1,ink,0,-.89,1.52)
  order.forEach((n,i)=>{
    const key=new THREE.Group()
    bomb.add(key)
    keys.set(n,key)
    if(type===0){
      key.position.y=.1-i*.5
      for(const x of [-1.36,1.36]){
        box(.46,.405,.29,silver,x,0,1.7,key)
        label(n,x,0,1.86,key,.37)
      }
      const color=colors[i]
      cable([[-1.15,0,1.7],[-.74,.06,1.92],[.39,-.05,2.03],[1.15,0,1.7]],.124,color,key)
      const hit=box(3.36,.48,.05,ink,0,0,2.17,key)
      hit.material.visible=false
    }else{
      const cols=type===1?3:2
      const w=3.24/cols,h=2.46/cols
      key.position.set((i%cols-(cols-1)/2)*w,-.89+((cols-1)/2-Math.floor(i/cols))*h,1.7)
      const cap=box(w-.11,h-.1,.23,type===1?silver:colors[i],0,0,0,key)
      key.userData.cap=cap
      label(n,0,0,.12,key,h*.76)
    }
  })
}
function pick(e){
  const rect=host.getBoundingClientRect()
  const ray=new THREE.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
  for(const [n,key] of keys)if(key.visible && ray.intersectObject(key,true).length)return n
}
function resize(){
  const w=host.clientWidth,h=host.clientHeight
  renderer.setSize(w,h,false)
  const scale=Math.min(w/8,h/8)
  camera.right=-(camera.left=-w/scale/2)
  camera.top=-(camera.bottom=-h/scale/2)
  camera.updateProjectionMatrix()
}
new ResizeObserver(resize).observe(host)
resize()
