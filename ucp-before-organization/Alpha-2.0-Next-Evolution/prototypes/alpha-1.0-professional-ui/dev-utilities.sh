#!/bin/bash

# 🏛️ Union Democratic Platform Alpha 1.0 - Development Utilities
# Cross-platform development tools for professional democratic platform

echo "🏛️ Union Democratic Platform Alpha 1.0 - Development Utilities"
echo "============================================================"
echo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

print_menu() {
    echo -e "${BLUE}Available Development Utilities:${NC}"
    echo
    echo -e "${GREEN}1.${NC} 🚀 Quick Start (Open Union Core System)"
    echo -e "${GREEN}2.${NC} 🧪 Run All Tests"
    echo -e "${GREEN}3.${NC} ♿ Run Accessibility Tests Only"
    echo -e "${GREEN}4.${NC} ⚡ Run Performance Tests Only"
    echo -e "${GREEN}5.${NC} 🎨 Run UI Design Tests Only"
    echo -e "${GREEN}6.${NC} 👀 Run Visual Regression Tests Only"
    echo -e "${GREEN}7.${NC} 📊 Generate Test Coverage Report"
    echo -e "${GREEN}8.${NC} 🌐 Start Local Development Server"
    echo -e "${GREEN}9.${NC} 🔧 Install/Update Dependencies"
    echo -e "${GREEN}10.${NC} 📦 Build for Production"
    echo -e "${GREEN}11.${NC} 🚀 Deploy to Web Server"
    echo -e "${GREEN}12.${NC} 📋 System Health Check"
    echo -e "${GREEN}13.${NC} 🧹 Clean Build Files"
    echo -e "${GREEN}14.${NC} 📱 Generate PWA Manifest"
    echo -e "${GREEN}15.${NC} 🔍 Run Security Audit"
    echo -e "${GREEN}0.${NC} ❌ Exit"
    echo
}

quick_start() {
    echo -e "${BLUE}🚀 Opening Union Core System...${NC}"
    
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        open "Union - Core System.html"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        if command -v xdg-open &> /dev/null; then
            xdg-open "Union - Core System.html"
        elif command -v firefox &> /dev/null; then
            firefox "Union - Core System.html" &
        else
            echo -e "${YELLOW}Please open 'Union - Core System.html' manually in your browser${NC}"
        fi
    elif [[ "$OSTYPE" == "cygwin"* ]] || [[ "$OSTYPE" == "msys"* ]] || [[ "$OSTYPE" == "win32"* ]]; then
        # Windows (Git Bash, Cygwin, etc.)
        start "Union - Core System.html"
    else
        echo -e "${YELLOW}Please open 'Union - Core System.html' manually in your browser${NC}"
    fi
    
    echo -e "${GREEN}✅ Democratic platform opened in default browser${NC}"
}

run_tests() {
    echo -e "${BLUE}🧪 Running all professional UI tests...${NC}"
    
    if [[ -f "package.json" ]]; then
        if [[ ! -d "node_modules" ]]; then
            echo -e "${YELLOW}📦 Installing dependencies first...${NC}"
            npm install
        fi
        
        echo -e "${BLUE}Running comprehensive test suite...${NC}"
        npm test
        
        if [[ $? -eq 0 ]]; then
            echo -e "${GREEN}✅ All tests passed successfully!${NC}"
        else
            echo -e "${YELLOW}⚠️ Some tests may have warnings. Check results above.${NC}"
        fi
    else
        echo -e "${RED}❌ No package.json found. Run option 9 to install dependencies.${NC}"
    fi
}

run_accessibility_tests() {
    echo -e "${BLUE}♿ Running accessibility tests...${NC}"
    
    if [[ -f "package.json" ]]; then
        npm run test:accessibility
    else
        echo -e "${RED}❌ No package.json found. Accessibility tests require npm setup.${NC}"
    fi
}

run_performance_tests() {
    echo -e "${BLUE}⚡ Running performance tests...${NC}"
    
    if [[ -f "package.json" ]]; then
        npm run test:performance
    else
        echo -e "${RED}❌ No package.json found. Performance tests require npm setup.${NC}"
    fi
}

run_ui_design_tests() {
    echo -e "${BLUE}🎨 Running UI design tests...${NC}"
    
    if [[ -f "package.json" ]]; then
        npm run test:ui-design
    else
        echo -e "${RED}❌ No package.json found. UI design tests require npm setup.${NC}"
    fi
}

run_visual_tests() {
    echo -e "${BLUE}👀 Running visual regression tests...${NC}"
    
    if [[ -f "package.json" ]]; then
        npm run test:visual
    else
        echo -e "${RED}❌ No package.json found. Visual tests require npm setup.${NC}"
    fi
}

