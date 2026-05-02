@echo off
REM ###############################################################################
REM Suraksha Project Setup Script (Windows Batch)
REM This script sets up the complete Suraksha tourist safety platform
REM Supports: suraksha app, authority-app dashboard, and all required services
REM ###############################################################################

setlocal enabledelayedexpansion
cd /d "%~dp0"

REM Color codes using FINDSTR (for colored output)
for /f %%a in ('copy /Z "%~f0" nul') do set "BS=%%a"

REM Check if we can use colors (requires Windows 10+)
ver | find /i "10" > nul && (
    set "GREEN=[92m"
    set "RED=[91m"
    set "YELLOW=[93m"
    set "BLUE=[94m"
    set "NC=[0m"
) || (
    set "GREEN="
    set "RED="
    set "YELLOW="
    set "BLUE="
    set "NC="
)

echo %BLUE%========================================%NC%
echo %BLUE%Suraksha Project Setup%NC%
echo %BLUE%========================================%NC%
echo.

REM ###############################################################################
REM 1. CHECK PREREQUISITES
REM ###############################################################################

echo %BLUE%Step 1: Checking Prerequisites%NC%
echo %BLUE%========================================%NC%

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo %RED%[X] Node.js is not installed%NC%
    echo Please install Node.js from https://nodejs.org/
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set "NODE_VERSION=%%i"
echo %GREEN%[OK] Node.js found: %NODE_VERSION%%NC%

REM Check npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo %RED%[X] npm is not installed%NC%
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do set "NPM_VERSION=%%i"
echo %GREEN%[OK] npm found: %NPM_VERSION%%NC%

echo.

REM ###############################################################################
REM 2. SETUP ENVIRONMENT VARIABLES
REM ###############################################################################

echo %BLUE%Step 2: Setting Up Environment Variables%NC%
echo %BLUE%========================================%NC%

REM Create .env for suraksha
if not exist "suraksha\.env" (
    echo %YELLOW%[!] Creating suraksha\.env file with default values%NC%
    (
        echo # Server Configuration
        echo PORT=4002
        echo MONGO_URI=mongodb://127.0.0.1:27017
        echo MONGO_DB_NAME=suraksha
        echo APP_SECRET=replace-with-strong-random-secret
        echo LOG_LEVEL=debug
        echo.
        echo # Vite dev proxy targets
        echo VITE_CORE_API_TARGET=http://localhost:4000
        echo VITE_KYC_API_TARGET=http://localhost:4001
        echo.
        echo # IPFS Configuration
        echo IPFS_MODE=mock
        echo ALLOW_IPFS_MOCK_FALLBACK=true
        echo LOCAL_IPFS_API_URL=http://127.0.0.1:5001
        echo PINATA_JWT=
        echo.
        echo # Blockchain Configuration (Optional^)
        echo RPC_URL=https://eth-sepolia.g.alchemy.com/v2/demo-key
        echo CHAIN_PRIVATE_KEY=your-private-key-here
        echo REGISTRY_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000
        echo.
        echo # OTP Configuration
        echo OTP_MODE=mock
        echo TWILIO_ACCOUNT_SID=your-twilio-sid
        echo TWILIO_AUTH_TOKEN=your-twilio-token
        echo TWILIO_PHONE_NUMBER=+1234567890
        echo.
        echo # Azure Translator (Optional - for i18n^)
        echo AZURE_TRANSLATOR_KEY=your-azure-translator-key
        echo AZURE_TRANSLATOR_REGION=centralindia
        echo AZURE_TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com
        echo I18N_SOURCE_LANGUAGE=en
    ) > suraksha\.env
    echo %GREEN%[OK] Created suraksha\.env%NC%
) else (
    echo %GREEN%[OK] suraksha\.env already exists%NC%
)

REM Create .env for authority-app/server
if not exist "authority-app\server\.env" (
    echo %YELLOW%[!] Creating authority-app\server\.env file%NC%
    (
        echo # Authority Server Configuration
        echo PORT=4003
        echo MONGO_URI=mongodb://127.0.0.1:27017
        echo MONGO_DB_NAME=suraksha_authority
        echo APP_SECRET=replace-with-strong-random-secret
        echo LOG_LEVEL=debug
    ) > authority-app\server\.env
    echo %GREEN%[OK] Created authority-app\server\.env%NC%
)

echo.
echo %BLUE%[!] Review and update .env files with your actual credentials:%NC%
echo    - suraksha\.env
echo    - authority-app\server\.env
echo.

