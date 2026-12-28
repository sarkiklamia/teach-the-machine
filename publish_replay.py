from pathlib import Path
from shutil import copyfile
for name in ['cycles.csv','ui.css']:
 copyfile('static/'+name,'docs/'+name)
s=Path('static/ui.js').read_text(encoding='utf-8-sig')
s=s[:s.index('function home()')]+s[s.index('function how()'):s.index('function lab()')]
s=s.replace("fetch('/cycles.csv')","fetch('cycles.csv')").replace('href="/cycles.csv"','href="cycles.csv"').replace('href="/report"','href="https://github.com/sarkiklamia/teach-the-machine/blob/main/MODEL_CONTRACTS.md"').replace('Report · chapters 7, 8 and 13','Model contracts').replace('${start}','<a class="btn primary" href="#research">View results →</a>')
s+="""
function showReplay(){
 $('tabs').innerHTML='<a href="#how">How it works</a><a href="#research">Research</a>'
 if(location.hash=='#how')how()
 else if(location.hash=='#research')research()
 else location.hash='research'
}
window.onhashchange=showReplay
showReplay()
"""
Path('docs/replay.js').write_text(s,encoding='utf8')
