#!/usr/bin/env python3
"""
Union Platform File Reorganization Script
Reorganizes all files according to the new directory structure and naming conventions.
"""

import os
import shutil
import json
from datetime import datetime
from pathlib import Path
import re

class UnionReorganizer:
    def __init__(self, base_path):
        self.base_path = Path(base_path)
        self.reorganization_log = []

        # Define the new directory structure
        self.new_structure = {
            'CORE-PLATFORM': {
                'current': {
                    'union-v2.7-scandinavian-clean': [],
                    'union-v2.8-development': []
                },
                'archive': {
                    'union-v1.0-alpha-foundations': [],
                    'union-v2.0-interactive-era': []
                }
            },
            'BACKEND-INFRASTRUCTURE': {
                'data-integration': [],
                'real-time-systems': [],
                'database-design': []
            },
            'VISUALIZATION-ENGINES': {
                '3d-systems': [],
                'interaction-models': [],
                'integration-frameworks': []
            },
            'TESTING-VALIDATION': {
                'automated-testing': [],
                'user-testing': [],
                'reports': {'test-results': []}
            },
            'ANALYSIS-DOCUMENTATION': {
                'architectural-decisions': [],
                'design-systems': [],
                'user-experience': [],
                'technical-specifications': []
            },
            'DEPLOYMENT-OPERATIONS': {
                'environments': {
                    'development': [],
                    'staging': [],
                    'production': []
                },
                'configurations': [],
                'monitoring': []
            },
            'ITERATION-TRACKING': {
                'version-logs': [],
                'decision-points': [],
                'build-relationships': []
            },
            'KNOWLEDGE-GRAPH': {
                'obsidian-config': [],
                'linking-conventions': [],
                'templates': []
            }
        }

        # File categorization rules
        self.categorization_rules = [
            # Core Platform Files
            {
                'pattern': r'.*scandinavian.*\.html$',
                'destination': 'CORE-PLATFORM/current/union-v2.7-scandinavian-clean',
                'version': 'v2.7',
                'date': '2024-09-23'
            },
            {
                'pattern': r'.*museum.*\.html$',
                'destination': 'CORE-PLATFORM/current/union-v2.7-scandinavian-clean',
                'version': 'v2.7',
                'date': '2024-09-23'
            },
            {
                'pattern': r'.*alpha.*2\.5.*\.html$',
                'destination': 'CORE-PLATFORM/archive/union-v2.0-interactive-era',
                'version': 'v2.0-alpha2.5',
                'date': '2024-08-27'
            },
            {
                'pattern': r'.*advanced.*interactive.*\.html$',
                'destination': 'CORE-PLATFORM/archive/union-v2.0-interactive-era',
                'version': 'v2.0-advanced',
                'date': '2024-08-27'
            },

            # Backend Infrastructure
            {
                'pattern': r'.*data.*scrubbing.*integration.*\.md$',
                'destination': 'BACKEND-INFRASTRUCTURE/data-integration',
                'version': 'strategy',
                'date': '2024-08-28'
            },
            {
                'pattern': r'package\.json$',
                'destination': 'BACKEND-INFRASTRUCTURE/real-time-systems',
                'version': 'config',
                'date': '2024-09-03'
            },

            # Visualization Engines
            {
                'pattern': r'.*3D.*Galaxy.*\.html$',
                'destination': 'VISUALIZATION-ENGINES/3d-systems',
                'version': 'v1.0',
                'date': '2024-08-26'
            },
            {
                'pattern': r'.*Bridge.*Discovery.*\.html$',
                'destination': 'VISUALIZATION-ENGINES/interaction-models',
                'version': 'v1.0',
                'date': '2024-08-27'
            },
            {
                'pattern': r'.*Integration.*Bridge.*\.js$',
                'destination': 'VISUALIZATION-ENGINES/integration-frameworks',
                'version': 'v1.0',
                'date': '2024-08-27'
            },

            # Testing & Validation
            {
                'pattern': r'playwright\.config\.js$',
                'destination': 'TESTING-VALIDATION/automated-testing',
                'version': 'config',
                'date': '2024-08-27'
            },
            {
                'pattern': r'.*testing.*protocol.*\.md$',
                'destination': 'TESTING-VALIDATION/user-testing',
                'version': 'protocol',
                'date': '2024-09-23'
            },
            {
                'pattern': r'.*accessibility.*report.*\.md$',
                'destination': 'TESTING-VALIDATION/reports',
                'version': 'report',
                'date': '2024-09-23'
            },

            # Analysis & Documentation
            {
                'pattern': r'.*vision.*\.md$',
                'destination': 'ANALYSIS-DOCUMENTATION/architectural-decisions',
                'version': 'analysis',
                'date': '2024-08-26'
            },
            {
                'pattern': r'.*functionality.*audit.*\.md$',
                'destination': 'ANALYSIS-DOCUMENTATION/architectural-decisions',
                'version': 'audit',
                'date': '2024-09-24'
            },
            {
                'pattern': r'.*museum.*guide.*\.md$',
                'destination': 'ANALYSIS-DOCUMENTATION/user-experience',
                'version': 'guide',
                'date': '2024-09-23'
            },
            {
                'pattern': r'.*typography.*\.html$',
                'destination': 'ANALYSIS-DOCUMENTATION/design-systems',
                'version': 'system',
                'date': '2024-09-23'
            },

            # Special handling for prototypes
            {
                'pattern': r'prototypes/.*\.html$',
                'destination': 'VISUALIZATION-ENGINES/3d-systems',
                'version': 'prototype',
                'date': '2024-08-26'
            }
        ]

    def create_directory_structure(self):
        """Create the new directory structure"""
        print("🏗️ Creating new directory structure...")

        def create_dirs(structure, base_path):
            for key, value in structure.items():
                current_path = base_path / key
                current_path.mkdir(exist_ok=True)

                if isinstance(value, dict):
                    create_dirs(value, current_path)

        create_dirs(self.new_structure, self.base_path)
        print("✅ Directory structure created")

    def categorize_file(self, file_path):
        """Categorize a file based on its path and name"""
        file_str = str(file_path)

        for rule in self.categorization_rules:
            if re.search(rule['pattern'], file_str, re.IGNORECASE):
                return rule

        # Default categorization for uncategorized files
        if file_path.suffix == '.html':
            return {
                'destination': 'CORE-PLATFORM/archive/union-v1.0-alpha-foundations',
                'version': 'v1.0',
                'date': '2024-08-26'
            }
        elif file_path.suffix == '.md':
            return {
                'destination': 'ANALYSIS-DOCUMENTATION/technical-specifications',
                'version': 'doc',
                'date': '2024-09-01'
            }
        elif file_path.suffix in ['.js', '.json']:
            return {
                'destination': 'BACKEND-INFRASTRUCTURE/real-time-systems',
                'version': 'code',
                'date': '2024-08-27'
            }
        else:
            return {
                'destination': 'ANALYSIS-DOCUMENTATION/technical-specifications',
                'version': 'misc',
                'date': '2024-09-01'
            }

    def create_new_filename(self, old_path, category_info):
        """Create new filename following the naming convention"""
        old_name = old_path.stem
        extension = old_path.suffix
        date = category_info['date']
        version = category_info['version']

        # Clean the old name
        clean_name = re.sub(r'[^\w\-]', '-', old_name.lower())
        clean_name = re.sub(r'-+', '-', clean_name)
        clean_name = clean_name.strip('-')

        # Create new name
        if version not in clean_name:
            if version.startswith('v'):
                new_name = f"{date}_{clean_name}-{version}{extension}"
            else:
                new_name = f"{date}_{clean_name}-{version}{extension}"
        else:
            new_name = f"{date}_{clean_name}{extension}"

        return new_name

    def move_file(self, source_path, destination_dir, new_filename):
        """Move and rename a file"""
        dest_path = self.base_path / destination_dir / new_filename
        dest_path.parent.mkdir(parents=True, exist_ok=True)

        try:
            shutil.copy2(source_path, dest_path)
            self.reorganization_log.append({
                'action': 'moved',
                'source': str(source_path),
                'destination': str(dest_path),
                'success': True
            })
            print(f"✅ Moved: {source_path.name} → {destination_dir}/{new_filename}")
            return True
        except Exception as e:
            self.reorganization_log.append({
                'action': 'moved',
                'source': str(source_path),
                'destination': str(dest_path),
                'success': False,
                'error': str(e)
            })
            print(f"❌ Failed to move {source_path.name}: {e}")
            return False

    def add_inception_header(self, file_path, category_info):
        """Add inception header to markdown and HTML files"""
        if not file_path.suffix in ['.md', '.html']:
            return

        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # Check if header already exists
            if '---\ncreated:' in content or 'created: 20' in content:
                return

            # Create header
            header = f"""---
created: {category_info['date']}
version: {category_info['version']}
status: active-development
tags: [#reorganized, #{category_info['version'].replace('.', '-')}]
---

"""

            # Add header to file
            if file_path.suffix == '.md':
                new_content = header + content
            else:  # HTML
                # Insert after <head> tag
                if '<head>' in content:
                    head_pos = content.find('<head>') + 6
                    comment_header = f"<!--\n{header.strip()}\n-->\n"
                    new_content = content[:head_pos] + '\n' + comment_header + content[head_pos:]
                else:
                    new_content = f"<!--\n{header.strip()}\n-->\n" + content

            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(new_content)

            print(f"✅ Added header to: {file_path.name}")

        except Exception as e:
            print(f"❌ Failed to add header to {file_path.name}: {e}")

    def reorganize_files(self):
        """Main reorganization method"""
        print("🔄 Starting file reorganization...")

        # Get all files to reorganize
        files_to_process = []

        # Process specific directories
        directories_to_process = [
            'Union 2.7',
            'Alpha-2.0-Next-Evolution',
            'development-notes',
            'prototypes/union-development-archive',
            'testing-and-reports'
        ]

        for dir_name in directories_to_process:
            dir_path = self.base_path / dir_name
            if dir_path.exists():
                for file_path in dir_path.rglob('*'):
                    if file_path.is_file() and not file_path.name.startswith('.'):
                        files_to_process.append(file_path)

        # Also process root level files
        for item in self.base_path.iterdir():
            if item.is_file() and not item.name.startswith('.'):
                files_to_process.append(item)

        print(f"📁 Found {len(files_to_process)} files to process")

        # Process each file
        for file_path in files_to_process:
            if file_path.name in ['reorganize_files.py', 'REORGANIZATION_PLAN.md']:
                continue  # Skip our own files

            category_info = self.categorize_file(file_path)
            new_filename = self.create_new_filename(file_path, category_info)

            # Move file
            success = self.move_file(file_path, category_info['destination'], new_filename)

            if success:
                # Add inception header to new file
                new_file_path = self.base_path / category_info['destination'] / new_filename
                self.add_inception_header(new_file_path, category_info)

    def create_summary_report(self):
        """Create a summary report of the reorganization"""
        report_path = self.base_path / 'ITERATION-TRACKING' / 'version-logs' / f"{datetime.now().strftime('%Y-%m-%d')}_reorganization-summary.md"
        report_path.parent.mkdir(parents=True, exist_ok=True)

        successful_moves = [log for log in self.reorganization_log if log['success']]
        failed_moves = [log for log in self.reorganization_log if not log['success']]

        report_content = f"""---
created: {datetime.now().strftime('%Y-%m-%d')}
version: reorganization-v1.0
status: completed
tags: [#reorganization, #file-structure, #iteration-tracking]
---

# Union Platform File Reorganization Summary

## 📊 Overview
- **Total Files Processed**: {len(self.reorganization_log)}
- **Successful Moves**: {len(successful_moves)}
- **Failed Moves**: {len(failed_moves)}
- **Success Rate**: {(len(successful_moves) / len(self.reorganization_log) * 100):.1f}%

## ✅ Successful Reorganizations

"""

        for log in successful_moves:
            source_name = Path(log['source']).name
            dest_path = Path(log['destination']).relative_to(self.base_path)
            report_content += f"- `{source_name}` → `{dest_path}`\n"

        if failed_moves:
            report_content += f"\n## ❌ Failed Moves ({len(failed_moves)})\n\n"
            for log in failed_moves:
                source_name = Path(log['source']).name
                report_content += f"- `{source_name}`: {log['error']}\n"

        report_content += f"""

## 🏗️ New Directory Structure Created

```
Union-Platform/
├── 🏛️ CORE-PLATFORM/
├── 🧠 BACKEND-INFRASTRUCTURE/
├── 🌌 VISUALIZATION-ENGINES/
├── 🧪 TESTING-VALIDATION/
├── 📋 ANALYSIS-DOCUMENTATION/
├── 🚀 DEPLOYMENT-OPERATIONS/
├── 🔄 ITERATION-TRACKING/
└── 📚 KNOWLEDGE-GRAPH/
```

## 📝 Naming Convention Applied

All files now follow: `YYYY-MM-DD_descriptive-name-with-version.extension`

## 🔗 Next Steps

1. Update README with new organizational logic
2. Configure Obsidian graph view settings
3. Create cross-reference links between related files
4. Set up GitHub workflows for future organization
5. Test navigation and discoverability

## 🧬 Evolution Context

This reorganization transforms Union Platform from chaotic file hunting to elegant knowledge navigation, setting the foundation for:
- Clear version lineage tracking
- Powerful knowledge graph visualization
- Efficient development workflows
- Future-ready organizational structure
"""

        with open(report_path, 'w', encoding='utf-8') as f:
            f.write(report_content)

        print(f"📊 Summary report created: {report_path}")

    def run(self):
        """Execute the complete reorganization"""
        print("🚀 Starting Union Platform File Reorganization")
        print("=" * 50)

        self.create_directory_structure()
        self.reorganize_files()
        self.create_summary_report()

        print("\n" + "=" * 50)
        print("✅ Reorganization Complete!")
        print(f"📊 Processed {len(self.reorganization_log)} files")
        print("📚 Ready for Obsidian graph view optimization")
        print("🔗 Next: Update README and create GitHub workflows")


if __name__ == "__main__":
    base_path = Path(__file__).parent
    reorganizer = UnionReorganizer(base_path)
    reorganizer.run()