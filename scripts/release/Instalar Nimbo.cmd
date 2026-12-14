@echo off
rem Doble clic para instalar o actualizar Nimbo (no requiere administrador).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Instalar-Nimbo.ps1" %*
echo.
pause
