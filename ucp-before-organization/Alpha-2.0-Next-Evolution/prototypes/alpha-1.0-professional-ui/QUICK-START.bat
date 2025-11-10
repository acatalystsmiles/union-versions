@echo off
echo.
echo 🏛️ Union Democratic Platform - Alpha 1.0 Professional UI
echo ========================================================
echo.
echo Quick Start Options:
echo.
echo [1] Open Professional Democratic Interface
echo [2] Install Testing Dependencies  
echo [3] Run Professional UI Tests
echo [4] View Documentation
echo [5] Exit
echo.
set /p choice="Enter your choice (1-5): "

if "%choice%"=="1" (
    echo.
    echo 🎨 Opening Professional Democratic Interface...
    start "" "Union - Core System.html"
    echo ✅ Professional interface opened in your default browser
    pause
    goto :start
)

if "%choice%"=="2" (
    echo.
    echo 📦 Installing testing dependencies...
    npm install
    echo ✅ Dependencies installed
    pause
    goto :start
)

if "%choice%"=="3" (
    echo.
    echo 🧪 Running professional UI tests...
    echo Choose test type:
    echo [a] All Tests
    echo [b] Accessibility Tests  
    echo [c] Performance Tests
    echo [d] Visual Tests
    echo [e] UI Analysis
    echo.
    set /p test_choice="Enter test choice (a-e): "
    
    if "%test_choice%"=="a" npm test
    if "%test_choice%"=="b" npm run test:accessibility
    if "%test_choice%"=="c" npm run test:performance
    if "%test_choice%"=="d" npm run test:visual
    if "%test_choice%"=="e" npm run ui:analyze
    
    pause
    goto :start
)

if "%choice%"=="4" (
    echo.
    echo 📚 Opening documentation...
    start "" "README-ALPHA-1.0.md"
    start "" "IMPLEMENTATION-GUIDE.md"
    start "" "README-ui-development.md"
    echo ✅ Documentation opened
    pause
    goto :start
)

if "%choice%"=="5" (
    echo.
    echo 👋 Thank you for using Union Democratic Platform Alpha 1.0!
    echo Your democratic platform looks professional! 🏛️✨
    exit /b
)

:start
cls
goto :start