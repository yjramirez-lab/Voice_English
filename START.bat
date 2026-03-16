@echo off
REM =====================================================
REM Fluidez Profesional - Quick Start Script
REM =====================================================
REM This script will:
REM 1. Check Node.js version
REM 2. Verify dependencies installed
REM 3. Start development server
REM =====================================================

echo.
echo ========================================
echo   FLUIDEZ PROFESIONAL - Quick Start
echo ========================================
echo.

REM Check Node.js version
echo [1/4] Checking Node.js version...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js 20+ from https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=2" %%i in ('node --version') do set NODE_VERSION=%%i
echo Node.js version: %NODE_VERSION%

REM Check if version is 20+
echo %NODE_VERSION% | findstr /r "^v20" >nul
if %errorlevel% neq 0 (
    echo.
    echo WARNING: Node.js version should be 20+ for optimal compatibility
    echo Current version: %NODE_VERSION%
    echo Recommended: v20.x.x or higher
    echo See UPGRADE_NODEJS.md for upgrade instructions
    echo.
    echo Continuing anyway...
    echo.
)

REM Check if node_modules exists
echo [2/4] Checking dependencies...
if not exist "node_modules\" (
    echo Dependencies not found. Installing...
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
) else (
    echo Dependencies found OK
)

REM Check if .env.local exists
echo [3/4] Checking environment configuration...
if not exist ".env.local" (
    echo.
    echo WARNING: .env.local file not found!
    echo Please create .env.local with your API keys
    echo Copy .env.local.example to .env.local and fill in the values
    echo.
    echo Required keys:
    echo   - NEXT_PUBLIC_OPENAI_API_KEY
    echo   - NEXT_PUBLIC_LANGFUSE_PUBLIC_KEY
    echo   - NEXT_PUBLIC_LANGFUSE_SECRET_KEY
    echo.
    echo Starting anyway, but AI features will not work...
    echo.
    timeout /t 5 /nobreak >nul
) else (
    echo Environment configuration found OK
)

REM Start development server
echo [4/4] Starting development server...
echo.
echo ========================================
echo   Server starting...
echo   Open http://localhost:3000 in browser
echo   Press Ctrl+C to stop
echo ========================================
echo.

npm run dev

pause
