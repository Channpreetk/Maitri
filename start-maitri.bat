@echo off
echo Starting MAITRI Application...
echo.

REM Kill any existing processes
taskkill /F /IM node.exe 2>nul
taskkill /F /IM npm.exe 2>nul
timeout /t 2 /nobreak >nul

echo Starting Backend Server...
start "MAITRI Backend" cmd /k "cd /d "c:\Users\bikra\code\Backend\MAITRI BEE\MAITRI Backend" & node server.js"

REM Wait for backend to start
timeout /t 3 /nobreak >nul

echo Starting Frontend Server...
start "MAITRI Frontend" cmd /k "cd /d "c:\Users\bikra\code\Backend\MAITRI BEE\MAITRI Frontend" & npm run dev"

echo.
echo MAITRI Application is starting...
echo Backend: http://localhost:8080
echo Frontend: http://localhost:5173
echo.
echo Both servers are starting in separate windows...
echo Wait for both to fully load, then open: http://localhost:5173
echo.
echo Press any key to exit...
pause >nul