REM ###############################################################################
REM 3. INSTALL DEPENDENCIES
REM ###############################################################################

echo %BLUE%Step 3: Installing Dependencies%NC%
echo %BLUE%========================================%NC%
echo.

echo %BLUE%Installing suraksha dependencies...%NC%
cd suraksha
call npm install
if errorlevel 1 (
    echo %RED%[X] Failed to install suraksha dependencies%NC%
    exit /b 1
)
echo %GREEN%[OK] Suraksha dependencies installed%NC%
cd ..

echo.
echo %BLUE%Installing authority-app\client dependencies...%NC%
cd authority-app\client
call npm install
if errorlevel 1 (
    echo %RED%[X] Failed to install authority-app client dependencies%NC%
    exit /b 1
)
echo %GREEN%[OK] Authority app client dependencies installed%NC%
cd ..\..

echo.
echo %BLUE%Installing authority-app\server dependencies...%NC%
cd authority-app\server
call npm install
if errorlevel 1 (
    echo %RED%[X] Failed to install authority-app server dependencies%NC%
    exit /b 1
)
echo %GREEN%[OK] Authority app server dependencies installed%NC%
cd ..\..

echo.

REM ###############################################################################
REM 4. CREATE NECESSARY DIRECTORIES
REM ###############################################################################

echo %BLUE%Step 4: Creating Necessary Directories%NC%
echo %BLUE%========================================%NC%

if not exist "suraksha\server\storage\mock-ipfs" mkdir "suraksha\server\storage\mock-ipfs"
if not exist "suraksha\logs" mkdir "suraksha\logs"
if not exist "authority-app\server\logs" mkdir "authority-app\server\logs"
if not exist ".mongodb" mkdir ".mongodb"

echo %GREEN%[OK] Created required directories%NC%
echo.

REM ###############################################################################
REM 5. SUMMARY AND NEXT STEPS
REM ###############################################################################

echo %BLUE%========================================%NC%
echo %BLUE%Setup Complete! [OK]%NC%
echo %BLUE%========================================%NC%
echo.

echo %BLUE%Project Structure:%NC%
echo   * suraksha\          - Main tourist safety app (Frontend + Backend^)
echo   * authority-app\     - Authority dashboard (Frontend + Backend^)
echo.

echo %BLUE%Services to Run (in separate terminals^):%NC%
echo.
echo   Terminal 1 - Suraksha Frontend (Vite Dev^):
echo     cd suraksha ^&^& npm run dev
echo.
echo   Terminal 2 - Suraksha Backend (Node.js^):
echo     cd suraksha ^&^& npm run server
echo.
echo   Terminal 3 - Authority App Frontend (Vite Dev^):
echo     cd authority-app\client ^&^& npm run dev
echo.
echo   Terminal 4 - Authority App Backend (Node.js^):
echo     cd authority-app\server ^&^& npm run dev
echo.

echo %YELLOW%IMPORTANT - Before Running Services:%NC%
echo.
echo 1. [!] Verify MongoDB is running:
echo      * Local: Open Command Prompt and run: mongod
echo      * Remote: Update MONGO_URI in .env files
echo      * Docker: docker run -d -p 27017:27017 --name mongodb mongo
echo.
echo 2. [!] Update .env files with your credentials:
echo      * suraksha\.env
echo      * authority-app\server\.env
echo.
echo 3. [!] For OTP functionality:
echo      * Set OTP_MODE=mock (default, for testing^)
echo      * For production: Set OTP_MODE=twilio + add Twilio credentials
echo.
echo 4. [!] Optional services:
echo      * IPFS: Set IPFS_MODE=local, pinata, or mock
echo      * Blockchain: Add RPC_URL and contract details
echo      * Azure Translator: Add API key for i18n
echo.

echo %BLUE%API Endpoints:%NC%
echo   * Suraksha API:       http://localhost:4001
echo   * Suraksha App:       http://localhost:5173 (Vite dev^)
echo   * Authority API:      http://localhost:4003
echo   * Authority App:      http://localhost:5174 (Vite dev^)
echo.

echo %BLUE%Quick Start Command (run from project root^):%NC%
echo   .\start-dev.ps1
echo.

echo %BLUE%Documentation:%NC%
echo   * OTP Setup: See OTP_IMPLEMENTATION.md
echo   * Blockchain: See contracts\TouristKYCRegistry.sol
echo.

echo %GREEN%Happy coding! [OK]%NC%
echo.

pause
