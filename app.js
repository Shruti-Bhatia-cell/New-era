const $=s=>document.querySelector(s), svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const bin=svg('M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7')
function dateKey(date = new Date()) {
 const year = date.getFullYear()
 const month = String(date.getMonth() + 1).padStart(2, '0')
 const day = String(date.getDate()).padStart(2, '0')
 return year + '-' + month + '-' + day
}
let today = dateKey()
let saved
try { saved = JSON.parse(localStorage.getItem('daydot1')) } catch {}
const state = {
 lists: saved?.lists ?? {[today]: saved?.tasks ?? []},
 currentDay: saved?.currentDay ?? today,
 muted: saved?.muted ?? false,
 strike: saved?.strike ?? 0,
 trash: saved?.trash ?? 0
}
let selectedDay = today
let filter = 0, previous, audio, timer
$('#rings').innerHTML = '<i></i>'.repeat(16)

function rollForward() {
 today = dateKey()
 while (state.currentDay < today) {
  const previousDay = state.currentDay
  const next = new Date(previousDay + 'T12:00:00')
  next.setDate(next.getDate() + 1)
  state.currentDay = dateKey(next)
  state.lists[state.currentDay] = state.lists[previousDay]
   .filter(task => !task.done)
   .map(task => ({...task}))
  if (selectedDay === previousDay) selectedDay = state.currentDay
 }
}
function refreshDay() {
 if (today !== dateKey()) render()
}
setInterval(refreshDay, 1000)
document.addEventListener('visibilitychange', refreshDay)

const calendar = $('dialog')
const dateInput = $('#list-date')
$('#calendar').onclick = () => {
 render()
 calendar.showModal()
}
$('#close-calendar').onclick = () => calendar.close()
function selectDay(day) {
 selectedDay = day
 filter = 0
 $('aside').hidden = true
 render()
 calendar.close()
}
dateInput.onchange = () => {
 if (dateInput.value && dateInput.validity.valid) selectDay(dateInput.value)
}
$('#today').onclick = () => selectDay(dateKey())

