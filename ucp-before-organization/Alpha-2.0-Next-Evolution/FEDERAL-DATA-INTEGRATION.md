# Union Civic Platform - Federal Data Integration System

## Overview
This comprehensive federal data integration system transforms Union Civic Platform into a powerful federal transparency tool using **100% FREE data sources**. The system provides enterprise-quality features while respecting rate limits and maintaining security best practices.

## 🚀 Quick Start

### 1. Load the System
Add these scripts to your Union Civic Platform HTML:

```html
<!-- Federal Data Integration Core -->
<script src="federal-data-integration.js"></script>
<script src="federal-data-cache.js"></script>
<script src="union-federal-integration.js"></script>
```

### 2. Configure API Keys
```javascript
// Configure free API keys (get from respective providers)
federalData.setAPIKey('propublica', 'YOUR_PROPUBLICA_KEY');
federalData.setAPIKey('congress', 'YOUR_CONGRESS_GOV_KEY');
federalData.setAPIKey('opensecrets', 'YOUR_OPENSECRETS_KEY');
federalData.setAPIKey('fec', 'YOUR_FEC_KEY');

// GovTrack requires no API key - unlimited free access!
```

### 3. Start Using Federal Data
```javascript
// Get current Congress members
const houseMembers = await federalData.getCongressMembers(118, 'house');
const senateMembers = await federalData.getCongressMembers(118, 'senate');

// Get recent votes
const recentVotes = await federalData.getRecentVotes('house');

// Get bill information
const bills = await federalData.getBills({ congress: 118, limit: 50 });
```

## 📊 Free API Sources & Limits