generate_coverage() {
    echo -e "${BLUE}📊 Generating test coverage report...${NC}"
    
    if [[ -f "package.json" ]]; then
        npm run test:coverage
        
        if [[ -f "test-results/coverage/index.html" ]]; then
            echo -e "${GREEN}✅ Coverage report generated${NC}"
            echo -e "${BLUE}Opening coverage report...${NC}"
            
            if [[ "$OSTYPE" == "darwin"* ]]; then
                open "test-results/coverage/index.html"
            elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
                xdg-open "test-results/coverage/index.html" &
            else
                echo -e "${YELLOW}Open test-results/coverage/index.html to view coverage report${NC}"
            fi
        fi
    else
        echo -e "${RED}❌ No package.json found. Coverage requires npm setup.${NC}"
    fi
}

start_dev_server() {
    echo -e "${BLUE}🌐 Starting local development server...${NC}"
    echo -e "${YELLOW}Access your platform at: http://localhost:8000${NC}"
    echo -e "${YELLOW}Press Ctrl+C to stop the server${NC}"
    echo
    
    if command -v python3 &> /dev/null; then
        python3 -m http.server 8000
    elif command -v python &> /dev/null; then
        python -m http.server 8000
    elif command -v node &> /dev/null; then
        npx http-server -p 8000 -o
    else
        echo -e "${RED}❌ No Python or Node.js found.${NC}"
        echo -e "${YELLOW}Alternative: Open Union - Core System.html directly in browser${NC}"
    fi
}

install_dependencies() {
    echo -e "${BLUE}🔧 Installing/updating dependencies...${NC}"
    
    if [[ -f "package.json" ]]; then
        echo -e "${YELLOW}Installing npm dependencies...${NC}"
        npm install
        echo -e "${GREEN}✅ Dependencies installed successfully${NC}"
    else
        echo -e "${YELLOW}Creating package.json for Alpha 1.0...${NC}"
        npm init -y
        
        echo -e "${YELLOW}Installing testing dependencies...${NC}"
        npm install --save-dev playwright @axe-core/playwright playwright-lighthouse
        
        echo -e "${GREEN}✅ Basic testing dependencies installed${NC}"
        echo -e "${BLUE}Run 'npx playwright install' to install browser binaries${NC}"
    fi
}

build_production() {
    echo -e "${BLUE}📦 Building for production...${NC}"
    
    if [[ -f "deploy.sh" ]]; then
        echo -e "${YELLOW}Running deployment script...${NC}"
        chmod +x deploy.sh
        ./deploy.sh
    else
        echo -e "${YELLOW}Creating production build manually...${NC}"
        
        mkdir -p dist
        cp "Union - Core System.html" "dist/index.html"
        cp "union-professional-design.css" "dist/"
        
        if [[ -d "Union Development" ]]; then
            cp -r "Union Development" "dist/"
        fi
        
        echo -e "${GREEN}✅ Production build created in dist folder${NC}"
    fi
}

deploy_to_server() {
    echo -e "${BLUE}🚀 Deploying to web server...${NC}"
    
    if [[ -f "deploy.sh" ]]; then
        chmod +x deploy.sh
        ./deploy.sh
        echo -e "${GREEN}✅ Deployment complete! Check dist folder for deployable files.${NC}"
    else
        echo -e "${RED}❌ deploy.sh script not found${NC}"
        echo -e "${YELLOW}Run option 10 to build manually, then upload dist folder to your web server${NC}"
    fi
}

health_check() {
    echo -e "${BLUE}📋 Running system health check...${NC}"
    echo
    
    echo -e "${YELLOW}Checking required files:${NC}"
    
    [[ -f "Union - Core System.html" ]] && echo -e "${GREEN}✅ Union - Core System.html${NC}" || echo -e "${RED}❌ Union - Core System.html missing${NC}"
    [[ -f "union-professional-design.css" ]] && echo -e "${GREEN}✅ union-professional-design.css${NC}" || echo -e "${RED}❌ union-professional-design.css missing${NC}"
    [[ -d "Union Development" ]] && echo -e "${GREEN}✅ Union Development folder${NC}" || echo -e "${RED}❌ Union Development folder missing${NC}"
    [[ -f "README-ALPHA-1.0.md" ]] && echo -e "${GREEN}✅ README-ALPHA-1.0.md${NC}" || echo -e "${RED}❌ README-ALPHA-1.0.md missing${NC}"
    
    echo
    echo -e "${YELLOW}Checking optional development files:${NC}"
    
    [[ -f "package.json" ]] && echo -e "${GREEN}✅ package.json (testing enabled)${NC}" || echo -e "${YELLOW}⚠️ package.json missing (tests unavailable)${NC}"
    [[ -f "playwright.config.js" ]] && echo -e "${GREEN}✅ playwright.config.js${NC}" || echo -e "${YELLOW}⚠️ playwright.config.js missing${NC}"
    [[ -d "tests" ]] && echo -e "${GREEN}✅ tests folder${NC}" || echo -e "${YELLOW}⚠️ tests folder missing${NC}"
    
    echo
    echo -e "${YELLOW}Checking system requirements:${NC}"
    
    command -v node &> /dev/null && echo -e "${GREEN}✅ Node.js installed ($(node --version))${NC}" || echo -e "${YELLOW}⚠️ Node.js not found (optional for basic usage)${NC}"
    command -v npm &> /dev/null && echo -e "${GREEN}✅ npm available ($(npm --version))${NC}" || echo -e "${YELLOW}⚠️ npm not found (required for testing)${NC}"
    command -v git &> /dev/null && echo -e "${GREEN}✅ Git available ($(git --version | head -n1))${NC}" || echo -e "${YELLOW}⚠️ Git not found (optional)${NC}"
    
    echo
    echo -e "${GREEN}Health check complete!${NC}"
}

