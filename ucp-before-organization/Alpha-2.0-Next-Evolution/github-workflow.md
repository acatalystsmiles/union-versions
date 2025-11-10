# GitHub Update Workflow - Quick Reference

## 🔄 After Making Changes in Claude Code

**Step 1: Navigate to Project**
```bash
cd "C:\Users\ttaylor\Documents\Claude Code Demo\Alpha-2.0-Next-Evolution"
```

**Step 2: Stage Your Changes**
```bash
git add .
# This tells git "I want to save ALL my changes"
```

**Step 3: Commit (Save with Description)**
```bash
git commit -m "Brief description of what you changed"
# Examples:
# git commit -m "Added new user authentication feature"
# git commit -m "Fixed bug in voting analysis"
# git commit -m "Updated security headers configuration"
```

**Step 4: Push to GitHub**
```bash
git push
# This uploads your changes to GitHub
```

## 🎯 Real Example Workflow

```bash
# Navigate to project
cd "C:\Users\ttaylor\Documents\Claude Code Demo\Alpha-2.0-Next-Evolution"

# Check what changed
git status

# Add all changes
git add .

# Commit with message
git commit -m "Enhanced rate limiting and added new API endpoints"

# Push to GitHub
git push
```

## ⚡ Quick Commands

**See what's different:**
```bash
git status          # What files changed?
git diff           # Show exact changes
```

**Undo mistakes (if needed):**
```bash
git checkout -- filename.js    # Undo changes to one file
git reset --hard               # Undo ALL uncommitted changes (careful!)
```

## 📝 Good Commit Message Examples

✅ **Good:**
- "Add privacy consent management system"
- "Fix security vulnerability in API key validation"
- "Update database schema for campaign finance data"
- "Improve 3D visualization performance"

❌ **Avoid:**
- "stuff"
- "changes" 
- "fix"
- "update"

## 🔍 Checking GitHub

After pushing, visit: https://github.com/acatalystsmiles/union-civic-platform

You should see:
- Your latest commit message
- Updated file timestamps
- New/modified files highlighted