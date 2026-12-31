@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PYEXE="
if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" (
  "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" -c "import sys" >nul 2>nul
  if not errorlevel 1 set "PYEXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
)
if not defined PYEXE (
  for /f "delims=" %%I in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do if not defined PYEXE set "PYEXE=%%I"
)
if not defined PYEXE (
  for /f "delims=" %%I in ('python -c "import sys; print(sys.executable)" 2^>nul') do if not defined PYEXE set "PYEXE=%%I"
)
if not defined PYEXE (
  echo Python 3 未找到。请先安装 Python 3.10 或更高版本，并勾选 Add to PATH。
  pause
  exit /b 1
)
"%PYEXE%" -c "import sys; raise SystemExit(0 if sys.version_info >= (3,10) else 1)" >nul 2>nul
if errorlevel 1 (
  echo 当前 Python 版本低于 3.10，请升级后重试。
  pause
  exit /b 1
)
if "%~1"=="" (
  "%PYEXE%" FuWuQi.py --DaKai
) else (
  "%PYEXE%" FuWuQi.py %*
)
if errorlevel 1 pause
