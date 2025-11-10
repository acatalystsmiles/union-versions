/**
 * Comprehensive Gamified Civic Engagement System for Union Civic Platform
 * Implements badges, achievements, challenges, and rewards to encourage participation
 * Creates a fun and engaging experience while maintaining data quality
 */

class GamifiedCivicEngagementSystem {
    constructor() {
        this.users = new Map();
        this.badges = new Map();
        this.achievements = new Map();
        this.challenges = new Map();
        this.leaderboards = new Map();
        this.rewards = new Map();
        this.quests = new Map();
        this.events = new Map();

        this.config = {
            // Point system
            submissionPoints: 10,
            accurateSubmissionBonus: 15,
            votePoints: 3,
            correctVoteBonus: 5,
            firstSubmissionBonus: 25,
            expertValidationBonus: 50,
            challengeCompletionBonus: 100,

            // Badge requirements
            badgeThresholds: {
                contributor_1: { submissions: 1 },
                contributor_10: { submissions: 10 },
                contributor_50: { submissions: 50 },
                contributor_100: { submissions: 100 },
                accuracy_master: { accuracy: 0.95, minSubmissions: 20 },
                consensus_builder: { correctVotes: 25 },
                speed_demon: { submissionsPerDay: 5, days: 7 },
                quality_guardian: { expertValidations: 10 },
                community_champion: { helpedUsers: 5 },
                data_detective: { foundErrors: 15 },
                local_expert: { localSubmissions: 30 },
                federal_expert: { federalSubmissions: 30 },
                streak_master: { consecutiveDays: 14 },
                mentor: { menteeGraduations: 3 }
            },

            // Level system
            levelThresholds: [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500],
            levelNames: [
                'Civic Novice', 'Data Contributor', 'Community Helper', 'Quality Checker',
                'Verification Expert', 'Community Leader', 'Data Guardian', 'Civic Champion',
                'Elite Validator', 'Democracy Defender', 'Transparency Master'
            ],

            // Challenge settings
            challengeDurationDays: 30,
            maxActiveChallenges: 5,
            challengeTypes: [
                'data_completeness', 'accuracy_improvement', 'new_user_onboarding',
                'cross_verification', 'local_focus', 'federal_focus', 'quality_assurance'
            ],

            // Leaderboard settings
            leaderboardUpdateInterval: 60000, // 1 minute
            leaderboardTypes: ['weekly', 'monthly', 'allTime', 'local', 'accuracy'],

            // Social features
            enableTeams: true,
            enableMentorship: true,
            enableSocialSharing: true,
            enableFriendSystem: true
        };

        this.initializeSystem();
    }

    async initializeSystem() {
        await this.loadGameData();
        await this.initializeBadges();
        await this.initializeAchievements();
        await this.createInitialChallenges();
        this.startPeriodicTasks();
        console.log('Gamified Civic Engagement System initialized');
    }

    // User Management and Points System
    async addUser(userId, userData = {}) {
        const user = {
            id: userId,
            username: userData.username || `user_${userId}`,
            joinDate: Date.now(),
            points: 0,
            level: 0,
            levelProgress: 0,
            badges: [],
            achievements: [],
            completedChallenges: [],
            activeChallenges: [],
            stats: {
                totalSubmissions: 0,
                accurateSubmissions: 0,
                totalVotes: 0,
                correctVotes: 0,
                helpedUsers: 0,
                foundErrors: 0,
                expertValidations: 0,
                consecutiveDays: 0,
                longestStreak: 0,
                lastActiveDate: Date.now(),
                favoriteDataTypes: [],
                localFocus: null,
                mentees: [],
                mentor: null
            },
            preferences: {
                notifications: true,
                publicProfile: true,
                leaderboardParticipation: true,
                challengeNotifications: true
            },
            social: {
                friends: [],
                team: null,
                following: [],
                followers: []
            }
        };

        this.users.set(userId, user);
        await this.awardBadge(userId, 'welcome');
        return user;
    }

