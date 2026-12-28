// Public activities use CIFAR-10 photos and de-identified aggregate counts.
function tile(i) {
 return `<span class="pixel" role="img" aria-label="CIFAR-10 photo ${i+1}" style="background-position:${i%25/24*100}% ${Math.floor(i/25)/17*100}%"></span>`
}
const topIndex=a=>a.indexOf(Math.max(...a))
function probabilities(logits){
 const m=Math.max(...logits),e=logits.map(x=>Math.exp(x-m)),sum=e.reduce((a,b)=>a+b,0)
 return e.map(x=>x/sum)
}
const brief=(name,type)=>`<div class="between crumb"><a href="#lab">← Live lab</a><small>${name} · ${type}</small></div>`
const publicNote=`<p class="muted labNote"><b>Classroom experiment.</b> Quick Start uses real CIFAR-10 photos from the 2,000 images reserved for selector validation. You update the CNN’s final layer in your browser. Resume Research replays saved decisions from the full study. Both leave the original models unchanged.</p>`
const bucket='cifar42-teaching-round-1'
function readLesson(){
 try{
 const draft=JSON.parse(localStorage.getItem(bucket))
 if(draft?.length===10&&draft.every(x=>x===null||Number.isInteger(x)&&x>=0&&x<10))return draft
 }catch{}
 return Array(10).fill(null)
}
let answers=readLesson(),cursor=0
function board(){
 const solved=answers.filter(Number.isInteger).length
 page.innerHTML=`<section class="welcome"><small>Interactive lab &nbsp; / &nbsp; CIFAR-10</small><h1>Which images need a human?</h1>
 <p>You have time to label only ten images. Let VQNN choose them, teach the CNN, then see how VPLNN checks its predictions.</p></section>
 <div class="labCards">
 <article class="blue">
 <div class="coverArt"><div class="miniGrid">${[17,2,9,12,4,29,20,6,1,38,15,34,3,5,25,32,13,10].map((i,k)=>`<div class="${[1,9,14].includes(k)?'tagged':''}">${tile(i)}</div>`).join('')}</div></div>
 <div class=labText><small>01 &nbsp; / &nbsp; Train in your browser</small><h2>Quick Start</h2>
 <p>VQNN picks 10 photos out of 100. Give them labels and see how the CNN’s predictions change on 100 other photos.</p>
 <a href="#teach" class="btn primary">${solved?'Continue · '+solved+' / 10':'Start labeling'} ${icon('arrow',18)}</a></div></article>
 <article class="purple"><div class="coverArt"><div class=voteArt><div class=between><span>Cycle 4</span>${votes([0,0,0,1,1,1,1])}</div><div class=between><span>Cycle 5</span>${votes([0,0,1,1,1,1,1])}</div><b>${icon('tick')} Label confirmed</b></div></div>
 <div class=labText><small>02 &nbsp; / &nbsp; Interactive research replay</small><h2>Resume Research</h2>
 <p>Replay cycle 5 on CIFAR-10. Adjust the CNN and VPLNN thresholds to see which predictions earn a fifth vote.</p>
 <a href="#votes" class="btn">Explore cycle 5 ${icon('arrow',18)}</a></div></article></div>
 ${publicNote}<div class="bottomLinks"><a href="#workflow">${icon('workflow')} Meet the three networks</a><a href="#research">${icon('research')} View the full 20 cycles</a></div>`
}
function decisionProgress(i){
 return `<div class="phase">${['VQNN ranking','Your labels','CNN update','Evaluation'].map((s,j)=>`<span class="${j===i?'active':j<i?'past':''}">${icon(j<i?'tick':['rank','human','tune','research'][j])} ${s}</span>`).join('')}</div>`
}
function startLesson(){
 cursor=Math.max(0,answers.indexOf(null))
 if(answers.some(Number.isInteger)){labelScreen();return}
 const sorted=lesson.utility.map((v,i)=>i).sort((a,b)=>lesson.utility[b]-lesson.utility[a]||a-b)
 page.innerHTML=brief('Quick Start','1 of 4')+decisionProgress(0)+`<div class="lessonSplit panel"><div class=poolGrid>${sorted.map((i,j)=>`<div class="${j<10?'priority':''}" title="Rank ${j+1} · utility ${lesson.utility[i].toFixed(4)}">${tile(i)}</div>`).join('')}</div>
 <div><small>100 candidates · 10 labels</small><h1>Where should we spend ten labels?</h1>
 <p>Each square is a CIFAR-10 photo. The blue row shows the ten images our VQNN ranked highest using 14 features from the starting model, M0.</p>
 <p>Utility estimates how useful a human label could be. Similar images can all score highly. Watch for repeats as you label.</p>
 <div class="rankScale"><span>Top score <b>${lesson.utility[sorted[0]].toFixed(3)}</b></span><span>10th <b>${lesson.utility[sorted[9]].toFixed(3)}</b></span><span>Last <b>${lesson.utility[sorted[99]].toFixed(3)}</b></span></div>
 <button class=primary onclick="labelScreen();window.scrollTo(0,0)">Label the top 10 →</button></div></div>${publicNote}`
}
function labelScreen(){
 const n=answers.filter(Number.isInteger).length, id=lesson.query[cursor]
 page.innerHTML=brief('Quick Start','2 of 4')+decisionProgress(1)+`<div class="panel teacher">
 <div class="between"><b>VQNN rank ${cursor+1} of 100</b><span aria-live=polite>${n} / 10 labeled</span></div>
 <div class=progressLine><i style="width:${10*n}%"></i></div>
 <div class="lessonSplit">
 <div class=mystery>${tile(id)}<div>Utility ${lesson.utility[id].toFixed(4)} &nbsp; · &nbsp; 32 × 32 pixels</div></div>
 <div><h2>What do you see?</h2><p>Pick the closest class. Select any thumbnail below to revise a label.</p><div class="classgrid">${classes.map((x,i)=>`<button class="${answers[cursor]===i?'selected':''}" onclick="markDrawing(${i})">${x}</button>`).join('')}</div></div></div>
 <div class="answerStrip">${lesson.query.map((i,j)=>`<button class="${cursor===j?'selected':''}" onclick="cursor=${j};labelScreen()">${tile(i)}<span>${classes[answers[j]]||'#'+(j+1)}</span></button>`).join('')}</div>
 <div class=between><small>${n===10?'All labels ready':'Labels saved in this browser'}</small><button class=primary onclick="trainingScreen()" ${n===10?'':'disabled'}>Review training set →</button></div></div>`
}
function markDrawing(k){
 answers[cursor]=k
 try{localStorage.setItem(bucket,JSON.stringify(answers))}catch{warn('Browser storage unavailable. Keep this tab open.')}
 const next=answers.indexOf(null)
 if(next>=0)cursor=next
 labelScreen()
}
function trainingScreen(){
 window.scrollTo(0,0)
 const eligible=lesson.reliability.filter(x=>x>=0),passed=eligible.filter(x=>x>=.90).length
 const count=classes.map((x,i)=>[x,answers.filter(a=>a===i).length]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1])
 page.innerHTML=brief('Quick Start','3 of 4')+decisionProgress(2)+`<h1>What will the CNN learn from?</h1>
 <div class="grid"><article class="panel blue"><small>Human path · VQNN</small><h2>10 labels from you</h2>
 ${count.map(([x,n])=>`<div class=classBar><span>${x}</span><div><i style="width:${10*n}%"></i></div>${n}</div>`).join('')}
 <p>${count[0][1]} of your labels went to “${count[0][0]}”. An uneven batch can help one class while hurting another.</p><button onclick="labelScreen();window.scrollTo(0,0)">Edit labels</button></article>
 <article class="panel purple"><small>Automatic path · VPLNN</small><h2>0 automatic labels</h2>
 <p>Of the other 90 photos, ${eligible.length} reached 95% CNN confidence. ${passed} reached 90% VPLNN reliability.${eligible.length?` The highest reliability was ${pct(100*Math.max(...eligible))}.`:""}</p>
 <p>A prediction that passes both checks earns one vote per cycle. The same class needs five votes within seven cycles. <a href="#votes">See how cycle 5 works →</a></p></article></div>
 <div class="panel decision"><div><b>Update only the final layer</b><p>Use your ten labels for one gradient step, then evaluate on 100 separate photos. The CNN’s visual features stay fixed.</p></div><button class=primary onclick="resultScreen()">Train & evaluate →</button></div>`
}
// For z = W x + b, one mean cross-entropy gradient step on W and b
// shifts z_i by -lr/N times sum_j (p_j - y_j) (x_i dot x_j + 1).
function updateHead(labels){
 if(labels.length!==10||!labels.every(x=>Number.isInteger(x)&&x>=0&&x<10))throw Error('Complete the ten labels first.')
 const before=lesson.logits.map(probabilities)
 const after=lesson.logits.map((z,i)=>probabilities(z.map((s,c)=>s-.01/10*lesson.query.reduce((sum,k,j)=>sum+(before[k][c]-Number(labels[j]===c))*lesson.kernel[i][j],0))))
 return [before,after]
}
function resultScreen(){
 const outputs=updateHead(answers)
 const correct=outputs.map(ps=>lesson.test.filter((y,i)=>topIndex(ps[100+i])===y).length)
 const diff=correct[1]-correct[0]
 const order=Array.from({length:lesson.test.length},(_,i)=>100+i).sort((a,b)=>Math.abs(outputs[1][b][lesson.test[b-100]]-outputs[0][b][lesson.test[b-100]])-Math.abs(outputs[1][a][lesson.test[a-100]]-outputs[0][a][lesson.test[a-100]]))
 page.innerHTML=brief('Quick Start','4 of 4')+decisionProgress(3)+`<div class="panel reportHead"><small>Live result · 100 separate photos</small><h1>${diff===0?'Same number correct':Math.abs(diff)+(diff>0?' more':' fewer')+' correct '+(Math.abs(diff)===1?'prediction':'predictions')}</h1>
 ${correct.map((x,i)=>`<div class=metricBar><b>${i?'After':'Before'}</b><div><i style="width:${x}%"></i></div><b>${x}/100 · ${x}%</b></div>`).join('')}
 <p>This score measures one update on 100 separate photos, ten per class. These photos came from selector validation. The official 10,000-image test is separate.</p>
 <details><summary>How was this computed?</summary><p>We saved M0’s responses and feature dot products on these photos. Your browser computes one exact final-layer gradient step for cross-entropy with learning rate 0.01. Your ten labels determine the update. The evaluation photos never enter this update.</p></details></div>
 <div class=panel><small>Explore a prediction · sorted by change in correct-class probability</small><div id=change></div>
 <div class=answerStrip>${order.slice(0,10).map(i=>`<button data-drawing="${i}" aria-label="Inspect photo ${i}" >${tile(i)}</button>`).join('')}</div></div>
 <div class=row><a href="#votes" class="btn primary">Explore automatic labels →</a><button onclick="labelScreen();window.scrollTo(0,0)">Revise labels and retry</button><button onclick="resetDrawing()">Clear my ten labels</button></div>`
 const show=i=>{
 const truth=lesson.test[i-100]
 document.querySelectorAll('[data-drawing]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.drawing)===i))
 $('change').innerHTML=`<div class=outcome>${tile(i)}<div><small>Actual class</small><h3>${classes[truth]}</h3></div>${outputs.map((p,j)=>`<div><small>${j?'After':'Before'}</small><h3>${classes[topIndex(p[i])]} ${topIndex(p[i])===truth?'✓':''}</h3><span>${classes[truth]} · ${pct(p[i][truth]*100)}</span></div>`).join('')}</div>`
 }
 document.querySelectorAll('[data-drawing]').forEach(b=>b.onclick=()=>show(Number(b.dataset.drawing)))
 show(order[0]);window.scrollTo(0,0)
}
function resetDrawing(){
 answers=Array(10).fill(null);cursor=0
 try{localStorage.removeItem(bucket)}catch{}
 startLesson();window.scrollTo(0,0)
}
function gateScreen(){
 page.innerHTML=brief('Resume Research','Recorded M4 → M5')+`<h1>Which predictions earn a label?</h1>
 <p>M4 is the CNN after four cycles. Of 19,600 remaining images, VQNN sent 100 to a human. Test the two filters on the other 19,500.</p>
 <div class="gateLayout"><article class="panel gates"><div class=between><small>Cycle 5 · change the cutoffs</small><button onclick="resetGate()">Reset</button></div>
 <label for="cMin">CNN confidence <output id=cOut></output></label><input type=range min=95 max=100 value=95 id=cMin oninput="showGate()"><p>How confident is the classifier in its prediction?</p>
 <label for="vMin">VPLNN reliability <output id=vOut></output></label><input type=range min=80 max=100 value=90 id=vMin oninput="showGate()"><p>How likely is that prediction to be correct?</p>
 <div class=hint>${votes([0,0,1,1,1,1,1])}<br><b>Why five votes?</b> In the saved M4 checkpoint, 584 images already had four votes. Five votes for the same class in the last seven cycles confirm a label. This can happen as early as cycle 5. A class change resets its votes.</div>
 </article><article class="panel funnel"><small id=gateMode></small><div id=gateRows aria-live=polite></div><p id=gateNote></p></article></div>
 <details><summary>What do these controls change?</summary><p>These counts come from the saved E6 run, seed 42. We vary cycle 5 alone and keep previous votes fixed. VPLNN ran only for CNN scores of 95% or higher. The controls use grouped counts and cannot estimate accuracy under a new policy.</p></details>
 <div class="panel decision"><div><small>Recorded training · original thresholds</small><h2>1,500 verified + 512 automatic = 2,012 images</h2><p>After five training passes, validation accuracy moved from 58.47% to 58.79% on 9,000 images. Both human and automatic labels changed.</p></div><a class="btn primary" href="#research">Replay all 20 cycles →</a></div>`
 showGate()
}
function resetGate(){$('cMin').value=95;$('vMin').value=90;showGate()}
function showGate(){
 const a=+$('cMin').value,b=+$('vMin').value,[high,pass,promoted]=lesson.gates[a+'-'+b]
 $('cOut').textContent=a+'%';$('vOut').textContent=b+'%'
 $('gateMode').textContent=a===95&&b===90?'Original policy · recorded scores':'What if? · Cycle 5 only'
 $('gateRows').innerHTML=[[high,'Confident CNN predictions','cyan'],[pass,'Also pass VPLNN','purple'],[promoted,'Confirmed pseudo-labels','mint']].map(([n,label,color])=>`<div class="filterLine ${color}"><div class=between><span>${label}</span><strong>${n.toLocaleString('en-US')}</strong></div><div><i style="width:${n/1110*100}%"></i></div></div>`).join('')
 $('gateNote').textContent=`${pass-promoted} pass both filters but still lack five votes. ${promoted===512?'This matches the original count.':Math.abs(promoted-512)+(promoted>512?' more':' fewer')+' would be confirmed than in the original run.'}${high===0?' No image reached this CNN cutoff.':''}`
}
