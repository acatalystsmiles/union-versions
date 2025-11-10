import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { VitePWA } from 'vite-plugin-pwa';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production';
  
  return {
    // Entry point for the application
    root: '.',
    
    // Build configuration
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: !isProduction,
      minify: isProduction ? 'terser' : false,
      
      // Optimize bundle splitting
      rollupOptions: {
        input: {
          main: './union-pixel-prototype.html'
        },
        output: {
          // Split chunks for better caching
          manualChunks: {
            // Three.js into separate chunk
            'three': ['three'],
            
            // Vendor libraries
            'vendor': ['axios', 'lodash-es', 'uuid'],
            
            // Vue ecosystem (if used in future)
            'vue-vendor': ['vue', 'vue-router', 'pinia']
          },
          
          // Optimize chunk naming
          chunkFileNames: isProduction 
            ? 'assets/js/[name].[hash].js'
            : 'assets/js/[name].js',
          assetFileNames: isProduction
            ? 'assets/[ext]/[name].[hash].[ext]'
            : 'assets/[ext]/[name].[ext]'
        }
      },
      
      // Terser options for production
      terserOptions: isProduction ? {
        compress: {
          drop_console: true,
          drop_debugger: true,
          pure_funcs: ['console.log', 'console.info', 'console.debug']
        },
        mangle: {
          safari10: true
        },
        format: {
          safari10: true,
          comments: false
        }
      } : undefined,
      
      // Target modern browsers for smaller bundles
      target: 'esnext',
      
      // Chunk size warnings
      chunkSizeWarningLimit: 1000
    },
    
    // Development server
    server: {
      port: 8080,
      host: true,
      open: true,
      cors: true
    },
    
    // Preview server (for testing production builds)
    preview: {
      port: 8081,
      host: true
    },
    
    // Plugins
    plugins: [
      // Legacy browser support
      legacy({
        targets: ['defaults', 'not IE 11']
      }),
      
      // Bundle analyzer (only in production)
      isProduction && visualizer({
        filename: 'dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true
      }),
      
      // Progressive Web App
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'cdn-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets'
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
                }
              }
            }
          ]
        },
        manifest: {
          name: 'Union Civic Platform',
          short_name: 'UnionCivic',
          description: 'Advanced Political Data Visualization and Engagement Platform',
          theme_color: '#1A1A2E',
          background_color: '#FEFEFE',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: 'assets/icons/icon-192x192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: 'assets/icons/icon-512x512.png',
              sizes: '512x512',
              type: 'image/png'
            }
          ]
        }
      })
    ].filter(Boolean),
    
    // Optimization settings
    optimizeDeps: {
      include: ['three'],
      exclude: ['vue-demi']
    },
    
    // CSS configuration
    css: {
      postcss: {
        plugins: [
          require('autoprefixer'),
          ...(isProduction ? [require('cssnano')({ preset: 'default' })] : [])
        ]
      }
    },
    
    // Define global constants
    define: {
      __VUE_OPTIONS_API__: false,
      __VUE_PROD_DEVTOOLS__: false,
      __VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0')
    },
    
    // Resolve configuration
    resolve: {
      alias: {
        '@': new URL('./src', import.meta.url).pathname
      }
    }
  };
});