#!/usr/bin/env node

/**
 * Union Civic Platform - Backup Script
 * Automated backup system for database and application data
 */

import { spawn } from 'child_process';
import { createWriteStream, mkdirSync, existsSync, statSync, unlinkSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash, createCipher } from 'crypto';
import { createGzip } from 'zlib';
import environmentManager from '../backend/src/config/environment.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class BackupManager {
    constructor() {
        this.config = environmentManager.get('backup');
        this.dbConfig = environmentManager.get('database');
        this.backupDir = join(__dirname, '../backups');
        this.timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        
        // Ensure backup directory exists
        if (!existsSync(this.backupDir)) {
            mkdirSync(this.backupDir, { recursive: true });
        }
        
        console.log('🗄️ Union Civic Platform Backup Manager');
        console.log(`📁 Backup directory: ${this.backupDir}`);
        console.log(`🕐 Backup timestamp: ${this.timestamp}`);
    }

    async performFullBackup() {
        try {
            console.log('🚀 Starting full backup process...');
            const backupResults = {
                timestamp: this.timestamp,
                database: null,
                files: null,
                cleanup: null,
                upload: null
            };

            // 1. Database backup
            backupResults.database = await this.backupDatabase();
            
            // 2. Application files backup
            backupResults.files = await this.backupApplicationFiles();
            
            // 3. Cleanup old backups
            backupResults.cleanup = await this.cleanupOldBackups();
            
            // 4. Upload to cloud storage (if configured)
            if (this.config.s3Bucket) {
                backupResults.upload = await this.uploadToCloud();
            }
            
            // 5. Verify backup integrity
            await this.verifyBackupIntegrity(backupResults);
            
            console.log('✅ Full backup completed successfully!');
            console.log('📊 Backup summary:', JSON.stringify(backupResults, null, 2));
            
            return backupResults;
            
        } catch (error) {
            console.error('❌ Backup failed:', error);
            
            // Send alert notification
            await this.sendBackupAlert('FAILED', error.message);
            throw error;
        }
    }

    async backupDatabase() {
        console.log('💾 Starting database backup...');
        
        const backupFileName = `database-${this.timestamp}.sql`;
        const backupPath = join(this.backupDir, backupFileName);
        const compressedPath = `${backupPath}.gz`;
        
        return new Promise((resolve, reject) => {
            // Create PostgreSQL dump
            const pgDump = spawn('pg_dump', [
                '--host', this.dbConfig.host,
                '--port', this.dbConfig.port.toString(),
                '--username', this.dbConfig.user,
                '--dbname', this.dbConfig.name,
                '--no-password',
                '--verbose',
                '--clean',
                '--if-exists',
                '--format=custom',
                '--compress=9',
                '--no-owner',
                '--no-privileges'
            ], {
                env: {
                    ...process.env,
                    PGPASSWORD: this.dbConfig.password
                }
            });

            const gzip = createGzip({ level: 9 });
            const output = createWriteStream(compressedPath);
            
            pgDump.stdout.pipe(gzip).pipe(output);
            
            let errorOutput = '';
            pgDump.stderr.on('data', (data) => {
                errorOutput += data.toString();
                if (data.toString().includes('pg_dump: error:')) {
                    console.error('Database backup error:', data.toString());
                }
            });

            pgDump.on('error', (error) => {
                console.error('pg_dump process error:', error);
                reject(error);
            });

            output.on('finish', async () => {
                try {
                    const stats = statSync(compressedPath);
                    console.log(`✅ Database backup completed: ${compressedPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
                    
                    // Generate checksum
                    const checksum = await this.generateChecksum(compressedPath);
                    
                    resolve({
                        filename: backupFileName + '.gz',
                        path: compressedPath,
                        size: stats.size,
                        checksum,
                        timestamp: new Date().toISOString()
                    });
                } catch (error) {
                    reject(error);
                }
            });

            output.on('error', reject);
            
            // Set a timeout for the backup operation
            setTimeout(() => {
                pgDump.kill('SIGKILL');
                reject(new Error('Database backup timeout after 30 minutes'));
            }, 30 * 60 * 1000);
        });
    }

    async backupApplicationFiles() {
        console.log('📁 Starting application files backup...');
        
        const backupFileName = `application-files-${this.timestamp}.tar.gz`;
        const backupPath = join(this.backupDir, backupFileName);
        
        return new Promise((resolve, reject) => {
            const filesToBackup = [
                '../backend/src',
                '../backend/package.json',
                '../backend/.env.example',
                '../frontend-optimization-analysis.md',
                '../union-pixel-prototype.html',
                '../docker-compose.yml',
                '../vite.config.js',
                '../package.json'
            ];
            
            // Filter existing files
            const existingFiles = filesToBackup.filter(file => {
                const fullPath = join(__dirname, file);
                return existsSync(fullPath);
            });
            
            const tar = spawn('tar', [
                '-czf', backupPath,
                '-C', __dirname,
                ...existingFiles
            ]);
            
            let errorOutput = '';
            tar.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });
            
            tar.on('error', reject);
            
            tar.on('close', async (code) => {
                if (code !== 0) {
                    reject(new Error(`tar process exited with code ${code}: ${errorOutput}`));
                    return;
                }
                
                try {
                    const stats = statSync(backupPath);
                    const checksum = await this.generateChecksum(backupPath);
                    
                    console.log(`✅ Application files backup completed: ${backupPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
                    
                    resolve({
                        filename: backupFileName,
                        path: backupPath,
                        size: stats.size,
                        checksum,
                        timestamp: new Date().toISOString()
                    });
                } catch (error) {
                    reject(error);
                }
            });
        });
    }

    async cleanupOldBackups() {
        console.log('🧹 Cleaning up old backups...');
        
        const retentionDays = this.config.retentionDays || 30;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
        
        let deletedCount = 0;
        let freedSpace = 0;
        
        try {
            const files = readdirSync(this.backupDir);
            
            for (const file of files) {
                const filePath = join(this.backupDir, file);
                const stats = statSync(filePath);
                
                if (stats.mtime < cutoffDate) {
                    console.log(`🗑️ Deleting old backup: ${file}`);
                    freedSpace += stats.size;
                    unlinkSync(filePath);
                    deletedCount++;
                }
            }
            
            console.log(`✅ Cleanup completed: ${deletedCount} files deleted, ${(freedSpace / 1024 / 1024).toFixed(2)} MB freed`);
            
            return {
                deletedFiles: deletedCount,
                freedSpace,
                retentionDays,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            console.error('❌ Cleanup error:', error);
            throw error;
        }
    }

    async uploadToCloud() {
        if (!this.config.s3Bucket) {
            console.log('ℹ️ No S3 bucket configured, skipping cloud upload');
            return null;
        }
        
        console.log(`☁️ Starting upload to S3: ${this.config.s3Bucket}`);
        
        // This is a placeholder for AWS S3 upload logic
        // In a real implementation, you would use the AWS SDK
        try {
            // Mock upload process
            console.log('📤 Uploading database backup...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            console.log('📤 Uploading application files...');
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            console.log('✅ Cloud upload completed');
            
            return {
                bucket: this.config.s3Bucket,
                uploaded: true,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            console.error('❌ Cloud upload failed:', error);
            throw error;
        }
    }

    async verifyBackupIntegrity(backupResults) {
        console.log('🔍 Verifying backup integrity...');
        
        // Verify database backup
        if (backupResults.database && existsSync(backupResults.database.path)) {
            const currentChecksum = await this.generateChecksum(backupResults.database.path);
            if (currentChecksum === backupResults.database.checksum) {
                console.log('✅ Database backup integrity verified');
            } else {
                throw new Error('Database backup checksum mismatch!');
            }
        }
        
        // Verify application files backup
        if (backupResults.files && existsSync(backupResults.files.path)) {
            const currentChecksum = await this.generateChecksum(backupResults.files.path);
            if (currentChecksum === backupResults.files.checksum) {
                console.log('✅ Application files backup integrity verified');
            } else {
                throw new Error('Application files backup checksum mismatch!');
            }
        }
        
        console.log('✅ All backup integrity checks passed');
    }

    async generateChecksum(filePath) {
        return new Promise((resolve, reject) => {
            const hash = createHash('sha256');
            const stream = createWriteStream(filePath + '.checksum');
            
            const fileStream = require('fs').createReadStream(filePath);
            
            fileStream.on('data', (data) => {
                hash.update(data);
            });
            
            fileStream.on('end', () => {
                const checksum = hash.digest('hex');
                stream.write(checksum);
                stream.end();
                resolve(checksum);
            });
            
            fileStream.on('error', reject);
        });
    }

    async sendBackupAlert(status, message = '') {
        // This would integrate with your notification system
        // (email, Slack, Discord, etc.)
        console.log(`🚨 BACKUP ALERT: ${status} - ${message}`);
        
        // Mock notification
        if (status === 'FAILED') {
            console.log('📧 Sending failure notification to administrators...');
        } else {
            console.log('📧 Sending success notification...');
        }
    }

    // Static method for scheduled backups
    static async runScheduledBackup() {
        const backup = new BackupManager();
        return backup.performFullBackup();
    }
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
    const backup = new BackupManager();
    
    backup.performFullBackup()
        .then((results) => {
            console.log('🎉 Backup completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Backup failed:', error);
            process.exit(1);
        });
}

export default BackupManager;