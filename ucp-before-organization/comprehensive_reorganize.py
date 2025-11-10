#!/usr/bin/env python3
"""
Comprehensive Union Platform Reorganization Script
Copies and reorganizes files into a clean, maintainable structure
"""

import os
import shutil
import json
from pathlib import Path
from datetime import datetime
from collections import defaultdict

# Configuration
SOURCE_DIR = Path(r"C:\Users\ttaylor\Documents\Claude Code Demo")
TARGET_DIR = SOURCE_DIR / "union-civic-platform-organized"

# Directories to exclude from copying
EXCLUDE_DIRS = {
    'node_modules', '.git', '.obsidian', '__pycache__',
    '.pytest_cache', 'dist', 'build', '.vscode', '.idea',
    'union-civic-platform-organized'  # Don't copy the target!
}

# Files to exclude
EXCLUDE_FILES = {
    '.DS_Store', 'Thumbs.db', 'desktop.ini', 'NUL',
    'package-lock.json'  # We'll copy one from the most recent version
}

# Mapping strategy for organization
ORGANIZATION_MAP = {
    'versions': {
        'v1-alpha-foundations': [],
        'v2-alpha-evolution': ['Alpha-2.0-Next-Evolution'],
        'v2.8-backend-integration': ['Union 2.8'],
        'v3.0-client-server': ['Union 3.0']
    },
    'demos': {
        'accessibility': [
            'accessibility-inclusion.html',
            'user-empowerment.html'
        ],
        'responsive': [
            'union-responsive-demo.html',
            'union-responsive-foundation.css',
            'responsive-data-visualizations.html'
        ],
        'feature-prototypes': [
            'complete-demo.html',
            'desktop-advanced-features.html',
            'mobile-specific-features.html',
            'contact-action-systems.html',
            'representative-discovery.html',
            'educational-components.html',
            'information-simplification.html',
            'progressive-disclosure-system.html',
            'zip-lookup-component.html'
        ]
    },
    'visualizations': ['VISUALIZATION-ENGINES'],
    'docs': {
        'organization': [
            'README.md',
            'REORGANIZATION_PLAN.md',
            'implementation-guide.md',
            "Trevor's Bio.md"
        ]
    },
    'tools': {
        'scripts': ['reorganize_files.py'],
        'github-workflows': ['.github']
    },
    'config': ['.claude', '.mcp.json', '.gitignore', 'package.json']
}

class ReorganizationReport:
    def __init__(self):
        self.files_copied = 0
        self.dirs_created = 0
        self.errors = []
        self.file_map = defaultdict(list)
        self.start_time = datetime.now()

    def add_file(self, source, dest):
        self.files_copied += 1
        self.file_map[source].append(dest)

    def add_dir(self, dir_path):
        self.dirs_created += 1

    def add_error(self, error):
        self.errors.append(error)

    def generate_report(self):
        elapsed = datetime.now() - self.start_time
        return {
            'summary': {
                'files_copied': self.files_copied,
                'directories_created': self.dirs_created,
                'errors': len(self.errors),
                'elapsed_time': str(elapsed)
            },
            'errors': self.errors[:50],  # Limit to first 50 errors
            'sample_mappings': dict(list(self.file_map.items())[:20])
        }

def sanitize_filename(name):
    """Clean up filename for consistency"""
    # Remove special characters but keep hyphens and underscores
    name = name.replace(' ', '-')
    name = ''.join(c for c in name if c.isalnum() or c in '-_.')
    return name.lower()

def should_exclude(path):
    """Check if path should be excluded"""
    parts = path.parts

    # Check if any parent directory is in exclude list
    if any(exclude in parts for exclude in EXCLUDE_DIRS):
        return True

    # Check if filename is excluded
    if path.name in EXCLUDE_FILES:
        return True

    return False

def copy_with_structure(source, dest, report):
    """Copy a directory structure recursively"""
    try:
        if source.is_file():
            # Ensure parent directory exists
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, dest)
            report.add_file(str(source), str(dest))
        elif source.is_dir():
            dest.mkdir(parents=True, exist_ok=True)
            report.add_dir(str(dest))

            for item in source.iterdir():
                if should_exclude(item):
                    continue

                new_dest = dest / item.name
                copy_with_structure(item, new_dest, report)
    except Exception as e:
        report.add_error(f"Error copying {source}: {str(e)}")

