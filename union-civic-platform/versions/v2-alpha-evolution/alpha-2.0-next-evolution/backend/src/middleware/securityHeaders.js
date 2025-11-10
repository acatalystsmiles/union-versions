import helmet from 'helmet';
import environmentManager from '../config/environment.js';

/**
 * Advanced Security Headers and Content Security Policy
 * Comprehensive protection against XSS, clickjacking, and other web vulnerabilities
 */

class SecurityHeadersManager {
    constructor() {
        this.config = environmentManager.get('security.headers') || {};
        this.isDevelopment = process.env.NODE_ENV === 'development';
        this.isProduction = process.env.NODE_ENV === 'production';
        
        console.log('🛡️ Security headers manager initialized');
    }

    // Generate nonce for inline scripts and styles
    async generateNonce() {
        const crypto = await import('crypto');
        return crypto.randomBytes(16).toString('base64');
    }

    // Content Security Policy configuration
    getCSPDirectives() {
        const baseDirectives = {
            defaultSrc: ["'self'"],
            
            // Script sources - allowing necessary external services for civic data
            scriptSrc: [
                "'self'",
                "'unsafe-inline'", // Required for some React functionality - TODO: replace with nonces in production
                "https://cdn.jsdelivr.net", // CDN for libraries
                "https://unpkg.com", // Package CDN
                "https://www.google.com", // Google services (reCAPTCHA, analytics)
                "https://www.gstatic.com", // Google static content
                "https://maps.googleapis.com", // Google Maps for civic location data
                "https://api.mapbox.com", // Mapbox for mapping
                "https://js.stripe.com", // Stripe for donations/payments
                "https://connect.facebook.net", // Facebook SDK
                "https://platform.twitter.com", // Twitter widgets
                "https://apis.google.com" // Google APIs
            ],
            
            // Style sources
            styleSrc: [
                "'self'",
                "'unsafe-inline'", // Required for dynamic styles - TODO: implement CSP Level 3 hashes
                "https://fonts.googleapis.com", // Google Fonts
                "https://cdn.jsdelivr.net", // CDN stylesheets
                "https://unpkg.com", // Package stylesheets
                "https://api.mapbox.com" // Mapbox styles
            ],
            
            // Font sources
            fontSrc: [
                "'self'",
                "https://fonts.gstatic.com", // Google Fonts
                "https://cdn.jsdelivr.net", // CDN fonts
                "data:" // Data URLs for embedded fonts
            ],
            
            // Image sources - allowing government and civic data sources
            imgSrc: [
                "'self'",
                "data:", // Data URLs for images
                "blob:", // Blob URLs for generated images
                "https:", // All HTTPS sources for civic images
                "https://www.congress.gov", // Official Congress photos
                "https://www.govtrack.us", // GovTrack images
                "https://www.opensecrets.org", // OpenSecrets data visualizations
                "https://api.mapbox.com", // Mapbox map tiles
                "https://maps.googleapis.com", // Google Maps
                "https://www.google.com", // Google services
                "https://www.gravatar.com", // User avatars
                "https://avatars.githubusercontent.com", // GitHub avatars
                "https://pbs.twimg.com", // Twitter images
                "https://platform.twitter.com" // Twitter widgets
            ],
            
            // Media sources
            mediaSrc: [
                "'self'",
                "https://www.youtube.com", // YouTube videos for civic content
                "https://player.vimeo.com", // Vimeo videos
                "blob:" // Blob URLs for audio/video
            ],
            
            // Connection sources - external APIs for civic data
            connectSrc: [
                "'self'",
                "https://api.congress.gov", // Congress API
                "https://www.govtrack.us", // GovTrack API
                "https://api.opensecrets.org", // OpenSecrets API
                "https://api.propublica.org", // ProPublica Congress API
                "https://api.mapbox.com", // Mapbox API
                "https://maps.googleapis.com", // Google Maps API
                "https://api.stripe.com", // Stripe API
                "https://hooks.stripe.com", // Stripe webhooks
                "https://api.twitter.com", // Twitter API
                "https://graph.facebook.com", // Facebook Graph API
                "wss:", // WebSocket connections
                "ws:" // WebSocket connections (dev)
            ],
            
            // Frame sources - for embedded civic content
            frameSrc: [
                "'self'",
                "https://www.youtube.com", // YouTube embeds
                "https://player.vimeo.com", // Vimeo embeds
                "https://www.google.com", // Google services (reCAPTCHA)
                "https://js.stripe.com", // Stripe checkout
                "https://platform.twitter.com", // Twitter embeds
                "https://www.facebook.com" // Facebook embeds
            ],
            
            // Object and embed sources
            objectSrc: ["'none'"], // Disable plugins
            embedSrc: ["'none'"], // Disable embeds except frames
            
            // Form action restrictions
            formAction: [
                "'self'",
                "https://api.congress.gov", // Government forms
                "https://api.stripe.com" // Payment forms
            ],
            
            // Base URI restrictions
            baseUri: ["'self'"],
            
            // Manifest source
            manifestSrc: ["'self'"],
            
            // Worker sources
            workerSrc: [
                "'self'",
                "blob:" // For service workers
            ],
            
            // Child sources (deprecated but included for compatibility)
            childSrc: [
                "'self'",
                "blob:"
            ]
        };

        // Development mode adjustments
        if (this.isDevelopment) {
            baseDirectives.scriptSrc.push("'unsafe-eval'"); // Allow eval for dev tools
            baseDirectives.connectSrc.push("ws://localhost:*"); // Dev servers
            baseDirectives.connectSrc.push("http://localhost:*"); // Local development
        }

        // Production hardening
        if (this.isProduction) {
            baseDirectives.upgradeInsecureRequests = [];
            baseDirectives.blockAllMixedContent = [];
        }

        return baseDirectives;
    }

