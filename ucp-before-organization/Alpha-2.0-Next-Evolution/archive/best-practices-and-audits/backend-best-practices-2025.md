# Backend Development Best Practices 2025

## Table of Contents

1. [Architecture Patterns](#architecture-patterns)
2. [API Design](#api-design)
3. [Security](#security)
4. [Performance Optimization](#performance-optimization)
5. [Database Design](#database-design)
6. [Testing Strategies](#testing-strategies)
7. [DevOps & CI/CD](#devops--cicd)
8. [Observability & Monitoring](#observability--monitoring)
9. [Containerization](#containerization)
10. [Modern Frameworks](#modern-frameworks)
11. [Code Quality](#code-quality)
12. [Project Structure](#project-structure)

---

## Architecture Patterns

### Microservices Architecture

**Domain-Driven Design (DDD)**
```javascript
// Service organized around business capabilities
class UserService {
  constructor(userRepository, emailService) {
    this.userRepository = userRepository;
    this.emailService = emailService;
  }
  
  async createUser(userData) {
    const user = new User(userData);
    await this.userRepository.save(user);
    await this.emailService.sendWelcomeEmail(user.email);
    return user;
  }
}
```

**Database Per Service**
- Each microservice owns its data
- Avoids tight coupling through shared databases
- Enables polyglot persistence (SQL, NoSQL, Graph)
- Reduces blast radius of data issues

**Service Mesh Architecture**
```yaml
# Example Istio service mesh configuration
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: user-service
spec:
  hosts:
  - user-service
  http:
  - match:
    - headers:
        version:
          exact: v2
    route:
    - destination:
        host: user-service
        subset: v2
```

### Event-Driven Architecture

**Event Sourcing Pattern**
```javascript
class OrderAggregate {
  constructor(id) {
    this.id = id;
    this.events = [];
    this.state = { status: 'pending', items: [] };
  }
  
  addItem(item) {
    const event = new ItemAddedEvent(this.id, item);
    this.events.push(event);
    this.apply(event);
  }
  
  apply(event) {
    switch(event.type) {
      case 'ItemAdded':
        this.state.items.push(event.item);
        break;
    }
  }
}
```

**CQRS (Command Query Responsibility Segregation)**
```javascript
// Command side - writes
class CreateUserCommand {
  constructor(userData) {
    this.userData = userData;
  }
}

class CreateUserHandler {
  async handle(command) {
    const user = new User(command.userData);
    await this.userRepository.save(user);
    await this.eventBus.publish(new UserCreatedEvent(user));
  }
}

// Query side - reads
class UserQueryService {
  async getUserById(id) {
    return await this.readModel.findById(id);
  }
}
```

### Design Patterns for 2025

**Factory Pattern**
```javascript
class DatabaseFactory {
  static create(type) {
    switch(type) {
      case 'postgres':
        return new PostgreSQLConnection();
      case 'mongodb':
        return new MongoDBConnection();
      case 'redis':
        return new RedisConnection();
      default:
        throw new Error(`Unsupported database type: ${type}`);
    }
  }
}
```

**Singleton Pattern for Configuration**
```javascript
class ConfigurationManager {
  constructor() {
    if (ConfigurationManager.instance) {
      return ConfigurationManager.instance;
    }
    
    this.config = {
      database: process.env.DATABASE_URL,
      redis: process.env.REDIS_URL,
      jwtSecret: process.env.JWT_SECRET
    };
    
    ConfigurationManager.instance = this;
  }
}
```

**Observer Pattern for Events**
```javascript
class EventEmitter {
  constructor() {
    this.listeners = {};
  }
  
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }
  
  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }
}
```

---

## API Design

### RESTful API Best Practices

**Resource-Based URLs**
```
✅ Good:
GET /users/123
POST /users
PUT /users/123
DELETE /users/123

❌ Bad:
GET /getUser?id=123
POST /createUser
PUT /updateUser
DELETE /deleteUser
```

**HTTP Status Codes**
```javascript
// Comprehensive status code usage
const responses = {
  success: {
    200: 'OK - Request successful',
    201: 'Created - Resource created',
    202: 'Accepted - Async operation started',
    204: 'No Content - Successful deletion'
  },
  clientError: {
    400: 'Bad Request - Invalid input',
    401: 'Unauthorized - Authentication required',
    403: 'Forbidden - Access denied',
    404: 'Not Found - Resource not found',
    409: 'Conflict - Resource already exists',
    422: 'Unprocessable Entity - Validation failed',
    429: 'Too Many Requests - Rate limit exceeded'
  },
  serverError: {
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable'
  }
};
```

**API Versioning Strategies**
```javascript
// URL Versioning (Recommended for 2025)
app.use('/api/v1', v1Router);
app.use('/api/v2', v2Router);

// Header Versioning
app.use((req, res, next) => {
  const version = req.headers['api-version'] || 'v1';
  req.apiVersion = version;
  next();
});

// Content-Type Versioning
// Accept: application/vnd.api+json;version=2
```

**Request/Response Patterns**
```javascript
// Standardized API response format
class ApiResponse {
  static success(data, message = 'Success', meta = {}) {
    return {
      success: true,
      data,
      message,
      meta: {
        timestamp: new Date().toISOString(),
        ...meta
      }
    };
  }
  
  static error(message, errors = [], statusCode = 500) {
    return {
      success: false,
      message,
      errors,
      meta: {
        timestamp: new Date().toISOString(),
        statusCode
      }
    };
  }
}
```

### GraphQL Implementation

**Schema Definition**
```graphql
type User {
  id: ID!
  email: String!
  profile: UserProfile
  posts: [Post!]!
  createdAt: DateTime!
}

type UserProfile {
  firstName: String!
  lastName: String!
  bio: String
  avatar: String
}

type Query {
  user(id: ID!): User
  users(limit: Int = 10, offset: Int = 0): [User!]!
}

type Mutation {
  createUser(input: CreateUserInput!): User!
  updateUser(id: ID!, input: UpdateUserInput!): User!
  deleteUser(id: ID!): Boolean!
}
```

**Resolver Implementation**
```javascript
const resolvers = {
  Query: {
    user: async (parent, { id }, context) => {
      return await context.dataSources.userAPI.getUserById(id);
    },
    users: async (parent, { limit, offset }, context) => {
      return await context.dataSources.userAPI.getUsers(limit, offset);
    }
  },
  
  User: {
    posts: async (user, args, context) => {
      return await context.dataSources.postAPI.getPostsByUserId(user.id);
    }
  },
  
  Mutation: {
    createUser: async (parent, { input }, context) => {
      const user = await context.dataSources.userAPI.createUser(input);
      context.pubsub.publish('USER_CREATED', { userCreated: user });
      return user;
    }
  }
};
```

**DataLoader for N+1 Problem**
```javascript
const DataLoader = require('dataloader');

const createUserLoader = () => new DataLoader(async (userIds) => {
  const users = await User.findByIds(userIds);
  return userIds.map(id => users.find(user => user.id === id));
});
```

### Rate Limiting & Throttling

**Express Rate Limiting**
```javascript
const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');

const limiter = rateLimit({
  store: new RedisStore({
    client: redis,
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
```

**Token Bucket Algorithm**
```javascript
class TokenBucket {
  constructor(capacity, refillRate) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRate;
    this.lastRefill = Date.now();
  }
  
  consume(tokens = 1) {
    this.refill();
    
    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }
    
    return false;
  }
  
  refill() {
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000;
    const tokensToAdd = Math.floor(timePassed * this.refillRate);
    
    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }
}
```

---

## Security

### Authentication & Authorization

**JWT Implementation with Refresh Tokens**
```javascript
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

class AuthService {
  generateTokens(user) {
    const accessToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        roles: user.roles 
      },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    const refreshToken = crypto.randomBytes(40).toString('hex');
    
    return { accessToken, refreshToken };
  }
  
  async verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Access token expired');
      }
      throw new Error('Invalid access token');
    }
  }
}
```

**OAuth 2.0 / OpenID Connect**
```javascript
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ googleId: profile.id });
    
    if (!user) {
      user = await User.create({
        googleId: profile.id,
        email: profile.emails[0].value,
        name: profile.displayName
      });
    }
    
    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));
```

**Role-Based Access Control (RBAC)**
```javascript
class RBACMiddleware {
  static authorize(requiredRoles) {
    return (req, res, next) => {
      const userRoles = req.user.roles || [];
      
      const hasRequiredRole = requiredRoles.some(role => 
        userRoles.includes(role)
      );
      
      if (!hasRequiredRole) {
        return res.status(403).json({
          error: 'Insufficient permissions'
        });
      }
      
      next();
    };
  }
}

// Usage
app.get('/admin/users', 
  AuthMiddleware.authenticate,
  RBACMiddleware.authorize(['admin', 'moderator']),
  getUsersController
);
```

**Multi-Factor Authentication**
```javascript
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

class MFAService {
  generateSecret(user) {
    const secret = speakeasy.generateSecret({
      name: `MyApp (${user.email})`,
      issuer: 'MyApp'
    });
    
    return {
      secret: secret.base32,
      qrCode: qrcode.toDataURL(secret.otpauth_url)
    };
  }
  
  verifyToken(secret, token) {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2
    });
  }
}
```

### Input Validation & Sanitization

**Joi Validation**
```javascript
const Joi = require('joi');

const userSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required(),
  firstName: Joi.string().min(1).max(50).required(),
  lastName: Joi.string().min(1).max(50).required(),
  age: Joi.number().integer().min(13).max(120).required()
});

const validateUser = (req, res, next) => {
  const { error } = userSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.details.map(detail => detail.message)
    });
  }
  
  next();
};
```

**SQL Injection Prevention**
```javascript
// ✅ Good - Parameterized queries
const getUserById = async (id) => {
  const query = 'SELECT * FROM users WHERE id = $1';
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// ❌ Bad - String concatenation
const getUserById = async (id) => {
  const query = `SELECT * FROM users WHERE id = ${id}`;
  const result = await pool.query(query);
  return result.rows[0];
};
```

**XSS Prevention**
```javascript
const helmet = require('helmet');
const xss = require('xss');

// Content Security Policy
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// XSS filtering
const sanitizeInput = (req, res, next) => {
  Object.keys(req.body).forEach(key => {
    if (typeof req.body[key] === 'string') {
      req.body[key] = xss(req.body[key]);
    }
  });
  next();
};
```

### OWASP Security Guidelines

**API Security Top 10 2023 Compliance**
```javascript
// API1: Broken Object Level Authorization
const authorizeResourceAccess = async (req, res, next) => {
  const resourceId = req.params.id;
  const userId = req.user.id;
  
  const hasAccess = await checkResourceOwnership(resourceId, userId);
  
  if (!hasAccess) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  next();
};

// API2: Broken Authentication
const secureJWT = {
  algorithm: 'RS256', // Use asymmetric algorithm
  expiresIn: '15m',
  issuer: 'myapp.com',
  audience: 'myapp-api'
};

// API3: Broken Object Property Level Authorization
const filterSensitiveFields = (user, requesterRole) => {
  const publicFields = ['id', 'username', 'createdAt'];
  const adminFields = [...publicFields, 'email', 'lastLogin'];
  
  return requesterRole === 'admin' ? adminFields : publicFields;
};
```

---

## Performance Optimization

### Caching Strategies

**Redis Caching Implementation**
```javascript
const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL);

class CacheService {
  static async get(key) {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  }
  
  static async set(key, value, ttl = 3600) {
    await redis.setex(key, ttl, JSON.stringify(value));
  }
  
  static async del(key) {
    await redis.del(key);
  }
  
  static async invalidatePattern(pattern) {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  }
}

// Cache decorator
const cached = (ttl = 3600) => {
  return (target, propertyName, descriptor) => {
    const method = descriptor.value;
    
    descriptor.value = async function(...args) {
      const key = `${target.constructor.name}:${propertyName}:${JSON.stringify(args)}`;
      
      let result = await CacheService.get(key);
      
      if (!result) {
        result = await method.apply(this, args);
        await CacheService.set(key, result, ttl);
      }
      
      return result;
    };
  };
};
```

**Multi-Level Caching**
```javascript
class MultiLevelCache {
  constructor() {
    this.l1Cache = new Map(); // In-memory
    this.l2Cache = redis; // Redis
    this.l1MaxSize = 1000;
    this.l1TTL = 300; // 5 minutes
  }
  
  async get(key) {
    // L1 Cache check
    if (this.l1Cache.has(key)) {
      const item = this.l1Cache.get(key);
      if (Date.now() < item.expiry) {
        return item.data;
      } else {
        this.l1Cache.delete(key);
      }
    }
    
    // L2 Cache check
    const l2Data = await this.l2Cache.get(key);
    if (l2Data) {
      const data = JSON.parse(l2Data);
      this.setL1(key, data);
      return data;
    }
    
    return null;
  }
  
  async set(key, value, ttl = 3600) {
    this.setL1(key, value);
    await this.l2Cache.setex(key, ttl, JSON.stringify(value));
  }
  
  setL1(key, value) {
    if (this.l1Cache.size >= this.l1MaxSize) {
      const firstKey = this.l1Cache.keys().next().value;
      this.l1Cache.delete(firstKey);
    }
    
    this.l1Cache.set(key, {
      data: value,
      expiry: Date.now() + (this.l1TTL * 1000)
    });
  }
}
```

### Database Optimization

**Connection Pooling**
```javascript
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // Maximum number of connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

class DatabaseService {
  static async query(text, params) {
    const start = Date.now();
    const client = await pool.connect();
    
    try {
      const result = await client.query(text, params);
      const duration = Date.now() - start;
      
      console.log('Executed query:', { text, duration, rows: result.rowCount });
      return result;
    } finally {
      client.release();
    }
  }
}
```

**Query Optimization**
```sql
-- Index strategies for 2025
CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY idx_users_created_at ON users(created_at);
CREATE INDEX CONCURRENTLY idx_orders_user_id_status ON orders(user_id, status);

-- Partial indexes for specific conditions
CREATE INDEX CONCURRENTLY idx_active_users ON users(email) WHERE status = 'active';

-- Covering indexes
CREATE INDEX CONCURRENTLY idx_users_covering ON users(email) INCLUDE (first_name, last_name);
```

**Pagination Best Practices**
```javascript
// Cursor-based pagination (preferred for large datasets)
const getPaginatedResults = async (cursor, limit = 20) => {
  const whereClause = cursor ? 'WHERE id > $1' : '';
  const params = cursor ? [cursor, limit] : [limit];
  const paramIndex = cursor ? '$2' : '$1';
  
  const query = `
    SELECT id, name, email, created_at 
    FROM users 
    ${whereClause}
    ORDER BY id ASC 
    LIMIT ${paramIndex}
  `;
  
  const result = await pool.query(query, params);
  
  return {
    data: result.rows,
    nextCursor: result.rows.length === limit ? 
      result.rows[result.rows.length - 1].id : null
  };
};

// Offset-based pagination (for smaller datasets with page numbers)
const getPagedResults = async (page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  
  const [dataResult, countResult] = await Promise.all([
    pool.query('SELECT * FROM users ORDER BY id LIMIT $1 OFFSET $2', [limit, offset]),
    pool.query('SELECT COUNT(*) FROM users')
  ]);
  
  const totalCount = parseInt(countResult.rows[0].count);
  
  return {
    data: dataResult.rows,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
      totalCount,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1
    }
  };
};
```

### Load Balancing & Scaling

**Horizontal Scaling with Node.js Cluster**
```javascript
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  console.log(`Master ${process.pid} is running`);
  
  // Fork workers
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  
  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died`);
    cluster.fork(); // Restart worker
  });
} else {
  // Worker process
  require('./app.js');
  console.log(`Worker ${process.pid} started`);
}
```

**Circuit Breaker Pattern**
```javascript
class CircuitBreaker {
  constructor(service, options = {}) {
    this.service = service;
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 60000;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.failureCount = 0;
    this.lastFailureTime = null;
  }
  
  async call(...args) {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.resetTimeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }
    
    try {
      const result = await this.service(...args);
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
  
  onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
    }
  }
}
```

---

## Database Design

### Schema Design Patterns

**Normalization vs Denormalization**
```sql
-- Normalized approach (3NF)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    bio TEXT,
    avatar_url VARCHAR(255)
);

-- Denormalized approach (for read performance)
CREATE TABLE user_details (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    bio TEXT,
    avatar_url VARCHAR(255),
    post_count INTEGER DEFAULT 0,
    follower_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**JSONB for Flexible Schema**
```sql
-- PostgreSQL JSONB for semi-structured data
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category_id INTEGER,
    base_price DECIMAL(10,2),
    attributes JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index on JSONB fields
CREATE INDEX idx_products_attributes_color ON products USING GIN ((attributes->>'color'));
CREATE INDEX idx_products_attributes_size ON products USING GIN ((attributes->>'size'));

-- Query JSONB data
SELECT * FROM products 
WHERE attributes @> '{"brand": "Nike"}' 
AND attributes->>'color' = 'red';
```

### Database Migration Strategies

**Version-Controlled Migrations**
```javascript
// migration_001_create_users.js
exports.up = async function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.increments('id').primary();
    table.string('email').notNullable().unique();
    table.string('password_hash').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = async function(knex) {
  return knex.schema.dropTable('users');
};

// migration_002_add_user_profile.js
exports.up = async function(knex) {
  return knex.schema.alterTable('users', function(table) {
    table.string('first_name');
    table.string('last_name');
    table.text('bio');
    table.string('avatar_url');
  });
};

exports.down = async function(knex) {
  return knex.schema.alterTable('users', function(table) {
    table.dropColumn('first_name');
    table.dropColumn('last_name');
    table.dropColumn('bio');
    table.dropColumn('avatar_url');
  });
};
```

**Zero-Downtime Deployments**
```sql
-- Blue-Green deployment strategy for schema changes

-- Phase 1: Add new column (nullable)
ALTER TABLE users ADD COLUMN new_email VARCHAR(320);

-- Phase 2: Backfill data
UPDATE users SET new_email = email WHERE new_email IS NULL;

-- Phase 3: Add constraint
ALTER TABLE users ALTER COLUMN new_email SET NOT NULL;
ALTER TABLE users ADD CONSTRAINT users_new_email_unique UNIQUE (new_email);

-- Phase 4: Update application code to use new_email

-- Phase 5: Drop old column (after verifying everything works)
ALTER TABLE users DROP COLUMN email;
ALTER TABLE users RENAME COLUMN new_email TO email;
```

### Multi-Database Architecture

**Read Replicas**
```javascript
const { Pool } = require('pg');

class DatabaseManager {
  constructor() {
    this.writeDB = new Pool({
      host: process.env.WRITE_DB_HOST,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 10
    });
    
    this.readReplicas = [
      new Pool({
        host: process.env.READ_REPLICA_1_HOST,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        max: 5
      }),
      new Pool({
        host: process.env.READ_REPLICA_2_HOST,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        max: 5
      })
    ];
  }
  
  getReadConnection() {
    const replica = this.readReplicas[
      Math.floor(Math.random() * this.readReplicas.length)
    ];
    return replica;
  }
  
  getWriteConnection() {
    return this.writeDB;
  }
  
  async read(query, params) {
    const connection = this.getReadConnection();
    return await connection.query(query, params);
  }
  
  async write(query, params) {
    const connection = this.getWriteConnection();
    return await connection.query(query, params);
  }
}
```

**Database Sharding**
```javascript
class ShardManager {
  constructor() {
    this.shards = [
      { id: 0, host: 'shard0.db.example.com', range: [0, 33] },
      { id: 1, host: 'shard1.db.example.com', range: [34, 66] },
      { id: 2, host: 'shard2.db.example.com', range: [67, 100] }
    ];
  }
  
  getShardForUser(userId) {
    const hash = this.hashUserId(userId);
    const shardIndex = hash % 100;
    
    return this.shards.find(shard => 
      shardIndex >= shard.range[0] && shardIndex <= shard.range[1]
    );
  }
  
  hashUserId(userId) {
    // Simple hash function (use something like SHA-1 in production)
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}
```

---

## Testing Strategies

### Test Architecture

**Testing Pyramid for Backend**
```
        /\
       /  \
      /Unit\     70%
     /Tests \
    /________\
   /          \
  /Integration\   20%
 /    Tests    \
/_______________\
/               \
/  End-to-End   \  10%
/     Tests      \
/________________\
```

**Unit Testing with Jest**
```javascript
// userService.test.js
const UserService = require('../services/UserService');
const UserRepository = require('../repositories/UserRepository');
const EmailService = require('../services/EmailService');

jest.mock('../repositories/UserRepository');
jest.mock('../services/EmailService');

describe('UserService', () => {
  let userService;
  let mockUserRepository;
  let mockEmailService;
  
  beforeEach(() => {
    mockUserRepository = new UserRepository();
    mockEmailService = new EmailService();
    userService = new UserService(mockUserRepository, mockEmailService);
  });
  
  describe('createUser', () => {
    it('should create a user and send welcome email', async () => {
      // Arrange
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John'
      };
      
      const mockUser = { id: 1, ...userData };
      mockUserRepository.save.mockResolvedValue(mockUser);
      mockEmailService.sendWelcomeEmail.mockResolvedValue(true);
      
      // Act
      const result = await userService.createUser(userData);
      
      // Assert
      expect(result).toEqual(mockUser);
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(userData)
      );
      expect(mockEmailService.sendWelcomeEmail).toHaveBeenCalledWith(
        userData.email
      );
    });
    
    it('should handle repository errors', async () => {
      // Arrange
      const userData = { email: 'test@example.com' };
      mockUserRepository.save.mockRejectedValue(new Error('Database error'));
      
      // Act & Assert
      await expect(userService.createUser(userData))
        .rejects.toThrow('Database error');
    });
  });
});
```

**Integration Testing with Testcontainers**
```javascript
const { GenericContainer } = require('testcontainers');
const { Pool } = require('pg');
const UserService = require('../services/UserService');

describe('UserService Integration Tests', () => {
  let postgresContainer;
  let pool;
  let userService;
  
  beforeAll(async () => {
    // Start PostgreSQL container
    postgresContainer = await new GenericContainer('postgres:15')
      .withEnvironment({
        'POSTGRES_DB': 'test',
        'POSTGRES_USER': 'test',
        'POSTGRES_PASSWORD': 'test'
      })
      .withExposedPorts(5432)
      .start();
    
    // Create connection pool
    pool = new Pool({
      host: postgresContainer.getHost(),
      port: postgresContainer.getMappedPort(5432),
      database: 'test',
      user: 'test',
      password: 'test'
    });
    
    // Initialize service
    userService = new UserService(pool);
    
    // Run migrations
    await runMigrations(pool);
  }, 30000);
  
  afterAll(async () => {
    await pool.end();
    await postgresContainer.stop();
  });
  
  beforeEach(async () => {
    // Clean up data before each test
    await pool.query('TRUNCATE TABLE users CASCADE');
  });
  
  it('should create and retrieve user from database', async () => {
    // Arrange
    const userData = {
      email: 'integration@test.com',
      firstName: 'Integration',
      lastName: 'Test'
    };
    
    // Act
    const createdUser = await userService.createUser(userData);
    const retrievedUser = await userService.getUserById(createdUser.id);
    
    // Assert
    expect(retrievedUser).toEqual(
      expect.objectContaining(userData)
    );
  });
});
```

**API Testing with Supertest**
```javascript
const request = require('supertest');
const app = require('../app');

describe('User API', () => {
  describe('POST /api/users', () => {
    it('should create a new user', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe'
      };
      
      const response = await request(app)
        .post('/api/users')
        .send(userData)
        .expect(201);
      
      expect(response.body).toEqual({
        success: true,
        data: expect.objectContaining({
          id: expect.any(Number),
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName
        }),
        message: 'User created successfully'
      });
      
      expect(response.body.data).not.toHaveProperty('password');
    });
    
    it('should return validation errors for invalid data', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: '123'
      };
      
      const response = await request(app)
        .post('/api/users')
        .send(invalidData)
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.stringContaining('email'),
          expect.stringContaining('password')
        ])
      );
    });
  });
});
```

### Load Testing

**Artillery Load Testing**
```yaml
# artillery-config.yml
config:
  target: 'http://localhost:3000'
  phases:
    - duration: 60
      arrivalRate: 10
      rampTo: 50
    - duration: 300
      arrivalRate: 50
    - duration: 60
      arrivalRate: 50
      rampTo: 10

scenarios:
  - name: "User Registration and Login Flow"
    weight: 70
    flow:
      - post:
          url: "/api/users"
          json:
            email: "user-{{ $randomString() }}@example.com"
            password: "Password123!"
            firstName: "{{ $randomString() }}"
            lastName: "{{ $randomString() }}"
          capture:
            json: "$.data.id"
            as: "userId"
      - post:
          url: "/api/auth/login"
          json:
            email: "{{ email }}"
            password: "Password123!"
          capture:
            json: "$.token"
            as: "authToken"
      - get:
          url: "/api/users/{{ userId }}"
          headers:
            Authorization: "Bearer {{ authToken }}"

  - name: "API Browse Flow"
    weight: 30
    flow:
      - get:
          url: "/api/users"
          qs:
            limit: 20
            page: "{{ $randomInt(1, 10) }}"
```

**K6 Performance Testing**
```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
  },
};

export default function () {
  // Registration
  let registrationData = {
    email: `user-${Math.random()}@example.com`,
    password: 'Password123!',
    firstName: 'LoadTest',
    lastName: 'User'
  };
  
  let registrationResponse = http.post(
    'http://localhost:3000/api/users',
    JSON.stringify(registrationData),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  check(registrationResponse, {
    'registration status is 201': (r) => r.status === 201,
    'registration response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (registrationResponse.status === 201) {
    let userId = JSON.parse(registrationResponse.body).data.id;
    
    // Login
    let loginResponse = http.post(
      'http://localhost:3000/api/auth/login',
      JSON.stringify({
        email: registrationData.email,
        password: registrationData.password
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    
    check(loginResponse, {
      'login status is 200': (r) => r.status === 200,
      'login has token': (r) => JSON.parse(r.body).token !== undefined,
    });
    
    if (loginResponse.status === 200) {
      let token = JSON.parse(loginResponse.body).token;
      
      // Authenticated request
      let profileResponse = http.get(
        `http://localhost:3000/api/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      check(profileResponse, {
        'profile status is 200': (r) => r.status === 200,
      });
    }
  }
  
  sleep(1);
}
```

---

## DevOps & CI/CD

### Containerization with Docker

**Multi-stage Dockerfile**
```dockerfile
# Development stage
FROM node:20-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=development
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Build stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Copy built application
COPY --from=build --chown=nextjs:nodejs /app/dist ./dist
COPY --from=build --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nextjs:nodejs /app/package*.json ./

USER nextjs

EXPOSE 3000
CMD ["npm", "start"]
```

**Docker Compose for Development**
```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: 
      context: .
      target: development
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://user:password@postgres:5432/myapp
      - REDIS_URL=redis://redis:6379
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      - postgres
      - redis
    networks:
      - app-network

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: myapp
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - app-network

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - app
    networks:
      - app-network

volumes:
  postgres_data:
  redis_data:

networks:
  app-network:
    driver: bridge
```

### CI/CD Pipeline Configuration

**GitHub Actions Workflow**
```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20'
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  test:
    name: Test
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432
      
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 6379:6379
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: ${{ env.NODE_VERSION }}
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run linter
      run: npm run lint
    
    - name: Run type checking
      run: npm run type-check
    
    - name: Run unit tests
      run: npm run test:unit
      env:
        NODE_ENV: test
    
    - name: Run integration tests
      run: npm run test:integration
      env:
        NODE_ENV: test
        DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
        REDIS_URL: redis://localhost:6379
    
    - name: Run E2E tests
      run: npm run test:e2e
      env:
        NODE_ENV: test
        DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
        REDIS_URL: redis://localhost:6379

  security:
    name: Security Scan
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - name: Run npm audit
      run: npm audit --audit-level moderate
    
    - name: Run Snyk to check for vulnerabilities
      uses: snyk/actions/node@master
      env:
        SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

  build-and-push:
    name: Build and Push Docker Image
    runs-on: ubuntu-latest
    needs: [test, security]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Log in to Container Registry
      uses: docker/login-action@v3
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v5
      with:
        images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
        tags: |
          type=ref,event=branch
          type=sha,prefix={{branch}}-
          type=raw,value=latest,enable={{is_default_branch}}
    
    - name: Build and push Docker image
      uses: docker/build-push-action@v5
      with:
        context: .
        push: true
        target: production
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}

  deploy:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: build-and-push
    environment: production
    if: github.ref == 'refs/heads/main'
    
    steps:
    - name: Deploy to Kubernetes
      run: |
        kubectl set image deployment/myapp \
          myapp=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
```

**Kubernetes Deployment**
```yaml
# k8s/deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: myapp
  namespace: production
  labels:
    app: myapp
spec:
  replicas: 3
  selector:
    matchLabels:
      app: myapp
  template:
    metadata:
      labels:
        app: myapp
    spec:
      containers:
      - name: myapp
        image: ghcr.io/myorg/myapp:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: myapp-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: myapp-secrets
              key: redis-url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5

---
apiVersion: v1
kind: Service
metadata:
  name: myapp-service
  namespace: production
spec:
  selector:
    app: myapp
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: ClusterIP

---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: myapp-ingress
  namespace: production
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/rate-limit: "100"
spec:
  tls:
  - hosts:
    - api.myapp.com
    secretName: myapp-tls
  rules:
  - host: api.myapp.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: myapp-service
            port:
              number: 80
```

### Infrastructure as Code

**Terraform Configuration**
```hcl
# main.tf
terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
  
  backend "s3" {
    bucket = "myapp-terraform-state"
    key    = "production/terraform.tfstate"
    region = "us-west-2"
  }
}

