/**
 * PM2 Ecosystem Configuration for Union v2.8 Backend
 *
 * Production process management configuration
 * Usage: pm2 start ecosystem.config.js --env production
 */

module.exports = {
  apps: [
    {
      name: 'union-v2.8-backend',
      script: 'server.js',
      instances: 'max', // Use all available CPU cores
      exec_mode: 'cluster',

      // Environment configuration
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },

      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      },

      // Logging
      log_file: 'logs/pm2-combined.log',
      out_file: 'logs/pm2-out.log',
      error_file: 'logs/pm2-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      // Process management
      watch: false, // Disable in production
      ignore_watch: ['node_modules', 'logs'],
      max_memory_restart: '1G',

      // Restart policy
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',

      // Advanced options
      kill_timeout: 5000,
      listen_timeout: 3000,

      // Monitoring
      monitoring: false, // Enable PM2 Plus monitoring if needed

      // Source map support for better error traces
      source_map_support: true,

      // Graceful shutdown
      wait_ready: true,

      // Environment variables file
      env_file: '.env.production'
    }
  ],

  deploy: {
    production: {
      user: 'deploy',
      host: ['your-server.com'],
      ref: 'origin/main',
      repo: 'https://github.com/your-org/union-v2.8.git',
      path: '/var/www/union-v2.8',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};