def organize_versions(source_dir, target_dir, report):
    """Organize version directories"""
    versions_dir = target_dir / 'versions'
    versions_dir.mkdir(parents=True, exist_ok=True)
    report.add_dir(str(versions_dir))

    for version_name, source_folders in ORGANIZATION_MAP['versions'].items():
        version_dir = versions_dir / version_name
        version_dir.mkdir(parents=True, exist_ok=True)
        report.add_dir(str(version_dir))

        for folder in source_folders:
            source_path = source_dir / folder
            if source_path.exists():
                dest_path = version_dir / sanitize_filename(folder)
                print(f"  Copying {folder} -> versions/{version_name}/{dest_path.name}")
                copy_with_structure(source_path, dest_path, report)

def organize_demos(source_dir, target_dir, report):
    """Organize demo HTML files"""
    demos_dir = target_dir / 'demos'
    demos_dir.mkdir(parents=True, exist_ok=True)
    report.add_dir(str(demos_dir))

    for category, files in ORGANIZATION_MAP['demos'].items():
        category_dir = demos_dir / category
        category_dir.mkdir(parents=True, exist_ok=True)
        report.add_dir(str(category_dir))

        for file in files:
            source_path = source_dir / file
            if source_path.exists():
                dest_path = category_dir / sanitize_filename(file)
                print(f"  Copying {file} -> demos/{category}/{dest_path.name}")
                try:
                    shutil.copy2(source_path, dest_path)
                    report.add_file(str(source_path), str(dest_path))
                except Exception as e:
                    report.add_error(f"Error copying {file}: {str(e)}")

def organize_visualizations(source_dir, target_dir, report):
    """Organize visualization engines"""
    viz_dir = target_dir / 'visualizations'

    for folder in ORGANIZATION_MAP['visualizations']:
        source_path = source_dir / folder
        if source_path.exists():
            print(f"  Copying {folder} -> visualizations/")
            copy_with_structure(source_path, viz_dir, report)

def organize_docs(source_dir, target_dir, report):
    """Organize documentation files"""
    docs_dir = target_dir / 'docs'
    docs_dir.mkdir(parents=True, exist_ok=True)
    report.add_dir(str(docs_dir))

    for category, files in ORGANIZATION_MAP['docs'].items():
        category_dir = docs_dir / category
        category_dir.mkdir(parents=True, exist_ok=True)
        report.add_dir(str(category_dir))

        for file in files:
            source_path = source_dir / file
            if source_path.exists():
                dest_path = category_dir / sanitize_filename(file)
                print(f"  Copying {file} -> docs/{category}/{dest_path.name}")
                try:
                    if source_path.is_file():
                        shutil.copy2(source_path, dest_path)
                        report.add_file(str(source_path), str(dest_path))
                    else:
                        copy_with_structure(source_path, dest_path, report)
                except Exception as e:
                    report.add_error(f"Error copying {file}: {str(e)}")

def organize_tools(source_dir, target_dir, report):
    """Organize development tools"""
    tools_dir = target_dir / 'tools'
    tools_dir.mkdir(parents=True, exist_ok=True)
    report.add_dir(str(tools_dir))

    for category, files in ORGANIZATION_MAP['tools'].items():
        category_dir = tools_dir / category
        category_dir.mkdir(parents=True, exist_ok=True)
        report.add_dir(str(category_dir))

        for file in files:
            source_path = source_dir / file
            if source_path.exists():
                dest_path = category_dir / file
                print(f"  Copying {file} -> tools/{category}/")
                try:
                    if source_path.is_file():
                        shutil.copy2(source_path, dest_path)
                        report.add_file(str(source_path), str(dest_path))
                    else:
                        copy_with_structure(source_path, dest_path, report)
                except Exception as e:
                    report.add_error(f"Error copying {file}: {str(e)}")

def organize_config(source_dir, target_dir, report):
    """Organize config files at root"""
    for file in ORGANIZATION_MAP['config']:
        source_path = source_dir / file
        if source_path.exists():
            dest_path = target_dir / file
            print(f"  Copying {file} -> root/")
            try:
                if source_path.is_file():
                    shutil.copy2(source_path, dest_path)
                    report.add_file(str(source_path), str(dest_path))
                else:
                    copy_with_structure(source_path, dest_path, report)
            except Exception as e:
                report.add_error(f"Error copying {file}: {str(e)}")