provider "aws" {
  region = var.aws_region
}

# VPC
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  
  tags = {
    Name = "myapp-vpc"
  }
}

# EKS Cluster
resource "aws_eks_cluster" "main" {
  name     = "myapp-cluster"
  role_arn = aws_iam_role.cluster.arn
  version  = "1.27"
  
  vpc_config {
    subnet_ids = [
      aws_subnet.private_1.id,
      aws_subnet.private_2.id,
      aws_subnet.public_1.id,
      aws_subnet.public_2.id
    ]
    endpoint_private_access = true
    endpoint_public_access  = true
  }
  
  depends_on = [
    aws_iam_role_policy_attachment.cluster_amazon_eks_cluster_policy,
    aws_iam_role_policy_attachment.cluster_amazon_eks_vpc_resource_controller,
  ]
}

# RDS Instance
resource "aws_db_instance" "main" {
  identifier = "myapp-db"
  
  engine         = "postgres"
  engine_version = "15.3"
  instance_class = "db.t3.micro"
  
  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type          = "gp3"
  storage_encrypted     = true
  
  db_name  = "myapp"
  username = "dbadmin"
  password = var.db_password
  
  vpc_security_group_ids = [aws_security_group.rds.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name
  
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  skip_final_snapshot = true
  deletion_protection = false
  
  tags = {
    Name = "myapp-database"
  }
}

# ElastiCache Redis
resource "aws_elasticache_subnet_group" "main" {
  name       = "myapp-cache-subnet"
  subnet_ids = [aws_subnet.private_1.id, aws_subnet.private_2.id]
}

resource "aws_elasticache_replication_group" "main" {
  replication_group_id       = "myapp-redis"
  description                = "Redis cluster for myapp"
  
  node_type                  = "cache.t3.micro"
  port                       = 6379
  parameter_group_name       = "default.redis7"
  
  num_cache_clusters         = 2
  automatic_failover_enabled = true
  
  subnet_group_name = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]
  
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  
  tags = {
    Name = "myapp-redis"
  }
}
```

---

## Observability & Monitoring

### Structured Logging

**Winston Logger Configuration**
```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'myapp-backend',
    version: process.env.APP_VERSION || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add file transport for production
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error'
  }));
  
  logger.add(new winston.transports.File({
    filename: 'logs/combined.log'
  }));
}

