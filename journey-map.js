// Coordinates in the itinerary are [latitude, longitude].
const xy = p => [p[1],p[0]]
const cityNames = ['Tokyo','Kyoto','Osaka','Nara']
const areas = [
  ['Haneda','Haneda','Hamamatsucho','Ueno','Ueno'],
  ['Ueno','Asakusa','Asakusa','Asakusa','Ueno'],
  ['Ueno','Chiyoda','Chiyoda','Chiyoda','Ginza'],
  ['Ueno','Harajuku','Shibuya','Meguro','Meguro'],
  ['Ueno','Chiyoda','Kyoto Station','Higashiyama','Higashiyama','Gion'],
  ['Kyoto Station','Kitaoji','Kinkaku-ji','Ryoan-ji','Ryoan-ji'],
  ['Kyoto Station','Arashiyama','Arashiyama','Arashiyama','Arashiyama'],
  ['Kyoto Station','Fushimi','Fushimi','Gion','Gion','Gion'],
  ['Imadegawa','Higashiyama','Higashiyama','Higashiyama','Higashiyama'],
  ['Kyoto Station','Umeda','Namba','Namba','Namba'],
  ['Namba','Osaka Castle','Osaka Castle','Shinsekai','Tennoji'],
  ['Namba','Nara Station','Nara Park','Nara Park','Higashimuki','Nara Station'],
  ['Namba','Shin-Osaka','Shin-Osaka','Shinagawa','Yurakucho'],
  ['Shinagawa','Haneda','Haneda']
]
const groups = {R:'Transport',P:'Parks & walks',T:'Temples & shrines',L:'Landmarks',F:'Food & shopping'}
const kinds = ['RRRRP','RLTPP','RRPLL','RPLRP','RRRRPL','RRTTR','RRPPL','RTRPLP','RTPTR','RRRFL','RPLFL','RRPTFR','RRRRP','RRR'].map(s=>s.replaceAll(' ',''))
const colours = {R:'#4367bb',P:'#007e62',T:'#a74994',L:'#b84151',F:'#b25a09'}
const places = days.flatMap((d,i)=>d.steps.map((s,k)=>{
  const city=i<4||i===4&&k<2||i===12&&k>=3||i===13?0:
    i<9||i===9&&k===0?1:i===11&&k>0?3:2
  return {i,k,city,area:areas[i][k],kind:kinds[i][k],name:s[1],p:[s[2],s[3]]}
}))
let map,gl=false,markers=[],path=[],flatLine,exploring=false,city=0,area='',kind='',tilt=true
const controls=document.querySelector('#filters')
function initMap(){
  try{
    map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',
      center:[137.5,35.2],zoom:6,minZoom:2,maxZoom:18,maxPitch:70,attributionControl:false})
    gl=true
  }catch{ return fallback() }
  map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right')
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'bottom-right')
  $('#map').classList.add('loading')
  map.on('sourcedata',event=>{
    if(event.sourceId==='openmaptiles' && event.tile && event.tile.state==='loaded')$('#map').classList.remove('loading')
  })
  map.on('load',()=>{
    $('#map').classList.remove('loading')
    const labels=map.getStyle().layers.find(l=>l.type==='symbol')
    map.addSource('journey',{type:'geojson',data:routeData()})
    map.addLayer({id:'route',type:'line',source:'journey',paint:{'line-color':'#a32c55','line-width':3,'line-dasharray':[2,2]}},labels?.id)
  })
  map.on('error',e=>{if(gl && !map.getSource('openmaptiles') && !map.loaded())fallback()})
  const initial=map
  setTimeout(()=>{if(gl && initial===map && (!map.getSource('openmaptiles') || (!map.querySourceFeatures('openmaptiles').length && !map.isSourceLoaded('openmaptiles'))))fallback()},18000)
  map.on('move',spread)
  map.on('moveend',()=>{$('#tilt').textContent=map.getPitch()>1?'2D':'3D'})
  map.on('dragstart',stop)
}
function fallback(){
  const restore=gl
  gl=false
  $('#map').classList.remove('loading')
  if(restore){clearMap();map.remove()}
  document.querySelector('#tilt').hidden=true
  map=L.map('map',{zoomControl:false,zoomSnap:.1,maxZoom:19}).setView([35,137],6)
  L.control.zoom({position:'bottomright'}).addTo(map)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map)
  map.on('move zoomend',spread).on('dragstart',stop)
  if(restore)resize()
}
function routeData(){
  return {type:'FeatureCollection',features:path.length>1?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:path.map(xy)}}]:[]}
}
function route(points){
  path=points
  if(gl)map.getSource('journey')?.setData(routeData())
  else if(points.length)flatLine=L.polyline(points,{color:'#a32c55',weight:3,dashArray:'6 6'}).addTo(map)
}
function clearMap(){
  markers.forEach(m=>m.obj.remove())
  markers=[]
  flatLine?.remove()
  flatLine=null
  route([])
}
function mark(p,name,text,click,cls='',color){
  const el=document.createElement('button')
  el.className='spot '+cls
  el.type='button'
  el.textContent=text
  el.title=name
  el.setAttribute('aria-label',name)
  if(color)el.style.backgroundColor=color
  el.onclick=e=>{e.stopPropagation();click()}
  const wrap=document.createElement('div')
  const leader=document.createElement('span')
  leader.className='leader'
  wrap.append(leader,el)
  const obj=gl?new maplibregl.Marker({element:wrap}).setLngLat(xy(p)).addTo(map):
    L.marker(p,{icon:L.divIcon({html:wrap,className:'plain',iconSize:[0,0]}),keyboard:false}).addTo(map)
  markers.push({obj,p,el,leader})
}
// Separate nearby controls without changing geographic coordinates.
function spread(){
  const used=[]
  for(const {p,el,leader} of markers){
    const q=gl?map.project(xy(p)):map.latLngToContainerPoint(p)
    const w=el.offsetWidth||32
    let x=q.x,y=q.y
    if(el.classList.contains('city') && el.textContent==='Osaka' && used.some(a=>Math.abs(a.x-x)<75 && Math.abs(a.y-y)<35)){
      x=Math.max(w/2+4,x-52)
      y=used[1].y+40
    }
    for(let j=0;j<60 && used.some(a=>Math.abs(a.x-x)<(w+a.w)/2+3&&Math.abs(a.y-y)<35);j++){
      const radius=(el.classList.contains('city')?78:38)*(1+Math.floor(j/8))
      x=q.x+Math.cos(j*Math.PI/4)*radius
      y=q.y+Math.sin(j*Math.PI/4)*radius
      if(q.y>=60 && y<60)y=q.y
    }
    used.push({x,y,w})
    const distance=Math.hypot(x-q.x,y-q.y)
    leader.hidden=distance<1 || !el.classList.contains("city")
    leader.style.width=distance+'px'
    leader.style.transform='rotate('+Math.atan2(y-q.y,x-q.x)+'rad)'
    el.style.translate=(x-q.x)+'px '+(y-q.y)+'px'
  }
}
function fit(points,fly=true,detail=false){
  if($('#map').clientHeight<100)return
  const small=$('#map').clientHeight<410
  const compact=$('#map').clientHeight<305
  const padding={top:exploring?(small?153:188):small?65:90,bottom:compact?56:small?88:100,left:small?35:68,right:small?52:80}
  map.stop()
  if(gl){
    const bounds=points.reduce((b,p)=>b.extend(xy(p)),new maplibregl.LngLatBounds())
    const camera=map.cameraForBounds(bounds,{padding,maxZoom:detail?16.2:14.6,bearing:0})
    if(camera)map.easeTo({...camera,pitch:tilt?(detail?55:camera.zoom>10&&!small?20:0):0,duration:anim&&fly?1050:0})
  }else map.fitBounds(points,{paddingTopLeft:[padding.left,padding.top],paddingBottomRight:[padding.right,padding.bottom],maxZoom:detail?17:15,animate:false})
  spread()
}
function cap(a,b){caption.innerHTML='<b>'+a+'</b>'+b}
function normal(){
  exploring=false
  controls.hidden=true
  $('#explore').textContent='Explore'
  clearMap()
}
function overview(fly=true){
  normal()
  const pts=[[35.681,139.76],[35.012,135.768],[34.68,135.50],[34.68,135.82]]
  route([pts[0],[35.45,139.51],[35.13,138.9],[34.96,138.39],[34.74,137.74],[35.17,136.88],...pts.slice(1)])
  pts.forEach((p,i)=>mark(p,cityNames[i],cityNames[i],()=>explore(i),'city'))
  fit([[36.1,140.26],[34.05,134.74]],fly)
  cap('Four cities in Japan','Choose a city to explore')
}
function pins(i,k=-1,fly=true){
  normal()
  const d=days[i],ps=d.steps.map(pos)
  route(ps)
  d.steps.forEach((s,j)=>mark(ps[j],s[1],j+1,()=>zoomStep(i,j,true),j===k?'selected':''))
  if(k<0){
    fit(ps,fly)
    cap(d.city+' · '+fmt(i),'Numbers show the order of stops')
  }else{
    fit([ps[k]],fly,true)
    cap(d.steps[k][0]+' · '+d.steps[k][1],fmt(i)+' · '+go(d.steps[k]))
  }
}
function explore(index){
  stop()
  if(matchMedia('(max-width:950px)').matches && !document.body.classList.contains('wide')){
    document.body.classList.add('wide')
    $('#expand').textContent='Back to plan'
    gl?map.resize():map.invalidateSize()
  }
  exploring=true
  city=index
  area=kind=''
  showPlaces()
}
function showPlaces(fly=true){
  clearMap()
  $('#explore').textContent='Route'
  controls.hidden=false
  controls.replaceChildren()
  function row(items,current,select){
    const r=document.createElement('div')
    controls.append(r)
    for(const [v,label] of items){
      const b=document.createElement('button')
      b.textContent=label
      b.setAttribute('aria-pressed',v===current)
      b.onclick=()=>select(v)
      if(colours[v])b.style.setProperty('--dot',colours[v])
      r.append(b)
    }
    const active=r.querySelector('[aria-pressed=true]')
    r.scrollLeft=active.offsetLeft-r.offsetLeft-60
  }
  const local=places.filter(s=>s.city===city)
  row(cityNames.map((n,i)=>[i,n]),city,explore)
  row([['','All areas'],...[...new Set(local.map(s=>s.area))].sort().map(a=>[a,a])],area,v=>{area=v;kind='';showPlaces()})
  const nearby=local.filter(s=>!area||s.area===area)
  row([['','All stops'],...Object.entries(groups).filter(([k])=>nearby.some(s=>s.kind===k))],kind,v=>{kind=v;showPlaces()})
  const visible=nearby.filter(s=>!kind||s.kind===kind)
  for(const s of visible)mark(s.p,s.name,'',()=>{
    narrow()
    openDay(s.i,true)
    zoomStep(s.i,s.k,true)
  },'poi',colours[s.kind])
  fit(visible.map(s=>s.p),fly,!!area||visible.length===1)
  cap(area||cityNames[city],visible.length+(visible.length===1?' stop':' stops')+' · Select a marker for details')
}
function resize(){
  if(gl)map.resize()
  else map.invalidateSize()
  if(exploring && matchMedia('(max-width:950px)').matches && !document.body.classList.contains('wide'))normal()
  if(exploring)showPlaces(false)
  else if(day<0)overview(false)
  else pins(day,focus,false)
}
function setFolded(value){
  document.body.classList.toggle('folded',value)
  $('#fold').setAttribute('aria-expanded',String(!value))
  $('#fold').textContent=value?'Show map':'Hide map'
}
function syncViewport(){
  const viewport=window.visualViewport
  if(!viewport || viewport.scale!==1)return
  if(viewport.width<=950 && window.scrollX)window.scrollTo(0,0)
  const style=document.documentElement.style
  style.setProperty('--screen-width', Math.floor(viewport.width)+'px')
  style.setProperty('--screen-height', Math.floor(viewport.height)+'px')
}
syncViewport()
window.visualViewport?.addEventListener('resize',syncViewport)
function initControls(){
  $('#fold').onclick=()=>{
    stop()
    setFolded(!document.body.classList.contains('folded'))
    resize()
  }
  $('#view').addEventListener('click',e=>{
    if(e.target.closest('#expand,#tour,#explore'))setFolded(false)
  },true)
  $('#explore').onclick=()=>{
    if(exploring){normal();narrow();resize()}
    else explore(places.find(s=>s.i===day&&s.k===(focus<0?0:focus))?.city??0)
  }
  $('#tilt').onclick=()=>{
    tilt=map.getPitch()<=1
    $('#tilt').textContent=tilt?'2D':'3D'
    map.easeTo({pitch:tilt?55:0,bearing:tilt?-18:0,duration:anim?650:0})
  }
}
