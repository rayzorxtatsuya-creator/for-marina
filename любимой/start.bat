@echo off
chcp 65001 >nul
title Наш сайт ♥
cd /d "%~dp0"

py -3 --version >nul 2>nul
if not errorlevel 1 (
  py -3 server.py %*
  goto :finish
)

python --version >nul 2>nul
if not errorlevel 1 (
  python server.py %*
  goto :finish
)

echo.
echo  Не получилось найти Python. Установите Python 3 с сайта python.org
echo  (при установке отметьте галочку "Add Python to PATH") и запустите start.bat снова.
echo.
echo  А пока сайт можно открыть и без сервера — просто двойным щелчком по index.html.
echo  Фото тогда будут храниться внутри браузера, а не в папке photos.
echo.
pause
exit /b 1

:finish
if errorlevel 1 (
  echo.
  echo  Сервер завершился с ошибкой. Если выше есть текст ошибки — покажите его.
  pause
)
