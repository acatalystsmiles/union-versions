@echo off
REM 🏛️ Union Democratic Platform Alpha 1.0 - Development Utilities
REM Quick development tools for professional democratic platform

echo 🏛️ Union Democratic Platform Alpha 1.0 - Development Utilities
echo ============================================================
echo.

REM Color codes for Windows batch
set GREEN=[92m
set BLUE=[94m
set YELLOW=[93m
set RED=[91m
set NC=[0m

:menu
echo %BLUE%Available Development Utilities:%NC%
echo.
echo %GREEN%1.%NC% 🚀 Quick Start (Open Union Core System)
echo %GREEN%2.%NC% 🧪 Run All Tests
echo %GREEN%3.%NC% ♿ Run Accessibility Tests Only  
echo %GREEN%4.%NC% ⚡ Run Performance Tests Only
echo %GREEN%5.%NC% 🎨 Run UI Design Tests Only
echo %GREEN%6.%NC% 👀 Run Visual Regression Tests Only
echo %GREEN%7.%NC% 📊 Generate Test Coverage Report
echo %GREEN%8.%NC% 🌐 Start Local Development Server
echo %GREEN%9.%NC% 🔧 Install/Update Dependencies
echo %GREEN%10.%NC% 📦 Build for Production
echo %GREEN%11.%NC% 🚀 Deploy to Web Server
echo %GREEN%12.%NC% 📋 System Health Check
echo %GREEN%13.%NC% 🧹 Clean Build Files
echo %GREEN%0.%NC% ❌ Exit
echo.

set /p choice="Enter your choice (0-13): "

if "%choice%"=="1" goto quickstart
if "%choice%"=="2" goto runtests
if "%choice%"=="3" goto accessibility
if "%choice%"=="4" goto performance
if "%choice%"=="5" goto uidesign
if "%choice%"=="6" goto visual
if "%choice%"=="7" goto coverage
if "%choice%"=="8" goto devserver
if "%choice%"=="9" goto dependencies
if "%choice%"=="10" goto build
if "%choice%"=="11" goto deploy
if "%choice%"=="12" goto healthcheck
if "%choice%"=="13" goto clean
if "%choice%"=="0" goto exit

echo %RED%Invalid choice. Please try again.%NC%
pause
goto menu

:quickstart
echo %BLUE%🚀 Opening Union Core System...%NC%
start "Union Democratic Platform" "Union - Core System.html"
echo %GREEN%✅ Democratic platform opened in default browser%NC%
pause
goto menu

:runtests
echo %BLUE%🧪 Running all professional UI tests...%NC%
if exist "package.json" (
    if exist "node_modules" (
        npm test
    ) else (
        echo %YELLOW%📦 Installing dependencies first...%NC%
        npm install
        npm test
    )
) else (
    echo %RED%❌ No package.json found. Run option 9 to install dependencies.%NC%
)
pause
goto menu

:accessibility
echo %BLUE%♿ Running accessibility tests...%NC%
if exist "package.json" (
    npm run test:accessibility
) else (
    echo %RED%❌ No package.json found. Accessibility tests require npm setup.%NC%
)
pause
goto menu

:performance
echo %BLUE%⚡ Running performance tests...%NC%
if exist "package.json" (
    npm run test:performance
) else (
    echo %RED%❌ No package.json found. Performance tests require npm setup.%NC%
)
pause
goto menu

:uidesign
echo %BLUE%🎨 Running UI design tests...%NC%
if exist "package.json" (
    npm run test:ui-design
) else (
    echo %RED%❌ No package.json found. UI design tests require npm setup.%NC%
)
pause
goto menu

:visual
echo %BLUE%👀 Running visual regression tests...%NC%
if exist "package.json" (
    npm run test:visual
) else (
    echo %RED%❌ No package.json found. Visual tests require npm setup.%NC%
)
pause
goto menu

:coverage
echo %BLUE%📊 Generating test coverage report...%NC%
if exist "package.json" (
    npm run test:coverage
    echo %GREEN%✅ Coverage report generated in test-results/coverage/%NC%
    start test-results\coverage\index.html
) else (
    echo %RED%❌ No package.json found. Coverage requires npm setup.%NC%
)
pause
goto menu

:devserver
echo %BLUE%🌐 Starting local development server...%NC%
echo %YELLOW%Note: This will start a simple HTTP server for development%NC%
echo %YELLOW%Access your platform at: http://localhost:8000%NC%
echo.
if exist "python" (
    python -m http.server 8000
) else (
    if exist "node" (
        npx http-server -p 8000 -o
    ) else (
        echo %RED%❌ No Python or Node.js found. Please install one to run dev server.%NC%
        echo %YELLOW%Alternative: Open Union - Core System.html directly in browser%NC%
    )
)
pause
goto menu

:dependencies
echo %BLUE%🔧 Installing/updating dependencies...%NC%
if exist "package.json" (
    echo %YELLOW%Installing npm dependencies...%NC%
    npm install
    echo %GREEN%✅ Dependencies installed successfully%NC%
) else (
    echo %YELLOW%Creating package.json for Alpha 1.0...%NC%
    npm init -y
    npm install --save-dev playwright @axe-core/playwright playwright-lighthouse
    echo %GREEN%✅ Basic testing dependencies installed%NC%
)
pause
goto menu

:build
echo %BLUE%📦 Building for production...%NC%
if exist "deploy.sh" (
    echo %YELLOW%Running deployment script...%NC%
    bash deploy.sh
) else (
    echo %YELLOW%Creating production build manually...%NC%
    if not exist "dist" mkdir dist
    copy "Union - Core System.html" "dist\index.html"
    copy "union-professional-design.css" "dist\"
    xcopy "Union Development" "dist\Union Development\" /E /I /Y
    echo %GREEN%✅ Production build created in dist folder%NC%
)
pause
goto menu

:deploy
echo %BLUE%🚀 Deploying to web server...%NC%
if exist "deploy.sh" (
    bash deploy.sh
    echo %GREEN%✅ Deployment complete! Check dist folder for deployable files.%NC%
) else (
    echo %RED%❌ deploy.sh script not found%NC%
    echo %YELLOW%Run option 10 to build manually, then upload dist folder to your web server%NC%
)
pause
goto menu

:healthcheck
echo %BLUE%📋 Running system health check...%NC%
echo.
echo %YELLOW%Checking required files:%NC%
if exist "Union - Core System.html" (
    echo %GREEN%✅ Union - Core System.html%NC%
) else (
    echo %RED%❌ Union - Core System.html missing%NC%
)

if exist "union-professional-design.css" (
    echo %GREEN%✅ union-professional-design.css%NC%
) else (
    echo %RED%❌ union-professional-design.css missing%NC%
)

if exist "Union Development" (
    echo %GREEN%✅ Union Development folder%NC%
) else (
    echo %RED%❌ Union Development folder missing%NC%
)

if exist "README-ALPHA-1.0.md" (
    echo %GREEN%✅ README-ALPHA-1.0.md%NC%
) else (
    echo %RED%❌ README-ALPHA-1.0.md missing%NC%
)

echo.
echo %YELLOW%Checking optional development files:%NC%
if exist "package.json" (
    echo %GREEN%✅ package.json (testing enabled)%NC%
) else (
    echo %YELLOW%⚠️ package.json missing (tests unavailable)%NC%
)

if exist "playwright.config.js" (
    echo %GREEN%✅ playwright.config.js%NC%
) else (
    echo %YELLOW%⚠️ playwright.config.js missing%NC%
)

if exist "tests" (
    echo %GREEN%✅ tests folder%NC%
) else (
    echo %YELLOW%⚠️ tests folder missing%NC%
)

echo.
echo %YELLOW%Checking system requirements:%NC%
node --version >nul 2>&1 && (
    echo %GREEN%✅ Node.js installed%NC%
) || (
    echo %YELLOW%⚠️ Node.js not found (optional for basic usage)%NC%
)

npm --version >nul 2>&1 && (
    echo %GREEN%✅ npm available%NC%
) || (
    echo %YELLOW%⚠️ npm not found (required for testing)%NC%
)

git --version >nul 2>&1 && (
    echo %GREEN%✅ Git available%NC%
) || (
    echo %YELLOW%⚠️ Git not found (optional)%NC%
)

echo.
echo %GREEN%Health check complete!%NC%
pause
goto menu

:clean
echo %BLUE%🧹 Cleaning build files...%NC%
if exist "dist" (
    rmdir /s /q "dist"
    echo %GREEN%✅ Removed dist folder%NC%
)
if exist "test-results" (
    rmdir /s /q "test-results"
    echo %GREEN%✅ Removed test-results folder%NC%
)
if exist "playwright-report" (
    rmdir /s /q "playwright-report"
    echo %GREEN%✅ Removed playwright-report folder%NC%
)
if exist "node_modules" (
    echo %YELLOW%Remove node_modules folder? This will require reinstalling dependencies.%NC%
    set /p confirm="Type 'yes' to confirm: "
    if "%confirm%"=="yes" (
        rmdir /s /q "node_modules"
        echo %GREEN%✅ Removed node_modules folder%NC%
    ) else (
        echo %YELLOW%Keeping node_modules folder%NC%
    )
)
echo %GREEN%✅ Cleanup complete!%NC%
pause
goto menu

:exit
echo.
echo %GREEN%🏛️ Thank you for using Union Democratic Platform development tools!%NC%
echo %BLUE%Your professional democratic platform is ready to change the world! ✨%NC%
echo.
pause
exit /b

REM Development utility functions
:check_requirements
REM Function to verify system requirements
exit /b

:create_shortcuts
REM Function to create desktop shortcuts
exit /b