module.exports = logger;
```

**Correlation ID Middleware**
```javascript
const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

const correlationMiddleware = (req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || uuidv4();
  
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);
  
  // Create child logger with correlation ID
  req.logger = logger.child({ correlationId });
  
  // Log request
  req.logger.info('Incoming request', {
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent'],
    ip: req.ip
  });
  
  // Override res.json to log responses
  const originalJson = res.json;
  res.json = function(data) {
    req.logger.info('Outgoing response', {
      statusCode: res.statusCode,
      responseTime: Date.now() - req.startTime
    });
    return originalJson.call(this, data);
  };
  
  req.startTime = Date.now();
  next();
};

module.exports = correlationMiddleware;
```

### Metrics Collection

**Prometheus Metrics**
```javascript
const prometheus = require('prom-client');

// Custom metrics
const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const httpRequestsTotal = new prometheus.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const activeUsers = new prometheus.Gauge({
  name: 'active_users_total',
  help: 'Number of currently active users'
});

const databaseConnectionsActive = new prometheus.Gauge({
  name: 'database_connections_active',
  help: 'Number of active database connections'
});

// Metrics middleware
const metricsMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - startTime) / 1000;
    const route = req.route ? req.route.path : req.path;
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode)
      .observe(duration);
    
    httpRequestsTotal
      .labels(req.method, route, res.statusCode)
      .inc();
  });
  
  next();
};

