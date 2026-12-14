param([switch]$Launch, [switch]$CheckOnly, [switch]$CreateShortcutOnly, [string]$ShortcutDirectory)
$ErrorActionPreference = 'Stop'
$taskRoot = $PSScriptRoot
$taskApp = Join-Path $taskRoot 'Aplicacion\Nimbo.exe'
$taskWebView = Join-Path $taskRoot 'Componentes\MicrosoftEdgeWebView2RuntimeInstallerX64.exe'
$taskWacom = Join-Path $taskRoot 'Componentes\WacomTablet_6.4.14-1.exe'

function Get-WebViewVersion {
    foreach ($key in @(
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
        'HKCU:\Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
        'HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
    )) {
        $value = (Get-ItemProperty -LiteralPath $key -Name pv -ErrorAction SilentlyContinue).pv
        $parsed = $null
        if ([version]::TryParse([string]$value, [ref]$parsed) -and $parsed -gt [version]'0.0.0.0') { return [string]$value }
    }
    return $null
}
function Get-WacomInstalled {
    foreach ($key in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*')) {
        if (Get-ItemProperty -Path $key -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match 'Wacom' -and $_.DisplayName -notmatch 'Experience' }) { return $true }
    }
    return $false
}
function Assert-Writable {
    $probe = Join-Path $taskRoot ('Aplicacion\.' + [guid]::NewGuid().ToString('N') + '.tmp')
    try { [IO.File]::WriteAllText($probe, 'Nimbo') }
    catch { throw 'Copia la carpeta completa a Documentos o al Escritorio. Nimbo necesita poder guardar sus tableros en esa carpeta.' }
    finally { if (Test-Path -LiteralPath $probe) { Remove-Item -LiteralPath $probe -Force } }
}
function Assert-Component([string]$file) {
    if (!(Test-Path -LiteralPath $file)) { throw 'Falta un componente. Extrae todo el ZIP antes de continuar.' }
    $manifest = Get-Content -LiteralPath (Join-Path $taskRoot 'Contenido-SHA256.json') -Raw | ConvertFrom-Json
    $relative = $file.Substring($taskRoot.Length + 1).Replace('\', '/')
    $entry = $manifest.files | Where-Object { $_.path -eq $relative } | Select-Object -First 1
    if (!$entry -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.sha256) { throw 'El componente está incompleto o cambió. Vuelve a copiar y extraer el paquete original.' }
}
function New-NimboShortcut {
    $destination = $ShortcutDirectory
    if (!$destination) { $destination = [Environment]::GetFolderPath('Desktop') }
    if (!(Test-Path -LiteralPath $destination -PathType Container)) { throw 'No se encuentra la carpeta del acceso directo.' }
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut((Join-Path $destination 'Nimbo.lnk'))
    $shortcut.TargetPath = $taskApp
    $shortcut.WorkingDirectory = Split-Path -Parent $taskApp
    $shortcut.IconLocation = (Join-Path $taskRoot 'Aplicacion\nimbo.ico') + ',0'
    $shortcut.Description = 'Nimbo - Dale espacio a tus ideas'
    $shortcut.Save()
}
if ($CheckOnly) {
    [pscustomobject]@{
        appExists = Test-Path -LiteralPath $taskApp
        is64BitWindows = [Environment]::Is64BitOperatingSystem
        webViewVersion = Get-WebViewVersion
        wacomInstalled = Get-WacomInstalled
        offlineWebViewInstaller = Test-Path -LiteralPath $taskWebView
        offlineWacomInstaller = Test-Path -LiteralPath $taskWacom
    } | ConvertTo-Json
    exit 0
}
if ($CreateShortcutOnly) { New-NimboShortcut; exit 0 }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
try {
    if (![Environment]::Is64BitOperatingSystem) { throw 'Esta edición de Nimbo requiere Windows de 64 bits.' }
    if (!(Test-Path -LiteralPath $taskApp)) { throw 'Extrae el ZIP completo antes de abrir Nimbo.' }
    Assert-Writable
    if ($Launch -and (Get-WebViewVersion)) {
        Start-Process -FilePath $taskApp -WorkingDirectory (Split-Path -Parent $taskApp) -WindowStyle Normal
        exit 0
    }
} catch {
    [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Nimbo', 'OK', 'Error') | Out-Null
    exit 1
}

$form = New-Object Windows.Forms.Form
$form.Text = 'Bienvenido a Nimbo'
$form.ClientSize = New-Object Drawing.Size(560, 424)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.AutoScaleMode = 'Dpi'
$form.BackColor = [Drawing.ColorTranslator]::FromHtml('#F5F3F9')
$form.Font = New-Object Drawing.Font('Segoe UI', 11)
$form.Icon = New-Object Drawing.Icon((Join-Path $taskRoot 'Aplicacion\nimbo.ico'))
function Add-Label([string]$text, [int]$x, [int]$y, [int]$w, [int]$h) {
    $label = New-Object Windows.Forms.Label
    $label.Text = $text
    $label.Location = New-Object Drawing.Point($x, $y)
    $label.Size = New-Object Drawing.Size($w, $h)
    $label.ForeColor = [Drawing.ColorTranslator]::FromHtml('#34323E')
    $form.Controls.Add($label)
    return $label
}
$title = Add-Label 'Dale espacio a tus ideas.' 28 24 500 40
$title.Font = New-Object Drawing.Font('Segoe UI', 20, [Drawing.FontStyle]::Bold)
$subtitle = Add-Label 'Prepara esta PC una vez. Después, abre Nimbo y crea.' 30 76 500 50
$status = Add-Label '' 30 128 500 96
$status.ForeColor = [Drawing.ColorTranslator]::FromHtml('#706A80')
function Update-Status {
    $version = Get-WebViewVersion
    $runtimeText = if ($version) { 'Motor del pizarrón: listo.' } else { 'Motor del pizarrón: pendiente de instalar.' }
    $wacomText = if (Get-WacomInstalled) { 'Controlador Wacom: detectado.' } else { 'Controlador Wacom: opcional, pendiente de instalar.' }
    $status.Text = $runtimeText + "`r`n" + $wacomText + "`r`n.NET ya está incluido en Nimbo."
}
function Add-Button([string]$text, [int]$x, [int]$y, [int]$w, [scriptblock]$action) {
    $button = New-Object Windows.Forms.Button
    $button.Text = $text
    $button.Location = New-Object Drawing.Point($x, $y)
    $button.Size = New-Object Drawing.Size($w, 44)
    $button.FlatStyle = 'Flat'
    $button.FlatAppearance.BorderSize = 0
    $button.BackColor = [Drawing.ColorTranslator]::FromHtml('#EAE3F6')
    $button.ForeColor = [Drawing.ColorTranslator]::FromHtml('#57417D')
    $button.Cursor = 'Hand'
    $button.Add_Click($action)
    $form.Controls.Add($button)
    return $button
}
$prepare = Add-Button '1. Preparar Nimbo' 30 234 242 {
    $form.UseWaitCursor = $true
    $prepare.Enabled = $false
    try {
        if (!(Get-WebViewVersion)) {
            $status.Text = 'Instalando el motor del pizarrón desde el paquete...'
            $form.Refresh()
            Assert-Component $taskWebView
            $installation = Start-Process -FilePath $taskWebView -ArgumentList '/silent', '/install' -WindowStyle Hidden -Wait -PassThru
            if (!(Get-WebViewVersion)) { throw ('WebView2 no terminó de instalarse. Ejecuta su instalador desde Componentes y vuelve a intentar. Código: ' + $installation.ExitCode) }
        }
        New-NimboShortcut
        Update-Status
        [Windows.Forms.MessageBox]::Show('Nimbo está listo. Se creó un acceso directo en tu Escritorio.', 'Nimbo', 'OK', 'Information') | Out-Null
    } catch { [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Nimbo', 'OK', 'Error') | Out-Null }
    finally { $prepare.Enabled = $true; $form.UseWaitCursor = $false }
}
$wacom = Add-Button '2. Instalar Wacom' 288 234 242 {
    try {
        Assert-Component $taskWacom
        $form.UseWaitCursor = $true
        $wacom.Enabled = $false
        $status.Text = 'Sigue el instalador Wacom. Puede pedir permiso de administrador y reiniciar.'
        $form.Refresh()
        Start-Process -FilePath $taskWacom -Wait
        Update-Status
        [Windows.Forms.MessageBox]::Show('Si el instalador lo indica, reinicia Windows. En Wacom Center, activa Windows Ink para Nimbo. Luego abre Configurar lápiz en Nimbo y prueba la presión.', 'Nimbo · Wacom', 'OK', 'Information') | Out-Null
    } catch { [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Nimbo', 'OK', 'Error') | Out-Null }
    finally { $wacom.Enabled = $true; $form.UseWaitCursor = $false }
}
$open = Add-Button 'Abrir Nimbo' 30 294 242 {
    try {
        if (!(Get-WebViewVersion)) { throw 'Pulsa primero Preparar Nimbo para instalar el motor del pizarrón.' }
        Assert-Writable
        Start-Process -FilePath $taskApp -WorkingDirectory (Split-Path -Parent $taskApp) -WindowStyle Normal
        $form.Close()
    } catch { [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Nimbo', 'OK', 'Information') | Out-Null }
}
$guide = Add-Button 'Ver guía de traslado' 288 294 242 {
    Start-Process -FilePath 'notepad.exe' -ArgumentList ('"' + (Join-Path $taskRoot 'LEEME - Otra PC.txt') + '"')
}
$footer = Add-Label 'Guarda esta carpeta en Documentos. Puedes preparar todo sin conexión.' 30 361 500 42
$footer.Font = New-Object Drawing.Font('Segoe UI', 9)
Update-Status
[Windows.Forms.Application]::Run($form)
