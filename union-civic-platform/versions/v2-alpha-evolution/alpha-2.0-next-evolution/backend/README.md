# Union Civic Platform Backend API

A Node.js + Express backend server for the Union Civic Platform, providing authentication, data management, and API endpoints for civic engagement features.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Installation

1. **Clone and navigate to backend**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your database credentials and secrets
```

4. **Set up PostgreSQL database**
```bash
# Create database
createdb union_civic_platform

# Run migrations (when implemented)
npm run migrate

# Seed with sample data (when implemented)
npm run seed
```

5. **Start the server**
```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:3001`

## 📚 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Available Endpoints

#### Authentication (`/api/auth`)
- `POST /register` - Register new user
- `POST /login` - Login user  
- `GET /user` - Get current user (auth required)
- `POST /refresh` - Refresh JWT token
- `POST /logout` - Logout user (auth required)

#### Congressional Data (`/api/congress`)
- `GET /members` - Get all congress members
- `GET /members/:id` - Get specific member
- `GET /members/:id/votes` - Get member's voting records
- `GET /stats` - Get congressional statistics

#### User Management (`/api/user`) 
- `GET /preferences` - Get user preferences (auth required)
- `PUT /preferences` - Update preferences (auth required)  
- `GET /favorites` - Get favorite entities (auth required)
- `POST /favorites` - Add to favorites (auth required)
- `DELETE /favorites/:id` - Remove from favorites (auth required)
- `GET /alignment` - Get political alignment (auth required)
- `PUT /alignment` - Update alignment (auth required)

#### Search (`/api/search`)
- `GET /?q=query` - Search all entities
- `GET /congress?q=query` - Search congressional members
- `GET /organizations?q=query` - Search organizations
- `GET /suggestions?q=query` - Get search suggestions
- `GET /history` - Get search history (auth required)

#### Organizations (`/api/organizations`)
- `GET /` - Get all organizations
- `GET /:id` - Get specific organization
- `GET /:id/campaigns` - Get organization campaigns
- `GET /stats` - Get organization statistics

### Error Responses

All errors follow this format:
```json
{
  "success": false,
  "error": {
    "type": "ValidationError",
    "message": "Validation failed",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "details": [...]
  }
}
```

## 🏗️ Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.js          # Database connection & queries
│   ├── controllers/
│   │   ├── authController.js    # Authentication logic
│   │   ├── congressController.js # Congressional data
│   │   ├── userController.js    # User management
│   │   ├── searchController.js  # Search functionality
│   │   └── organizationController.js # Organizations
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   ├── errorHandler.js      # Error handling
│   │   └── logger.js           # Request logging
│   ├── routes/
│   │   ├── auth.js             # Auth routes
│   │   ├── congress.js         # Congressional routes
│   │   ├── user.js            # User routes
│   │   ├── search.js          # Search routes
│   │   └── organizations.js   # Organization routes
│   └── server.js              # Main server file
├── logs/                      # Log files
├── package.json
├── .env.example              # Environment template
└── README.md
```

## 🔒 Security Features

- **JWT Authentication** with refresh tokens
- **Password hashing** with bcrypt (12 rounds)
- **Rate limiting** on all API endpoints
- **CORS protection** with configurable origins
- **Helmet.js** security headers
- **Input validation** with express-validator
- **SQL injection protection** with parameterized queries
- **Request logging** and monitoring

## 🗄️ Database Schema (Planned)

### Core Tables
- `users` - User accounts and authentication
- `congress_members` - Congressional representatives data
- `organizations` - Advocacy groups and political organizations  
- `campaigns` - Active campaigns and petitions
- `user_favorites` - User's favorite entities
- `user_searches` - Search history

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Run with coverage
npm run test:coverage
```

## 📊 Monitoring & Health

- Health check: `GET /health`
- API documentation: `GET /api`
- Request logging to console and files
- Performance monitoring for slow queries (>100ms)

## 🔧 Configuration

Key environment variables:

```env
# Server
PORT=3001
NODE_ENV=development

# Database  
DB_HOST=localhost
DB_PORT=5432
DB_NAME=union_civic_platform
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 🚧 Current Status

**✅ Phase 2.1 Complete:**
- Express server with security middleware
- PostgreSQL database connection
- JWT authentication system
- Basic API routes and controllers
- Error handling and logging
- Project structure and documentation

**🔄 Next Steps (Phase 2.2):**
- Database schema creation
- Migration system
- Seed data for testing
- Full CRUD operations

## 🤝 Contributing

1. Follow the existing code structure
2. Add proper error handling
3. Include input validation
4. Write tests for new features
5. Update documentation

## 📝 License

MIT License - see LICENSE file for details