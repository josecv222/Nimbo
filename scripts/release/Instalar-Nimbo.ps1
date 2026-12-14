# Instalador de Nimbo incluido en el ZIP de cada versión publicada (GitHub Releases).
# Copia la carpeta «Nimbo» que lo acompaña a %LOCALAPPDATA%\Programs\Nimbo (sin permisos de administrador)
# y crea los accesos del menú Inicio y del escritorio. Los tableros viven en %LOCALAPPDATA%\NimboPortable,
# así que instalar encima una versión nueva los conserva.
param([string]$Destino=(Join-Path $env:LOCALAPPDATA 'Programs\Nimbo'),[switch]$SinEscritorio,[switch]$NoAbrir,[switch]$SinAccesos)
$ErrorActionPreference='Stop'
$taskSource=Join-Path $PSScriptRoot 'Nimbo'
$taskExe=Join-Path $Destino 'Nimbo.exe'
function Write-Step($text){Write-Host ('  '+$text)}
try{
 Write-Host ''
 Write-Host '  Nimbo · Dale espacio a tus ideas' -ForegroundColor Magenta
 Write-Host ''
 if(!(Test-Path -LiteralPath (Join-Path $taskSource 'Nimbo.exe'))){throw 'No encuentro la carpeta «Nimbo» junto al instalador. Descomprime todo el ZIP antes de instalar.'}

 # Requisitos: .NET 10 Desktop Runtime (x64) y WebView2 (viene con Windows 11).
 $taskDotnet=@((Join-Path $env:ProgramFiles 'dotnet\shared\Microsoft.WindowsDesktop.App'))|Where-Object{Test-Path $_}|ForEach-Object{Get-ChildItem $_ -Directory}|Where-Object{$_.Name -like '10.*'}
 if(!$taskDotnet){
  Write-Host '  Falta el componente «.NET 10 Desktop Runtime (x64)».' -ForegroundColor Yellow
  Write-Step 'Se abrirá la página oficial de Microsoft: descarga «.NET Desktop Runtime 10 · Windows x64»,'
  Write-Step 'instálalo y vuelve a ejecutar «Instalar Nimbo».'
  Start-Process 'https://dotnet.microsoft.com/download/dotnet/10.0'
  exit 2
 }
 $taskWebView=foreach($key in 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}','HKCU:\Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}','HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'){(Get-ItemProperty -LiteralPath $key -Name pv -ErrorAction SilentlyContinue).pv}
 if(!($taskWebView|Where-Object{$_ -and $_ -ne '0.0.0.0'})){
  Write-Host '  Falta Microsoft Edge WebView2 Runtime.' -ForegroundColor Yellow
  Write-Step 'Se abrirá la página oficial: instala el «Evergreen Bootstrapper» y vuelve a ejecutar el instalador.'
  Start-Process 'https://developer.microsoft.com/microsoft-edge/webview2/'
  exit 3
 }

 if(Get-Process Nimbo -ErrorAction SilentlyContinue|Where-Object{$_.Path -and $_.Path -ieq $taskExe}){throw 'Nimbo está abierto. Ciérralo y vuelve a ejecutar el instalador.'}
 $taskPrevious=if(Test-Path -LiteralPath $taskExe){(Get-Item -LiteralPath $taskExe).VersionInfo.ProductVersion}
 $taskVersion=(Get-Item -LiteralPath (Join-Path $taskSource 'Nimbo.exe')).VersionInfo.ProductVersion
 Write-Step ($(if($taskPrevious){"Actualizando $taskPrevious → $taskVersion"}else{"Instalando Nimbo $taskVersion"})+' en '+$Destino)

 New-Item -ItemType Directory -Force -Path $Destino|Out-Null
 robocopy $taskSource $Destino /MIR /NFL /NDL /NJH /NJS /NP /XD Datos Datos-pruebas Datos-desarrollo WebViewProfile WebViewProfile-pruebas WebViewProfile-desarrollo Exportaciones-pruebas|Out-Null
 if($LASTEXITCODE -ge 8){throw "No se pudo copiar Nimbo (robocopy $LASTEXITCODE)."}
 Set-Content -LiteralPath (Join-Path $Destino 'portable.marker') -Value 'Datos en %LOCALAPPDATA%\NimboPortable' -Encoding ascii

 if(!$SinAccesos){
 $taskShell=New-Object -ComObject WScript.Shell
 $taskLinks=@(Join-Path ([Environment]::GetFolderPath('Programs')) 'Nimbo.lnk')
 if(!$SinEscritorio){$taskLinks+=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nimbo.lnk'}
 foreach($taskLink in $taskLinks){$s=$taskShell.CreateShortcut($taskLink);$s.TargetPath=$taskExe;$s.WorkingDirectory=$Destino;$s.IconLocation=(Join-Path $Destino 'nimbo.ico')+',0';$s.Description='Nimbo - Dale espacio a tus ideas';$s.Save()}
 Write-Step ('Accesos creados en el menú Inicio'+$(if(!$SinEscritorio){' y en el escritorio'})+'.')}
 Write-Host ''
 Write-Host "  Listo: Nimbo $taskVersion instalado. Tus tableros se guardan en $env:LOCALAPPDATA\NimboPortable\Datos" -ForegroundColor Green
 if(!$NoAbrir){Start-Process -FilePath $taskExe -WorkingDirectory $Destino}
 exit 0
}catch{
 Write-Host ''
 Write-Host ('  No se pudo instalar: '+$_.Exception.Message) -ForegroundColor Red
 exit 1
}