// Metrics endpoint
const getMetrics = async (req, res) => {
  res.set('Content-Type', prometheus.register.contentType);
  res.end(await prometheus.register.metrics());
};

module.exports = {
  httpRequestDuration,
  httpRequestsTotal,
  activeUsers,
  databaseConnectionsActive,
  metricsMiddleware,
  getMetrics
};
```

### Distributed Tracing

**OpenTelemetry Implementation**
```javascript
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { JaegerExporter } = require('@opentelemetry/exporter-jaeger');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

const jaegerExporter = new JaegerExporter({
  endpoint: process.env.JAEGER_ENDPOINT || 'http://localhost:14268/api/traces'
});

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'myapp-backend',
    [SemanticResourceAttributes.SERVICE_VERSION]: process.env.APP_VERSION || '1.0.0',
    [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development'
  }),
  traceExporter: jaegerExporter,
  instrumentations: [getNodeAutoInstrumentations()]
});

sdk.start();

// Custom tracing
const { trace } = require('@opentelemetry/api');

class TracingService {
  static createSpan(name, options = {}) {
    const tracer = trace.getTracer('myapp-backend');
    return tracer.startSpan(name, options);
  }
  
  static async withSpan(name, fn, options = {}) {
    const span = this.createSpan(name, options);
    
    try {
      const result = await fn(span);
      span.setStatus({ code: 1 }); // OK
      return result;
    } catch (error) {
      span.setStatus({ 
        code: 2, // ERROR
        message: error.message 
      });
      span.recordException(error);
      throw error;
    } finally {
      span.end();
    }
  }
}

