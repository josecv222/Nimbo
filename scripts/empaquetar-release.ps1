# Genera Entregas\Nimbo-<versión>-Windows.zip para publicar en GitHub Releases:
# carpeta «Nimbo» compilada + «Instalar Nimbo.cmd» + Instalar-Nimbo.ps1 + LEEME.txt.
$ErrorActionPreference='Stop'
$taskProject=Split-Path -Parent $PSScriptRoot
$taskVersion=([xml](Get-Content -Raw (Join-Path $taskProject 'native\Nimbo.csproj'))).Project.PropertyGroup.Version
$taskStage=Join-Path $taskProject "qa\Release-$taskVersion"
$taskZip=Join-Path $taskProject "Entregas\Nimbo-$taskVersion-Windows.zip"
if(Test-Path -LiteralPath $taskStage){Remove-Item -LiteralPath $taskStage -Recurse -Force}
& (Join-Path $taskProject 'build.ps1') -Output "qa\Release-$taskVersion\Nimbo"|Out-Null
$taskApp=Join-Path $taskStage 'Nimbo'
Get-ChildItem -LiteralPath $taskApp -File|Where-Object{$_.Extension -in '.pdb','.xml'}|Remove-Item -Force
foreach($f in 'Instalar Nimbo.cmd','Instalar-Nimbo.ps1','LEEME.txt'){Copy-Item -LiteralPath (Join-Path $PSScriptRoot "release\$f") -Destination $taskStage}
New-Item -ItemType Directory -Force -Path (Split-Path $taskZip)|Out-Null
if(Test-Path -LiteralPath $taskZip){Remove-Item -LiteralPath $taskZip -Force}
Compress-Archive -Path (Join-Path $taskStage '*') -DestinationPath $taskZip -CompressionLevel Optimal
$taskHash=(Get-FileHash -LiteralPath $taskZip -Algorithm SHA256).Hash.ToLower()
Set-Content -LiteralPath "$taskZip.sha256" -Value "$taskHash  $(Split-Path $taskZip -Leaf)" -Encoding ascii
$global:LASTEXITCODE=0
Write-Output $taskZip
