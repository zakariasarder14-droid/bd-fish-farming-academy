@echo off
title Bangladesh Fish Farming Academy
cd /d "%~dp0"
rem The execution policy is relaxed for this one window only. No Windows setting is changed.
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\serve.ps1" %*
if errorlevel 1 pause
