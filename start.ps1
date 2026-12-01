# QFlow Intelligence - Quick Launch Script (PowerShell)
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Starting QFlow Intelligence Platform" -ForegroundColor Cyan
Write-Host " Tagline: Predict congestion. Optimize resources. Improve flow." -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan

# Start Backend on 0.0.0.0
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

# Start Frontend on 0.0.0.0
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev -- --host 0.0.0.0 --port 5173"

Write-Host "`nLocal Laptop Access:" -ForegroundColor Yellow
Write-Host "  Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "  Backend API: http://localhost:8000/docs" -ForegroundColor Green

Write-Host "`nMobile Phone Access (Same Wi-Fi):" -ForegroundColor Yellow
Write-Host "  Mobile URL: http://172.23.22.241:5173" -ForegroundColor Cyan

Write-Host "`nOpening browser in 3 seconds..." -ForegroundColor Gray
Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"
