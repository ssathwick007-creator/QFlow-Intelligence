@echo off
echo ==========================================================
echo  Starting QFlow Intelligence Platform
echo  Tagline: Predict congestion. Optimize resources. Improve flow.
echo ==========================================================

start "QFlow Intelligence Backend (FastAPI)" cmd /k "cd backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
start "QFlow Intelligence Frontend (Vite React)" cmd /k "cd frontend && npm run dev -- --host 0.0.0.0 --port 5173"

echo.
echo ==========================================================
echo  Local Laptop Access:
echo    Frontend: http://localhost:5173
echo    Backend API Docs: http://localhost:8000/docs
echo.
echo  Mobile Phone Access (Same Wi-Fi):
echo    Frontend: http://172.23.22.241:5173
echo ==========================================================
echo.
timeout /t 3 >nul
start http://localhost:5173
