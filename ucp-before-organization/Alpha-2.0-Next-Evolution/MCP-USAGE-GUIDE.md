# Union Civic Platform - MCP Servers Usage Guide

## Overview
This guide explains how to use the installed MCP servers with Union's civic platform.

## Installed Servers


### Pipedream
- **Description**: Access to 2,800+ APIs with 10,000+ tools for workflow automation
- **Capabilities**: API integrations, Workflow automation, Real-time notifications, Data synchronization
- **Command**: `npx @pipedream/mcp`


### Composio
- **Description**: 90+ tool integrations for AI agents with authentication
- **Capabilities**: AI agent tools, Authentication management, Tool orchestration, Real-time monitoring
- **Command**: `npx composio-mcp`
- **Environment**: COMPOSIO_API_KEY required

### Filesystem
- **Description**: Secure file operations with configurable access controls
- **Capabilities**: File operations, Directory access, Secure file management
- **Command**: `npx -y @modelcontextprotocol/server-filesystem /path/to/allowed/files`


### Git
- **Description**: Tools to read, search, and manipulate Git repositories
- **Capabilities**: Git operations, Repository search, Version control
- **Command**: `npx -y @modelcontextprotocol/server-git --repository /path/to/git/repo`


### Fetch
- **Description**: Web content fetching and conversion for efficient LLM usage
- **Capabilities**: Web content fetching, HTML to markdown conversion, Content extraction
- **Command**: `npx -y @modelcontextprotocol/server-fetch`



## Quick Start

### 1. Set Environment Variables
```bash
export COMPOSIO_API_KEY="your-composio-key"
export APIFY_API_TOKEN="your-apify-token"
export PIPEDREAM_TOKEN="your-pipedream-token"
```

### 2. Test Individual Servers
```bash
# Test Pipedream MCP
npx @pipedream/mcp

# Test Composio MCP
npx composio-mcp

# Test Apify MCP
npx @apify/mcp-server
```

### 3. Integrate with Union Platform
```javascript
import { MCPClient } from '@modelcontextprotocol/client';

// Initialize MCP clients for Union platform
const civicPlatform = new UnionCivicMCP({
  servers: {
    dataCollection: 'apify',
    validation: 'composio',
    engagement: 'pipedream'
  }
});

// Use in civic workflows
const result = await civicPlatform.processCivicUpdate({
  type: 'city_council_meeting',
  data: meetingData
});
```

## Union-Specific Workflows

### Civic Data Processing
```javascript
// Automated civic data pipeline
const pipeline = await civicPlatform.startWorkflow('civic-data-pipeline', {
  jurisdiction: 'Springfield',
  dataTypes: ['meetings', 'budgets', 'policies']
});
```

### Citizen Engagement
```javascript
// Handle citizen inquiries intelligently
const response = await civicPlatform.handleCitizenQuery({
  question: "When is the next city council meeting?",
  citizenId: "citizen_12345"
});
```

### Real-Time Monitoring
```javascript
// Monitor civic data sources continuously
civicPlatform.startRealTimeMonitoring({
  sources: ['government_websites', 'social_media', 'news'],
  alertThreshold: 'medium'
});
```

## Troubleshooting

### Common Issues
1. **API Key Not Set**: Ensure environment variables are properly configured
2. **Rate Limiting**: Free tiers have usage limits - monitor your usage
3. **Connection Timeout**: Check network connectivity and API status

### Getting Help
- Check server logs in `mcp-test-results/` directory
- Review workflow configurations in `mcp-workflows/` directory
- Consult individual server documentation for specific issues

## Next Steps
1. Add your API keys to activate full functionality
2. Test workflows with real civic data
3. Monitor performance and optimize as needed
4. Scale up to paid tiers as usage grows