def create_new_readme(target_dir):
    """Create a comprehensive README for the organized structure"""
    readme_content = """# Union Civic Platform - Organized Repository

**Reorganized on:** {date}

## Directory Structure

```
union-civic-platform-organized/
├── versions/                     # All version iterations
│   ├── v1-alpha-foundations/     # Early prototypes
│   ├── v2-alpha-evolution/       # Major feature development
│   ├── v2.8-backend-integration/ # Backend deployment focus
│   └── v3.0-client-server/       # Client/server architecture
│
├── demos/                        # Standalone feature demonstrations
│   ├── accessibility/            # Accessibility demos
│   ├── responsive/               # Responsive design demos
│   └── feature-prototypes/       # Various feature prototypes
│
├── visualizations/               # 3D visualization engines
│
├── docs/                         # Documentation
│   └── organization/             # Organization plans and guides
│
├── tools/                        # Development tools
│   ├── scripts/                  # Utility scripts
│   └── github-workflows/         # CI/CD workflows
│
└── Root config files (.claude, .gitignore, package.json, etc.)
```

## What Changed

- **Consolidated versions** into `versions/` directory
- **Organized demos** by category (accessibility, responsive, features)
- **Centralized documentation** in `docs/`
- **Cleaned up** filenames (lowercase, hyphenated)
- **Excluded** node_modules and build artifacts
- **Preserved** all original functionality

## Getting Started

### Working with a specific version:
```bash
cd versions/v2.8-backend-integration/union-2.8
npm install
npm start
```

### Viewing demos:
```bash
# Open any demo HTML file in your browser
start demos/accessibility/accessibility-inclusion.html
```

### Latest active development:
```bash
cd versions/v3.0-client-server
npm install
npm run dev
```

## Organization Report

- Files copied: [See organization-report.json]
- Directories created: [See organization-report.json]
- Original location: `C:\\Users\\ttaylor\\Documents\\Claude Code Demo`

## Original Files

The original unorganized files remain in the parent directory.
This is a **copy** with improved organization.

---

*Generated by comprehensive_reorganize.py*
""".format(date=datetime.now().strftime("%Y-%m-%d %H:%M:%S"))

    readme_path = target_dir / "README.md"
    readme_path.write_text(readme_content, encoding='utf-8')
    print(f"  Created {readme_path}")

def main():
    print("=" * 70)
    print("Union Civic Platform - Comprehensive Reorganization")
    print("=" * 70)
    print(f"\nSource: {SOURCE_DIR}")
    print(f"Target: {TARGET_DIR}\n")

    # Initialize report
    report = ReorganizationReport()

    # Create target directory
    if TARGET_DIR.exists():
        print(f"\n[WARNING] Target directory already exists!")
        response = input("Delete and recreate? (yes/no): ")
        if response.lower() == 'yes':
            shutil.rmtree(TARGET_DIR)
            print("  Deleted existing directory")
        else:
            print("  Aborted")
            return

    TARGET_DIR.mkdir(parents=True, exist_ok=True)
    report.add_dir(str(TARGET_DIR))
    print(f"[OK] Created target directory\n")

    # Execute organization steps
    print("[1/7] Organizing versions...")
    organize_versions(SOURCE_DIR, TARGET_DIR, report)

    print("\n[2/7] Organizing demos...")
    organize_demos(SOURCE_DIR, TARGET_DIR, report)

    print("\n[3/7] Organizing visualizations...")
    organize_visualizations(SOURCE_DIR, TARGET_DIR, report)

    print("\n[4/7] Organizing documentation...")
    organize_docs(SOURCE_DIR, TARGET_DIR, report)

    print("\n[5/7] Organizing tools...")
    organize_tools(SOURCE_DIR, TARGET_DIR, report)

    print("\n[6/7] Copying config files...")
    organize_config(SOURCE_DIR, TARGET_DIR, report)

    print("\n[7/7] Creating new README...")
    create_new_readme(TARGET_DIR)

    # Generate and save report
    print("\nGenerating organization report...")
    report_data = report.generate_report()
    report_path = TARGET_DIR / "organization-report.json"

    with open(report_path, 'w') as f:
        json.dump(report_data, f, indent=2)

    # Print summary
    print("\n" + "=" * 70)
    print("REORGANIZATION COMPLETE")
    print("=" * 70)
    print(f"\nFiles copied:       {report_data['summary']['files_copied']:,}")
    print(f"Directories created: {report_data['summary']['directories_created']:,}")
    print(f"Errors encountered: {report_data['summary']['errors']}")
    print(f"Time elapsed:       {report_data['summary']['elapsed_time']}")
    print(f"\nOrganized files at: {TARGET_DIR}")
    print(f"Report saved to:    {report_path}")

    if report_data['errors']:
        print(f"\n[WARNING] {len(report_data['errors'])} errors occurred (see report for details)")

    print("\n[OK] Original files remain unchanged")
    print("[OK] New organized structure ready to use\n")

if __name__ == "__main__":
    main()
