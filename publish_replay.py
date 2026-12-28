"""Publish only the balanced classroom sample, recorded metrics and the static guide."""
from pathlib import Path
import shutil

static,docs=Path('static'),Path('docs')
for name in ['lesson-ui.js','lesson.js','cifar42.png','lab.css','ui.js','ui.css','workflow.js','activities.js','play.js','cycles.csv']:
    shutil.copyfile(static/name,docs/name)
html=(static/'index.html').read_text(encoding='utf-8-sig')
(docs/'index.html').write_text(html.replace('<html lang="en">','<html lang="en" data-mode="tour">'),encoding='utf-8')
