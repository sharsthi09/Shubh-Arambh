@echo off
setlocal
cd /d "%~dp0"

set "SRC=C:\Users\ASUS\Downloads\Golden_glitter_logo_reveal_anima_2621a638-jpg-frames"
set "DST=%~dp0frames"
set "QR_SRC=C:\Users\ASUS\.gemini\antigravity\brain\94b2a10e-0ab7-450f-80db-01fdcb50b3d4\.user_uploaded\media_1798194424009_e96018cf.jpg"
set "UPLOAD_DIR=C:\Users\ASUS\.gemini\antigravity\brain\94b2a10e-0ab7-450f-80db-01fdcb50b3d4\.user_uploaded"
set "ASSETS_DIR=%~dp0assets"

if not exist "%~dp0payment-qr.jpg" (
  if exist "%QR_SRC%" (
    copy /Y "%QR_SRC%" "%~dp0payment-qr.jpg" >nul
  )
)

if not exist "%ASSETS_DIR%" mkdir "%ASSETS_DIR%" >nul 2>&1
if exist "%UPLOAD_DIR%\media_1798194650884_079dfa0e.jpg" if not exist "%ASSETS_DIR%\feature-kirtan.jpg" copy /Y "%UPLOAD_DIR%\media_1798194650884_079dfa0e.jpg" "%ASSETS_DIR%\feature-kirtan.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798194785622_934bc477.jpg" if not exist "%ASSETS_DIR%\feature-prasad.jpg" copy /Y "%UPLOAD_DIR%\media_1798194785622_934bc477.jpg" "%ASSETS_DIR%\feature-prasad.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195124806_f11bce27.jpg" if not exist "%ASSETS_DIR%\feature-lecture.jpg" copy /Y "%UPLOAD_DIR%\media_1798195124806_f11bce27.jpg" "%ASSETS_DIR%\feature-lecture.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195161368_773fa271.jpg" if not exist "%ASSETS_DIR%\feature-bonfire.jpg" copy /Y "%UPLOAD_DIR%\media_1798195161368_773fa271.jpg" "%ASSETS_DIR%\feature-bonfire.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195225062_8fab1433.jpg" if not exist "%ASSETS_DIR%\feature-games.jpg" copy /Y "%UPLOAD_DIR%\media_1798195225062_8fab1433.jpg" "%ASSETS_DIR%\feature-games.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195561787_517913de.jpg" if not exist "%ASSETS_DIR%\feature-dance.jpg" copy /Y "%UPLOAD_DIR%\media_1798195561787_517913de.jpg" "%ASSETS_DIR%\feature-dance.jpg" >nul
if exist "%UPLOAD_DIR%\media_1798195585909_8a1ebc4f.jpg" if not exist "%ASSETS_DIR%\feature-gifts.jpg" copy /Y "%UPLOAD_DIR%\media_1798195585909_8a1ebc4f.jpg" "%ASSETS_DIR%\feature-gifts.jpg" >nul

if not exist "%DST%\ezgif-frame-001.jpg" (
  if exist "%SRC%\ezgif-frame-001.jpg" (
    echo Linking frames folder...
    if exist "%DST%" rmdir "%DST%" 2>nul
    mklink /J "%DST%" "%SRC%" >nul 2>&1
    if not exist "%DST%\ezgif-frame-001.jpg" (
      echo Junction failed, copying frames instead...
      mkdir "%DST%" 2>nul
      xcopy /Y /Q "%SRC%\*.jpg" "%DST%\" >nul
    )
  ) else (
    echo Note: Could not find frames at:
    echo   %SRC%
    echo You can still pick your folder inside the browser!
  )
)

echo.
echo Starting Shubh Arambh 4.0 at http://localhost:8080
echo Press Ctrl+C in this window to stop the server.
echo.

where python >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" "http://localhost:8080"
  python -m http.server 8080 --bind 127.0.0.1
  goto :end
)

where py >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" "http://localhost:8080"
  py -m http.server 8080 --bind 127.0.0.1
  goto :end
)

where npx >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" "http://localhost:8080"
  npx --yes serve -l 8080 .
  goto :end
)

echo Neither Python nor Node.js (npx) was found on PATH.
echo Opening index.html directly in your default browser...
start "" "%~dp0index.html"

:end
endlocal
