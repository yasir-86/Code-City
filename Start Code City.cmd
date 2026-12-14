@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
set "PYLAUNCHER_ALLOW_INSTALL="
set "PYTHON_MANAGER_AUTOMATIC_INSTALL=false"
if not exist "%~dp0runtime\python.exe" goto system
"%~dp0runtime\python.exe" -E -s -B "%~dp0code_city.py" --desktop %*
if errorlevel 1 pause
exit /b
:system
where py.exe >nul 2>nul || goto direct
py.exe -3 -E -s -B -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>nul || goto direct
where pyw.exe >nul 2>nul || goto console
start "" pyw.exe -3 -E -s -B "%~dp0code_city.py" --desktop %*
exit /b
:console
py.exe -3 -E -s -B "%~dp0code_city.py" --desktop %*
if errorlevel 1 pause
exit /b
:direct
where python.exe 2>nul | findstr /i /v "WindowsApps" >nul || goto missing
python.exe -E -s -B -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>nul || goto missing
python.exe -E -s -B "%~dp0code_city.py" --desktop %*
if errorlevel 1 pause
exit /b
:missing
echo Code City needs Python. Use 64-bit Python 3.11 to 3.14 for the desktop window.
echo You can open Preview Demo.html offline without Python.
pause
exit /b 1
