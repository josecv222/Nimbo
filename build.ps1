param([string]$Python='C:\Users\josel\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe',[string]$Output='Aplicacion',[switch]$Autocontenido)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 $taskPublishDir=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot $Output))
 if(!$taskPublishDir.StartsWith($PSScriptRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'La entrega debe estar dentro del proyecto.'}
 Copy-Item -LiteralPath 'assets/nimbo.svg' -Destination 'web/nimbo.svg' -Force
 if(!(Test-Path 'assets/nimbo.ico')) { & $Python 'scripts/make-icon.py'; if($LASTEXITCODE -ne 0){throw 'No se pudo crear el icono.'} }
 if(!(Test-Path 'native/obj/project.assets.json')) { dotnet restore 'native/Nimbo.csproj' --packages '.packages'; if($LASTEXITCODE -ne 0){throw 'No se pudo restaurar .NET.'} }
 # Autocontenido: incluye .NET dentro de Nimbo.exe (para el instalador público); si no, usa el .NET instalado.
 if($Autocontenido){dotnet publish 'native/Nimbo.csproj' -c Release -o $taskPublishDir -r win-x64 -p:SelfContained=true -p:EnableCompressionInSingleFile=true -p:RestorePackagesPath="$PSScriptRoot\.packages" -v quiet}
 else{dotnet publish 'native/Nimbo.csproj' -c Release -o $taskPublishDir --no-restore -v quiet}
 if($LASTEXITCODE -ne 0){throw 'No se pudo compilar Nimbo.'}
 Copy-Item -Path 'web/*' -Destination (Join-Path $taskPublishDir 'web') -Recurse -Force
 foreach($file in @('index.html','app.js','app.css','model.js','render.js','storage.js','icons.js','chrome.js','panels.js','pen.js','nimbo.svg','fonts/Nunito.ttf','fonts/OFL.txt')) {if(!(Test-Path (Join-Path $taskPublishDir ('web/'+$file)))){throw ('Falta un recurso de la entrega: '+$file)}}
 foreach($file in @('README.md','LICENSE','THIRD-PARTY-NOTICES.txt','WebView2-LICENSE.txt')) {if(Test-Path $file){Copy-Item -LiteralPath $file -Destination (Join-Path $taskPublishDir $file) -Force}}
 Write-Output ('Lista: '+(Join-Path $Output 'Nimbo.exe'))
} finally {Pop-Location}
