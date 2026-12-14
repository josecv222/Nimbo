"""Build the offline transfer ZIP from the self-contained Windows publish."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import hashlib
import json
import shutil

root = Path(__file__).resolve().parent.parent
publish = root / 'qa/Aplicacion-completa-1.3'
out = root / 'Entregas'
package = out / 'Nimbo-1.3-Completo-Windows-x64' / 'Nimbo'
app = package / 'Aplicacion'
components = package / 'Componentes'
app.mkdir(parents=True, exist_ok=True)
components.mkdir(parents=True, exist_ok=True)

if (publish / 'Nimbo.exe').stat().st_size < 50_000_000:
    raise RuntimeError('Publish Nimbo with --self-contained true first.')
expected = {
    Path('Nimbo.exe'), Path('nimbo.ico'),
    *(p.relative_to(publish) for p in (publish / 'web').rglob('*') if p.is_file()),
}
for rel in sorted(expected):
    dest = app / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(publish / rel, dest)
for name in ['LICENSE', 'WebView2-LICENSE.txt']:
    shutil.copy2(root / name, app / name)

licenses = app / 'Licencias'
licenses.mkdir(exist_ok=True)
for source, name in [
    ('.packages/microsoft.netcore.app.runtime.win-x64/10.0.10/LICENSE.TXT', 'NET-LICENSE.txt'),
    ('.packages/microsoft.netcore.app.runtime.win-x64/10.0.10/THIRD-PARTY-NOTICES.TXT', 'NET-THIRD-PARTY-NOTICES.txt'),
    ('.packages/microsoft.windowsdesktop.app.runtime.win-x64/10.0.10/LICENSE', 'WindowsDesktop-LICENSE.txt'),
]:
    shutil.copy2(root / source, licenses / name)
notice = (root / 'THIRD-PARTY-NOTICES.txt').read_text(encoding='utf-8')
notice = notice.replace(
    "The Microsoft Edge WebView2 runtime and .NET runtime are separate components\n"
    "installed on the user's computer and governed by their respective licenses.",
    "This complete package bundles the self-contained .NET and Windows Desktop\n"
    "runtime 10.0.10. Their licenses and notices are in Licencias/.\n"
    "Microsoft Edge WebView2 and Wacom are separate components. Their original\n"
    "offline installers are included in ../Componentes and governed by their\n"
    "respective installer licenses. Wacom installation is optional."
)
(app / 'THIRD-PARTY-NOTICES.txt').write_text(notice, encoding='utf-8')
for folder, name in [
    ('WebView2', 'MicrosoftEdgeWebView2RuntimeInstallerX64.exe'),
    ('Wacom', 'WacomTablet_6.4.14-1.exe'),
]:
    shutil.copy2(root / 'Herramientas' / folder / name, components / name)
for name in ['Preparar-Nimbo.ps1', 'LEEME - Otra PC.txt']:
    # Windows PowerShell 5.1 uses the BOM to read Spanish accents correctly.
    (package / name).write_text((root / 'scripts/transfer' / name).read_text(encoding='utf-8'), encoding='utf-8-sig')
for name, flag in [('Preparar Nimbo.cmd', ''), ('Abrir Nimbo.cmd', ' -Launch')]:
    command = ('@echo off\nstart "" powershell.exe -NoProfile -STA -ExecutionPolicy Bypass '
               '-WindowStyle Hidden -File "%~dp0Preparar-Nimbo.ps1"' + flag + '\n')
    (package / name).write_bytes(command.replace('\n', '\r\n').encode('ascii'))

# Select files explicitly: never include personal boards or browser profiles.
files = sorted([app / rel for rel in expected] +
               [app / n for n in ['LICENSE', 'WebView2-LICENSE.txt', 'THIRD-PARTY-NOTICES.txt']] +
               list(licenses.glob('*.txt')) + list(components.glob('*.exe')) +
               [package / n for n in ['Preparar-Nimbo.ps1', 'LEEME - Otra PC.txt', 'Preparar Nimbo.cmd', 'Abrir Nimbo.cmd']])
def checksum(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest().upper()
manifest = {'application': 'Nimbo', 'version': '1.3.0', 'platform': 'win-x64',
            'runtime': 'self-contained .NET 10.0.10', 'personalDataIncluded': False,
            'sources': {
                'webview2': 'https://go.microsoft.com/fwlink/?linkid=2124701',
                'wacom': 'https://cdn.wacom.com/u/productsupport/drivers/win/professional/WacomTablet_6.4.14-1.exe',
            }, 'files': [{'path': p.relative_to(package).as_posix(), 'bytes': p.stat().st_size,
                         'sha256': checksum(p)} for p in files]}
manifest_file = package / 'Contenido-SHA256.json'
manifest_file.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
files.append(manifest_file)
archive = out / 'Nimbo-1.3-Completo-Windows-x64.zip'
with ZipFile(archive, 'w', ZIP_DEFLATED, compresslevel=6) as zipfile:
    for p in files:
        # Vendor installers are already compressed; storing avoids wasted work.
        zipfile.write(p, Path('Nimbo') / p.relative_to(package),
                      compress_type=ZIP_STORED if p.parent == components else ZIP_DEFLATED)
with ZipFile(archive, 'r') as zipfile:
    broken = zipfile.testzip()
    if broken:
        raise RuntimeError('Archive CRC check failed: ' + broken)
hash_file = archive.with_suffix('.zip.sha256')
hash_file.write_text(checksum(archive) + '  ' + archive.name + '\n', encoding='ascii')
print(f'Listo: {archive}\nTamaño: {archive.stat().st_size / 1024**2:.1f} MiB; {len(files)} archivos.')
