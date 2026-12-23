const picker=document.querySelector('#picker')
const sheet=picker.querySelector('.sheet')
const trigger=document.querySelector('#autocut')
const handle=document.querySelector('#handle')
const tiles=document.querySelector('#tiles')
const next=picker.querySelector('.nextBar button')
const photos=Array.from({length:15},(_,i)=>i+1)
const originalSelection=[1,2,3,4,5,6,8,9]
let selected=[...originalSelection]
function update(){
  Array.from(tiles.children).forEach((tile,i)=>{
    const order=selected.indexOf(photos[i])+1
    tile.classList.toggle('changed',order!==originalSelection.indexOf(photos[i])+1)
    tile.dataset.order=order||''
    tile.setAttribute('aria-pressed',String(order>0))
  })
  next.textContent='Next('+selected.length+')'
  next.disabled=!selected.length
  renderClips()
}
photos.forEach((id,index)=>{
  const tile=document.createElement('button')
  const img=new Image()
  img.src='autocut/'+id+'.jpg'
  img.alt='Media '+(index+1)
  tile.style.setProperty('--photo','url(autocut/'+id+'.jpg)')
  tile.append(img)
  tile.onclick=()=>{
    if(selected.includes(id)) selected=selected.filter(item=>item!==id)
    else selected.push(id)
    update()
  }
  tiles.append(tile)
})
update()
function showPicker(open){
  if(!open){review(false);storyPrompt.value=storyPrompt.defaultValue;shotChosen=false}
  picker.inert=!open
  for(const layer of document.querySelectorAll('main > :not(#picker)')) layer.inert=open
  picker.classList.toggle('open',open)
  trigger.setAttribute('aria-expanded',String(open))
  ;(open?handle:trigger).focus({preventScroll:true})
}
trigger.onclick=()=>showPicker(true)
picker.querySelector('.shade').onclick=()=>showPicker(false)
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!studio.hidden)return leaveStudio()
  if(event.key==='Escape'&&!conversation.hidden){return backToStory()}
  if(event.key==="Escape"&&!picker.inert) reviewing()?review(false):showPicker(false)
})
let start=null,offset=0
const grip=picker.querySelector('.grip')
grip.onpointerdown=e=>{
  grip.setPointerCapture(e.pointerId)
  start=e.clientY
  offset=0
}
grip.onpointermove=e=>{
  if(start===null)return
  offset=(e.clientY-start)*393/picker.getBoundingClientRect().width
  offset=reviewing()?Math.max(-466,Math.min(0,offset)):Math.max(0,offset)
  sheet.style.transition='none'
  sheet.style.transform='translateY('+(offset+(reviewing()?466:0))+'px)'
}
grip.onpointerup=grip.onpointercancel=e=>{
  start=null
  sheet.style.transition=''
  sheet.style.transform=''
  if(reviewing()){if(e.type==='pointerup'&&(offset < -65||Math.abs(offset)<5)) review(false);return}
  if(e.type==='pointerup'&&(offset>85||(offset<5&&e.clientY<grip.getBoundingClientRect().top+handle.getBoundingClientRect().height))) showPicker(false)
}
handle.onclick=e=>{if(e.detail===0) reviewing()?review(false):showPicker(false)}
function reviewing(){return picker.classList.contains('review')}
function renderClips(){
  const clips=document.querySelector('#clips')
  const scroll=clips.scrollLeft
  clips.replaceChildren(...selected.map(id=>{
    const button=document.createElement('button')
    button.setAttribute('aria-label','Remove clip '+id)
    const preview=document.createElement('i')
    preview.style.backgroundImage='url(autocut/'+id+'.jpg)'
    button.append(preview)
    button.onclick=()=>tiles.children[id-1].click()
    return button
  }))
  clips.scrollLeft=scroll
}
function review(on){
  const story=picker.querySelector('.story')
  story.inert=!on
  picker.classList.toggle('review',on)
  handle.setAttribute('aria-label',on?'Expand album':'Close')
  if(on){
    tiles.scrollTop=0
    document.querySelector('#clips').scrollLeft=0
    next.blur()
  }
}
next.onclick=()=>review(true)
document.querySelector('#more').onclick=()=>review(false)

