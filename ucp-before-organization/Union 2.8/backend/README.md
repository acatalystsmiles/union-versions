# Union v2.8 Backend Server

Professional Node.js/Express backend server for Union v2.8 Federal Representatives Platform.

## Features

- **Congressional API Integration**: ProPublica Congress API with fallback to enhanced mock data
- **Caching**: In-memory caching with 24-hour TTL for optimal performance
- **Rate Limiting**: 100 requests per hour per IP with graceful handling
- **Error Handling**: User-friendly error messages maintaining Union's calm aesthetic
- **Logging**: Structured logging with Winston for development and production
- **Security**: Helmet, CORS, and input validation
- **Health Monitoring**: Built-in health checks and service status endpoints

## Quick Start

### Prerequisites

- Node.js 16+
- npm 8+

### Installation

```bash
# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Start development server
npm run dev
```

### Environment Configuration

Edit `.env` file with your settings:

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Congressional API (optional for development)
PROPUBLICA_API_KEY=your_api_key_here

# Enable mock data during development
ENABLE_MOCK_DATA=true
```

## API Endpoints

### Main Endpoints

- **GET /api/representatives?zip=12345** - Get federal representatives by ZIP code
- **GET /api/health** - Service health check
- **GET /api/status** - Detailed service status and statistics
- **GET /health** - Simple health check (no rate limiting)

### Example Response

```json
{
  "success": true,
  "zipCode": "02101",
  "representatives": [
    {
      "id": "sen_ma_1",
      "name": "Elizabeth Warren",
      "role": "Senator",
      "state": "MA",
      "district": null,
      "party": "Democrat",
      "photo_url": "https://...",
      "contact": {
        "phone": "(202) 224-4543",
        "email": "senator@warren.senate.gov",
        "office": "309 Hart Senate Office Building"
      },
      "term": {
        "start": "2019-01-03",
        "end": "2025-01-03",
        "length": 6
      },
      "committees": [...],
      "data_source": "Union Mock Data API (Backend)",
      "last_updated": "2024-09-24T...",
      "confidence": 0.95
    }
  ],
  "metadata": {
    "count": 3,
    "breakdown": {
      "senators": 2,
      "representatives": 1
    },
    "cached": false,
    "responseTime": "245ms"
  }
}
```

## Development

### Available Scripts

```bash
npm start          # Start production server
npm run dev        # Start with nodemon (auto-restart)
npm test           # Run tests
npm run lint       # Run ESLint
npm run health     # Check server health
```

### Development Features

- **Mock Data**: Enhanced congressional data generation for development
- **Hot Reloading**: Automatic server restart with nodemon
- **Debug Logging**: Verbose logging in development mode
- **Error Details**: Full error information in development responses

## Architecture

### Project Structure

```
backend/
├── config/
│   └── environment.js      # Centralized configuration
├── middleware/
│   ├── logger.js          # Winston logging configuration
│   └── error-handler.js   # Error handling and user-friendly messages
├── routes/
│   └── api.js            # API route definitions
├── services/
│   └── congressional-service.js  # Congressional data service
├── server.js             # Express server setup
├── package.json          # Dependencies and scripts
├── .env.example          # Environment configuration template
└── README.md            # This file
```

### Service Layer

The **CongressionalService** handles:
- ProPublica API integration
- Mock data generation for development
- Caching with configurable TTL
- Statistics tracking
- Health monitoring

### Error Handling

User-friendly error messages maintain Union's calm, professional aesthetic:
- ZIP code validation errors
- API connectivity issues
- Rate limiting notifications
- Server error handling

## Production Deployment

### Environment Setup

```bash
NODE_ENV=production
PROPUBLICA_API_KEY=your_production_key
ENABLE_MOCK_DATA=false
CORS_ORIGIN=https://union.gov
```

### Health Monitoring

Monitor service health:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/health
curl http://localhost:3000/api/status
```

### Logging

Production logs are written to:
- `logs/union-v2.8.log` - All application logs
- `logs/error.log` - Error-only logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

## Testing

### Manual Testing

```bash
# Test ZIP code lookup
curl "http://localhost:3000/api/representatives?zip=02101"

# Test health
curl http://localhost:3000/health

# Test invalid ZIP
curl "http://localhost:3000/api/representatives?zip=invalid"
```

### Automated Testing

```bash
npm test  # Run Jest test suite
```

## Configuration

### Cache Configuration

- **TTL**: 24 hours (configurable via `CACHE_TTL`)
- **Storage**: In-memory (Node-cache)
- **Cleanup**: Automatic expired key cleanup

### Security Configuration

- **CORS**: Configurable origins
- **Rate Limiting**: 100 requests/hour per IP
- **Helmet**: Security headers
- **Input Validation**: Express-validator

### API Rate Limiting

- **Congressional API**: 100 requests/hour (ProPublica limit)
- **Client Requests**: 100 requests/hour per IP
- **Graceful Degradation**: Returns cached data on rate limit

## Integration with Frontend

The backend serves the Union v2.8 frontend and provides API endpoints:

- **Development**: Serves HTML directly from `../2024-09-24_union-v2.8-federal-integration.html`
- **Production**: Serves static files from build directory
- **API**: `/api/*` routes for congressional data

## Monitoring

### Built-in Metrics

- Request/response logging
- Cache hit rates
- API call statistics
- Error tracking
- Uptime monitoring

### Performance

- **Average Response Time**: < 500ms
- **Cache Hit Rate**: > 80% for repeated requests
- **Memory Usage**: Monitored via health endpoint
- **Uptime**: Tracked with formatted display

## Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Change port in .env
   PORT=3001
   ```

2. **Missing Dependencies**:
   ```bash
   npm install
   ```

3. **API Key Issues**:
   ```bash
   # Enable mock data in .env
   ENABLE_MOCK_DATA=true
   ```

4. **CORS Errors**:
   ```bash
   # Update CORS_ORIGIN in .env
   CORS_ORIGIN=http://localhost:3000
   ```

## Contributing

1. Follow existing code style
2. Add tests for new features
3. Update documentation
4. Test with both mock and live data
5. Ensure error handling maintains Union's user-friendly approach

## License

MIT License - Union Civic Platform