@echo off
cd /d "%~dp0"
python verify.py
if errorlevel 1 goto end
echo Open http://127.0.0.1:8765 in your browser
python -m uvicorn server:app --port 8765 --workers 1 --no-access-log
:end
pause
