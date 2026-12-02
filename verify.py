from pathlib import Path
import json,hashlib,re
root=Path(__file__).parent
assets=json.loads((root/'SOURCE_MANIFEST.json').read_text(encoding='utf-8'))
for a in assets:
    path=root/'original'/a['originalName']
    assert path.is_file(),path
    assert hashlib.sha256(path.read_bytes()).hexdigest()==a['hash'],path
old=(root/'original/tutorial_v3.txt').read_text(encoding='utf-8')
new=(root/'article.zh.html').read_text(encoding='utf-8')
assert re.findall(r'<pre\b.*?</pre>',old,re.S)==re.findall(r'<pre\b.*?</pre>',new,re.S),'教程代码块发生变化'
for path in ['index.html','app.js','showcase.css','src/app.js','src/modules.json','start.cmd','README.md','LICENSE.md','THIRD_PARTY.md']:
    assert (root/path).is_file(),path
for ref in re.findall(r'(?:src|href)="(\./[^"#]+)"',new):
    assert (root/ref).is_file(),ref
print(json.dumps({'passed':True,'verified_original_assets':len(assets),'unchanged_code_blocks':len(re.findall(r'<pre\b',old)),'article_local_links':'passed'},ensure_ascii=False,indent=2))
