@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "FRAMES_SRC=C:\Users\ASUS\Downloads\Golden_glitter_logo_reveal_anima_2621a638-jpg-frames"
set "FRAMES_DST=%~dp0frames"
set "UPLOAD_DIR=C:\Users\ASUS\.gemini\antigravity\brain\94b2a10e-0ab7-450f-80db-01fdcb50b3d4\.user_uploaded"
set "ASSETS_DIR=%~dp0assets"

echo Preparing real files for GitHub + Vercel deployment...

rem Replace Windows junction with a real folder containing only active frames 047-192
if exist "%FRAMES_DST%" (
  fsutil reparsepoint query "%FRAMES_DST%" >nul 2>&1
  if !ERRORLEVEL!==0 (
    echo Removing frames junction...
    rmdir "%FRAMES_DST%"
  )
)

if not exist "%FRAMES_DST%" mkdir "%FRAMES_DST%"

echo Copying active animation frames (047 to 192)...
for /L %%i in (47,1,192) do (
  set "NUM=00%%i"
  set "NUM=!NUM:~-3!"
  if exist "%FRAMES_SRC%\ezgif-frame-!NUM!.jpg" (
    copy /Y "%FRAMES_SRC%\ezgif-frame-!NUM!.jpg" "%FRAMES_DST%\ezgif-frame-!NUM!.jpg" >nul
  )
)

echo Copying PhonePe QR image...
if exist "%UPLOAD_DIR%\media_1798194424009_e96018cf.jpg" (
  copy /Y "%UPLOAD_DIR%\media_1798194424009_e96018cf.jpg" "%~dp0payment-qr.jpg" >nul
)

echo Copying section feature images...
if not exist "%ASSETS_DIR%" mkdir "%ASSETS_DIR%"
if exist "%UPLOAD_DIR%\media_1798194650884_079dfa0e.jpg" copy /Y "%UPLOAD_DIR%\media_1798194650884_079dfa0e.jpg" "%ASSETS_DIR%\feature-kirtan.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798194785622_934bc477.jpg" copy /Y "%UPLOAD_DIR%\media_1798194785622_934bc477.jpg" "%ASSETS_DIR%\feature-prasad.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195124806_f11bce27.jpg" copy /Y "%UPLOAD_DIR%\media_1798195124806_f11bce27.jpg" "%ASSETS_DIR%\feature-lecture.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195161368_773fa271.jpg" copy /Y "%UPLOAD_DIR%\media_1798195161368_773fa271.jpg" "%ASSETS_DIR%\feature-bonfire.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195225062_8fab1433.jpg" copy /Y "%UPLOAD_DIR%\media_1798195225062_8fab1433.jpg" "%ASSETS_DIR%\feature-games.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195561787_517913de.jpg" copy /Y "%UPLOAD_DIR%\media_1798195561787_517913de.jpg" "%ASSETS_DIR%\feature-dance.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195585909_8a1ebc4f.jpg" copy /Y "%UPLOAD_DIR%\media_1798195585909_8a1ebc4f.jpg" "%ASSETS_DIR%\feature-gifts.jpg" >nul

echo.
echo Done! All assets are now real files inside this project folder.
echo Next steps:
echo   1. Create a GitHub repo and run:
echo        git init
echo        git add .
echo        git commit -m "Initial Shubh Arambh 4.0 website with MongoDB bookings"
echo        git branch -M main
echo        git remote add origin https://github.com/sharsthi09/Shubh-Arambh.git
echo        git push -u origin main
echo   2. Import the repo on Vercel and add env vars:
echo        MONGODB_URI, MONGODB_DB, ADMIN_KEY
echo.
if not "%~1"=="--nopause" pause
endlocal
