@echo off
rem ASCII-only launcher. Chinese text lives in the UTF-8 BOM .ps1 file.
pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0rollback.ps1"
if errorlevel 1 pause
