import cron from 'node-cron';
import dataSyncService from './dataSyncService.js';
import dotenv from 'dotenv';

dotenv.config();

class ScheduledSyncService {
    constructor() {
        this.scheduledTasks = new Map();
        this.isInitialized = false;
        this.syncHistory = [];
        
        // Default schedules
        this.schedules = {
            // Congressional members: Daily at 6 AM
            congress: process.env.CONGRESS_SYNC_SCHEDULE || '0 6 * * *',
            
            // Votes: Every 4 hours during business days
            votes: process.env.VOTES_SYNC_SCHEDULE || '0 */4 * * 1-5',
            
            // Bills: Twice daily during weekdays
            bills: process.env.BILLS_SYNC_SCHEDULE || '0 9,17 * * 1-5'
        };
        
        this.enabled = process.env.SCHEDULED_SYNC_ENABLED !== 'false';
    }

    /**
     * Initialize scheduled sync tasks
     */
    initialize() {
        if (this.isInitialized) {
            console.log('⚠️ Scheduled sync already initialized');
            return;
        }

        console.log('🕐 Initializing scheduled data sync...');
        
        if (!this.enabled) {
            console.log('⏹️ Scheduled sync is disabled (set SCHEDULED_SYNC_ENABLED=true to enable)');
            return;
        }

        // Schedule congressional members sync
        this.scheduleTask('congress', this.schedules.congress, async () => {
            console.log('🕐 Scheduled congressional members sync starting...');
            try {
                const result = await dataSyncService.syncCongressMembers({
                    scheduled: true,
                    source: 'scheduled'
                });
                
                this.logSync('congress', 'success', result);
                console.log(`✅ Scheduled congressional sync completed: ${result.created} created, ${result.updated} updated`);
            } catch (error) {
                this.logSync('congress', 'error', { error: error.message });
                console.error('❌ Scheduled congressional sync failed:', error.message);
            }
        });

        // Schedule votes sync (if ProPublica is configured)
        this.scheduleTask('votes', this.schedules.votes, async () => {
            console.log('🕐 Scheduled votes sync starting...');
            try {
                const result = await dataSyncService.syncRecentVotes({
                    scheduled: true,
                    source: 'scheduled'
                });
                
                this.logSync('votes', 'success', result);
                console.log(`✅ Scheduled votes sync completed: ${result.count} votes processed`);
            } catch (error) {
                this.logSync('votes', 'error', { error: error.message });
                console.error('❌ Scheduled votes sync failed:', error.message);
            }
        });

        // Schedule bills sync (if ProPublica is configured)
        this.scheduleTask('bills', this.schedules.bills, async () => {
            console.log('🕐 Scheduled bills sync starting...');
            try {
                const result = await dataSyncService.syncRecentBills({
                    scheduled: true,
                    source: 'scheduled'
                });
                
                this.logSync('bills', 'success', result);
                console.log(`✅ Scheduled bills sync completed: ${result.count} bills processed`);
            } catch (error) {
                this.logSync('bills', 'error', { error: error.message });
                console.error('❌ Scheduled bills sync failed:', error.message);
            }
        });

        this.isInitialized = true;
        console.log('✅ Scheduled sync initialized successfully');
        this.logStatus();
    }

    /**
     * Schedule a cron task
     */
    scheduleTask(name, schedule, task) {
        try {
            if (this.scheduledTasks.has(name)) {
                console.log(`🔄 Updating schedule for ${name}`);
                this.scheduledTasks.get(name).stop();
            }

            const cronTask = cron.schedule(schedule, task, {
                scheduled: false,
                timezone: process.env.TIMEZONE || 'America/New_York'
            });

            this.scheduledTasks.set(name, {
                task: cronTask,
                schedule: schedule,
                lastRun: null,
                nextRun: this.getNextRun(schedule),
                enabled: true
            });

            cronTask.start();
            console.log(`📅 Scheduled ${name} sync: ${schedule}`);
            
        } catch (error) {
            console.error(`❌ Failed to schedule ${name} sync:`, error.message);
        }
    }

    /**
     * Get next run time for a cron schedule
     */
    getNextRun(schedule) {
        try {
            // This is a simplified version - in production, use a proper cron parser
            return new Date(Date.now() + 24 * 60 * 60 * 1000); // Approximate next day
        } catch (error) {
            return null;
        }
    }

