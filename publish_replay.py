"""Publish only original illustration examples, recorded metrics and the static guide."""
from pathlib import Path
import shutil

static,docs=Path('static'),Path('docs')
for name in ['lesson-ui.js','lesson.js','lesson.png','lab.css','ui.js','ui.css','workflow.js','activities.js','play.js','art.js','cycles.csv','jet.png','boat.png','auto.png','cat.png']:
    shutil.copyfile(static/name,docs/name)
html=(static/'index.html').read_text(encoding='utf-8-sig')
(docs/'index.html').write_text(html.replace('<html lang="en">','<html lang="en" data-mode="tour">'),encoding='utf-8')
