"""Verify the delivered ZIP and relocate it for the native integration suite."""
from pathlib import Path
from zipfile import ZipFile
import hashlib
import json

root = Path(__file__).resolve().parent.parent
archive = root / 'Entregas/Nimbo-1.3-Completo-Windows-x64.zip'
destination = root / 'qa/Traslado a otra PC'
with ZipFile(archive) as z:
    manifest = json.loads(z.read('Nimbo/Contenido-SHA256.json'))
    assert manifest['personalDataIncluded'] is False
    assert manifest['runtime'] == 'self-contained .NET 10.0.10'
    names = set(z.namelist())
    assert names == {'Nimbo/' + p['path'] for p in manifest['files']} | {'Nimbo/Contenido-SHA256.json'}
    for file in manifest['files']:
        with z.open('Nimbo/' + file['path']) as stream:
            assert hashlib.file_digest(stream, 'sha256').hexdigest().upper() == file['sha256'], file['path']
        assert z.getinfo('Nimbo/' + file['path']).file_size == file['bytes']
        parts = Path(file['path']).parts
        assert not any(part.startswith(('Datos', 'WebViewProfile', 'Exportaciones-pruebas')) for part in parts)
    assert z.getinfo('Nimbo/Aplicacion/Nimbo.exe').file_size > 50_000_000
    for name in ('WacomTablet_6.4.14-1.exe', 'MicrosoftEdgeWebView2RuntimeInstallerX64.exe'):
        assert z.getinfo('Nimbo/Componentes/' + name).file_size > 100_000_000
    z.extractall(destination)
print('ZIP OK: todos los hashes coinciden; sin datos personales; ejecutable autónomo e instaladores completos.')
print('Extraído para pruebas en:', destination / 'Nimbo')
