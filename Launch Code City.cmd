@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
set "PYLAUNCHER_ALLOW_INSTALL="
set "PYTHON_MANAGER_AUTOMATIC_INSTALL=false"
if not exist "%~dp0runtime\python.exe" goto system
"%~dp0runtime\python.exe" -E -s -B "%~dp0code_city.py" %*
if errorlevel 1 pause
exit /b
:system
where py.exe >nul 2>nul
if errorlevel 1 goto direct
py.exe -3 -E -s -B "%~dp0code_city.py" %*
goto done
:direct
where python.exe 2>nul | findstr /i /v "WindowsApps" >nul
if errorlevel 1 (
  echo Python 3.10 or newer is required. Preview Demo.html runs without Python.
  pause
  exit /b 1
)
python.exe -E -s -B "%~dp0code_city.py" %*
:done
if errorlevel 1 pause
