@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0"
set "PY=%USERPROFILE%\AppData\Local\Programs\Python\Python313\python.exe"
if not exist "%PY%" set "PY=python"
"%PY%" -B -X utf8 -u "JS\sync\sync.py" --watch
set "RESULT=%ERRORLEVEL%"
popd
pause
exit /b %RESULT%