module.exports = TracingService;
```

### Health Checks

**Comprehensive Health Check System**
```javascript
class HealthChecker {
  constructor() {
    this.checks = new Map();
  }
  
  addCheck(name, checkFn, options = {}) {
    this.checks.set(name, {
      fn: checkFn,
      timeout: options.timeout || 5000,
      critical: options.critical !== false
    });
  }
  
  async runCheck(name, check) {
    const startTime = Date.now();
    
    try {
      await Promise.race([
        check.fn(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), check.timeout)
        )
      ]);
      
      return {
        name,
        status: 'healthy',
        duration: Date.now() - startTime,
        critical: check.critical
      };
    } catch (error) {
      return {
        name,
        status: 'unhealthy',
        error: error.message,
        duration: Date.now() - startTime,
        critical: check.critical
      };
    }
  }
  
  async checkHealth() {
    const results = await Promise.allSettled(
      Array.from(this.checks.entries()).map(([name, check]) => 
        this.runCheck(name, check)
      )
    );
    
    const healthResults = results.map(result => result.value);
    const criticalFailures = healthResults.filter(
      result => result.critical && result.status === 'unhealthy'
    );
    
    return {
      status: criticalFailures.length === 0 ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      checks: healthResults,
      uptime: process.uptime()
    };
  }
}