    /**
     * Enable/disable scheduled sync
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        
        if (enabled) {
            this.initialize();
        } else {
            this.stopAll();
        }
        
        console.log(`🕐 Scheduled sync ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Stop all scheduled tasks
     */
    stopAll() {
        console.log('⏹️ Stopping all scheduled sync tasks...');
        
        for (const [name, taskInfo] of this.scheduledTasks) {
            taskInfo.task.stop();
            console.log(`⏹️ Stopped ${name} sync`);
        }
        
        this.scheduledTasks.clear();
        this.isInitialized = false;
    }

    /**
     * Stop specific task
     */
    stopTask(name) {
        if (this.scheduledTasks.has(name)) {
            this.scheduledTasks.get(name).task.stop();
            this.scheduledTasks.delete(name);
            console.log(`⏹️ Stopped ${name} sync task`);
            return true;
        }
        return false;
    }

    /**
     * Update task schedule
     */
    updateSchedule(name, newSchedule) {
        if (!this.scheduledTasks.has(name)) {
            console.log(`❌ Task ${name} not found`);
            return false;
        }

        const currentTask = this.scheduledTasks.get(name);
        this.schedules[name] = newSchedule;
        
        // For simplicity, we'll need to reinitialize the task
        // In production, you'd want more sophisticated schedule updating
        console.log(`🔄 Schedule for ${name} updated to: ${newSchedule}`);
        return true;
    }

    /**
     * Trigger immediate sync for specific data type
     */
    async triggerSync(dataType) {
        console.log(`🚀 Manually triggering ${dataType} sync...`);
        
        switch (dataType) {
            case 'congress':
                return await dataSyncService.syncCongressMembers({ 
                    manual: true, 
                    source: 'manual_trigger' 
                });
            
            case 'votes':
                return await dataSyncService.syncRecentVotes({ 
                    manual: true, 
                    source: 'manual_trigger' 
                });
            
            case 'bills':
                return await dataSyncService.syncRecentBills({ 
                    manual: true, 
                    source: 'manual_trigger' 
                });
            
            case 'all':
                return await dataSyncService.syncAllData({ 
                    manual: true, 
                    source: 'manual_trigger' 
                });
            
            default:
                throw new Error(`Unknown data type: ${dataType}`);
        }
    }

    /**
     * Log sync results
     */
    logSync(type, status, result) {
        const logEntry = {
            type,
            status,
            timestamp: new Date().toISOString(),
            result,
            scheduled: true
        };

        this.syncHistory.unshift(logEntry);
        
        // Keep only last 50 entries
        if (this.syncHistory.length > 50) {
            this.syncHistory = this.syncHistory.slice(0, 50);
        }
    }

    /**
     * Get scheduled sync status
     */
    getStatus() {
        const tasks = {};
        
        for (const [name, taskInfo] of this.scheduledTasks) {
            tasks[name] = {
                schedule: taskInfo.schedule,
                enabled: taskInfo.enabled,
                lastRun: taskInfo.lastRun,
                nextRun: taskInfo.nextRun
            };
        }

        return {
            enabled: this.enabled,
            initialized: this.isInitialized,
            tasks: tasks,
            recentSyncs: this.syncHistory.slice(0, 10),
            totalTasks: this.scheduledTasks.size
        };
    }

    /**
     * Log current status
     */
    logStatus() {
        console.log('\n📊 Scheduled Sync Status:');
        console.log(`   Enabled: ${this.enabled}`);
        console.log(`   Initialized: ${this.isInitialized}`);
        console.log(`   Active tasks: ${this.scheduledTasks.size}`);
        
        for (const [name, taskInfo] of this.scheduledTasks) {
            console.log(`   📅 ${name}: ${taskInfo.schedule} (${taskInfo.enabled ? 'active' : 'paused'})`);
        }
        console.log('');
    }

    /**
     * Get sync history
     */
    getHistory(limit = 20) {
        return this.syncHistory.slice(0, limit);
    }

    /**
     * Clear sync history
     */
    clearHistory() {
        this.syncHistory = [];
        console.log('🗑️ Sync history cleared');
    }

    /**
     * Health check for scheduled sync system
     */
    healthCheck() {
        const issues = [];
        
        if (!this.enabled) {
            issues.push('Scheduled sync is disabled');
        }
        
        if (!this.isInitialized) {
            issues.push('Scheduled sync not initialized');
        }
        
        if (this.scheduledTasks.size === 0) {
            issues.push('No scheduled tasks configured');
        }

        // Check if ProPublica API is configured for advanced syncs
        if (!dataSyncService.isConfigured || !dataSyncService.isConfigured()) {
            issues.push('ProPublica API not configured - some syncs may use fallback data');
        }

        return {
            healthy: issues.length === 0,
            issues: issues,
            status: this.getStatus()
        };
    }
}

export default new ScheduledSyncService();