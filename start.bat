@echo off
echo Starting TeeCraft (T-Shirt Store)...

start "TeeCraft Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --port 8020 --reload"
start "TeeCraft Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 4 /nobreak >nul
start http://localhost:5173
