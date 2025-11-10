# ProPublica Congress API Setup Instructions

## Getting Your Free API Key

1. **Visit ProPublica API Registration**
   - Go to: https://www.propublica.org/datastore/api/propublica-congress-api
   - Click "Sign up for free"

2. **Register Your Account**
   - Provide your email address
   - Confirm your email
   - You'll receive your API key immediately

3. **Configure Your Environment**
   - Copy your API key
   - Open `backend/.env`
   - Replace: `PROPUBLICA_API_KEY=your_propublica_api_key_here`
   - With: `PROPUBLICA_API_KEY=YOUR_ACTUAL_API_KEY`

## API Features Available

The ProPublica Congress API provides:
- **Congressional Members**: Current House and Senate members
- **Voting Records**: Roll call votes and member positions
- **Bills**: Introduced, passed, and enacted legislation
- **Committees**: Committee assignments and schedules
- **Member Details**: Contact info, social media, voting statistics

## Rate Limits

- **Free Tier**: 5,000 requests per month
- **Rate**: No more than 1 request per second
- **Reset**: Monthly on registration date

## Testing the Integration

Once configured, test with:

```bash
# Test API connectivity
curl "http://localhost:3001/api/sync/status"

# Sync congressional members (10-20 members for testing)
curl -X POST "http://localhost:3001/api/sync/congress" \
  -H "Content-Type: application/json" \
  -d '{"limit": 20}'

# Check results
curl "http://localhost:3001/api/congress/members"
```

## Expected Results

With a valid API key, the sync will:
1. Connect to ProPublica API
2. Fetch current 118th Congress members
3. Transform data for our database schema
4. Insert/update congressional members
5. Calculate 3D positions for visualization
6. Log sync statistics

The database will contain:
- ~535 total members (435 House + 100 Senate)  
- Complete contact information
- Voting statistics
- Social media accounts
- Committee assignments
- 3D position coordinates for visualization

## Error Handling

If sync fails:
- Check API key in .env file
- Verify internet connection
- Check rate limiting (max 1 req/sec)
- Review server logs for specific errors

## Fallback Mode

Without API key configured, the system:
- Uses existing seed data (48 members)
- Continues to function normally
- Provides sample visualization data
- Allows platform testing without external API

This ensures the Union Civic Platform works in all environments, with live data when available.