let shotChosen=false
const storyPrompt=document.querySelector('.draft textarea')
document.querySelector('#oneShot').onclick=()=>{
  shotChosen=true
  storyPrompt.value='Turn these clips into a story — and show me what one more shot could add.'
  storyPrompt.scrollTop=0
  storyPrompt.dispatchEvent(new Event('input',{bubbles:true}))
}
const conversation=document.querySelector('#conversation')
const sendStory=document.querySelector('#sendStory')
function backToStory(){
  clearTimeout(shotTimer)
  resetShots()
  conversation.hidden=true
  sheet.inert=false
  picker.querySelector('.story').inert=false
  picker.setAttribute('aria-label','Select media')
  sendStory.focus({preventScroll:true})
}
sendStory.onclick=()=>{
  if(!selected.length){review(false);return}
  const media=conversation.querySelector('.sentMedia')
  media.replaceChildren(...selected.map(id=>{
    const item=document.createElement('i')
    item.style.backgroundImage='url(autocut/'+id+'.jpg)'
    return item
  }))
  media.classList.toggle('short',selected.length<6)
  const message=conversation.querySelector('.sentPrompt')
  message.textContent=storyPrompt.value.trim()
  message.hidden=!message.textContent
  conversation.querySelector('.progress span').textContent='Reviewing '+selected.length+(selected.length===1?' clip...':' clips...')
  sheet.inert=true
  picker.querySelector('.story').inert=true
  picker.setAttribute('aria-label','Creating story')
  for(const button of conversation.querySelectorAll('.choices button:enabled')) button.setAttribute('aria-pressed','false')
  rough.hidden=suggestion.hidden=true
  highlights.classList.remove("show")
  result.hidden=true
  conversation.hidden=false
  thread.scrollTop=0
  media.scrollLeft=media.scrollWidth
  sendStory.blur()
}
document.querySelector('#backStory').onclick=backToStory
conversation.querySelector('.newChat').onclick=()=>{backToStory();showPicker(false)}
conversation.querySelector('.stop').onclick=backToStory

