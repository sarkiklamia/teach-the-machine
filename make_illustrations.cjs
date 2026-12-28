// Original teaching sprites. Run from the project root before build_lesson.py.
const fs=require('fs'),z=require('zlib')
let seed=190,pixels,ct={}
const rand=()=>((seed= Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const box=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<32&&j>=0&&j<32)pixels[j][i]=c}
const tri=(x,y,w,h,c)=>{for(let j=0;j<h;j++)box(x-Math.floor(j*w/h),y+j,1+Math.floor(j*w/h)*2,1,c)}
const color=(a,b,t)=>a.match(/../g).map((v,i)=>Math.min(255,Math.max(0,Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(2*i,2*i+2),16)*t))).toString(16).padStart(2,'0')).join('')
function sky(a,b,h=25){pixels=Array.from({length:32},(_,j)=>Array.from({length:32},()=>color(a,b,Math.min(1,j/h)+rand()*.034)))
for(let i=0;i<10;i++){let x=Math.floor(rand()*35)-4,y=Math.floor(rand()*h); box(x,y,8,1,color(pixels[y][0],'ffffff',.55));box(x+2,y-1,4,1,color(pixels[y][0],'ffffff',.42))}}
function save(n){
let crc=b=>{let c=-1;for(let x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^-1)>>>0}
const u=x=>{let b=Buffer.alloc(4);b.writeUInt32BE(x);return b},chunk=(t,d)=>{let b=Buffer.concat([Buffer.from(t),d]);return Buffer.concat([u(d.length),b,u(crc(b))])}
fs.writeFileSync('artwork/'+n+'-'+(ct[n]=(ct[n]||0)+1)+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(32),u(32),Buffer.from([8,2,0,0,0])])),chunk('IDAT',z.deflateSync(Buffer.from(pixels.map(r=>'00'+r.join('')).join(''),'hex'))),chunk('IEND',Buffer.alloc(0))]))}
function sprite(x,y,lines,pal){lines.forEach((s,j)=>[...s].forEach((c,i)=>{if(pal[c])box(x+i,j+y,1,1,pal[c])}))}

fs.mkdirSync('artwork',{recursive:true})
for(let j=0;j<15;j++){
sky('1462be','dbfaff',27)
for(let i=0;i<16;i++)tri(Math.floor(rand()*32),24+Math.floor(rand()*8),13,10,'f1ffff')
sprite(1,5,[
'.......ww','........wwb','.........wwb','..........wwb','...........wwb','............wwb........wwww','.............wwb....wwwwddww','..r...........wwwwwwwwwwwwwww','..rr.......wwwwwwwwwwwwwwwbbb','..rrr..wwwwwdwdwdwdbbbbbbb','..rrwwwwwwwwwwwbbbwww','..wwwwwwwwbbbbbbwww','...bbbbbbbb..wwwwb','...........wwwwbb','.........wwwwbb','.......wwwwbb','.....wwwwbb','....rrrbb','...rrb'],{w:'fffcf4',r:'f34e35',b:'305787',d:'163561'})
save('jet')
sky('604ecd','ffbf84',20);box(19,5,6,8,'ffdf91');box(18,6,8,6,'ffecac');tri(0,14,13,8,'b180a4');tri(31,12,10,12,'745597')
for(let y=20;y<32;y++){box(0,y,32,1,color('6863b1','102964',(y-20)/11));for(let j=0;j<8;j++)box(Math.floor(rand()*32),y,Math.floor(rand()*6),1,rand()<.33?'ffac84':'6855a5')}
box(14,4,1,19,'412854')
for(let j=0;j<14;j++){let w=Math.ceil((j+1)*.72);box(15,j+5,w,1,'fff2cd');box(14-w,j+5,w-1,1,'ff6b57')}
box(4,21,23,1,'fff1d7');box(5,22,21,1,'241d49');box(7,23,17,1,'241d49');box(9,24,13,1,'37265a');save('boat')
sky('25aed3','fff0d2',14);for(let i=0;i<12;i++)tri(3*i,8+Math.floor(rand()*6),6,11,'157c78')
box(0,18,32,14,'434561');box(0,18,32,2,'ffdb76');box(0,28,11,1,'fff0c8');box(20,28,12,1,'fff0c8')
sprite(1,11,['.........rrrrrrrrrr','.......rrgggggbggggrr','......rgggggggbgggggrr','.....rgggfggggbgggggggr','....rgggfgggggbggggggggr','..rrrrrrrrrrrrrrrrrrrrrrrrrr','..yrrrrrrrrrrrrrrrrrrrrrrrrrr','.yyrbbbbbrrrrddrrrrrbbbbbrwww','.rrbbbbbbbrrrrrrrrrbbbbbbbrrr','.ddbbgggbbdddddddddbbgggbbddd','..bbbgggbbbbbbbbbbbbbgggbbbbb','...bbgggbb.........bbgggbb','....bbbbb...........bbbbb'],{r:'ff4931',d:'b21332',b:'182038',f:'ffffff',g:'91d5ec',w:'fff8b6',y:'ff9142'})
save('auto')
sky('337274','b9e890',32);tri(16,18,19,22,'f1ddc0')
for(let x of [7,24]){tri(x,2,6,13,'e6822d');tri(x,5,4,9,'ef9980')}
for(let i=-11;i<=11;i++){let w=Math.round(Math.sqrt(121-i*i)*1.17);box(16-w,17+i,2*w+1,1,i>5?'ffe6bd':'f59a32')}
for(let x of [11,16,21])tri(x,7,2,6,'bf6227')
for(let x of [10,22]){box(x-2,15,5,4,'40312c');box(x-1,14,3,6,'212a29');box(x-1,15,2,2,'ffffff');box(x>12?17:11,20,5,4,'fff6db')}
box(14,20,5,1,'763e37');box(15,21,3,1,'763e37');box(16,22,1,2,'763e37');for(let x of [2,21]){box(x,21,9,1,'fff3dc');box(x,23,8,1,'fff3dc')}save('cat')


}