    // Security headers configuration
    getHelmetConfig(req) {
        return {
            // Content Security Policy
            contentSecurityPolicy: {
                directives: this.getCSPDirectives(),
                reportOnly: this.isDevelopment, // Report-only mode in development
                useDefaults: false // Use our custom directives
            },

            // HTTP Strict Transport Security
            hsts: {
                maxAge: 31536000, // 1 year
                includeSubDomains: true,
                preload: true
            },

            // X-Frame-Options
            frameguard: {
                action: 'deny' // Prevent clickjacking
            },

            // X-Content-Type-Options
            noSniff: true, // Prevent MIME sniffing

            // X-XSS-Protection (legacy but still useful)
            xssFilter: true,

            // Referrer Policy
            referrerPolicy: {
                policy: 'strict-origin-when-cross-origin'
            },

            // X-Permitted-Cross-Domain-Policies
            permittedCrossDomainPolicies: {
                permittedPolicies: 'none'
            },

            // X-Download-Options
            ieNoOpen: true,

            // X-DNS-Prefetch-Control
            dnsPrefetchControl: {
                allow: false
            },

            // Expect-CT header
            expectCt: {
                maxAge: 86400, // 24 hours
                enforce: this.isProduction,
                reportUri: '/api/security/ct-report'
            },

            // Cross-Origin-Embedder-Policy
            crossOriginEmbedderPolicy: false, // Disabled to allow third-party embeds

            // Cross-Origin-Opener-Policy
            crossOriginOpenerPolicy: {
                policy: 'same-origin-allow-popups' // Allow OAuth popups
            },

            // Cross-Origin-Resource-Policy
            crossOriginResourcePolicy: {
                policy: 'cross-origin' // Allow cross-origin for public civic data
            }
        };
    }

    // Additional custom security headers
    customSecurityHeaders() {
        return (req, res, next) => {
            // X-Request-ID for request tracking
            if (!res.get('X-Request-ID')) {
                res.set('X-Request-ID', req.id || Math.random().toString(36).substring(2, 15));
            }

            // X-API-Version
            res.set('X-API-Version', process.env.API_VERSION || '1.0.0');

            // X-Response-Time
            const startTime = Date.now();
            res.on('finish', () => {
                const responseTime = Date.now() - startTime;
                res.set('X-Response-Time', `${responseTime}ms`);
            });

            // Cache-Control for sensitive endpoints
            if (req.path.includes('/api/auth') || req.path.includes('/api/user')) {
                res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
                res.set('Pragma', 'no-cache');
                res.set('Expires', '0');
            }

            // X-Robots-Tag for API endpoints
            if (req.path.startsWith('/api/')) {
                res.set('X-Robots-Tag', 'noindex, nofollow');
            }

            // Server header removal (already done by helmet, but explicit)
            res.removeHeader('X-Powered-By');
            res.removeHeader('Server');

            // Feature Policy / Permissions Policy
            const permissionsPolicy = [
                'geolocation=(self)', // Allow geolocation for civic location features
                'camera=(), microphone=()', // Disable camera/mic by default
                'payment=(self "https://js.stripe.com")', // Allow payments through Stripe
                'usb=(), bluetooth=(), serial=()', // Disable hardware access
                'gyroscope=(), accelerometer=(), magnetometer=()', // Disable sensors
                'fullscreen=(self)', // Allow fullscreen for civic content
                'picture-in-picture=()', // Disable PiP
                'display-capture=()', // Disable screen capture
                'web-share=(self)', // Allow web sharing
                'clipboard-read=(), clipboard-write=(self)' // Controlled clipboard access
            ].join(', ');

            res.set('Permissions-Policy', permissionsPolicy);

            // Security.txt reference
            if (req.path === '/.well-known/security.txt') {
                res.type('text/plain');
                return res.send(`Contact: security@unioncivicplatform.org
Expires: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()}
Encryption: https://keys.openpgp.org/
Preferred-Languages: en
Policy: https://unioncivicplatform.org/security-policy
Hiring: https://unioncivicplatform.org/careers`);
            }

            next();
        };
    }

