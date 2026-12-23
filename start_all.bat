@echo off
setlocal
echo Starting JURY AI Application Services...
if exist "%~dp0.venv\Scripts\python.exe" set "PATH=%~dp0.venv\Scripts;%PATH%"

start "Chatbot Backend" /D "%~dp0chatbot-backend" cmd /k "python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
start "React Frontend" /D "%~dp0jury-ai-app\frontend" cmd /k "npm start -- --host 127.0.0.1 --port 3000 --strictPort"

rem Share a temporary local service key only between the two backend processes.
for /f %%K in ('node -p "require('crypto').randomBytes(32).toString('hex')"') do set "CONTRACT_REVIEW_API_KEY=%%K"
if not defined CONTRACT_REVIEW_API_KEY exit /b 1
set "CONTRACT_REVIEW_API_KEYS=%CONTRACT_REVIEW_API_KEY%"
set "CONTRACT_REVIEW_URL=http://127.0.0.1:8001"
set "HOST=127.0.0.1"
start "Contract Review Backend" /D "%~dp0contract-review-backend" cmd /k "python -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload"
start "Node.js Backend" /D "%~dp0jury-ai-app\backend" cmd /k "npm run build && npm start"

echo Open http://localhost:3000 when the frontend is ready.
echo Wait for MongoDB connected before signing in. Keep the service windows open.
endlocal
