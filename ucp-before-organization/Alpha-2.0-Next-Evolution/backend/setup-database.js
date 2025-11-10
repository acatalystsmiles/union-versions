#!/usr/bin/env node

/**
 * Database Setup Script for Union Civic Platform
 * 
 * This script helps set up the PostgreSQL database with proper schema and seed data.
 * Run with: node setup-database.js
 */

import readline from 'readline';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

async function checkPostgreSQL() {
    console.log('🔍 Checking PostgreSQL installation...');
    
    try {
        const version = execSync('psql --version', { encoding: 'utf8' });
        console.log(`✅ PostgreSQL found: ${version.trim()}`);
        return true;
    } catch (error) {
        console.log('❌ PostgreSQL not found or not in PATH');
        console.log('💡 Please install PostgreSQL first:');
        console.log('   Windows: https://www.postgresql.org/download/windows/');
        console.log('   Mac: brew install postgresql');
        console.log('   Ubuntu: sudo apt install postgresql postgresql-contrib');
        return false;
    }
}

async function checkEnvironmentFile() {
    console.log('🔍 Checking environment configuration...');
    
    if (!fs.existsSync('.env')) {
        if (fs.existsSync('.env.example')) {
            console.log('📋 Creating .env from .env.example...');
            fs.copyFileSync('.env.example', '.env');
            console.log('✅ .env file created');
            console.log('⚠️  Please edit .env file with your database credentials');
            return false;
        } else {
            console.log('❌ No .env.example file found');
            return false;
        }
    } else {
        console.log('✅ .env file exists');
        return true;
    }
}

async function createDatabase() {
    console.log('🗄️ Setting up database...');
    
    const dbName = await askQuestion('Database name (default: union_civic_platform): ') || 'union_civic_platform';
    const dbUser = await askQuestion('Database user (default: postgres): ') || 'postgres';
    
    try {
        // Check if database exists
        try {
            const result = execSync(`psql -U ${dbUser} -lqt | cut -d \\| -f 1 | grep -qw ${dbName}`, { encoding: 'utf8' });
            console.log(`✅ Database '${dbName}' already exists`);
        } catch (error) {
            // Database doesn't exist, create it
            console.log(`📝 Creating database '${dbName}'...`);
            execSync(`createdb -U ${dbUser} ${dbName}`, { stdio: 'inherit' });
            console.log(`✅ Database '${dbName}' created`);
        }
        
        return { dbName, dbUser };
    } catch (error) {
        console.log('❌ Failed to create database:', error.message);
        console.log('💡 Make sure PostgreSQL is running and you have the right permissions');
        return null;
    }
}

async function runMigrations() {
    console.log('🚀 Running database migrations...');
    
    try {
        execSync('npm run migrate up', { stdio: 'inherit' });
        console.log('✅ Database schema created successfully');
        return true;
    } catch (error) {
        console.log('❌ Migration failed');
        console.log('💡 Check your database connection settings in .env');
        return false;
    }
}

async function runSeeding() {
    const shouldSeed = await askQuestion('Add sample data? (y/n): ');
    
    if (shouldSeed.toLowerCase() === 'y' || shouldSeed.toLowerCase() === 'yes') {
        console.log('🌱 Seeding database with sample data...');
        
        try {
            execSync('npm run seed all', { stdio: 'inherit' });
            console.log('✅ Sample data added successfully');
            return true;
        } catch (error) {
            console.log('❌ Seeding failed:', error.message);
            return false;
        }
    } else {
        console.log('⏭️ Skipping sample data');
        return true;
    }
}

async function showDatabaseInfo() {
    console.log('📊 Getting database information...');
    
    try {
        execSync('npm run migrate info', { stdio: 'inherit' });
        console.log('\n📋 To see all tables:');
        console.log('   npm run migrate tables');
    } catch (error) {
        console.log('⚠️ Could not retrieve database info');
    }
}

async function testConnection() {
    console.log('🔗 Testing database connection...');
    
    try {
        execSync('node -e "import(\'./src/config/database.js\').then(db => db.connectDatabase().then(() => { console.log(\'✅ Connection successful\'); process.exit(0); }).catch(err => { console.error(\'❌ Connection failed:\', err.message); process.exit(1); }))"', { stdio: 'inherit' });
        return true;
    } catch (error) {
        console.log('❌ Database connection test failed');
        return false;
    }
}

async function main() {
    console.log('🚀 Union Civic Platform Database Setup');
    console.log('=====================================\n');
    
    // Check prerequisites
    const hasPostgreSQL = await checkPostgreSQL();
    if (!hasPostgreSQL) {
        process.exit(1);
    }
    
    const hasEnvFile = await checkEnvironmentFile();
    if (!hasEnvFile) {
        console.log('\n⚠️ Please configure your .env file and run this script again');
        process.exit(1);
    }
    
    // Test connection first
    const canConnect = await testConnection();
    if (!canConnect) {
        console.log('\n❌ Cannot connect to database. Please check your .env configuration');
        process.exit(1);
    }
    
    // Create database if needed
    const dbInfo = await createDatabase();
    if (!dbInfo) {
        process.exit(1);
    }
    
    // Run migrations
    const migrationsSuccess = await runMigrations();
    if (!migrationsSuccess) {
        process.exit(1);
    }
    
    // Run seeding
    await runSeeding();
    
    // Show final info
    await showDatabaseInfo();
    
    console.log('\n🎉 Database setup complete!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Start the backend server: npm run dev');
    console.log('2. Test API endpoints: http://localhost:3001/api');
    console.log('3. Check health: http://localhost:3001/health');
    console.log('');
    console.log('Sample user accounts:');
    console.log('  admin@example.com / Admin123!@#');
    console.log('  testuser@example.com / Test123!@#');
    console.log('  alice.progressive@example.com / Progressive123!');
    console.log('  bob.conservative@example.com / Conservative123!');
    
    rl.close();
}

// Handle errors gracefully
process.on('SIGINT', () => {
    console.log('\n\n👋 Setup cancelled by user');
    rl.close();
    process.exit(0);
});

process.on('uncaughtException', (error) => {
    console.error('\n❌ Unexpected error:', error.message);
    rl.close();
    process.exit(1);
});

// Run setup
main().catch((error) => {
    console.error('❌ Setup failed:', error.message);
    rl.close();
    process.exit(1);
});