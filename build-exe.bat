@echo off
title Cizim Tahtasi - EXE Olusturucu
cls

echo ========================================================
echo       CIZIM TAHTASI - WINDOWS EXE OLUSTURUCU
echo ========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 goto :nonode

echo [1/4] Paketler yukleniyor / kontrol ediliyor...
call npm install
if %errorlevel% neq 0 goto :npmfail
echo.

echo [2/4] React arayuzu derleniyor (Vite build)...
call npm run build
if %errorlevel% neq 0 goto :buildfail
echo.

echo [3/4] Windows EXE olusturuluyor (Electron-builder)...
echo (Ilk seferde Windows Electron dosyalari indirilir, 1-2 dakika surebilir...)
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo.
    echo [UYARI] Tam kurulum paketi olusturulamadi, unpacked surum deneniyor...
    call npx electron-builder --win --dir
)

echo.
echo ========================================================
echo [4/4] ISLEM TAMAMLANDI!
echo ========================================================
echo Uygulamanizin acilabilir EXE dosyalari uretildi.
echo.

if exist "dist-electron\win-unpacked" (
    echo Klasor aciliyor...
    explorer "dist-electron\win-unpacked"
) else (
    if exist "dist-electron" (
        explorer "dist-electron"
    )
)

pause
exit /b

:nonode
echo.
echo [HATA] Bilgisayarinizda Node.js kurulu degil!
echo Lutfen https://nodejs.org adresinden Node.js (LTS) indirip kurun.
pause
exit /b

:npmfail
echo.
echo [HATA] 'npm install' sirasinda bir sorun olustu.
pause
exit /b

:buildfail
echo.
echo [HATA] 'npm run build' basarisiz oldu!
pause
exit /b

