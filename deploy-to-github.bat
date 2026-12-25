@echo off
setlocal
cd /d "%~dp0"

set "REPO_URL=https://github.com/sharsthi09/Shubh-Arambh.git"

where git >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
  echo ERROR: Git is not installed or not in PATH.
  echo Download Git from https://git-scm.com/download/win and try again.
  pause
  exit /b 1
)

call "%~dp0prepare-deploy.bat" --nopause

if not exist "%~dp0.git" (
  git init
)

git remote get-url origin >nul 2>&1
if %ERRORLEVEL%==0 (
  git remote set-url origin "%REPO_URL%"
) else (
  git remote add origin "%REPO_URL%"
)

git add .
git diff --cached --quiet
if %ERRORLEVEL% NEQ 0 (
  git commit -m "Shubh Arambh 4.0 website with MongoDB bookings"
) else (
  echo No new changes to commit.
)

git branch -M main

echo.
echo Pushing to %REPO_URL% ...
git push -u origin main

if %ERRORLEVEL% NEQ 0 (
  echo.
  echo Push failed. If GitHub already has a README or license commit, run:
  echo   git pull origin main --allow-unrelated-histories
  echo   git push -u origin main
  echo.
) else (
  echo.
  echo Successfully pushed to https://github.com/sharsthi09/Shubh-Arambh
  echo Next: Import it on https://vercel.com/new and add MONGODB_URI, MONGODB_DB, ADMIN_KEY
  echo.
)

pause
endlocal
