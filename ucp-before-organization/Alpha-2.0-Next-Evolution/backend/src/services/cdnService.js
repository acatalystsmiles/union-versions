import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';

class CDNService {
    constructor() {
        this.config = {
            enabled: process.env.CDN_ENABLED === 'true',
            provider: process.env.CDN_PROVIDER || 'cloudflare', // cloudflare, aws, azure, google
            baseUrl: process.env.CDN_BASE_URL || 'https://cdn.unioncivicplatform.com',
            version: process.env.ASSET_VERSION || this.generateVersion(),
            
            // Asset optimization settings
            imageFormats: {
                webp: { quality: 85, enabled: true },
                avif: { quality: 80, enabled: true },
                jpeg: { quality: 85, enabled: true },
                png: { compression: 6, enabled: true }
            },
            
            // Cache control settings
            cacheControl: {
                static: 'public, max-age=31536000, immutable', // 1 year
                images: 'public, max-age=2592000', // 30 days
                fonts: 'public, max-age=31536000, immutable', // 1 year
                api: 'public, max-age=300', // 5 minutes
                html: 'public, max-age=0, must-revalidate'
            }
        };

        this.assetManifest = new Map();
        this.initializeCDN();
    }

    async initializeCDN() {
        if (this.config.enabled) {
            console.log(`🌐 CDN enabled: ${this.config.provider.toUpperCase()}`);
            await this.loadAssetManifest();
            await this.setupAssetOptimization();
        } else {
            console.log('📦 CDN disabled - using local assets');
        }
    }

