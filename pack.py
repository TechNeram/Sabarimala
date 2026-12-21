"""Bundle the local simulator into one portable HTML document."""
from pathlib import Path
source=Path('src')
files=['model','outlook','planning','analysis-engine','analysis-forecast','experiment-layout','experiment-control','experiment-checks','experiment-validation','experiment-causes','analysis-worker','journey','queue-data','live-data','locale','precinct','art','camera','queues','hubs','network','terrain','people','map','app','alerts','settings','results','experiments','journey-ui','history','trip-tools','staffing','queue-ui','weather','relief','mesh','hills','mountain-people','mountain-ui','live','live-map','analysis-map','analysis-ui','analysis-trials','analysis-prediction','experiment-ui','experiment-editor','experiment-results','experiment-reports','events','analytics']
js='\n\n'.join((source/(name+'.js')).read_text() for name in files)
page=(source/'shell.html').read_text().replace('/*features*/',(source/'features.css').read_text()+'\n'+(source/'analysis.css').read_text()+'\n'+(source/'experiments.css').read_text())
page=page.replace('<script>',(source/'notes.html').read_text()+'\n<script>')
Path('dist').mkdir(exist_ok=True)
Path('dist/index.html').write_text(page.replace('/*inline*/',js))