function prepareWords(line,delay=0){
  const words=line.textContent.split(' ')
  line.setAttribute('aria-label',line.textContent)
  line.replaceChildren()
  for(const word of words){
    const part=document.createElement('span')
    part.textContent=word
    part.setAttribute('aria-hidden','true')
    part.style.setProperty('--wait',delay+'ms')
    line.append(part,' ')
    delay+=word==='—'?175:word.endsWith('.')?220:100
  }
  return delay
}
const thread=conversation.querySelector('.thread')
const result=conversation.querySelector('.result')
const introDuration=prepareWords(conversation.querySelector('.questions p'))
conversation.style.setProperty('--options-delay',introDuration+220+'ms')
const [heading,summary]=result.querySelectorAll('p')
const headingDuration=prepareWords(heading)
prepareWords(summary,headingDuration+380)
const highlights=result.querySelector('.highlights')
summary.lastElementChild.addEventListener('animationend',()=>{
  if(result.hidden||conversation.hidden||highlights.classList.contains('show'))return
  highlights.classList.add('show')
  thread.scrollTo({top:thread.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
})
const picks=Array.from(conversation.querySelectorAll('.choices section button:first-child'))
for(const other of conversation.querySelectorAll('.choices button:not(:first-child)')) other.disabled=true
for(const first of picks){
  first.setAttribute('aria-pressed','false')
  first.onclick=()=>{
    first.setAttribute('aria-pressed','true')
    if(!result.hidden||!picks.every(b=>b.getAttribute('aria-pressed')==='true'))return
    result.hidden=false
    thread.scrollTo({top:thread.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
}

const rough=result.querySelector('.rough')
const suggestion=result.querySelector('.suggestion')
let shotTimer
function revealSection(section,alignTop){
  section.hidden=false
  const top=alignTop?result.offsetTop+section.offsetTop-108:thread.scrollHeight
  thread.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
highlights.lastElementChild.addEventListener('animationend',()=>{
  if(conversation.hidden||result.hidden||!rough.hidden)return
  revealSection(rough,false)
  shotTimer=setTimeout(()=>revealSection(suggestion,true),1500)
})

const card=suggestion.querySelector('.emptyCard')
const circles=[...card.querySelectorAll('.pickShot')]
const generate=card.querySelector('.generate')
const skip=card.querySelector('.skip')
let loadingTimer
function updateGenerate(){
  generate.disabled=card.dataset.phase!=='ready'||!circles.some(b=>b.getAttribute('aria-pressed')==='true')
  generate.setAttribute('aria-disabled',String(generate.disabled))
}
function resetShots(){
  clearTimeout(loadingTimer)
  clearTimeout(followTimer)
  followups.hidden=true
  card.querySelectorAll(".insert button").forEach(b=>b.hidden=true)
  card.dataset.phase='ready'
  for(const button of circles){
    button.disabled=false
    button.closest('.shot').classList.remove('chosen')
    button.setAttribute('aria-pressed','false')
  }
  skip.disabled=false
  updateGenerate()
}
for(const circle of circles){
  circle.onclick=()=>{
    circle.setAttribute('aria-pressed',String(circle.getAttribute('aria-pressed')!=='true'))
    updateGenerate()
  }
}
skip.onclick=resetShots
generate.onclick=()=>{
  if(generate.getAttribute('aria-disabled')==='true')return
  card.dataset.phase='loading'
  generate.disabled=skip.disabled=true
  generate.setAttribute('aria-disabled','true')
  for(const button of circles){
    button.closest('.shot').classList.toggle('chosen',button.getAttribute('aria-pressed')==='true')
    button.disabled=true
  }
  loadingTimer=setTimeout(()=>{
    card.dataset.phase='done'
    for(const button of circles)button.setAttribute('aria-pressed','false')
    skip.disabled=false
    followTimer=setTimeout(showFollowups,1000)
  },5000)
}
card.addEventListener('animationend',event=>{
  if(event.animationName!=='growCard'||conversation.hidden||!followups.hidden)return
  thread.scrollTo({top:result.offsetTop+suggestion.offsetTop+card.offsetTop-113,behavior:'smooth'})
})

const followups=suggestion.querySelector('.followups')
const studio=document.querySelector('#studio')
const previewShot=studio.querySelector('#previewShot')
const timeline=studio.querySelector('#timeline')
let followTimer,sourceTile
function showFollowups(){
  if(card.dataset.phase!=='done'||conversation.hidden)return
  followups.hidden=false
  card.querySelectorAll('.chosen .insert button').forEach(b=>b.hidden=false)
  thread.scrollTo({top:thread.scrollHeight-thread.clientHeight-82,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function editMode(edit){
  selectClip(false)
  studio.classList.toggle('editing',edit)
  previewShot.hidden=edit
  timeline.hidden=!edit
}
function leaveStudio(){
  if(!refine.hidden){toggleRefine(false);return}
  if(!timeline.hidden){editMode(false);return}
  studio.hidden=true
  picker.inert=false
  sourceTile?.focus({preventScroll:true})
}
for(const tile of card.querySelectorAll('.insert')){
  const open=document.createElement('button')
  open.hidden=true
  open.setAttribute('aria-label','Preview '+tile.closest('article').querySelector('strong').textContent)
  tile.append(open)
  open.onclick=()=>{
    sourceTile=open
    picker.inert=true
    studio.inert=false
    studio.hidden=false
    editMode(false)
  }
}
studio.querySelector('.previewBack').onclick=leaveStudio
studio.querySelector('.adjust').onclick=()=>editMode(true)
studio.querySelector('.closeEdit').onclick=leaveStudio

const film=timeline.querySelector('.film')
const clipSelect=timeline.querySelector('.clipSelect')
const assistantOpen=timeline.querySelector('.assistantOpen')
const refine=document.querySelector('#refine')
const instruction=refine.querySelector('input')
const thumb=refine.querySelector('.refineThumb')
function selectClip(on){
  film.classList.toggle('selected',on)
  clipSelect.setAttribute('aria-pressed',String(on))
}
clipSelect.onclick=()=>selectClip(true)
film.onclick=e=>{if(!clipSelect.contains(e.target))selectClip(false)}
function toggleRefine(open){
  if(open)selectClip(true)
  timeline.inert=open
  refine.hidden=!open
  assistantOpen.setAttribute('aria-expanded',String(open))
  if(open){
    thumb.hidden=false
    instruction.focus({preventScroll:true})
  }else assistantOpen.focus({preventScroll:true})
}
assistantOpen.onclick=()=>toggleRefine(true)
refine.querySelector('.dimming').onclick=()=>toggleRefine(false)
thumb.querySelector('button').onclick=()=>{thumb.hidden=true}
for(const hint of refine.querySelectorAll('.hints button')){
  hint.onclick=()=>{
    instruction.value=hint.textContent
    instruction.focus({preventScroll:true})
  }
}
const keyboard=refine.querySelector('.keyboard')
function makeKey(label,x,y,w){
  const key=document.createElement('button')
  key.setAttribute('aria-label',label)
  key.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px'
  key.onpointerdown=e=>e.preventDefault()
  key.onclick=()=>{
    if(label==='Done'){instruction.blur();return}
    const del=label==='Delete'
    let from=instruction.selectionStart,to=instruction.selectionEnd
    if(del&&from===to)from=Math.max(0,from-1)
    instruction.setRangeText(del?'':label==='Space'?' ':label,from,to,'end')
    instruction.focus({preventScroll:true})
  }
  keyboard.append(key)
}
;['qwertyuiop','asdfghjkl','zxcvbnm'].forEach((row,r)=>{
  Array.from(row).forEach((letter,i)=>makeKey(letter,(393-row.length*39.3)/2+i*39.3,51+54*r,39.3))
})
makeKey('Space',100,214,192)
makeKey('Delete',348,159,44)
makeKey('Done',295,214,96)

// Render the next available targets above the phone without intercepting taps.
const phone=document.querySelector('main')
const guides=document.createElement('div')
guides.id='guides'
guides.setAttribute('aria-hidden','true')
phone.append(guides)
function guideTargets(){
  if(!studio.hidden){
    if(!refine.hidden)return []
    if(!previewShot.hidden)return [studio.querySelector('.adjust')]
    return [film.classList.contains('selected')?assistantOpen:clipSelect]
  }
  if(!picker.classList.contains('open'))return [trigger]
  if(!conversation.hidden){
    if(result.hidden)return picks.filter(b=>b.getAttribute('aria-pressed')==='false')
    if(suggestion.hidden)return []
    if(card.dataset.phase==='done')return followups.hidden?[]:[card.querySelector('.chosen .insert button')]
    if(card.dataset.phase==='loading')return []
    return [...circles.filter(b=>b.getAttribute('aria-pressed')==='false'),...generate.disabled?[]:[generate]]
  }
  return reviewing()?[shotChosen?sendStory:document.querySelector('#oneShot')]:[next]
}
const markers=new Map()
function positionGuides(){
  const frame=phone.getBoundingClientRect(),scale=frame.width/393
  const active=new Set(guideTargets())
  for(const [el,box] of markers)if(!active.has(el)){box.remove();markers.delete(el)}
  for(const el of active){
    if(!el||el.disabled||el.closest('[hidden]')||!scale)continue
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height)continue
    const cx=(r.left+r.width/2-frame.left)/scale,cy=(r.top+r.height/2-frame.top)/scale
    let box=markers.get(el)
    if(!box){
      if(el.closest('.thread')&&(cy<108||cy>699))continue
      let ready=true
      for(let p=el;p&&p!==phone;p=p.parentElement){
        const style=getComputedStyle(p)
        if(style.visibility==='hidden'||Number(style.opacity)<.9){ready=false;break}
      }
      if(!ready)continue
      box=document.createElement('i')
      const delay=el===trigger?540:el===next||el.id==='oneShot'||el.closest('.insert')?500:el.classList.contains('pickShot')?950:160
      box.style.setProperty('--delay',delay+'ms')
      guides.append(box)
      markers.set(el,box)
    }
    const size=el.classList.contains('pickShot')?28:el.closest('.insert')?109:0
    const width=size||r.width/scale+6,height=size||r.height/scale+6
    Object.assign(box.style,{width:width+'px',height:height+'px',left:(cx-width/2)+'px',top:(cy-height/2)+'px'})
  }
}
let repaint=0
function refreshGuides(){
  if(!repaint)repaint=requestAnimationFrame(()=>{repaint=0;positionGuides()})
}
for(const type of ['click','transitionrun','transitionend','animationend','scroll','keydown'])document.addEventListener(type,refreshGuides,true)
new MutationObserver(refreshGuides).observe(picker,{attributes:true,subtree:true,attributeFilter:['hidden','data-phase','aria-pressed','disabled']})
addEventListener('resize',refreshGuides)
addEventListener('message',e=>{if(e.source===parent&&e.data==='show-demo'&&!picker.classList.contains('open')){guides.replaceChildren();markers.clear();refreshGuides()}})
refreshGuides()
