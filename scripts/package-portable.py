"""Create one executable with all Nimbo resources and the fixed browser engine."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import hashlib
import json
import subprocess
import argparse
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
parser.add_argument('--without-wacom', action='store_true', help='Keep pen support, omit the Wacom driver installer.')
args = parser.parse_args()
include_wacom = not args.without_wacom
variant = '' if include_wacom else '-Sin-instalador-Wacom'

root = Path(__file__).resolve().parent.parent
version = ET.parse(root / 'native/Nimbo.csproj').find('.//Version').text
publish = root / ('qa/Aplicacion-portable-' + version)
runtime = root / 'Herramientas/WebView2/Fixed-154.0.4258.62/Microsoft.WebView2.FixedVersionRuntime.154.0.4258.62.x64'
work = root / ('qa/Paquete-portable-' + version + variant)
work.mkdir(parents=True, exist_ok=True)
out = root / 'Entregas'
out.mkdir(exist_ok=True)
assert (publish / 'Nimbo.exe').stat().st_size > 50_000_000, 'Requires self-contained publish.'
assert (runtime / 'msedgewebview2.exe').is_file(), 'Requires official fixed WebView2 runtime.'
sources = {'Nimbo.exe': publish / 'Nimbo.exe', 'nimbo.ico': publish / 'nimbo.ico'}
for path in (publish / 'web').rglob('*'):
    if path.is_file(): sources[path.relative_to(publish).as_posix()] = path
for path in runtime.rglob('*'):
    if path.is_file(): sources['Motor/' + path.relative_to(runtime).as_posix()] = path
for name in ['LICENSE', 'WebView2-LICENSE.txt']:
    sources[name] = root / name
for source, target in [
    ('.packages/microsoft.netcore.app.runtime.win-x64/10.0.10/LICENSE.TXT', 'Licencias/NET-LICENSE.txt'),
    ('.packages/microsoft.netcore.app.runtime.win-x64/10.0.10/THIRD-PARTY-NOTICES.TXT', 'Licencias/NET-THIRD-PARTY-NOTICES.txt'),
    ('.packages/microsoft.windowsdesktop.app.runtime.win-x64/10.0.10/LICENSE', 'Licencias/WindowsDesktop-LICENSE.txt'),
    ('Herramientas/WebView2/WebView2-Fixed-Terms.html', 'Licencias/WebView2-Fixed-Terms.html'),
]: sources[target] = root / source
if include_wacom:
    sources['Herramientas/WacomTablet_6.4.14-1.exe'] = root / 'Herramientas/Wacom/WacomTablet_6.4.14-1.exe'
notice = (root / 'THIRD-PARTY-NOTICES.txt').read_text(encoding='utf-8')
notice = notice.replace('The Microsoft Edge WebView2 runtime and .NET runtime are separate components\ninstalled on the user\'s computer and governed by their respective licenses.',
                        'The portable edition includes .NET and the fixed Microsoft Edge WebView2\nruntime, governed by their respective licenses. See details below.')
notice += ('\nPortable edition: bundled .NET/Windows Desktop 10.0.10 and Microsoft\n'
           'Edge WebView2 Fixed Version Runtime 154.0.4258.62 x64.\n'
           '.NET licenses and notices: Licencias/. Nunito: web/fonts/OFL.txt.\n'
           'WebView2 original files and third-party credits viewer: Motor/.\n'
           'Official redistribution documentation and runtime license terms:\n'
           'https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution\n'
           'https://developer.microsoft.com/microsoft-edge/webview2/\n')
notice += ('Wacom installer remains an optional separate component, governed by\n'
           'its own installer license. Installing it requires explicit user action.\n') if include_wacom else (
           'This edition does not distribute a Wacom installer. Pen input support\n'
           'is unchanged and uses the tablet driver installed on the destination PC.\n')
wacom_guide = ('Para Wacom: Configurar lapiz > Instalar controlador Wacom, si falta.\n') if include_wacom else (
               'La compatibilidad Wacom se conserva. Usa el controlador ya instalado en esta PC.\n'
               'Esta edicion no incluye el instalador Wacom.\n')
generated = {
    'portable.marker': ('Nimbo portable ' + version + '\n').encode('utf-8'),
    'THIRD-PARTY-NOTICES.txt': notice.encode('utf-8'),
    'LEEME.txt': ('NIMBO PORTATIL ' + version + '\nAbre el EXE original para iniciar Nimbo.\n'
                 'No requiere instalar .NET ni WebView2.\n' + wacom_guide +
                 'Activa Windows Ink y prueba la presion dentro de Nimbo.\n'
                 'Manten Z y arrastra: abajo aleja, arriba acerca.\n'
                 'Espacio + arrastrar mueve el lienzo en cualquier direccion.\n'
                 'Tu biblioteca se guarda en %LOCALAPPDATA%\\NimboPortable\\Datos.\n'
                 'Mover el EXE no elimina tus tableros. Para otra PC, traslada tus .nimbo.\n'
                 'El motor fijo se actualiza mediante nuevas versiones de Nimbo.\n').encode('utf-8'),
}
lengths = {name: path.stat().st_size for name, path in sources.items()}
lengths.update({name: len(data) for name, data in generated.items()})
generated['contenido.txt'] = ''.join(f'{size} {name}\n' for name, size in sorted(lengths.items())).encode('utf-8')
payload = work / 'contenido.zip'
with ZipFile(payload, 'w', ZIP_DEFLATED, compresslevel=5) as z:
    for name, path in sorted(sources.items()):
        z.write(path, name, compress_type=ZIP_STORED if name.startswith('Herramientas/') else ZIP_DEFLATED)
    for name, data in generated.items(): z.writestr(name, data)
with ZipFile(payload) as z:
    assert z.testzip() is None
    assert not any(name.endswith(('.lnk', '.cmd', '.ps1')) or '/Datos/' in name or '/WebViewProfile/' in name for name in z.namelist())
    assert ('Herramientas/WacomTablet_6.4.14-1.exe' in z.namelist()) == include_wacom
    for name in ['web/pen.js', 'web/app.js', 'web/model.js', 'Nimbo.exe']:
        assert z.read(name) == sources[name].read_bytes(), 'Functionality changed while packaging: ' + name
def sha256(path):
    with path.open('rb') as stream: return hashlib.file_digest(stream, 'sha256').hexdigest().upper()
digest = sha256(payload)
info = work / 'PayloadInfo.cs'
info.write_text('internal static class PayloadInfo { internal const string Version = "' + version + '"; internal const string Hash = "' + digest + '"; }\n', encoding='utf-8')
manifest = work / 'app.manifest'
manifest.write_text((root / 'native/portable/app.manifest').read_text(encoding='utf-8').replace('1.3.1.0', version + '.0'), encoding='utf-8')
exe = out / ('Nimbo-Portable-' + version + variant + '.exe')
subprocess.run([
    r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe', '/nologo', '/target:winexe', '/platform:x64', '/optimize+',
    '/out:' + str(exe), '/win32icon:' + str(root / 'assets/nimbo.ico'),
    '/win32manifest:' + str(manifest),
    '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
    '/reference:System.IO.Compression.dll', '/reference:System.IO.Compression.FileSystem.dll',
    '/resource:' + str(payload) + ',NimboPayload', str(root / 'native/portable/Launcher.cs'), str(info),
], check=True)
exe.with_suffix('.exe.sha256').write_text(sha256(exe) + '  ' + exe.name + '\n', encoding='ascii')
(work / 'informacion.json').write_text(json.dumps({
    'version': version, 'exe': str(exe), 'payloadHash': digest, 'cacheFolder': 'Aplicacion-' + version + '-' + digest[:12],
    'runtime': '154.0.4258.62', 'payloadFiles': len(sources) + len(generated),
    'wacomInstallerIncluded': include_wacom,
}, indent=2), encoding='utf-8')
print(f'Listo: {exe}\nTamano: {exe.stat().st_size / 1024**2:.1f} MiB; un solo archivo.')