    async awardPoints(userId, points, reason = 'general', metadata = {}) {
        const user = this.users.get(userId);
        if (!user) return { success: false, error: 'User not found' };

        const pointsAwarded = Math.max(0, points);
        user.points += pointsAwarded;

        // Check for level up
        const newLevel = this.calculateLevel(user.points);
        const leveledUp = newLevel > user.level;

        if (leveledUp) {
            const oldLevel = user.level;
            user.level = newLevel;
            user.levelProgress = this.calculateLevelProgress(user.points, newLevel);

            // Award level up bonus
            await this.handleLevelUp(userId, oldLevel, newLevel);
        } else {
            user.levelProgress = this.calculateLevelProgress(user.points, user.level);
        }

        // Record point transaction
        const transaction = {
            timestamp: Date.now(),
            points: pointsAwarded,
            reason,
            metadata,
            newTotal: user.points,
            newLevel: user.level
        };

        // Update activity tracking
        await this.updateActivityTracking(userId);

        // Check for new achievements
        await this.checkAchievements(userId);

        return {
            success: true,
            pointsAwarded,
            newTotal: user.points,
            leveledUp,
            newLevel: user.level,
            transaction
        };
    }

    calculateLevel(points) {
        for (let i = this.config.levelThresholds.length - 1; i >= 0; i--) {
            if (points >= this.config.levelThresholds[i]) {
                return i;
            }
        }
        return 0;
    }

    calculateLevelProgress(points, level) {
        if (level >= this.config.levelThresholds.length - 1) return 1;

        const currentThreshold = this.config.levelThresholds[level];
        const nextThreshold = this.config.levelThresholds[level + 1];
        const progressPoints = points - currentThreshold;
        const requiredPoints = nextThreshold - currentThreshold;

        return Math.min(1, progressPoints / requiredPoints);
    }

    // Badge System
    async initializeBadges() {
        const badgeDefinitions = [
            {
                id: 'welcome',
                name: 'Welcome to Democracy',
                description: 'Welcome to the Union Civic Platform!',
                icon: '🎉',
                rarity: 'common',
                category: 'welcome'
            },
            {
                id: 'first_contributor',
                name: 'First Contributor',
                description: 'Made your first data contribution',
                icon: '📝',
                rarity: 'common',
                category: 'participation'
            },
            {
                id: 'data_detective',
                name: 'Data Detective',
                description: 'Found and corrected 15 data errors',
                icon: '🔍',
                rarity: 'uncommon',
                category: 'quality'
            },
            {
                id: 'consensus_builder',
                name: 'Consensus Builder',
                description: 'Helped reach consensus on 25 submissions',
                icon: '🤝',
                rarity: 'uncommon',
                category: 'collaboration'
            },
            {
                id: 'accuracy_master',
                name: 'Accuracy Master',
                description: 'Maintained 95% accuracy over 20 contributions',
                icon: '🎯',
                rarity: 'rare',
                category: 'excellence'
            },
            {
                id: 'speed_demon',
                name: 'Speed Demon',
                description: 'Made 5 submissions per day for a week',
                icon: '⚡',
                rarity: 'rare',
                category: 'activity'
            },
            {
                id: 'local_expert',
                name: 'Local Government Expert',
                description: 'Specialist in local government data',
                icon: '🏛️',
                rarity: 'epic',
                category: 'expertise'
            },
            {
                id: 'federal_expert',
                name: 'Federal Government Expert',
                description: 'Specialist in federal government data',
                icon: '🇺🇸',
                rarity: 'epic',
                category: 'expertise'
            },
            {
                id: 'quality_guardian',
                name: 'Quality Guardian',
                description: 'Received 10 expert validations',
                icon: '🛡️',
                rarity: 'epic',
                category: 'excellence'
            },
            {
                id: 'transparency_champion',
                name: 'Transparency Champion',
                description: 'Elite contributor to government transparency',
                icon: '👑',
                rarity: 'legendary',
                category: 'elite'
            },
            {
                id: 'streak_master',
                name: 'Streak Master',
                description: 'Active for 14 consecutive days',
                icon: '🔥',
                rarity: 'rare',
                category: 'dedication'
            },
            {
                id: 'mentor',
                name: 'Community Mentor',
                description: 'Helped 3 new users become regular contributors',
                icon: '🎓',
                rarity: 'epic',
                category: 'leadership'
            }
        ];

        badgeDefinitions.forEach(badge => {
            this.badges.set(badge.id, badge);
        });
    }