// Initialize health checker
const healthChecker = new HealthChecker();

// Database check
healthChecker.addCheck('database', async () => {
  const result = await pool.query('SELECT 1');
  if (!result) throw new Error('Database query failed');
});

// Redis check
healthChecker.addCheck('redis', async () => {
  const pong = await redis.ping();
  if (pong !== 'PONG') throw new Error('Redis ping failed');
});

// External API check
healthChecker.addCheck('external-api', async () => {
  const response = await fetch('https://api.external-service.com/health');
  if (!response.ok) throw new Error('External API unhealthy');
}, { critical: false });

// Health endpoints
app.get('/health', async (req, res) => {
  const health = await healthChecker.checkHealth();
  res.status(health.status === 'healthy' ? 200 : 503).json(health);
});

app.get('/ready', async (req, res) => {
  const health = await healthChecker.checkHealth();
  const criticalChecks = health.checks.filter(check => check.critical);
  const allCriticalHealthy = criticalChecks.every(check => check.status === 'healthy');
  
  res.status(allCriticalHealthy ? 200 : 503).json({
    status: allCriticalHealthy ? 'ready' : 'not-ready',
    checks: criticalChecks
  });
});
```

---

## Modern Frameworks

### Node.js Framework Comparison

**Express.js - Traditional & Reliable**
```javascript
const express = require('express');
const app = express();

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());