const presets={
 strike:[['Pencil',.31,5100,2300,0],['Soft marker',.43,1750,800,0],['Quick pen',.17,2900,5900,0]],
 trash:[['Paper crunch',.48,3400,450,75],['Crisp crinkle',.66,6800,3100,138],['Deep crunch',.36,1500,260,52]]
}
let activeSource
function play(crunch=false){
 if(state.muted)return
 const key=crunch?'trash':'strike'
 const [,duration,start,end,density]=presets[key][state[key]??0]
 try{
 audio??=new AudioContext()
 audio.resume()
 const rate=audio.sampleRate
 const buf=audio.createBuffer(1,Math.floor(rate*duration),rate),data=buf.getChannelData(0)
 let envelope=0
 for(let i=0;i<data.length;i++){
  const t=i/rate
  if(crunch)envelope=Math.random()<density/rate?Math.random():envelope*.996
  else envelope=.47+.2*Math.sin(176*t)+.12*Math.sin(381*t)
  data[i]=(2*Math.random()-1)*envelope*Math.sin(Math.PI*t/duration)
 }
 const src=audio.createBufferSource(),band=audio.createBiquadFilter()
 src.buffer=buf
 band.type='bandpass'
 band.frequency.setValueAtTime(start,audio.currentTime)
 band.frequency.exponentialRampToValueAtTime(end,audio.currentTime+duration)
 src.connect(band).connect(audio.destination)
 activeSource?.stop()
 activeSource=src
 src.start()
 }catch{}
}
function discard(task) {
 if (selectedDay !== dateKey()) return render()
 const tasks = state.lists[selectedDay]
 const index = tasks.indexOf(task)
 if (index < 0) return
 previous = {day: selectedDay, task, index}
 tasks.splice(index, 1)
 play(true)
 clearTimeout(timer)
 $('aside span').textContent = 'Task discarded'
 $('aside').hidden = false
 timer = setTimeout(() => { $('aside').hidden = true }, 8000)
 render()
}
$('aside button').onclick = () => {
 if (previous.day === dateKey()) {
  state.lists[previous.day].splice(previous.index, 0, previous.task)
 }
 $('aside').hidden = true
 filter = 0
 render()
}
$('#sound').onclick=()=>{
 state.muted=!state.muted
 play()
 render()
}
$('form').onsubmit=e=>{
 e.preventDefault()
 if (selectedDay !== dateKey()) return render()
 const input=$('form input'),name=input.value.trim()
 if(!name)return
 const tasks = state.lists[selectedDay] ??= []
 tasks.unshift({name, done:false, area:$('#task-area').value})
 input.value=''
 filter=0
 render()
 input.focus()
}
const tabs=[...document.querySelectorAll('nav button')]
tabs.forEach((tab,i)=>tab.onclick=()=>{filter=i;render()})
function render(){
 rollForward()
 const tasks = state.lists[selectedDay] ?? []
 const {muted} = state
 const total = tasks.length
 const done = tasks.filter(task => task.done).length
 const isToday = selectedDay === today
 dateInput.value = selectedDay
 dateInput.max = today
 $('time').dateTime = selectedDay
 $('time').textContent = new Date(selectedDay + 'T12:00:00').toLocaleDateString(
  'en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'}
 )
 $('form').hidden = !isToday
 if (previous && previous.day !== today) $('aside').hidden = true
 const sound=$('#sound')
 sound.innerHTML=svg('M3 9h4l5-5v16l-5-5H3Z '+(muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14'))
 sound.title=muted?'Enable sound':'Mute sound'
 sound.setAttribute('aria-label',sound.title)
 $('#progress').textContent=done+' of '+total+' completed'
 $('progress').max=total||1
 $('progress').value=done
 $('#left').textContent=(total-done)+' task'+(total-done===1?'':'s')+' left'
 tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',filter===i))
 const rows=$('#rows')
 rows.replaceChildren()
 for(const task of tasks){
  if(filter&&task.done!==(filter===2))continue
  const row=document.createElement('div')
  row.className='row'
  row.innerHTML='<button class="task">'+svg('M5 12l5 5 9-10')+'<span></span></button><button class="bin">'+bin+'</button>'
  const [check,remove]=row.children
  check.lastChild.textContent=task.name
  if (task.area && task.area !== 'General') {
   const areaLabel = document.createElement('small')
   areaLabel.textContent = task.area
   check.lastChild.append(areaLabel)
  }
  check.classList.toggle('done',task.done)
  check.setAttribute('aria-pressed',task.done)
  check.onclick=()=>{
   if (selectedDay !== dateKey()) return render()
   task.done = !task.done
   if (task.done) play()
   render()
   if(check.isConnected)check.focus()
   else if(!filter)rows.children[tasks.indexOf(task)].firstChild.focus({preventScroll:true})
  }
  remove.setAttribute('aria-label','Discard '+task.name)
  check.disabled = !isToday
  remove.hidden = !isToday
  remove.onclick=()=>discard(task)
  rows.append(row)
 }
 if(!rows.children.length)rows.innerHTML='<p>'+(!total?'No tasks for this date.':filter===2?'Completed tasks will appear here.':'All caught up!')+'</p>'
 if ($('#summary').open) renderSummary()
 try{localStorage.setItem('daydot1',JSON.stringify(state))}catch{$('#left').textContent='Saving unavailable'}
}
render()


const summary = $('#summary')
const summaryArea = $('#summary-area')
let streakDay
const statuses = {
 empty: 'No list',
 none: 'No tasks completed',
 partial: 'Partially completed',
 full: 'Whole list completed'
}

function dayAt(offset) {
 const day = new Date(today + 'T12:00:00')
 day.setDate(day.getDate() + offset)
 return day
}

function completion(tasks) {
 const done = tasks.filter(task => task.done).length
 return {done, total: tasks.length}
}

function renderSummary() {
 const chart = $('#daily-chart')
 chart.replaceChildren()
 for (let offset = -13; offset <= 0; offset++) {
  const day = dayAt(offset)
  const tasks = state.lists[dateKey(day)] ?? []
  const {done, total} = completion(tasks.filter(task =>
   !summaryArea.value || (task.area ?? 'General') === summaryArea.value
  ))
  const row = document.createElement('div')
  row.className = 'chart-row'
  const label = document.createElement('span')
  label.textContent = day.toLocaleDateString(undefined, {month:'short', day:'numeric'})
  const bar = document.createElement('progress')
  bar.max = total || 1
  bar.value = done
  bar.setAttribute('aria-label', label.textContent + ': ' + done + ' of ' + total + ' tasks completed')
  const count = document.createElement('span')
  count.textContent = done + '/' + total
  row.append(label, bar, count)
  chart.append(row)
 }

 const grid = $('#streak-grid')
 grid.replaceChildren()
 const weekday = (dayAt(0).getDay() + 6) % 7
 for (let offset = -84 - weekday; offset <= 0; offset++) {
  const day = dayAt(offset)
  const key = dateKey(day)
  const {done, total} = completion(state.lists[key] ?? [])
  const status = !total ? 'empty' : !done ? 'none' : done === total ? 'full' : 'partial'
  const description = day.toLocaleDateString(undefined, {dateStyle:'medium'}) +
   ' ? ' + statuses[status] + ' ? ' + done + '/' + total
  const cell = document.createElement('button')
  cell.type = 'button'
  cell.dataset.status = status
  cell.title = description
  cell.setAttribute('aria-label', description)
  cell.setAttribute('aria-pressed', key === (streakDay ?? today))
  if (key === (streakDay ?? today)) $('#day-details').textContent = description
  cell.onclick = () => {
   streakDay = key
   grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false')
   cell.setAttribute('aria-pressed', 'true')
   $('#day-details').textContent = description
  }
  grid.append(cell)
 }
}

$('#summary-button').onclick = () => {
 render()
 streakDay = today
 renderSummary()
 summary.showModal()
}
summaryArea.onchange = renderSummary
$('#close-summary').onclick = () => summary.close()