    async awardBadge(userId, badgeId, context = {}) {
        const user = this.users.get(userId);
        const badge = this.badges.get(badgeId);

        if (!user || !badge) {
            return { success: false, error: 'User or badge not found' };
        }

        if (user.badges.some(b => b.id === badgeId)) {
            return { success: false, error: 'Badge already earned' };
        }

        const badgeRecord = {
            id: badgeId,
            name: badge.name,
            description: badge.description,
            icon: badge.icon,
            rarity: badge.rarity,
            earnedAt: Date.now(),
            context
        };

        user.badges.push(badgeRecord);

        // Award points for badge
        const badgePoints = this.getBadgePoints(badge.rarity);
        await this.awardPoints(userId, badgePoints, 'badge_earned', { badgeId });

        // Trigger notifications
        await this.notifyBadgeEarned(userId, badge);

        return {
            success: true,
            badge: badgeRecord,
            pointsAwarded: badgePoints
        };
    }

    getBadgePoints(rarity) {
        const pointMap = {
            common: 25,
            uncommon: 50,
            rare: 100,
            epic: 200,
            legendary: 500
        };
        return pointMap[rarity] || 25;
    }

    // Achievement System
    async checkAchievements(userId) {
        const user = this.users.get(userId);
        if (!user) return;

        const newAchievements = [];

        // Check each badge requirement
        for (const [badgeId, requirements] of Object.entries(this.config.badgeThresholds)) {
            if (user.badges.some(b => b.id === badgeId)) continue;

            if (await this.checkBadgeRequirements(user, requirements)) {
                const result = await this.awardBadge(userId, badgeId);
                if (result.success) {
                    newAchievements.push(result.badge);
                }
            }
        }

        // Check milestone achievements
        const milestones = await this.checkMilestoneAchievements(user);
        newAchievements.push(...milestones);

        return newAchievements;
    }

    async checkBadgeRequirements(user, requirements) {
        for (const [key, value] of Object.entries(requirements)) {
            switch (key) {
                case 'submissions':
                    if (user.stats.totalSubmissions < value) return false;
                    break;
                case 'accuracy':
                    const accuracy = user.stats.totalSubmissions > 0 ?
                        user.stats.accurateSubmissions / user.stats.totalSubmissions : 0;
                    if (accuracy < value) return false;
                    break;
                case 'minSubmissions':
                    if (user.stats.totalSubmissions < value) return false;
                    break;
                case 'correctVotes':
                    if (user.stats.correctVotes < value) return false;
                    break;
                case 'submissionsPerDay':
                    // This would require more complex tracking
                    break;
                case 'expertValidations':
                    if (user.stats.expertValidations < value) return false;
                    break;
                case 'consecutiveDays':
                    if (user.stats.consecutiveDays < value) return false;
                    break;
                default:
                    break;
            }
        }
        return true;
    }

    // Challenge System
    async createChallenge(challengeData) {
        const challenge = {
            id: this.generateChallengeId(),
            title: challengeData.title,
            description: challengeData.description,
            type: challengeData.type,
            category: challengeData.category || 'general',
            difficulty: challengeData.difficulty || 'medium',

            requirements: challengeData.requirements,
            rewards: challengeData.rewards,

            startDate: challengeData.startDate || Date.now(),
            endDate: challengeData.endDate ||
                    (Date.now() + this.config.challengeDurationDays * 24 * 60 * 60 * 1000),

            participants: [],
            completions: [],

            location: challengeData.location, // For location-specific challenges
            dataType: challengeData.dataType, // For data-type specific challenges

            status: 'active',
            progress: {},

            socialFeatures: {
                allowTeams: challengeData.allowTeams || false,
                leaderboard: challengeData.hasLeaderboard || true,
                shareProgress: challengeData.allowSharing || true
            }
        };

        this.challenges.set(challenge.id, challenge);
        await this.notifyUsersOfNewChallenge(challenge);

        return challenge;
    }

    async joinChallenge(userId, challengeId) {
        const user = this.users.get(userId);
        const challenge = this.challenges.get(challengeId);

        if (!user || !challenge) {
            return { success: false, error: 'User or challenge not found' };
        }

        if (challenge.status !== 'active') {
            return { success: false, error: 'Challenge is not active' };
        }

        if (challenge.participants.includes(userId)) {
            return { success: false, error: 'Already participating in challenge' };
        }

        challenge.participants.push(userId);
        user.activeChallenges.push(challengeId);

        // Initialize user progress
        if (!challenge.progress[userId]) {
            challenge.progress[userId] = {
                joinedAt: Date.now(),
                completed: false,
                progress: 0,
                milestones: []
            };
        }

        return { success: true, challenge };
    }