// Routes
app.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ data: user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

**Fastify - High Performance**
```javascript
const fastify = require('fastify')({ 
  logger: true,
  requestIdHeader: 'x-request-id'
});

// Schema validation
const getUserSchema = {
  params: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' }
    },
    required: ['id']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            name: { type: 'string' }
          }
        }
      }
    }
  }
};

fastify.get('/users/:id', { schema: getUserSchema }, async (request, reply) => {
  const user = await User.findById(request.params.id);
  
  if (!user) {
    return reply.code(404).send({ error: 'User not found' });
  }
  
  return { data: user };
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
```

**NestJS - Enterprise Architecture**
```typescript
// user.controller.ts
import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  async create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }
}

// user.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(createUserDto);
    return this.userRepository.save(user);
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}

// user.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { User } from './user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
```

### Python Framework Comparison

**FastAPI - Modern Python API Framework**
```python
# main.py
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
import uvicorn

app = FastAPI(title="MyApp API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class UserCreate(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str

class UserResponse(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: str
    
    class Config:
        from_attributes = True

# Routes
@app.post("/users", response_model=UserResponse, status_code=201)
async def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = User(**user.dict())
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

**Django REST Framework - Full-Featured**
```python
# models.py
from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

# serializers.py
from rest_framework import serializers
from .models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'created_at']

class CreateUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['email', 'password', 'first_name', 'last_name']
    
    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

# views.py
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import User
from .serializers import UserSerializer, CreateUserSerializer

class UserCreateView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = CreateUserSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            UserSerializer(user).data,
            status=status.HTTP_201_CREATED
        )

