## Mission: Create a Living Map of American Democracy

Transform Union from an empty platform into a vibrant civic landscape where users immediately discover their place in the real democratic conversation. By scraping public civic data, we create meaningful context that makes the platform valuable from day one.

## Project Architecture

### Core Concept

Users take the values assessment and get positioned not in empty space, but in a rich landscape populated with:

- All 535 members of Congress with their actual voting positions
- Major national organizations (ACLU, NRA, Sierra Club, Chamber of Commerce)
- Think tanks across the political spectrum
- Active civic movements and campaigns
- Real policy positions from public statements

### The User Experience Vision

```
"Welcome to Union! Based on your values, you're positioned HERE.

You're 67% aligned with Senator Warren on economic issues
You're 23% aligned with Senator Cruz on privacy rights  
You share surprising common ground with 2,847 other citizens

Nearby communities discussing:
- Universal Healthcare (12,847 members)
- Privacy Rights Coalition (8,234 members)
- Climate Action Network (24,519 members)

Your unique position suggests you could bridge between 
the Privacy Coalition and Climate Network - they're only 
34% aligned but share your values on corporate accountability."
```

## Data Architecture

### Entity Structure

```javascript
{
  // Congressional Representative
  id: "sen_warren_ma",
  type: "elected_official",
  name: "Elizabeth Warren",
  role: "Senator",
  state: "MA",
  party: "Democrat",
  
  values: {
    // Derived from voting record
    economic_justice: 0.92,
    corporate_regulation: 0.88,
    healthcare_access: 0.95,
    military_spending: -0.34,
    immigration_reform: 0.76,
    climate_action: 0.83,
    privacy_rights: 0.71
  },
  
  position: {
    x: 0.72,  // Liberal-conservative spectrum
    y: 0.84,  // Populist-establishment axis
    z: 0.45,  // Federal-local focus
    confidence: 0.89
  },
  
  voting_record: {
    total_votes: 1847,
    key_votes: [
      {
        bill: "HR1 - For the People Act",
        vote: "Yea",
        date: "2021-03-03",
        category: "voting_rights"
      }
    ]
  },
  
  data_sources: [
    "https://www.govtrack.us/congress/members/elizabeth_warren",
    "https://projects.propublica.org/api-docs/congress-api/"
  ],
  
  last_updated: "2024-01-15"
}
```

### Organization Structure

```javascript
{
  id: "org_aclu",
  type: "advocacy_organization",
  name: "American Civil Liberties Union",
  
  values: {
    // Derived from public positions
    civil_liberties: 0.98,
    privacy_rights: 0.95,
    criminal_justice_reform: 0.89,
    immigration_rights: 0.91,
    free_speech: 0.97,
    police_accountability: 0.86
  },
  
  position: {
    x: 0.45,  // Crosses partisan lines on issues
    y: -0.72, // Anti-establishment
    z: 0.67,  // National focus
    confidence: 0.92
  },
  
  membership: {
    reported: 1750000,
    verified: false
  },
  
  public_positions: [
    {
      issue: "Facial Recognition Ban",
      stance: "Strongly Support",
      source: "https://www.aclu.org/issues/privacy-technology/surveillance-technologies/face-recognition-technology"
    }
  ]
}
```

## Scraping Strategy

### Phase 1: Congressional Data (Week 1)

#### Data Sources

1. **ProPublica Congress API**
    
    - Voting records for all members
    - Bill sponsorships and co-sponsorships
    - Committee memberships
    - Public statements
2. **GovTrack.us**
    
    - Ideology scores
    - Bill tracking
    - Vote predictions
    - Leadership scores
3. **Congress.gov**
    
    - Official voting records
    - Floor statements
    - Committee reports

#### Scraping Pipeline

```python
# Ethical scraping with rate limiting
class CongressionalScraper:
    def __init__(self):
        self.propublica = PropublicaAPI(api_key=KEY)
        self.govtrack = GovTrackScraper(respect_robots=True)
        self.rate_limiter = RateLimiter(requests_per_hour=100)
    
    def scrape_member(self, member_id):
        # Get voting record
        votes = self.propublica.get_votes(member_id)
        
        # Calculate position from votes
        position = self.calculate_position(votes)
        
        # Extract key issues
        values = self.extract_values(votes)
        
        return {
            'member': member_data,
            'position': position,
            'values': values,
            'confidence': self.calculate_confidence(votes)
        }
```

