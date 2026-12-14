from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parent.parent
out=root/'Entregas'
out.mkdir(exist_ok=True)
with ZipFile(out/'Nimbo-1.3-Windows.zip','w',ZIP_DEFLATED) as z:
 for p in (root/'Aplicacion').rglob('*'):
  if not p.is_file(): continue
  rel=p.relative_to(root/'Aplicacion')
  if rel.parts[0] in ['Datos','Datos-pruebas','WebViewProfile','WebViewProfile-pruebas','Exportaciones-pruebas','Exportaciones-pruebas-desconectado'] or p.suffix in ['.pdb','.xml']: continue
  z.write(p,Path('Nimbo')/rel)
with ZipFile(out/'Nimbo-1.3-Codigo-fuente.zip','w',ZIP_DEFLATED) as z:
 for name in ['web','assets','scripts','tests','native']:
  for p in (root/name).rglob('*'):
   if not p.is_file(): continue
   rel=p.relative_to(root)
   if 'bin' in rel.parts or 'obj' in rel.parts: continue
   z.write(p,Path('Nimbo')/rel)
 for name in ['README.md','LICENSE','THIRD-PARTY-NOTICES.txt','WebView2-LICENSE.txt','build.ps1','package.json','.gitignore']:
  z.write(root/name,Path('Nimbo')/name)
print('Entregas generadas sin bibliotecas personales ni perfiles.')
