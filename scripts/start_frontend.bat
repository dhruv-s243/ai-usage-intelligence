@echo off
title AI Usage Intelligence - Frontend (React + Vite)
echo ========================================================
echo Starting AI Usage Intelligence Frontend (React + Vite)...
echo ========================================================
cd /d "%~dp0\..\frontend"
set "PATH=C:\Program Files\nodejs;%PATH%"
npm run dev
pause
