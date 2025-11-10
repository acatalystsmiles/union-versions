# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Type

This is an **Obsidian knowledge vault**, not a traditional software development codebase. It's designed for personal knowledge management, note-taking, and organizing information using markdown files.

## Technology Stack

- **Platform**: Obsidian (knowledge management application)
- **File Format**: Markdown (.md files)
- **Configuration**: JSON files for Obsidian settings and workspace
- **Integration**: Claude Code CLI (`.claude/` directory present)

## Working with This Vault

### File Operations
- Primary content consists of markdown files
- Use standard markdown syntax for formatting
- Internal links use `[[note-name]]` syntax for connecting related concepts
- Tags can be added using `#tag-name` syntax

### Key Directories
- `.obsidian/` - Obsidian application configuration and workspace settings
- `.claude/` - Claude Code CLI configuration

### Obsidian Features Enabled
The vault has most core Obsidian plugins enabled including:
- File explorer and global search
- Graph view for visualizing note relationships
- Backlinks and outgoing links
- Templates and daily notes
- Command palette and bookmarks

### No Traditional Development Commands
This vault does not have:
- Build scripts or package managers
- Test frameworks or linting tools  
- Compilation or bundling processes
- Traditional code architecture patterns

### Current State
- Newly created vault with minimal content
- Contains default Obsidian welcome file
- Workspace configured with split pane layout (editor + graph view)
- Claude Code integration configured with basic permissions