### ProPublica Congress API
- **Cost**: FREE
- **Limit**: 5,000 requests/day
- **Features**: Member details, voting records, financial disclosures
- **Get Key**: [api.propublica.org](https://api.propublica.org)

### GovTrack API
- **Cost**: FREE
- **Limit**: UNLIMITED
- **Features**: Comprehensive bill tracking, member roles, voting analysis
- **No API Key Required!**

### Congress.gov API
- **Cost**: FREE
- **Limit**: Rate limited (generous)
- **Features**: Official bill status, committee hearings, legislative calendar
- **Get Key**: [api.congress.gov](https://api.congress.gov)

### OpenSecrets API
- **Cost**: FREE
- **Limit**: 200 requests/day
- **Features**: Campaign finance, lobbying data, donor information
- **Get Key**: [opensecrets.org/api](https://opensecrets.org/api)

### FEC API
- **Cost**: FREE
- **Limit**: Rate limited (high volume allowed)
- **Features**: Official campaign filings, candidate finances, committee data
- **Get Key**: [api.open.fec.gov](https://api.open.fec.gov)

## 🔧 Core Features

### Intelligent Rate Limiting
- Automatic request queuing to maximize free tier usage
- Exponential backoff on rate limit hits
- Priority-based request scheduling
- Cross-API load balancing

### Advanced Caching System
- Redis backend with memory fallback
- Intelligent TTL based on data type
- Data compression to save memory
- LRU eviction with priority scoring

### Security Features
- Input sanitization for all API parameters
- SSRF protection with endpoint validation
- Secure timeout handling
- No sensitive data logging

### Data Validation
- Cross-reference data across multiple APIs
- Consistency checking between sources
- Error detection and reporting
- Data quality scoring

## 📈 Management Dashboard

Open `federal-data-dashboard.html` for a comprehensive monitoring interface:

- **Real-time API status monitoring**
- **Cache performance metrics**
- **Rate limit usage tracking**
- **Request analytics and charts**
- **System health monitoring**
- **API configuration management**

## 🎯 Union Integration Features

### 3D Visualizations
- **Congress Members**: Interactive 3D positioning by state and party
- **Voting Activity**: Real-time vote tracking with visual indicators
- **Legislation Tracker**: Bill progress through the legislative process
- **Committee Networks**: Organizational structure visualization

### Real-time Updates
- Automatic polling for new votes (5-minute intervals)
- Bill status updates (30-minute intervals)
- Member data refresh (daily)
- RSS feed integration for breaking news

### Interactive Features
- Click on members for detailed profiles
- Voting pattern analysis
- Party unity calculations
- Cross-party collaboration tracking

## 🔄 Alternative Data Sources

When API limits are reached, the system automatically falls back to:

### House Clerk XML Data
```javascript
// Direct XML parsing for roll call votes
const clerkData = await federalData.parseHouseClerkXML();
```

### Senate Lobbying XML
```javascript
// Quarterly lobbying disclosure data
const lobbyingData = await federalData.parseSenateLobbying();
```

### RSS Feeds
```javascript
// Congressional press releases and schedules
const rssData = await federalData.getRSSFeeds();
```

## 💡 Usage Examples

### Basic Congressional Data
```javascript
// Get all current House members
const houseMembers = await federalData.getCongressMembers(118, 'house');

// Get voting record for specific member
const memberVotes = await federalData.getMemberVotes('B001230');

// Get recent House votes
const recentVotes = await federalData.getRecentVotes('house');
```

### Bill Tracking
```javascript
// Search for bills by topic
const bills = await federalData.getBills({
    congress: 118,
    subject: 'healthcare',
    limit: 20
});

// Get detailed bill information
const billDetails = await federalData.getBillDetails('117-hr-1234');

// Track bill through Congress.gov
const officialStatus = await federalData.getCongressBillDetails(118, 'hr', 1234);
```

### Committee Information
```javascript
// Get all committees for current Congress
const committees = await federalData.getCommittees(118);

// Get upcoming hearings
const hearings = await federalData.getHearings(118, {
    chamber: 'house',
    limit: 10
});
```

### Campaign Finance
```javascript
// Get candidate financial summary (OpenSecrets)
const candidateFinances = await federalData.getCandidateSummary('N00007360', '2024');

// Get official FEC filings
const fecFilings = await federalData.getFilings({
    candidate_id: 'H0AL05148',
    cycle: 2024
});
```

### Advanced Analytics
```javascript
// Analyze voting patterns
const analysis = await unionFederal.analyzeVotingPatterns();

// Calculate party unity scores
const unity = analysis.partyUnity;

// Find cross-over votes
const crossovers = analysis.crossoverVotes;
```

## 🛠️ Configuration Options

### Cache Configuration
```javascript
const cache = new FederalDataCache({
    useRedis: true,              // Enable Redis backend
    compression: true,           // Enable data compression
    maxMemorySize: 100 * 1024 * 1024,  // 100MB memory limit
    defaultTTL: 3600000         // 1 hour default cache
});
```

### Rate Limiting
```javascript
// Customize rate limits (optional - uses free tier defaults)
federalData.config.propublica.rateLimit = 4000;  // Conservative limit
federalData.config.govtrack.rateLimit = 2000;    // Self-imposed limit
```

## 📊 Monitoring & Analytics

### System Status
```javascript
// Get comprehensive system status
const status = federalData.getSystemStatus();
console.log('Cache hit rate:', status.cache.hitRatio);
console.log('API availability:', status.apis);
console.log('Queue size:', status.queue.pending);
```

### Performance Metrics
```javascript
// Get cache performance stats
const cacheStats = cache.getStats();
console.log('Memory usage:', cacheStats.memory.used, 'MB');
console.log('Compression savings:', cacheStats.compression.totalSavings, 'KB');
```

### Health Checking
```javascript
// Automated health monitoring
const health = await cache.healthCheck();
if (health.status !== 'healthy') {
    console.warn('System issues:', health.issues);
    console.log('Recommendations:', health.recommendations);
}
```

## 🔧 Troubleshooting

### Common Issues

1. **Rate Limit Exceeded**
   - Check dashboard for current usage
   - Wait for reset period
   - Use alternative data sources

2. **API Key Invalid**
   - Verify key format and permissions
   - Check API provider documentation
   - Regenerate key if necessary

3. **Cache Performance Issues**
   - Increase memory allocation
   - Enable Redis backend
   - Adjust TTL values

4. **Network Timeouts**
   - Check internet connectivity
   - Verify API endpoint availability
   - Increase timeout values

### Debug Mode
```javascript
// Enable verbose logging
federalData.debug = true;

// Monitor all requests
federalData.onUpdate((event, data) => {
    console.log('Federal data event:', event, data);
});
```

## 🚀 Advanced Features

### Data Preloading
```javascript
// Preload common datasets
await cache.preloadCommonData(federalData);
```

### Custom Visualizations
```javascript
// Register custom visualization
union.registerVisualization({
    id: 'custom-analysis',
    name: 'Custom Analysis',
    render: (scene, camera, renderer) => {
        // Your custom Three.js visualization code
    }
});
```

### Data Export
```javascript
// Export federal data for analysis
const exportData = unionFederal.exportFederalData();
const blob = new Blob([JSON.stringify(exportData, null, 2)],
    { type: 'application/json' });
```

## 📚 Resources

- [ProPublica Congress API Documentation](https://propublica.github.io/congress-api-docs/)
- [GovTrack API Documentation](https://www.govtrack.us/developers/api)
- [Congress.gov API Documentation](https://api.congress.gov/)
- [OpenSecrets API Documentation](https://www.opensecrets.org/api/)
- [FEC API Documentation](https://api.open.fec.gov/developers/)

## 🎯 Best Practices

1. **Respect Rate Limits**: Use built-in queuing system
2. **Cache Aggressively**: Enable compression and Redis
3. **Monitor Usage**: Use the dashboard regularly
4. **Validate Data**: Cross-reference multiple sources
5. **Handle Errors**: Implement proper fallbacks
6. **Stay Updated**: Monitor API changes and updates

## 🔐 Security Considerations

- All API keys stored securely (not in source code)
- Input sanitization prevents injection attacks
- Request timeout prevents hanging connections
- No sensitive data logging or caching
- HTTPS-only connections to APIs

## 📝 License & Usage

This federal data integration system is designed for civic engagement and government transparency. All data sources are public and free to use. Respect API terms of service and rate limits.

**Transform your Union Civic Platform into a comprehensive federal transparency tool with enterprise-quality features using only FREE data sources!**