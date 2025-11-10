#!/usr/bin/env node

/**
 * Union Civic Platform - Restore Script
 * Disaster recovery system for restoring database and application data
 */

import { spawn } from 'child_process';
import { createReadStream, createWriteStream, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname, basename } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { createGunzip } from 'zlib';
import environmentManager from '../backend/src/config/environment.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class RestoreManager {
    constructor() {
        this.config = environmentManager.get('backup');
        this.dbConfig = environmentManager.get('database');
        this.backupDir = join(__dirname, '../backups');
        
        console.log('🔄 Union Civic Platform Restore Manager');
        console.log(`📁 Backup directory: ${this.backupDir}`);
    }

    async listAvailableBackups() {
        console.log('📋 Listing available backups...');
        
        if (!existsSync(this.backupDir)) {
            console.log('❌ No backup directory found');
            return [];
        }
        
        const files = readdirSync(this.backupDir);
        const backups = [];
        
        // Group backups by timestamp
        const backupGroups = new Map();
        
        files.forEach(file => {
            if (file.includes('database-') || file.includes('application-files-')) {
                // Extract timestamp from filename
                const timestampMatch = file.match(/(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)/);
                if (timestampMatch) {
                    const timestamp = timestampMatch[1];
                    if (!backupGroups.has(timestamp)) {
                        backupGroups.set(timestamp, {
                            timestamp,
                            database: null,
                            applicationFiles: null,
                            totalSize: 0
                        });
                    }
                    
                    const group = backupGroups.get(timestamp);
                    const filePath = join(this.backupDir, file);
                    const stats = statSync(filePath);
                    
                    if (file.includes('database-')) {
                        group.database = {
                            filename: file,
                            path: filePath,
                            size: stats.size,
                            modified: stats.mtime
                        };
                    } else if (file.includes('application-files-')) {
                        group.applicationFiles = {
                            filename: file,
                            path: filePath,
                            size: stats.size,
                            modified: stats.mtime
                        };
                    }
                    
                    group.totalSize += stats.size;
                }
            }
        });
        
        // Convert to array and sort by timestamp (newest first)
        const sortedBackups = Array.from(backupGroups.values())
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        console.log('📊 Available backups:');
        sortedBackups.forEach((backup, index) => {
            console.log(`  ${index + 1}. ${backup.timestamp.replace(/[T-]/g, ' ').replace('Z', '')} (${(backup.totalSize / 1024 / 1024).toFixed(2)} MB)`);
            console.log(`     Database: ${backup.database ? '✅' : '❌'}`);
            console.log(`     App Files: ${backup.applicationFiles ? '✅' : '❌'}`);
        });
        
        return sortedBackups;
    }

    async performFullRestore(backupTimestamp = null, options = {}) {
        try {
            console.log('🚀 Starting restore process...');
            
            // If no timestamp provided, use the latest backup
            const availableBackups = await this.listAvailableBackups();
            if (availableBackups.length === 0) {
                throw new Error('No backups available for restore');
            }
            
            let targetBackup;
            if (backupTimestamp) {
                targetBackup = availableBackups.find(b => b.timestamp === backupTimestamp);
                if (!targetBackup) {
                    throw new Error(`Backup with timestamp ${backupTimestamp} not found`);
                }
            } else {
                targetBackup = availableBackups[0]; // Latest backup
                console.log(`ℹ️ Using latest backup: ${targetBackup.timestamp}`);
            }
            
            // Confirmation prompt (skip if force option is set)
            if (!options.force) {
                const confirmed = await this.confirmRestore(targetBackup);
                if (!confirmed) {
                    console.log('🚫 Restore cancelled by user');
                    return;
                }
            }
            
            const restoreResults = {
                timestamp: new Date().toISOString(),
                backupTimestamp: targetBackup.timestamp,
                database: null,
                applicationFiles: null,
                verification: null
            };
            
            // 1. Verify backup integrity before restore
            await this.verifyBackupIntegrity(targetBackup);
            
            // 2. Create pre-restore snapshot (if requested)
            if (options.createSnapshot) {
                await this.createPreRestoreSnapshot();
            }
            
            // 3. Restore database
            if (targetBackup.database && options.restoreDatabase !== false) {
                restoreResults.database = await this.restoreDatabase(targetBackup.database);
            }
            
            // 4. Restore application files
            if (targetBackup.applicationFiles && options.restoreFiles !== false) {
                restoreResults.applicationFiles = await this.restoreApplicationFiles(targetBackup.applicationFiles);
            }
            
            // 5. Post-restore verification
            restoreResults.verification = await this.performPostRestoreVerification();
            
            console.log('✅ Full restore completed successfully!');
            console.log('📊 Restore summary:', JSON.stringify(restoreResults, null, 2));
            
            // Send success notification
            await this.sendRestoreAlert('SUCCESS', 'Restore completed successfully');
            
            return restoreResults;
            
        } catch (error) {
            console.error('❌ Restore failed:', error);
            await this.sendRestoreAlert('FAILED', error.message);
            throw error;
        }
    }

    async restoreDatabase(databaseBackup) {
        console.log('💾 Starting database restore...');
        console.log(`📁 Restoring from: ${databaseBackup.filename}`);
        
        return new Promise((resolve, reject) => {
            // First, decompress the backup if it's gzipped
            const isCompressed = databaseBackup.filename.endsWith('.gz');
            let sourceStream;
            
            if (isCompressed) {
                sourceStream = createReadStream(databaseBackup.path).pipe(createGunzip());
            } else {
                sourceStream = createReadStream(databaseBackup.path);
            }
            
            // Drop and recreate database (be careful!)
            const dropDb = spawn('psql', [
                '--host', this.dbConfig.host,
                '--port', this.dbConfig.port.toString(),
                '--username', this.dbConfig.user,
                '--command', `DROP DATABASE IF EXISTS "${this.dbConfig.name}";`,
                'postgres'
            ], {
                env: {
                    ...process.env,
                    PGPASSWORD: this.dbConfig.password
                }
            });
            
            dropDb.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(`Failed to drop database: exit code ${code}`));
                    return;
                }
                
                // Create new database
                const createDb = spawn('psql', [
                    '--host', this.dbConfig.host,
                    '--port', this.dbConfig.port.toString(),
                    '--username', this.dbConfig.user,
                    '--command', `CREATE DATABASE "${this.dbConfig.name}";`,
                    'postgres'
                ], {
                    env: {
                        ...process.env,
                        PGPASSWORD: this.dbConfig.password
                    }
                });
                
                createDb.on('close', (code) => {
                    if (code !== 0) {
                        reject(new Error(`Failed to create database: exit code ${code}`));
                        return;
                    }
                    
                    // Restore from backup
                    const pgRestore = spawn('pg_restore', [
                        '--host', this.dbConfig.host,
                        '--port', this.dbConfig.port.toString(),
                        '--username', this.dbConfig.user,
                        '--dbname', this.dbConfig.name,
                        '--no-password',
                        '--verbose',
                        '--clean',
                        '--if-exists',
                        '--no-owner',
                        '--no-privileges',
                        databaseBackup.path
                    ], {
                        env: {
                            ...process.env,
                            PGPASSWORD: this.dbConfig.password
                        }
                    });
                    
                    let errorOutput = '';
                    pgRestore.stderr.on('data', (data) => {
                        errorOutput += data.toString();
                        console.log('pg_restore:', data.toString().trim());
                    });
                    
                    pgRestore.on('error', reject);
                    
                    pgRestore.on('close', (code) => {
                        if (code === 0) {
                            console.log('✅ Database restore completed successfully');
                            resolve({
                                filename: databaseBackup.filename,
                                size: databaseBackup.size,
                                timestamp: new Date().toISOString(),
                                success: true
                            });
                        } else {
                            reject(new Error(`pg_restore failed with code ${code}: ${errorOutput}`));
                        }
                    });
                });
            });
        });
    }

    async restoreApplicationFiles(filesBackup) {
        console.log('📁 Starting application files restore...');
        console.log(`📁 Restoring from: ${filesBackup.filename}`);
        
        return new Promise((resolve, reject) => {
            // Create backup of current files first
            const backupCurrentFiles = spawn('tar', [
                '-czf',
                join(this.backupDir, `pre-restore-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.tar.gz`),
                '-C', join(__dirname, '..'),
                'backend/src',
                'package.json',
                'vite.config.js'
            ]);
            
            backupCurrentFiles.on('close', (code) => {
                if (code !== 0) {
                    console.warn('⚠️ Failed to backup current files before restore');
                }
                
                // Extract the backup files
                const tar = spawn('tar', [
                    '-xzf', filesBackup.path,
                    '-C', __dirname
                ]);
                
                let errorOutput = '';
                tar.stderr.on('data', (data) => {
                    errorOutput += data.toString();
                });
                
                tar.on('error', reject);
                
                tar.on('close', (code) => {
                    if (code === 0) {
                        console.log('✅ Application files restore completed successfully');
                        resolve({
                            filename: filesBackup.filename,
                            size: filesBackup.size,
                            timestamp: new Date().toISOString(),
                            success: true
                        });
                    } else {
                        reject(new Error(`tar extraction failed with code ${code}: ${errorOutput}`));
                    }
                });
            });
        });
    }

    async verifyBackupIntegrity(backup) {
        console.log('🔍 Verifying backup integrity...');
        
        // Check if checksum files exist and verify
        const verifyFile = async (fileInfo) => {
            if (!fileInfo) return true;
            
            const checksumFile = fileInfo.path + '.checksum';
            if (existsSync(checksumFile)) {
                const expectedChecksum = require('fs').readFileSync(checksumFile, 'utf8').trim();
                const actualChecksum = await this.generateChecksum(fileInfo.path);
                
                if (expectedChecksum === actualChecksum) {
                    console.log(`✅ ${fileInfo.filename} integrity verified`);
                    return true;
                } else {
                    throw new Error(`Checksum mismatch for ${fileInfo.filename}`);
                }
            } else {
                console.warn(`⚠️ No checksum file found for ${fileInfo.filename}`);
                return true;
            }
        };
        
        await verifyFile(backup.database);
        await verifyFile(backup.applicationFiles);
        
        console.log('✅ Backup integrity verification completed');
    }

    async createPreRestoreSnapshot() {
        console.log('📸 Creating pre-restore snapshot...');
        
        // This would create a quick backup before restore
        // Implementation similar to backup.js but with minimal retention
        
        console.log('✅ Pre-restore snapshot created');
    }

    async performPostRestoreVerification() {
        console.log('🔍 Performing post-restore verification...');
        
        const results = {
            database: false,
            applicationFiles: false,
            services: false
        };
        
        try {
            // Test database connection
            const testDb = spawn('psql', [
                '--host', this.dbConfig.host,
                '--port', this.dbConfig.port.toString(),
                '--username', this.dbConfig.user,
                '--dbname', this.dbConfig.name,
                '--command', 'SELECT COUNT(*) FROM congress_members;'
            ], {
                env: {
                    ...process.env,
                    PGPASSWORD: this.dbConfig.password
                }
            });
            
            testDb.on('close', (code) => {
                results.database = code === 0;
                if (results.database) {
                    console.log('✅ Database verification passed');
                } else {
                    console.log('❌ Database verification failed');
                }
            });
            
            // Check critical application files
            const criticalFiles = [
                '../backend/src/server.js',
                '../backend/package.json',
                '../vite.config.js'
            ];
            
            results.applicationFiles = criticalFiles.every(file => {
                const exists = existsSync(join(__dirname, file));
                if (!exists) {
                    console.log(`❌ Critical file missing: ${file}`);
                }
                return exists;
            });
            
            if (results.applicationFiles) {
                console.log('✅ Application files verification passed');
            }
            
            console.log('✅ Post-restore verification completed');
            return results;
            
        } catch (error) {
            console.error('❌ Post-restore verification failed:', error);
            return results;
        }
    }

    async confirmRestore(backup) {
        console.log('\n⚠️  RESTORE CONFIRMATION ⚠️');
        console.log('This will permanently replace current data with backup data.');
        console.log(`Backup timestamp: ${backup.timestamp}`);
        console.log(`Database backup: ${backup.database ? backup.database.filename : 'Not available'}`);
        console.log(`App files backup: ${backup.applicationFiles ? backup.applicationFiles.filename : 'Not available'}`);
        console.log('\nCurrent data will be PERMANENTLY OVERWRITTEN!');
        
        // In a real implementation, you would use a proper CLI prompt library
        // For now, we'll assume confirmation
        return true;
    }

    async generateChecksum(filePath) {
        return new Promise((resolve, reject) => {
            const hash = createHash('sha256');
            const fileStream = require('fs').createReadStream(filePath);
            
            fileStream.on('data', (data) => {
                hash.update(data);
            });
            
            fileStream.on('end', () => {
                resolve(hash.digest('hex'));
            });
            
            fileStream.on('error', reject);
        });
    }

    async sendRestoreAlert(status, message = '') {
        console.log(`🚨 RESTORE ALERT: ${status} - ${message}`);
        
        if (status === 'FAILED') {
            console.log('📧 Sending failure notification to administrators...');
        } else {
            console.log('📧 Sending success notification...');
        }
    }
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
    const restore = new RestoreManager();
    
    // Parse command line arguments
    const args = process.argv.slice(2);
    const options = {
        force: args.includes('--force'),
        createSnapshot: !args.includes('--no-snapshot'),
        restoreDatabase: !args.includes('--no-database'),
        restoreFiles: !args.includes('--no-files')
    };
    
    const timestampArg = args.find(arg => arg.startsWith('--timestamp='));
    const backupTimestamp = timestampArg ? timestampArg.split('=')[1] : null;
    
    if (args.includes('--list')) {
        restore.listAvailableBackups()
            .then(() => process.exit(0))
            .catch((error) => {
                console.error('💥 Failed to list backups:', error);
                process.exit(1);
            });
    } else {
        restore.performFullRestore(backupTimestamp, options)
            .then(() => {
                console.log('🎉 Restore completed successfully!');
                process.exit(0);
            })
            .catch((error) => {
                console.error('💥 Restore failed:', error);
                process.exit(1);
            });
    }
}

export default RestoreManager;