    generateVersion() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    }

    // ===== ASSET URL GENERATION =====

    getAssetUrl(assetPath, options = {}) {
        if (!this.config.enabled) {
            return assetPath;
        }

        const { 
            version = this.config.version,
            format = null,
            quality = null,
            width = null,
            height = null
        } = options;

        // Check if asset has been processed and has a hash
        const hashedPath = this.assetManifest.get(assetPath) || assetPath;
        
        let url = `${this.config.baseUrl}/${hashedPath}`;
        
        // Add query parameters for image optimization
        const params = new URLSearchParams();
        
        if (version) params.append('v', version);
        if (format) params.append('format', format);
        if (quality) params.append('q', quality);
        if (width) params.append('w', width);
        if (height) params.append('h', height);
        
        const queryString = params.toString();
        if (queryString) {
            url += `?${queryString}`;
        }
        
        return url;
    }

    getOptimizedImageUrl(imagePath, options = {}) {
        const { 
            format = 'webp',
            quality = 85,
            width = null,
            height = null,
            fallback = 'jpeg'
        } = options;

        // Generate URLs for different formats
        const urls = {
            webp: this.getAssetUrl(imagePath, { format: 'webp', quality, width, height }),
            avif: this.getAssetUrl(imagePath, { format: 'avif', quality: quality - 5, width, height }),
            fallback: this.getAssetUrl(imagePath, { format: fallback, quality, width, height })
        };

        return urls;
    }

    // ===== RESPONSIVE IMAGE GENERATION =====

    generateResponsiveImageSrcSet(imagePath, sizes = [320, 640, 960, 1280, 1920]) {
        const srcSets = {
            webp: sizes.map(width => 
                `${this.getAssetUrl(imagePath, { format: 'webp', width })} ${width}w`
            ).join(', '),
            
            jpeg: sizes.map(width => 
                `${this.getAssetUrl(imagePath, { format: 'jpeg', width })} ${width}w`
            ).join(', ')
        };

        return srcSets;
    }

    // ===== ASSET PRELOADING =====

    generatePreloadLinks(assets) {
        const preloadLinks = [];
        
        for (const asset of assets) {
            const { path: assetPath, type, importance = 'high' } = asset;
            const url = this.getAssetUrl(assetPath);
            
            let as, crossorigin = '';
            
            switch (type) {
                case 'script':
                    as = 'script';
                    break;
                case 'style':
                    as = 'style';
                    break;
                case 'font':
                    as = 'font';
                    crossorigin = 'crossorigin';
                    break;
                case 'image':
                    as = 'image';
                    break;
                default:
                    continue;
            }
            
            preloadLinks.push(
                `<link rel="preload" href="${url}" as="${as}" ${crossorigin} importance="${importance}">`
            );
        }
        
        return preloadLinks;
    }

    // ===== CRITICAL RESOURCES =====

    getCriticalCSS() {
        const criticalAssets = [
            'css/critical.css',
            'css/layout.css',
            'css/typography.css'
        ];

        return criticalAssets.map(asset => ({
            url: this.getAssetUrl(asset),
            inline: true // Should be inlined in HTML head
        }));
    }

    getCriticalJS() {
        const criticalScripts = [
            'js/critical.js',
            'js/performance.js',
            'js/analytics.js'
        ];

        return criticalScripts.map(asset => ({
            url: this.getAssetUrl(asset),
            async: false,
            defer: false
        }));
    }

    // ===== ASSET MANIFEST MANAGEMENT =====

    async loadAssetManifest() {
        try {
            const manifestPath = path.join(process.cwd(), 'dist', 'asset-manifest.json');
            const manifestData = await fs.readFile(manifestPath, 'utf-8');
            const manifest = JSON.parse(manifestData);
            
            for (const [original, hashed] of Object.entries(manifest)) {
                this.assetManifest.set(original, hashed);
            }
            
            console.log(`📋 Loaded asset manifest with ${this.assetManifest.size} entries`);
        } catch (error) {
            console.log('📋 Asset manifest not found - using original paths');
        }
    }

    async generateAssetManifest(distPath) {
        const manifest = {};
        
        try {
            const files = await this.getAllFiles(distPath);
            
            for (const file of files) {
                const relativePath = path.relative(distPath, file);
                const content = await fs.readFile(file);
                const hash = crypto.createHash('md5').update(content).digest('hex').substring(0, 8);
                const ext = path.extname(file);
                const name = path.basename(file, ext);
                const dir = path.dirname(relativePath);
                
                const hashedFilename = `${name}.${hash}${ext}`;
                const hashedPath = dir === '.' ? hashedFilename : `${dir}/${hashedFilename}`;
                
                manifest[relativePath] = hashedPath;
            }
            
            const manifestPath = path.join(distPath, 'asset-manifest.json');
            await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
            
            console.log(`📋 Generated asset manifest with ${Object.keys(manifest).length} entries`);
            return manifest;
        } catch (error) {
            console.error('Error generating asset manifest:', error);
            return {};
        }
    }

    async getAllFiles(dir) {
        const files = [];
        const items = await fs.readdir(dir, { withFileTypes: true });
        
        for (const item of items) {
            const fullPath = path.join(dir, item.name);
            if (item.isDirectory()) {
                files.push(...await this.getAllFiles(fullPath));
            } else {
                files.push(fullPath);
            }
        }
        
        return files;
    }

    // ===== CDN CACHE MANAGEMENT =====

    async invalidateCache(paths = []) {
        if (!this.config.enabled) {
            return { success: true, message: 'CDN disabled' };
        }

        console.log(`🗑️ Invalidating CDN cache for ${paths.length} paths...`);
        
        try {
            switch (this.config.provider) {
                case 'cloudflare':
                    return await this.invalidateCloudflareCache(paths);
                case 'aws':
                    return await this.invalidateAWSCache(paths);
                case 'azure':
                    return await this.invalidateAzureCache(paths);
                default:
                    return { success: false, message: 'Unknown CDN provider' };
            }
        } catch (error) {
            console.error('CDN cache invalidation error:', error);
            return { success: false, error: error.message };
        }
    }

    async invalidateCloudflareCache(paths) {
        // Mock implementation - in production would use Cloudflare API
        console.log('🌤️ Cloudflare cache invalidation:', paths);
        return { success: true, provider: 'cloudflare', paths };
    }

    async invalidateAWSCache(paths) {
        // Mock implementation - in production would use AWS CloudFront API
        console.log('☁️ AWS CloudFront cache invalidation:', paths);
        return { success: true, provider: 'aws', paths };
    }

    async invalidateAzureCache(paths) {
        // Mock implementation - in production would use Azure CDN API
        console.log('🔷 Azure CDN cache invalidation:', paths);
        return { success: true, provider: 'azure', paths };
    }

    // ===== PERFORMANCE OPTIMIZATION =====

    async setupAssetOptimization() {
        console.log('⚡ Setting up asset optimization...');
        
        // Image optimization settings
        this.imageOptimization = {
            jpeg: { quality: 85, progressive: true },
            png: { quality: 85, compressionLevel: 6 },
            webp: { quality: 85, method: 6 },
            avif: { quality: 80, speed: 2 }
        };
        
        // Font optimization
        this.fontOptimization = {
            woff2: { enabled: true },
            woff: { enabled: true, fallback: true },
            subset: { enabled: true, charset: 'latin,latin-ext' },
            preload: { enabled: true }
        };
        
        console.log('✅ Asset optimization configured');
    }

    generateContentSecurityPolicy() {
        if (!this.config.enabled) {
            return {};
        }

        const cdnDomain = new URL(this.config.baseUrl).hostname;
        
        return {
            'default-src': ["'self'"],
            'script-src': ["'self'", cdnDomain, "'unsafe-inline'", "'unsafe-eval'"],
            'style-src': ["'self'", cdnDomain, "'unsafe-inline'"],
            'img-src': ["'self'", cdnDomain, 'data:', 'blob:'],
            'font-src': ["'self'", cdnDomain],
            'connect-src': ["'self'", 'wss:', 'ws:'],
            'media-src': ["'self'", cdnDomain],
            'object-src': ["'none'"],
            'base-uri': ["'self'"],
            'form-action': ["'self'"]
        };
    }

    // ===== ASSET PREFETCHING =====

    generatePrefetchLinks(routes) {
        const prefetchLinks = [];
        
        for (const route of routes) {
            const { path: routePath, priority = 'low', assets = [] } = route;
            
            // Prefetch route itself
            prefetchLinks.push(
                `<link rel="prefetch" href="${routePath}" importance="${priority}">`
            );
            
            // Prefetch route-specific assets
            for (const asset of assets) {
                const assetUrl = this.getAssetUrl(asset);
                prefetchLinks.push(
                    `<link rel="prefetch" href="${assetUrl}" importance="${priority}">`
                );
            }
        }
        
        return prefetchLinks;
    }

    // ===== CRITICAL RESOURCE HINTS =====

    generateResourceHints() {
        const hints = [];
        
        if (this.config.enabled) {
            const cdnDomain = new URL(this.config.baseUrl).hostname;
            
            // DNS prefetch for CDN domain
            hints.push(`<link rel="dns-prefetch" href="//${cdnDomain}">`);
            
            // Preconnect to CDN
            hints.push(`<link rel="preconnect" href="${this.config.baseUrl}" crossorigin>`);
        }
        
        // DNS prefetch for external services
        const externalDomains = [
            'fonts.googleapis.com',
            'fonts.gstatic.com',
            'api.unioncivicplatform.com'
        ];
        
        for (const domain of externalDomains) {
            hints.push(`<link rel="dns-prefetch" href="//${domain}">`);
        }
        
        return hints;
    }

    // ===== PERFORMANCE MONITORING =====

    getPerformanceMetrics() {
        return {
            enabled: this.config.enabled,
            provider: this.config.provider,
            baseUrl: this.config.baseUrl,
            version: this.config.version,
            assetCount: this.assetManifest.size,
            cacheHitRate: this.calculateCacheHitRate(),
            avgResponseTime: this.calculateAvgResponseTime()
        };
    }

    calculateCacheHitRate() {
        // Mock implementation - in production would track actual cache hits
        return 0.95; // 95% cache hit rate
    }

    calculateAvgResponseTime() {
        // Mock implementation - in production would track actual response times
        return 50; // 50ms average response time
    }

    // ===== UTILITY METHODS =====

    isStaticAsset(filePath) {
        const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.woff', '.woff2', '.ttf', '.eot'];
        return staticExtensions.some(ext => filePath.endsWith(ext));
    }

    getCacheControlHeaders(filePath) {
        if (filePath.includes('/api/')) {
            return this.config.cacheControl.api;
        } else if (this.isStaticAsset(filePath)) {
            if (filePath.match(/\.(woff|woff2|ttf|eot)$/)) {
                return this.config.cacheControl.fonts;
            } else if (filePath.match(/\.(png|jpg|jpeg|gif|svg|webp|avif)$/)) {
                return this.config.cacheControl.images;
            } else {
                return this.config.cacheControl.static;
            }
        } else {
            return this.config.cacheControl.html;
        }
    }
}

export default new CDNService();