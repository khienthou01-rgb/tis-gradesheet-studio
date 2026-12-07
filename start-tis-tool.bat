@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo   TIS GradeSheet Studio - Launching Local Web Tool...
echo ======================================================
start "" "http://localhost:5173"
npm run dev
pause