### Phase 2: Organization Mapping (Week 2)

#### Target Organizations

- **Think Tanks**: Brookings, Heritage, Cato, Center for American Progress
- **Advocacy Groups**: ACLU, NRA, Sierra Club, Chamber of Commerce
- **Unions**: AFL-CIO, SEIU, NEA
- **Religious Organizations**: National Council of Churches, Southern Baptist Convention

#### Data Extraction

```javascript
// Extract positions from organization websites
const extractOrganizationValues = async (org) => {
  // Scrape mission statement
  const mission = await scrapePage(org.url + '/mission');
  
  // Scrape policy positions
  const policies = await scrapePage(org.url + '/issues');
  
  // Analyze text for values
  const values = await nlpAnalysis(mission + policies);
  
  // Cross-reference with public statements
  const statements = await searchNewsAPI(org.name);
  
  return calculatePosition(values, statements);
};
```

### Phase 3: Active Discourse (Week 3)

#### Reddit Communities

```python
# Map subreddit discussions to value positions
subreddits_to_map = [
    'r/politics', 'r/conservative', 'r/progressive',
    'r/libertarian', 'r/neoliberal', 'r/socialism',
    'r/environment', 'r/climatechange', 'r/energy',
    'r/urbanplanning', 'r/yimby', 'r/nimby'
]

for subreddit in subreddits_to_map:
    top_posts = reddit.get_top_posts(subreddit, limit=100)
    sentiment = analyze_sentiment(top_posts)
    values = extract_community_values(top_posts)
    position = calculate_community_position(values)
```

#### Petition Data

- Change.org API for active petitions
- We The People (when active) archive
- MoveOn.org campaigns
- Local petition platforms

### Phase 4: Local Government (Week 4)

#### City Council Data

- Start with top 50 US cities
- Meeting minutes and voting records
- Public comment databases
- Local news coverage

## Value Extraction Algorithm

### From Voting Records to Values

```javascript
function extractValuesFromVotes(votingRecord) {
  const valueSignals = {
    economic_justice: [
      'minimum_wage', 'tax_reform', 'wealth_tax',
      'universal_basic_income', 'worker_rights'
    ],
    environmental_protection: [
      'climate_change', 'renewable_energy', 'epa_funding',
      'paris_agreement', 'green_new_deal'
    ],
    individual_liberty: [
      'privacy_rights', 'gun_rights', 'free_speech',
      'religious_freedom', 'drug_policy'
    ],
    social_justice: [
      'civil_rights', 'lgbtq_rights', 'racial_justice',
      'gender_equality', 'immigration_reform'
    ]
  };
  
  let values = {};
  
  for (let [value, keywords] of Object.entries(valueSignals)) {
    let score = 0;
    let count = 0;
    
    for (let vote of votingRecord) {
      for (let keyword of keywords) {
        if (vote.bill.toLowerCase().includes(keyword)) {
          score += vote.position === 'Yea' ? 1 : -1;
          count++;
        }
      }
    }
    
    values[value] = count > 0 ? score / count : 0;
  }
  
  return normalizeValues(values);
}
```

### Position Calculation

```javascript
function calculateEntityPosition(values, metadata) {
  // X-axis: Economic left-right
  const x = (
    values.economic_justice * -0.8 +
    values.free_market * 0.8 +
    values.corporate_regulation * -0.6 +
    values.tax_cuts * 0.6
  ) / 2.8;
  
  // Y-axis: Social libertarian-authoritarian
  const y = (
    values.individual_liberty * -0.7 +
    values.law_and_order * 0.7 +
    values.drug_reform * -0.5 +
    values.military_strength * 0.5
  ) / 2.4;
  
  // Z-axis: Establishment-populist
  const z = calculatePopulismScore(values, metadata);
  
  return { x, y, z, confidence: calculateConfidence(values) };
}
```