const pal={w:'fff4cc',k:'211d33',g:'97ea47',d:'357a49',y:'ffbf39',o:'f37135',r:'d2392e',t:'df944f',b:'814026',c:'8bd6f9',f:'503025'}
const forms=[
[2,5,7,[
'            dgggd','           ggggggg','          ggggwkggyy','         gggggggggyyy','    dddddgggggggww','     dddgggggggwww','      dggggddgwww',' ggdddddggddgwwww','  ggggggdddwwwww','    ddggwwwwwww','      dddwwww','       y  y','      yyy yyy']],
[4,3,3,[
'               b     b','               b b b b','               bbb bbb','                b   b','             tt ttttt tt','               ttttktt','               ttttttttt','              tttttttttk','              ttttt','  w          ttttt','  ttttttttttttttt',' tttwttwttwtttttt',' tttttttttttttttt',' ttttttttttttttt','  tttwwwwwwtttt','  tt t     tt t','  tt t     tt t','  tt  t    tt  t','  bb  b    bb  b']],
[5,5,6,[
'     bbb       bbb','    bbbttttttttbbbb','   bbbtttwwtttttbbbb','  bbbtttwwwwtttttbbbb',' bbbbtttwwwwtttttbbbb',' bbbtttttwwtttttttbbb',' bbbttwkttwttkwtttbbb',' bbtttkkttwttkkttttbb','  btttttwwwwwwtttttb','   ttttwwwkkwwwtttt','   ttttwwkkkkwwtttt','    tttwwwkkwwwttt','     tttwwwwwwttt','       tkkkkktt','      ttttrrtttt','     trrrrwwrrrrt','    ttttttwwtttttt','   ttttttwwwwtttttt','  ttttttwwwwwwtttttt']],
[6,4,8,[
'    dddd        dddd','   dggggd      dggggd','  dgwwwwggggggggwwwwgd','  dgwkkwggggggggwkkwgd',' dggwkkwggggggggwkkwggd',' dggggggggggggggggggggd',' dggkggggggggggggggkggd','  dggkkkkkkkkkkkkkkggd','  ddggggggggggggggggdd','ddggdgwwwwwwwwwwwwgdggdd','dggggdwwwwwwwwwwwwdggggd','dgggggdwwwwwwwwwwdgggggd',' ddggggddddddddddggggdd',' gg g gg        gg g gg']],
[7,3,5,[
'                f   b','               ffb bb','              fffbbbb','             fffbbbwbb','             ffbbbkbbbb','            fffbbbbbwwbb','            ffbbbbbbbwwbk','           ffbbbb  bbbkk',' fffbbbbbbbbbbbbb','ff bbbbbbbbbbbbbb','f  bbbbbbbbbbbbb','f  bbbbbbbbbbbb','f   bb b    bbb','   bb  b    b  b','  bb   b    b   b','  b    b    b    b','  w    w    w    w','  k    k    k    k']],
[9,1,10,[
'wwwwwwwwwwwwwwwwww','wccccccccccccccccw rrrrrr','wccccccccccccccccw rcccrrr','wccccccccccccccccw rcccccrr','wccccccccccccccccw rccccccr','wccccccccccccccccw rrrrrrrr','wccccccccccccccccw rrrrrrrrrr','wccccccccccccccccw rrrrrrrryy','wwwwwwwwwwwwwwwwww rrrrrrrryy','kkkkkkkkkkkkkkkkkkkkkkkkkkkkk','  kkwkk kkwkk        kkwkk','  kwwwk kwwwk        kwwwk','  kkwkk kkwkk        kkwkk','   kkk   kkk          kkk']]]
for(let n=0;n<15;n++){
 const tone=()=>Math.floor(rand()*16777216).toString(16).padStart(6,'0')
 for(const [i,x,y,rows] of forms){
  sky(tone(),tone(),22)
  box(0,22,32,10,i===9?'464654':tone())
  sprite(x,y,rows,pal)
  if(i===2)box(0,20,32,2,'654426')
  save(i)
 }
}
