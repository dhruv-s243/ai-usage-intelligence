@echo off
title AI Usage Intelligence - Launcher
echo ========================================================
echo  Launching AI Usage Intelligence Platform
echo ========================================================
echo.
echo [1/3] Starting FastAPI Backend on port 8000...
start "AI Backend (FastAPI)" cmd /c ""%~dp0scripts\start_backend.bat""
timeout /t 3 /nobreak >nul

echo [2/3] Starting React Frontend on port 3000...
start "AI Frontend (React)" cmd /c ""%~dp0scripts\start_frontend.bat""
timeout /t 3 /nobreak >nul

echo [3/3] Opening browser at http://localhost:3000...
start http://localhost:3000

echo.
echo ========================================================
echo  System is running!
echo  - Frontend Dashboard: http://localhost:3000
echo  - Backend API:        http://127.0.0.1:8000
echo  - Interactive Docs:   http://127.0.0.1:8000/docs
echo ========================================================
echo You can keep this window open or close it. The services run in their own windows.
pause
