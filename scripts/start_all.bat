@echo off
title AI Usage Intelligence - Platform Launcher
echo ========================================================
echo Starting AI Usage Intelligence Platform...
echo ========================================================
start "AI Intelligence - Backend API (Port 8000)" cmd /k "%~dp0start_backend.bat"
timeout /t 3 /nobreak >nul
start "AI Intelligence - Frontend UI (Port 3000)" cmd /k "%~dp0start_frontend.bat"
echo.
echo ========================================================
echo [OK] Both servers launched in dedicated terminal windows!
echo Frontend UI:    http://localhost:3000
echo Backend API:   http://127.0.0.1:8000
echo Interactive Docs: http://127.0.0.1:8000/docs
echo ========================================================
echo.
pause