## Implementation Plan

### Week 1: Foundation

1. Set up scraping infrastructure
2. Create data pipeline for Congress
3. Build position calculation algorithm
4. Generate initial 535 congressional nodes
5. Test visualization with real data

### Week 2: Enrichment

1. Add major organizations
2. Implement NLP for position extraction
3. Create confidence scoring
4. Add data attribution system
5. Build update scheduling

### Week 3: Discourse Layer

1. Reddit community mapping
2. Petition analysis
3. Twitter discourse networks
4. News sentiment analysis
5. Trending topic detection

### Week 4: Local & Polish

1. Add state legislatures
2. Major city councils
3. Local organizations
4. Performance optimization
5. Privacy compliance check

## Technical Stack

### Scraping Infrastructure

```javascript
{
  scraping: {
    framework: 'Scrapy (Python) or Puppeteer (Node.js)',
    queue: 'Bull or Celery',
    storage: 'PostgreSQL with JSONB',
    cache: 'Redis'
  },
  
  apis: {
    congress: 'ProPublica Congress API',
    news: 'MediaCloud API',
    reddit: 'PRAW (Python Reddit API)',
    twitter: 'Academic Research Access'
  },
  
  nlp: {
    sentiment: 'Hugging Face Transformers',
    entity: 'spaCy',
    classification: 'OpenAI API (for complex position extraction)'
  },
  
  compliance: {
    rate_limiting: 'Built into all scrapers',
    robots_txt: 'Always respected',
    attribution: 'Source URLs stored with all data',
    privacy: 'No PII collected'
  }
}
```

## Ethical Considerations

### Data Collection Ethics

- Only collect publicly available data
- Respect robots.txt and rate limits
- No scraping of private individuals
- Clear attribution of sources
- Allow organizations to update their position
- Provide opt-out mechanism

### Transparency

```javascript
// Every entity shows its data sources
{
  entity: "Senator Smith",
  data_sources: [
    {
      type: "voting_record",
      source: "ProPublica Congress API",
      last_updated: "2024-01-15",
      confidence: 0.95
    },
    {
      type: "public_statements",
      source: "Congress.gov",
      last_updated: "2024-01-14",
      confidence: 0.87
    }
  ],
  position_calculation: {
    method: "weighted_vote_analysis",
    version: "1.2.0",
    factors: ["voting_record", "sponsorships", "public_statements"]
  }
}
```

## Educational Layer

### Government Structure Tutorial

As users explore, they learn:

- How Congress works (House vs Senate)
- Committee structures and power
- How bills become laws
- The role of different agencies
- State vs federal responsibilities

### Interactive Civics

```javascript
// Hovering over entities provides education
onHover(entity) {
  if (entity.type === 'senator') {
    return {
      role: "Senators represent entire states",
      term: "6 years",
      powers: ["Confirm appointments", "Ratify treaties", "Try impeachments"],
      current_committees: entity.committees,
      recent_votes: entity.recent_key_votes
    };
  }
}
```

## Success Metrics

### Data Quality

- Coverage: 100% of Congress mapped
- Accuracy: 90%+ position confidence
- Freshness: Updated weekly
- Attribution: 100% sourced

### User Engagement

- "Aha" moments: Finding unexpected alignments
- Exploration depth: Users view 10+ entities
- Sharing: "I'm X% aligned with Senator Y"
- Return rate: Check position weekly

## Growth Strategy

### Launch Sequence

1. **Soft Launch**: 535 Congress members mapped
2. **Organization Wave**: Add 100 major orgs
3. **Discourse Layer**: Add Reddit/petition data
4. **Local Expansion**: Top 50 cities
5. **Full Network**: State legislatures

### Viral Mechanics

- "Find your political position" quiz
- "Surprising alignment" sharing
- "Bridge builder" challenges
- Weekly position updates
- Local relevance notifications

## Remember

The goal is not just to map the political landscape, but to help users discover:

1. Where they truly stand in the democratic conversation
2. Unexpected common ground with others
3. Opportunities to bridge divides
4. How to engage with actual democracy
5. The complexity beyond partisan labels

Every data point should increase understanding, not polarization.