clean_build_files() {
    echo -e "${BLUE}🧹 Cleaning build files...${NC}"
    
    [[ -d "dist" ]] && rm -rf "dist" && echo -e "${GREEN}✅ Removed dist folder${NC}"
    [[ -d "test-results" ]] && rm -rf "test-results" && echo -e "${GREEN}✅ Removed test-results folder${NC}"
    [[ -d "playwright-report" ]] && rm -rf "playwright-report" && echo -e "${GREEN}✅ Removed playwright-report folder${NC}"
    
    if [[ -d "node_modules" ]]; then
        echo -e "${YELLOW}Remove node_modules folder? This will require reinstalling dependencies.${NC}"
        read -p "Type 'yes' to confirm: " confirm
        if [[ "$confirm" == "yes" ]]; then
            rm -rf "node_modules"
            echo -e "${GREEN}✅ Removed node_modules folder${NC}"
        else
            echo -e "${YELLOW}Keeping node_modules folder${NC}"
        fi
    fi
    
    echo -e "${GREEN}✅ Cleanup complete!${NC}"
}

generate_pwa_manifest() {
    echo -e "${BLUE}📱 Generating PWA manifest...${NC}"
    
    cat > "manifest.json" << 'EOF'
{
  "name": "Union Democratic Platform",
  "short_name": "Union Democracy",
  "description": "Professional democratic participation platform",
  "version": "1.0.0",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#667eea",
  "theme_color": "#667eea",
  "orientation": "portrait-primary",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png", 
      "sizes": "512x512",
      "type": "image/png"
    }
  ],
  "categories": ["government", "productivity", "social"],
  "screenshots": [
    {
      "src": "/screenshot-desktop.png",
      "sizes": "1280x720",
      "type": "image/png",
      "form_factor": "wide"
    },
    {
      "src": "/screenshot-mobile.png", 
      "sizes": "375x667",
      "type": "image/png",
      "form_factor": "narrow"
    }
  ]
}
EOF
    
    echo -e "${GREEN}✅ PWA manifest.json generated${NC}"
    echo -e "${YELLOW}Note: Add app icons (icon-192.png, icon-512.png) and screenshots for full PWA support${NC}"
}

security_audit() {
    echo -e "${BLUE}🔍 Running security audit...${NC}"
    
    if command -v npm &> /dev/null && [[ -f "package.json" ]]; then
        npm audit
        echo -e "${GREEN}✅ Security audit completed${NC}"
    else
        echo -e "${YELLOW}⚠️ npm not available. Running basic security checks...${NC}"
        
        echo -e "${BLUE}Checking for sensitive files...${NC}"
        
        if [[ -f ".env" ]] || [[ -f ".env.local" ]]; then
            echo -e "${YELLOW}⚠️ Environment files found. Ensure they're not committed to version control.${NC}"
        fi
        
        if grep -r "password\|secret\|api_key" . --exclude-dir=node_modules --exclude-dir=.git >/dev/null 2>&1; then
            echo -e "${YELLOW}⚠️ Potential sensitive data found in files. Review manually.${NC}"
        else
            echo -e "${GREEN}✅ No obvious sensitive data found${NC}"
        fi
        
        echo -e "${GREEN}Basic security check completed${NC}"
    fi
}

# Main menu loop
while true; do
    print_menu
    
    read -p "Enter your choice (0-15): " choice
    
    case $choice in
        1) quick_start ;;
        2) run_tests ;;
        3) run_accessibility_tests ;;
        4) run_performance_tests ;;
        5) run_ui_design_tests ;;
        6) run_visual_tests ;;
        7) generate_coverage ;;
        8) start_dev_server ;;
        9) install_dependencies ;;
        10) build_production ;;
        11) deploy_to_server ;;
        12) health_check ;;
        13) clean_build_files ;;
        14) generate_pwa_manifest ;;
        15) security_audit ;;
        0) 
            echo
            echo -e "${GREEN}🏛️ Thank you for using Union Democratic Platform development tools!${NC}"
            echo -e "${BLUE}Your professional democratic platform is ready to change the world! ✨${NC}"
            echo
            exit 0
            ;;
        *)
            echo -e "${RED}Invalid choice. Please try again.${NC}"
            ;;
    esac
    
    echo
    read -p "Press Enter to continue..."
    echo
done