class UserDetailView(generics.RetrieveAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
```

---

## Code Quality

### Linting & Formatting

**ESLint Configuration**
```json
{
  "extends": [
    "eslint:recommended",
    "@typescript-eslint/recommended",
    "prettier"
  ],
  "plugins": [
    "@typescript-eslint",
    "import",
    "security",
    "node"
  ],
  "rules": {
    "no-console": "warn",
    "no-unused-vars": "error",
    "no-var": "error",
    "prefer-const": "error",
    "eqeqeq": ["error", "always"],
    "curly": ["error", "all"],
    "import/order": [
      "error",
      {
        "groups": [
          "builtin",
          "external",
          "internal",
          "parent",
          "sibling",
          "index"
        ],
        "newlines-between": "always"
      }
    ],
    "security/detect-sql-injection": "error",
    "security/detect-object-injection": "error",
    "node/no-deprecated-api": "error",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn"
  },
  "env": {
    "node": true,
    "es2022": true,
    "jest": true
  },
  "parserOptions": {
    "ecmaVersion": 2022,
    "sourceType": "module"
  }
}
```

**Prettier Configuration**
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2,
  "useTabs": false,
  "bracketSpacing": true,
  "arrowParens": "avoid",
  "endOfLine": "lf"
}
```

**Husky Pre-commit Hooks**
```json
{
  "scripts": {
    "prepare": "husky install"
  },
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged",
      "pre-push": "npm run test"
    }
  },
  "lint-staged": {
    "*.{js,ts}": [
      "eslint --fix",
      "prettier --write",
      "git add"
    ],
    "*.{json,md,yml}": [
      "prettier --write",
      "git add"
    ]
  }
}
```

### Static Analysis

**SonarQube Configuration**
```properties
# sonar-project.properties
sonar.projectKey=myapp-backend
sonar.projectName=MyApp Backend
sonar.projectVersion=1.0.0

sonar.sources=src
sonar.tests=tests
sonar.exclusions=**/node_modules/**,**/dist/**,**/coverage/**

sonar.javascript.lcov.reportPaths=coverage/lcov.info
sonar.testExecutionReportPaths=coverage/test-report.xml

sonar.coverage.exclusions=**/*.test.js,**/*.spec.js,**/migrations/**
```

**CodeQL Analysis**
```yaml
# .github/workflows/codeql-analysis.yml
name: "CodeQL"

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
  schedule:
    - cron: '0 0 * * 0'

jobs:
  analyze:
    name: Analyze
    runs-on: ubuntu-latest
    
    strategy:
      fail-fast: false
      matrix:
        language: [ 'javascript' ]
    
    steps:
    - name: Checkout repository
      uses: actions/checkout@v4
    
    - name: Initialize CodeQL
      uses: github/codeql-action/init@v2
      with:
        languages: ${{ matrix.language }}
    
    - name: Perform CodeQL Analysis
      uses: github/codeql-action/analyze@v2
```

---

## Project Structure

### Modular Architecture

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── redis.js
│   │   ├── logger.js
│   │   └── environment.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   └── index.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── validation.middleware.js
│   │   ├── cors.middleware.js
│   │   └── error.middleware.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── index.js
│   │   └── base.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   └── index.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── email.service.js
│   │   └── cache.service.js
│   ├── utils/
│   │   ├── validation.js
│   │   ├── encryption.js
│   │   ├── response.js
│   │   └── constants.js
│   ├── migrations/
│   │   ├── 001_create_users.sql
│   │   └── 002_add_user_profiles.sql
│   └── app.js
├── tests/
│   ├── unit/
│   │   ├── services/
│   │   ├── controllers/
│   │   └── utils/
│   ├── integration/
│   │   ├── auth.test.js
│   │   └── user.test.js
│   ├── e2e/
│   │   └── api.test.js
│   └── fixtures/
│       ├── users.json
│       └── test-data.sql
├── docs/
│   ├── api.md
│   ├── deployment.md
│   └── architecture.md
├── scripts/
│   ├── setup.sh
│   ├── migrate.js
│   └── seed.js
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── docker-compose.prod.yml
├── k8s/
│   ├── deployment.yml
│   ├── service.yml
│   └── ingress.yml
├── .github/
│   └── workflows/
│       ├── ci-cd.yml
│       └── security.yml
├── package.json
├── .env.example
├── .gitignore
├── .eslintrc.json
├── .prettierrc
├── jest.config.js
└── README.md
```

### Dependency Injection Pattern

```javascript
// Container for dependency injection
class DIContainer {
  constructor() {
    this.services = new Map();
    this.instances = new Map();
  }
  
  register(name, definition) {
    this.services.set(name, definition);
  }
  
  get(name) {
    if (this.instances.has(name)) {
      return this.instances.get(name);
    }
    
    const serviceDefinition = this.services.get(name);
    if (!serviceDefinition) {
      throw new Error(`Service ${name} not found`);
    }
    
    const instance = serviceDefinition(this);
    this.instances.set(name, instance);
    return instance;
  }
}

// Service definitions
const container = new DIContainer();

container.register('database', () => {
  return new DatabaseConnection(process.env.DATABASE_URL);
});

container.register('userRepository', (container) => {
  return new UserRepository(container.get('database'));
});

container.register('emailService', () => {
  return new EmailService(process.env.EMAIL_API_KEY);
});

container.register('userService', (container) => {
  return new UserService(
    container.get('userRepository'),
    container.get('emailService')
  );
});

// Usage in controllers
class UserController {
  constructor(container) {
    this.userService = container.get('userService');
  }
  
  async createUser(req, res) {
    try {
      const user = await this.userService.createUser(req.body);
      res.status(201).json({ data: user });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}
```

---

## Summary

This comprehensive guide covers the essential backend development best practices for 2025:

1. **Architecture**: Microservices, event-driven patterns, and proven design patterns
2. **API Design**: RESTful principles, GraphQL, and proper versioning strategies
3. **Security**: OWASP compliance, authentication, and input validation
4. **Performance**: Multi-level caching, database optimization, and load balancing
5. **Testing**: Comprehensive test strategies with modern tools
6. **DevOps**: Containerization, CI/CD pipelines, and infrastructure as code
7. **Observability**: Structured logging, metrics, and distributed tracing
8. **Quality**: Automated linting, formatting, and static analysis

These practices ensure scalable, maintainable, and secure backend systems ready for production deployment in 2025 and beyond.