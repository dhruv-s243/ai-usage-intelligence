@echo off
title AI Usage Intelligence - Backend (FastAPI)
echo ========================================================
echo Starting AI Usage Intelligence Backend (FastAPI + Uvicorn)...
echo ========================================================
cd /d "%~dp0\..\backend"
set "PATH=C:\Program Files\nodejs;%PATH%"
python run_server.py
pause