    async updateChallengeProgress(userId, challengeId, progressData) {
        const challenge = this.challenges.get(challengeId);
        if (!challenge || !challenge.participants.includes(userId)) {
            return { success: false, error: 'Not participating in challenge' };
        }

        const userProgress = challenge.progress[userId];
        if (!userProgress) return { success: false, error: 'Progress not found' };

        // Update progress based on challenge type
        const newProgress = this.calculateChallengeProgress(challenge, progressData);
        userProgress.progress = newProgress;

        // Check for completion
        if (newProgress >= 1.0 && !userProgress.completed) {
            userProgress.completed = true;
            userProgress.completedAt = Date.now();
            challenge.completions.push(userId);

            // Award challenge rewards
            await this.awardChallengeRewards(userId, challenge);

            // Remove from active challenges
            const user = this.users.get(userId);
            if (user) {
                user.activeChallenges = user.activeChallenges.filter(id => id !== challengeId);
                user.completedChallenges.push(challengeId);
            }
        }

        return {
            success: true,
            progress: userProgress,
            completed: userProgress.completed
        };
    }

    calculateChallengeProgress(challenge, progressData) {
        const requirements = challenge.requirements;
        let progress = 0;

        switch (challenge.type) {
            case 'data_completeness':
                progress = (progressData.completedFields || 0) / requirements.targetFields;
                break;
            case 'accuracy_improvement':
                progress = (progressData.accurateSubmissions || 0) / requirements.targetAccuracy;
                break;
            case 'new_user_onboarding':
                progress = (progressData.helpedUsers || 0) / requirements.targetUsers;
                break;
            case 'cross_verification':
                progress = (progressData.verifiedSubmissions || 0) / requirements.targetVerifications;
                break;
            default:
                progress = (progressData.completed || 0) / requirements.target;
                break;
        }

        return Math.min(1.0, progress);
    }

    async awardChallengeRewards(userId, challenge) {
        const rewards = challenge.rewards;

        // Award points
        if (rewards.points) {
            await this.awardPoints(userId, rewards.points, 'challenge_completion', {
                challengeId: challenge.id,
                challengeTitle: challenge.title
            });
        }

        // Award badges
        if (rewards.badge) {
            await this.awardBadge(userId, rewards.badge, { challengeId: challenge.id });
        }

        // Award special items or titles
        if (rewards.title) {
            await this.awardTitle(userId, rewards.title);
        }
    }

    // Leaderboard System
    async updateLeaderboards() {
        // Weekly leaderboard
        await this.updateWeeklyLeaderboard();

        // Monthly leaderboard
        await this.updateMonthlyLeaderboard();

        // All-time leaderboard
        await this.updateAllTimeLeaderboard();

        // Accuracy leaderboard
        await this.updateAccuracyLeaderboard();

        // Local leaderboards
        await this.updateLocalLeaderboards();
    }

    async updateWeeklyLeaderboard() {
        const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        const weeklyScores = new Map();

        // Calculate weekly scores for each user
        for (const [userId, user] of this.users.entries()) {
            // This would need to track weekly activity
            // For now, use a simplified calculation
            const weeklyPoints = this.calculateWeeklyPoints(user, weekAgo);
            weeklyScores.set(userId, weeklyPoints);
        }

        // Sort and create leaderboard
        const sortedUsers = Array.from(weeklyScores.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 100); // Top 100

        this.leaderboards.set('weekly', {
            type: 'weekly',
            period: `${new Date(weekAgo).toDateString()} - ${new Date().toDateString()}`,
            lastUpdated: Date.now(),
            entries: sortedUsers.map(([userId, points], index) => ({
                rank: index + 1,
                userId,
                username: this.users.get(userId)?.username || 'Unknown',
                points,
                level: this.users.get(userId)?.level || 0
            }))
        });
    }

    calculateWeeklyPoints(user, weekAgo) {
        // This would require tracking point transactions with timestamps
        // For now, return a random value for demonstration
        return Math.floor(Math.random() * 1000);
    }

