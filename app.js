const $=s=>document.querySelector(s), svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const bin=svg('M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7')
function dateKey(date = new Date()) {
 const year = date.getFullYear()
 const month = String(date.getMonth() + 1).padStart(2, '0')
 const day = String(date.getDate()).padStart(2, '0')
 return year + '-' + month + '-' + day
}
let today = dateKey()
function makeState(saved) {
 return {
  lists: saved?.lists ?? {[today]: saved?.tasks ?? []},
  currentDay: saved?.currentDay ?? today,
  muted: saved?.muted ?? false,
  strike: saved?.strike ?? 0,
  trash: saved?.trash ?? 0
 }
}

function demoState(preferences) {
 const examples = [
  ['Review Spanish flashcards', 'Study'],
  ['Outline a presentation', 'Work'],
  ['Go for a 20-minute walk', 'Health'],
  ['Water the plants', 'Personal'],
  ['Plan tomorrow', 'General'],
  ['Read a chapter', 'Study']
 ]
 const lists = {}
 for (let ago = 0; ago < 35; ago++) {
  if (ago % 7 === 5) continue
  const date = new Date()
  date.setDate(date.getDate() - ago)
  const count = ago === 0 ? examples.length : 2 + ago % 5
  const completed = ago % 4 === 0 ? 2 : ago % 4 === 1 ? count : ago % 4 === 2 ? 0 : 1
  lists[dateKey(date)] = examples.slice(0, count).map(([name, area], index) => ({
   name, area, done: index < completed
  }))
 }
 return makeState({...preferences, lists})
}
let state, isDemo
let saveTasks = () => {}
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
  state.lists[state.currentDay] ??= (state.lists[previousDay] ?? [])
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
 if (previous?.day === dateKey()) {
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
const taskForm = $('main form')
taskForm.onsubmit=e=>{
 e.preventDefault()
 if (selectedDay !== dateKey()) return render()
 const input=taskForm.elements[0],name=input.value.trim()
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
 taskForm.hidden = !isToday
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
 saveTasks()
}
const summary = $('#summary')
const summaryArea = $('#summary-area')
let streakDay, monthOffset = 0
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

function renderCategoryChart() {
 const tasks = state.lists[selectedDay] ?? []
 const categories = [...summaryArea.options].map(option => option.value).filter(Boolean)
 const counts = categories.map(category => ({
  category,
  ...completion(tasks.filter(task => (task.area ?? 'General') === category))
 }))
 const largestTotal = Math.max(1, ...counts.map(count => count.total))
 const chart = $('#category-chart')
 chart.replaceChildren()
 $('#category-date').textContent = selectedDay === today ? 'Today' :
  new Date(selectedDay + 'T12:00:00').toLocaleDateString(undefined, {dateStyle:'medium'})

 for (const {category, done, total} of counts) {
  const row = document.createElement('div')
  row.className = 'category-row'
  row.innerHTML = '<span></span><div class="category-track" aria-hidden="true"><div class="category-total"><div class="category-done"></div></div></div><span class="category-count"></span>'
  row.firstChild.textContent = category
  row.lastChild.textContent = done + '/' + total
  row.lastChild.setAttribute('aria-label', done + ' of ' + total + ' tasks completed')
  row.querySelector('.category-total').style.width = (total / largestTotal * 100) + '%'
  row.querySelector('.category-done').style.width = (total ? done / total * 100 : 0) + '%'
  chart.append(row)
 }
}

function renderSummary() {
 renderCategoryChart()
 const chart = $('#daily-chart')
 chart.replaceChildren()
 const weekday = (dayAt(0).getDay() + 6) % 7
 for (let offset = -weekday; offset < 7 - weekday; offset++) {
  const day = dayAt(offset)
  const tasks = state.lists[dateKey(day)] ?? []
  const {done, total} = completion(tasks.filter(task =>
   !summaryArea.value || (task.area ?? 'General') === summaryArea.value
  ))
  const column = document.createElement('div')
  column.className = 'chart-column'
  const label = day.toLocaleDateString(undefined, {weekday:'short'})
  column.innerHTML = '<span></span><div class="chart-track"><div class="chart-fill"></div></div><span></span>'
  column.firstChild.textContent = offset > 0 ? '-' : done + '/' + total
  column.lastChild.textContent = label
  const track = column.querySelector('.chart-track')
  track.setAttribute('role', 'img')
  track.setAttribute('aria-label', label + (offset > 0 ? ', upcoming' : ', ' + done + ' of ' + total + ' completed'))
  track.firstChild.style.height = (total ? done / total * 100 : 0) + '%'
  chart.append(column)
 }

 const grid = $('#streak-grid')
 grid.replaceChildren()
 const month = dayAt(0)
 month.setDate(1)
 month.setMonth(month.getMonth() + monthOffset)
 $('#streak-month').textContent = month.toLocaleDateString(undefined, {month:'short', year:'numeric'})
 $('#next-month').disabled = monthOffset === 0
 for (const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']) {
  const header = document.createElement('span')
  header.className = 'weekday'
  header.textContent = name
  grid.append(header)
 }
 for (let blank = 0; blank < (month.getDay() + 6) % 7; blank++) {
  grid.append(document.createElement('span'))
 }
 $('#day-details').textContent = 'Select a day to see its totals.'
 const day = new Date(month)
 while (day.getMonth() === month.getMonth()) {
  const key = dateKey(day)
  const {done, total} = completion(state.lists[key] ?? [])
  const status = !total ? 'empty' : !done ? 'none' : done === total ? 'full' : 'partial'
  const future = key > today
  const description = day.toLocaleDateString(undefined, {dateStyle:'medium'}) +
   (future ? ' (upcoming)' : ' | ' + statuses[status] + ' | ' + done + '/' + total)
  const cell = document.createElement('button')
  cell.type = 'button'
  cell.textContent = day.getDate()
  if (!future) cell.dataset.status = status
  cell.disabled = future
  cell.title = description
  cell.setAttribute('aria-label', description)
  cell.setAttribute('aria-pressed', key === streakDay)
  if (key === streakDay) $('#day-details').textContent = description
  cell.onclick = () => {
   streakDay = key
   grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false')
   cell.setAttribute('aria-pressed', 'true')
   $('#day-details').textContent = description
  }
  grid.append(cell)
  day.setDate(day.getDate() + 1)
 }
}

$('#summary-button').onclick = () => {
 render()
 streakDay = today
 monthOffset = 0
 renderSummary()
 summary.showModal()
}
summaryArea.onchange = renderSummary
$('#close-summary').onclick = () => summary.close()

$('#previous-month').onclick = () => { monthOffset--; renderSummary() }
$('#next-month').onclick = () => { monthOffset++; renderSummary() }

const resetDialog = $('#reset')
$('#reset-button').onclick = () => {
 $('#reset-description').textContent = isDemo
  ? 'Clear your edits and restore the original sample tasks?'
  : 'Permanently delete all tasks and task history from your account?'
 resetDialog.showModal()
}
$('#cancel-reset').onclick = () => resetDialog.close()
$('#confirm-reset').onclick = () => {
 const {muted, strike, trash} = state
 showTaskList({muted, strike, trash}, isDemo)
}

function showTaskList(saved, demo) {
 resetDialog.close()
 today = dateKey()
 isDemo = demo
 state = demo ? demoState(saved) : makeState(saved)
 selectedDay = today
 filter = 0
 previous = undefined
 clearTimeout(timer)
 $('aside').hidden = true
 taskForm.reset()
 summaryArea.value = ''
 streakDay = today
 monthOffset = 0
 $('h1').textContent = isDemo ? 'Demo tasks' : 'My tasks'
 render()
}

showTaskList(null, true)
window.addEventListener('pageshow', event => {
 if (!event.persisted || !isDemo) return
 calendar.close()
 summary.close()
 showTaskList(null, true)
})
