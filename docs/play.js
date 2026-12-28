// Private CPU inference. The binary contains four BN-folded convs and a classifier per checkpoint.
let bundle,predictionId=0
function predictRGB(data,floats){
 let cursor=0
 const read=n=>floats.subarray(cursor,cursor+=n)
 const mu=read(3),sd=read(3)
 const out={}
 for(const label of Object.keys(lesson.gallery[0].predictions)){
 let n=32,d=3,x=Float32Array.from({length:3072},(_,i)=>(data[i]/255-mu[i>>10])/sd[i>>10])
 for(const [block,h] of [24,48,96,96].entries()){
 const w=read(d*h*9),b=read(h),stride=block===3?1:2,size=n/stride,y=new Float32Array(size*size*h)
 for(let f=0;f<h;f++)for(let r=0;r<n;r++)for(let c=0;c<n;c++){
 let sum=b[f],o=(f*size+Math.floor(r/stride))*size+Math.floor(c/stride)
 for(let a=0;a<d;a++)for(let j=Math.max(-1,-r);j<=Math.min(1,n-r-1);j++){
 let offset=(a*n+r+j)*n+c,k=(f*d+a)*9+4+j*3
 if(c)sum+=x[offset-1]*w[k-1]
 sum+=x[offset]*w[k]
 if(c<n-1)sum+=x[offset+1]*w[k+1]
 }
 y[o]=Math.max(y[o],sum)
 }
 n=size;d=h;x=y
 }
 const w=read(960),b=read(10),logits=Array.from(b,(z,j)=>x.reduce((sum,val,i)=>sum+val*w[96*j+(i>>4)]/16,z))
 const e=logits.map(z=>Math.exp(z-Math.max(...logits)))
 out[label]=e.map(z=>z/e.reduce((a,b)=>a+b))
 }
 return out
}
async function loadWeights(file){
 if(!file)return
 if(file.size>2000000)throw Error('Select teaching-models.bin from the private assets folder.')
 const bytes=await file.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==lesson.digest)throw Error('This model file does not match the project.')
 bundle=new Float32Array(bytes);play()
}
function play(){
 const locked=hosted&&!bundle
 page.innerHTML=heading('Model playground','What does the CNN see?','Choose an image and compare predictions. M is a saved CNN and the number counts completed learning cycles. M1 means the CNN after the first cycle.')+
 `<section class="panel inputPanel"><div class=previewBox id=photo></div><div><small>${hosted?'50 CIFAR-10 photos · selector validation':'CIFAR-10 samples'}</small>
 <div class="samples ${hosted?'photoBank':''}">${hosted?lesson.gallery.map((_,i)=>`<button aria-label="Photo ${i+1}" onclick="sample(${i})">${tile(400+i)}</button>`).join(''):Array.from({length:8},(_,i)=>`<button aria-label="Sample ${i+1}" onclick="sample(${i})"><img src="/example/${i}" alt=""></button>`).join('')}</div>
 ${hosted?'<p class=muted>Choose a photo to compare the three saved CNN predictions.</p>':'<form class=row id=indexForm><label>Sample number (0–99)<input id=idx type=number required min=0 max=99 value=0></label><button>Predict</button></form>'}
 </div><div>${locked?`<b>Look for a change of mind</b><p>Do the top predictions match the actual class? Compare M0, M4 and M20 below.</p><details><summary>Optional private model file</summary><p>For your own image, select teaching-models.bin from the team’s private bundle. Files stay on your device.</p><button onclick="$('weights').click()">Load model file</button><input hidden type=file id=weights accept=".bin" onchange="loadWeights(this.files[0])"></details>`:`<button id=drop onclick="$('file').click()">${icon('upload',25)} Choose or drop an image<em>PNG or JPEG · resized to 32 × 32</em></button><input type=file id=file hidden accept="image/jpeg,image/png" onchange="upload(this.files[0]);this.value=''">`}</div></section>
 <div id=prediction aria-live=polite></div><p class=muted>All ten probabilities add up to 100% before rounding. The highest probability is the CNN’s confidence. A confident prediction can still be wrong.</p>`
 if($('drop')){
 $('drop').ondragover=e=>{e.preventDefault()}
 $('drop').ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files[0])}
 }
 if(!hosted)$('indexForm').onsubmit=e=>{e.preventDefault();sample(+$('idx').value)}
 sample(0)
}
function sample(i){
 if(hosted){predictionId++;render(i,lesson.gallery[i].predictions)}
 else{$('idx').value=i;const f=new FormData();f.set('index',i);predict(f)}
 document.querySelectorAll('.samples button').forEach((b,j)=>b.classList.toggle('selected',i===j))
}
async function upload(file){
 if(!file)return
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>16000000)throw Error('Choose a PNG or JPEG under 16 MB.')
 const id=++predictionId,b=await createImageBitmap(file),c=document.createElement('canvas')
 c.width=c.height=32;const ctx=c.getContext('2d',{alpha:false})
 ctx.fillStyle='white';ctx.fillRect(0,0,32,32);ctx.imageSmoothingQuality='high';ctx.drawImage(b,0,0,32,32);b.close()
 if(id!==predictionId||!$('photo'))return
 document.querySelectorAll('.samples button').forEach(b=>b.classList.remove('selected'))
 if(hosted){
 const px=ctx.getImageData(0,0,32,32).data
 render(c.toDataURL(),predictRGB(Uint8Array.from({length:3072},(_,i)=>px[(i%1024)*4+(i>>10)]),bundle));return
 }
 const f=new FormData()
 f.set('file',await new Promise(resolve=>c.toBlob(resolve,'image/png')),'image.png')
 if(id===predictionId)await predict(f)
}
async function predict(f){
 const id=++predictionId
 const d=await api('predict',f)
 if(id===predictionId&&$('photo'))render(d.image,d.predictions)
}
function render(image,models){
 $('photo').innerHTML=typeof image==='number'?`${tile(400+image)}<div class="truthCaption">Photo ${image+1} / 50<br>Actual class · <b>${classes[lesson.gallery[image].label]}</b></div>`:`<img class=art src="${image}" alt="CNN input">`
 $('prediction').innerHTML=Object.entries(models).map(([label,p],j)=>{
 const n=+label.split('M').pop(),order=p.map((v,i)=>[i,v*100]).sort((a,b)=>b[1]-a[1])
 return `<article class="panel result ${['blue','purple','mint'][j]}"><small>${label}</small><p>${modelNote(n)}</p>${typeof image==='number'?`<small>${order[0][0]===lesson.gallery[image].label?'✓ Correct':'✗ Incorrect'}</small>`:''}<div class=between><h2>${classes[order[0][0]]}</h2><strong>${pct(order[0][1])}</strong></div>${order.map(([i,v])=>`<div class=prob><span>${classes[i]}</span><div><i style="width:${v}%"></i></div><span>${pct(v)}</span></div>`).join('')}</article>`
 }).join('')
}
function route(){
 observer?.disconnect()
 document.body.classList.remove('detail')
 clearTimeout(timer);predictionId++;matchId++
 $('notice').hidden=true;window.scrollTo(0,0)
 const tab=location.hash.slice(1)
 const views={workflow,lab:hosted?board:lab,teach:startLesson,votes:gateScreen,challenge,play,research,session:hosted?board:key?refresh:lab}
 const name=Object.hasOwn(views,tab)?tab:'workflow'
 $('tabs').innerHTML=Object.entries(nav).map(([k,n])=>`<a ${(['session','votes','teach'].includes(name)?'lab':name)===k?'aria-current="page"':''} href="#${k}">${icon(k,17)}${n}</a>`).join('')
 document.title=(nav[name]||'Live lab')+' · Teach the Machine'
 page.innerHTML=''
 views[name]()
}
if(hosted){
 const links=document.querySelectorAll('footer a')
 links[0].href=repo+'/blob/main/docs/user_guide.md'
 links[1].remove()
}
$('mode').textContent=hosted?'Browser lab':'Live engine'
window.onhashchange=route
route()