    // Social Features
    async addFriend(userId, friendId) {
        const user = this.users.get(userId);
        const friend = this.users.get(friendId);

        if (!user || !friend) {
            return { success: false, error: 'User not found' };
        }

        if (user.social.friends.includes(friendId)) {
            return { success: false, error: 'Already friends' };
        }

        user.social.friends.push(friendId);
        friend.social.friends.push(userId);

        return { success: true };
    }

    async createTeam(userId, teamData) {
        const user = this.users.get(userId);
        if (!user) {
            return { success: false, error: 'User not found' };
        }

        const team = {
            id: this.generateTeamId(),
            name: teamData.name,
            description: teamData.description,
            leader: userId,
            members: [userId],
            createdAt: Date.now(),
            stats: {
                totalPoints: 0,
                totalSubmissions: 0,
                averageAccuracy: 0
            }
        };

        user.social.team = team.id;
        return { success: true, team };
    }

    // Mentorship System
    async requestMentor(userId, preferences = {}) {
        const user = this.users.get(userId);
        if (!user) {
            return { success: false, error: 'User not found' };
        }

        // Find suitable mentors
        const availableMentors = Array.from(this.users.values())
            .filter(u =>
                u.level >= 5 && // Must be experienced
                u.stats.mentees.length < 3 && // Not overloaded
                u.preferences.mentorAvailable !== false
            );

        if (availableMentors.length === 0) {
            return { success: false, error: 'No available mentors' };
        }

        // Match with best mentor
        const mentor = this.findBestMentor(user, availableMentors, preferences);

        // Create mentorship relationship
        user.stats.mentor = mentor.id;
        mentor.stats.mentees.push(userId);

        return {
            success: true,
            mentor: {
                id: mentor.id,
                username: mentor.username,
                level: mentor.level,
                specialties: mentor.stats.favoriteDataTypes
            }
        };
    }

    findBestMentor(user, availableMentors, preferences) {
        // Simple matching algorithm
        // In practice, this would be more sophisticated
        return availableMentors[0];
    }

    // Event System
    async createEvent(eventData) {
        const event = {
            id: this.generateEventId(),
            title: eventData.title,
            description: eventData.description,
            type: eventData.type, // 'data_drive', 'training', 'competition'
            startTime: eventData.startTime,
            endTime: eventData.endTime,
            location: eventData.location,
            maxParticipants: eventData.maxParticipants,
            participants: [],
            rewards: eventData.rewards,
            requirements: eventData.requirements || {},
            status: 'upcoming'
        };

        this.events.set(event.id, event);
        await this.notifyUsersOfEvent(event);

        return event;
    }

    // Analytics and Insights
    async getUserInsights(userId) {
        const user = this.users.get(userId);
        if (!user) return null;

        return {
            profile: {
                username: user.username,
                level: user.level,
                levelName: this.config.levelNames[user.level] || 'Unknown',
                points: user.points,
                levelProgress: user.levelProgress,
                joinDate: user.joinDate,
                daysSinceJoining: Math.floor((Date.now() - user.joinDate) / (24 * 60 * 60 * 1000))
            },

            achievements: {
                totalBadges: user.badges.length,
                rareOrBetter: user.badges.filter(b => ['rare', 'epic', 'legendary'].includes(b.rarity)).length,
                recentBadges: user.badges.filter(b => Date.now() - b.earnedAt < 7 * 24 * 60 * 60 * 1000)
            },

            activity: {
                accuracy: user.stats.totalSubmissions > 0 ?
                    user.stats.accurateSubmissions / user.stats.totalSubmissions : 0,
                currentStreak: user.stats.consecutiveDays,
                longestStreak: user.stats.longestStreak,
                favoriteDataTypes: user.stats.favoriteDataTypes
            },

            social: {
                friendCount: user.social.friends.length,
                hasTeam: !!user.social.team,
                mentoring: user.stats.mentees.length,
                beingMentored: !!user.stats.mentor
            },

            challenges: {
                active: user.activeChallenges.length,
                completed: user.completedChallenges.length,
                successRate: user.completedChallenges.length /
                           (user.completedChallenges.length + user.activeChallenges.length + 1)
            },

            recommendations: await this.generateUserRecommendations(user)
        };
    }

