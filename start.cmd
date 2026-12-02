@echo off
python -m http.server 10003 --bind 127.0.0.1 --directory "%~dp0"
pause