    // CSP violation reporting endpoint
    cspReportHandler() {
        return (req, res, next) => {
            if (req.path === '/api/security/csp-report' && req.method === 'POST') {
                try {
                    const report = req.body;
                    console.warn('🚨 CSP Violation Report:', JSON.stringify(report, null, 2));
                    
                    // Log to security monitoring system
                    this.logSecurityEvent({
                        type: 'csp_violation',
                        details: report,
                        ip: req.ip,
                        userAgent: req.get('User-Agent'),
                        timestamp: new Date().toISOString()
                    });
                    
                    return res.status(204).end();
                } catch (error) {
                    console.error('Error processing CSP report:', error);
                    return res.status(400).json({ error: 'Invalid report format' });
                }
            }
            next();
        };
    }

    // Certificate Transparency report handler
    ctReportHandler() {
        return (req, res, next) => {
            if (req.path === '/api/security/ct-report' && req.method === 'POST') {
                try {
                    const report = req.body;
                    console.warn('🚨 Certificate Transparency Report:', JSON.stringify(report, null, 2));
                    
                    this.logSecurityEvent({
                        type: 'ct_report',
                        details: report,
                        ip: req.ip,
                        userAgent: req.get('User-Agent'),
                        timestamp: new Date().toISOString()
                    });
                    
                    return res.status(204).end();
                } catch (error) {
                    console.error('Error processing CT report:', error);
                    return res.status(400).json({ error: 'Invalid report format' });
                }
            }
            next();
        };
    }

    // Log security events
    logSecurityEvent(event) {
        // This would integrate with your logging system
        console.log('🔒 Security Event:', JSON.stringify(event, null, 2));
        
        // TODO: Integrate with audit logging system
        // auditLogger.log('SECURITY_EVENT', event);
    }

    // Dynamic CSP based on content
    dynamicCSP() {
        return async (req, res, next) => {
            // Add nonce to res.locals for use in templates
            res.locals.nonce = await this.generateNonce();
            
            // Modify CSP for specific routes if needed
            if (req.path.startsWith('/admin')) {
                // Stricter CSP for admin pages
                req.cspDirectives = {
                    ...this.getCSPDirectives(),
                    scriptSrc: ["'self'", `'nonce-${res.locals.nonce}'`],
                    styleSrc: ["'self'", `'nonce-${res.locals.nonce}'`]
                };
            } else if (req.path.startsWith('/embed')) {
                // More permissive CSP for embeddable content
                req.cspDirectives = {
                    ...this.getCSPDirectives(),
                    frameSrc: ["*"],
                    frameAncestors: ["*"]
                };
            }
            
            next();
        };
    }

    // Main middleware factory
    getSecurityMiddleware() {
        return [
            // Dynamic CSP setup
            this.dynamicCSP(),
            
            // Helmet with our configuration
            (req, res, next) => {
                const config = this.getHelmetConfig(req);
                
                // Override CSP if dynamic CSP is set
                if (req.cspDirectives) {
                    config.contentSecurityPolicy.directives = req.cspDirectives;
                }
                
                helmet(config)(req, res, next);
            },
            
            // Custom security headers
            this.customSecurityHeaders(),
            
            // Report handlers
            this.cspReportHandler(),
            this.ctReportHandler()
        ];
    }

    // Security headers for API responses
    apiSecurityHeaders() {
        return (req, res, next) => {
            // API-specific security headers
            res.set({
                'X-Content-Type-Options': 'nosniff',
                'X-Frame-Options': 'DENY',
                'X-XSS-Protection': '1; mode=block',
                'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
                'Cache-Control': 'no-store, no-cache, must-revalidate, private',
                'Pragma': 'no-cache',
                'Expires': '0'
            });
            
            // CORS headers for API
            const allowedOrigins = this.config.allowedOrigins || [
                'https://unioncivicplatform.org',
                'https://www.unioncivicplatform.org',
                'https://admin.unioncivicplatform.org'
            ];
            
            if (this.isDevelopment) {
                allowedOrigins.push('http://localhost:3000', 'http://localhost:3001');
            }
            
            const origin = req.get('Origin');
            if (allowedOrigins.includes(origin)) {
                res.set('Access-Control-Allow-Origin', origin);
            }
            
            res.set({
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, X-API-Key',
                'Access-Control-Max-Age': '86400', // 24 hours
                'Access-Control-Allow-Credentials': 'true'
            });
            
            next();
        };
    }

    // Security health check endpoint
    securityHealthCheck() {
        return (req, res, next) => {
            if (req.path === '/api/security/health' && req.method === 'GET') {
                const securityStatus = {
                    timestamp: new Date().toISOString(),
                    environment: process.env.NODE_ENV,
                    headers: {
                        hsts: true,
                        csp: true,
                        frameGuard: true,
                        noSniff: true,
                        xssProtection: true
                    },
                    features: {
                        helmetEnabled: true,
                        cspReporting: true,
                        customHeaders: true,
                        apiSecurity: true
                    },
                    status: 'healthy'
                };
                
                return res.json(securityStatus);
            }
            next();
        };
    }
}

// Create singleton instance
const securityHeadersManager = new SecurityHeadersManager();

// Export middleware functions
export const securityHeaders = securityHeadersManager.getSecurityMiddleware();
export const apiSecurityHeaders = securityHeadersManager.apiSecurityHeaders();
export const securityHealthCheck = securityHeadersManager.securityHealthCheck();

export default securityHeadersManager;