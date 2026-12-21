"""Bundle the local simulator into one portable HTML document."""
from pathlib import Path
source=Path('src')
files=['model','outlook','journey','precinct','art','camera','queues','hubs','network','terrain','people','map','app','alerts','settings','results','experiments','journey-ui','events','analytics']
js='\n\n'.join((source/(name+'.js')).read_text() for name in files)
page=(source/'shell.html').read_text()
page=page.replace('<script>',(source/'notes.html').read_text()+'\n<script>')
Path('dist').mkdir(exist_ok=True)
Path('dist/index.html').write_text(page.replace('/*inline*/',js))
