"""Export both templates as standalone pages for local or hosted use."""
from pathlib import Path

base = Path(__file__).resolve().parent
output = base / 'dist'
output.mkdir(exist_ok=True)
for name in ('annotation.html', 'turk_qualification_check_page.html'):
    html = (base / name).read_text(encoding='utf-8')
    for tag, asset, element in [
        ('<link rel="stylesheet" href="task.css">', 'task.css', 'style'),
        ('<script src="task.js"></script>', 'task.js', 'script'),
    ]:
        code = (base / asset).read_text(encoding='utf-8')
        html = html.replace(tag, f'<{element}>{code}</{element}>')
    (output / name).write_text(html, encoding='utf-8')
