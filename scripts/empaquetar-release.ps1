# Genera Entregas\Nimbo-Setup-<versión>.exe para publicar en GitHub Releases: un único instalador que lleva
# dentro Nimbo autocontenido (con .NET incluido). Se compila con el csc de .NET Framework que trae Windows.
$ErrorActionPreference='Stop'
$taskProject=Split-Path -Parent $PSScriptRoot
$taskVersion=([xml](Get-Content -Raw (Join-Path $taskProject 'native\Nimbo.csproj'))).Project.PropertyGroup.Version
$taskStage=Join-Path $taskProject "qa\Release-$taskVersion"
$taskSetup=Join-Path $taskProject "Entregas\Nimbo-Setup-$taskVersion.exe"
if(Test-Path -LiteralPath $taskStage){Remove-Item -LiteralPath $taskStage -Recurse -Force}
& (Join-Path $taskProject 'build.ps1') -Output "qa\Release-$taskVersion\Nimbo" -Autocontenido|Out-Null
$taskApp=Join-Path $taskStage 'Nimbo'
if(!(Test-Path -LiteralPath (Join-Path $taskApp 'Nimbo.exe'))){throw 'La compilación no produjo Nimbo.exe.'}
Get-ChildItem -LiteralPath $taskApp -File|Where-Object{$_.Extension -in '.pdb','.xml'}|Remove-Item -Force
Set-Content -LiteralPath (Join-Path $taskApp 'portable.marker') -Value 'Datos en %LOCALAPPDATA%\NimboPortable' -Encoding ascii
Add-Type -AssemblyName System.IO.Compression.FileSystem
$taskPayload=Join-Path $taskStage 'payload.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($taskApp,$taskPayload,[IO.Compression.CompressionLevel]::Optimal,$false)
$taskInfo=Join-Path $taskStage 'BuildInfo.cs'
$taskNum=($taskVersion -replace '[^0-9.]','')
Set-Content -LiteralPath $taskInfo -Encoding utf8 -Value "[assembly: System.Reflection.AssemblyVersion(`"$taskNum.0`")][assembly: System.Reflection.AssemblyFileVersion(`"$taskNum.0`")][assembly: System.Reflection.AssemblyInformationalVersion(`"$taskVersion`")]`nnamespace NimboSetup{static class BuildInfo{public const string Version=`"$taskVersion`";}}"
$taskCsc=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
New-Item -ItemType Directory -Force -Path (Split-Path $taskSetup)|Out-Null
if(Test-Path -LiteralPath $taskSetup){Remove-Item -LiteralPath $taskSetup -Force}
$taskOut=& $taskCsc /nologo /target:winexe /optimize+ /platform:anycpu "/out:$taskSetup" "/win32icon:$taskProject\assets\nimbo.ico" "/win32manifest:$taskProject\installer\app.manifest" "/resource:$taskPayload,payload.zip" /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll "$taskProject\installer\NimboSetup.cs" $taskInfo
if($LASTEXITCODE -ne 0){throw "No se pudo compilar el instalador:`n$($taskOut -join "`n")"}
$taskHash=(Get-FileHash -LiteralPath $taskSetup -Algorithm SHA256).Hash.ToLower()
Set-Content -LiteralPath "$taskSetup.sha256" -Value "$taskHash  $(Split-Path $taskSetup -Leaf)" -Encoding ascii
$global:LASTEXITCODE=0
Write-Output $taskSetup