    async generateUserRecommendations(user) {
        const recommendations = [];

        // Level up suggestions
        if (user.levelProgress > 0.8) {
            recommendations.push({
                type: 'level_up',
                message: `You're close to reaching ${this.config.levelNames[user.level + 1]}!`,
                action: 'Make a few more quality submissions'
            });
        }

        // Badge suggestions
        const availableBadges = this.suggestNextBadges(user);
        if (availableBadges.length > 0) {
            recommendations.push({
                type: 'badge',
                message: `You're close to earning the ${availableBadges[0].name} badge!`,
                action: availableBadges[0].suggestion
            });
        }

        // Social suggestions
        if (user.social.friends.length === 0) {
            recommendations.push({
                type: 'social',
                message: 'Connect with other contributors to enhance your experience',
                action: 'Browse active users and send friend requests'
            });
        }

        return recommendations;
    }

    // Utility Methods
    generateChallengeId() {
        return `challenge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateTeamId() {
        return `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateEventId() {
        return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    async updateActivityTracking(userId) {
        const user = this.users.get(userId);
        if (!user) return;

        const today = new Date().toDateString();
        const lastActiveDate = new Date(user.stats.lastActiveDate).toDateString();

        if (today !== lastActiveDate) {
            // Check if consecutive day
            const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();
            if (lastActiveDate === yesterday) {
                user.stats.consecutiveDays++;
            } else {
                user.stats.consecutiveDays = 1;
            }

            user.stats.longestStreak = Math.max(
                user.stats.longestStreak,
                user.stats.consecutiveDays
            );

            user.stats.lastActiveDate = Date.now();
        }
    }

    async handleLevelUp(userId, oldLevel, newLevel) {
        const user = this.users.get(userId);
        if (!user) return;

        // Award level up bonus points
        const bonusPoints = newLevel * 50;
        user.points += bonusPoints;

        // Unlock new features based on level
        await this.unlockLevelFeatures(userId, newLevel);

        // Notify user
        await this.notifyLevelUp(userId, newLevel, bonusPoints);
    }

    async unlockLevelFeatures(userId, level) {
        const user = this.users.get(userId);
        if (!user) return;

        const unlocks = [];

        if (level >= 3) unlocks.push('team_creation');
        if (level >= 5) unlocks.push('mentorship');
        if (level >= 7) unlocks.push('challenge_creation');
        if (level >= 10) unlocks.push('all_features');

        return unlocks;
    }

    async startPeriodicTasks() {
        // Update leaderboards every minute
        setInterval(() => this.updateLeaderboards(), this.config.leaderboardUpdateInterval);

        // Check for challenge completions hourly
        setInterval(() => this.checkChallengeCompletions(), 60 * 60 * 1000);

        // Update user activity daily
        setInterval(() => this.updateUserActivity(), 24 * 60 * 60 * 1000);

        // Generate daily challenges
        setInterval(() => this.generateDailyChallenges(), 24 * 60 * 60 * 1000);
    }

    async exportGamificationData() {
        return {
            timestamp: Date.now(),
            totalUsers: this.users.size,
            activeUsers: Array.from(this.users.values())
                .filter(u => Date.now() - u.stats.lastActiveDate < 7 * 24 * 60 * 60 * 1000).length,
            totalBadgesAwarded: Array.from(this.users.values())
                .reduce((sum, u) => sum + u.badges.length, 0),
            activeChallenges: Array.from(this.challenges.values())
                .filter(c => c.status === 'active').length,
            averageLevel: Array.from(this.users.values())
                .reduce((sum, u) => sum + u.level, 0) / this.users.size,
            engagementMetrics: await this.calculateEngagementMetrics()
        };
    }

    async calculateEngagementMetrics() {
        const users = Array.from(this.users.values());

        return {
            dailyActiveUsers: users.filter(u =>
                Date.now() - u.stats.lastActiveDate < 24 * 60 * 60 * 1000).length,
            weeklyActiveUsers: users.filter(u =>
                Date.now() - u.stats.lastActiveDate < 7 * 24 * 60 * 60 * 1000).length,
            averageSessionsPerUser: users.reduce((sum, u) =>
                sum + (u.stats.totalSubmissions + u.stats.totalVotes), 0) / users.length,
            retentionRate: this.calculateRetentionRate(),
            challengeParticipationRate: users.filter(u =>
                u.activeChallenges.length > 0 || u.completedChallenges.length > 0).length / users.length
        };
    }
}

module.exports = GamifiedCivicEngagementSystem;