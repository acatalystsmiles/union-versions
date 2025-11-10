/**
 * Comprehensive Crowdsourced Data Quality System for Union Civic Platform
 * Implements community verification, gamification, and automated quality assurance
 * Uses only FREE services and open-source algorithms
 */

class CrowdsourcedDataQualitySystem {
    constructor() {
        this.contributors = new Map();
        this.submissions = new Map();
        this.verificationQueue = [];
        this.qualityScores = new Map();
        this.badges = new Map();
        this.challenges = new Map();
        this.anomalyDetector = new AnomalyDetectionEngine();
        this.consensusEngine = new ConsensusEngine();
        this.gamificationEngine = new GamificationEngine();

        this.config = {
            minConsensusVotes: 3,
            expertWeightMultiplier: 2.0,
            anomalyThreshold: 0.8,
            reputationDecay: 0.95,
            qualityThreshold: 0.7,
            challengeDuration: 30 * 24 * 60 * 60 * 1000, // 30 days
            maxSubmissionsPerDay: 50
        };

        this.initializeSystem();
    }

    async initializeSystem() {
        await this.loadExistingData();
        await this.initializeML();
        this.startPeriodicTasks();
        console.log('Crowdsourced Data Quality System initialized');
    }

    // Community Verification Framework
    async submitDataCorrection(userId, dataType, dataId, correction, source = null) {
        try {
            const contributor = await this.getOrCreateContributor(userId);

            // Rate limiting check
            if (!this.checkRateLimit(userId)) {
                throw new Error('Daily submission limit exceeded');
            }

            const submission = {
                id: this.generateSubmissionId(),
                userId,
                dataType,
                dataId,
                correction,
                source,
                timestamp: Date.now(),
                status: 'pending',
                votes: [],
                automaticChecks: {},
                confidence: 0
            };

            // Automated validation
            const validationResult = await this.validateSubmission(submission);
            submission.automaticChecks = validationResult;

            // Cross-source verification
            const crossSourceCheck = await this.crossSourceVerification(submission);
            submission.crossSourceConfidence = crossSourceCheck.confidence;

            // Anomaly detection
            const anomalyScore = await this.detectAnomalies(submission);
            submission.anomalyScore = anomalyScore;

            this.submissions.set(submission.id, submission);
            this.verificationQueue.push(submission.id);

            // Auto-approve high-confidence submissions from trusted users
            if (contributor.reputation > 0.9 && validationResult.confidence > 0.95) {
                await this.autoApproveSubmission(submission.id);
            } else {
                await this.requestPeerReview(submission.id);
            }

            // Update contributor stats
            await this.updateContributorStats(userId, 'submission');

            return {
                success: true,
                submissionId: submission.id,
                status: submission.status,
                requiresReview: submission.status === 'pending'
            };

        } catch (error) {
            console.error('Error submitting data correction:', error);
            return { success: false, error: error.message };
        }
    }

    async voteOnSubmission(voterId, submissionId, vote, reasoning = '') {
        try {
            const submission = this.submissions.get(submissionId);
            if (!submission) {
                throw new Error('Submission not found');
            }

            const voter = await this.getOrCreateContributor(voterId);

            // Check if already voted
            if (submission.votes.some(v => v.userId === voterId)) {
                throw new Error('User has already voted on this submission');
            }

            const voteWeight = this.calculateVoteWeight(voter, submission);

            const voteRecord = {
                userId: voterId,
                vote, // 'approve', 'reject', 'needs_more_info'
                reasoning,
                timestamp: Date.now(),
                weight: voteWeight
            };

            submission.votes.push(voteRecord);

            // Check for consensus
            const consensusResult = await this.checkConsensus(submissionId);
            if (consensusResult.hasConsensus) {
                await this.processConsensusDecision(submissionId, consensusResult);
            }

            // Update voter reputation
            await this.updateVoterReputation(voterId, submission, vote);

            return {
                success: true,
                consensusReached: consensusResult.hasConsensus,
                decision: consensusResult.decision
            };

        } catch (error) {
            console.error('Error voting on submission:', error);
            return { success: false, error: error.message };
        }
    }

    // Reputation System
    async calculateReputation(userId) {
        const contributor = this.contributors.get(userId);
        if (!contributor) return 0;

        let reputation = 0.5; // Base reputation

        // Accuracy of previous submissions
        const accuracy = contributor.correctSubmissions /
                        Math.max(contributor.totalSubmissions, 1);
        reputation += accuracy * 0.3;

        // Quality of votes (alignment with consensus)
        const voteAccuracy = contributor.correctVotes /
                           Math.max(contributor.totalVotes, 1);
        reputation += voteAccuracy * 0.2;

        // Consistency over time
        const consistency = this.calculateConsistency(contributor);
        reputation += consistency * 0.1;

        // Expert verification bonuses
        if (contributor.expertVerifications > 10) {
            reputation += Math.min(contributor.expertVerifications * 0.01, 0.1);
        }

        // Time decay for inactive users
        const daysSinceLastActivity = (Date.now() - contributor.lastActivity) /
                                     (24 * 60 * 60 * 1000);
        if (daysSinceLastActivity > 30) {
            reputation *= Math.pow(this.config.reputationDecay, daysSinceLastActivity - 30);
        }

        // Badges bonus
        reputation += contributor.badges.length * 0.01;

        return Math.min(Math.max(reputation, 0), 1);
    }

    // Gamification System
    async awardBadge(userId, badgeType, context = {}) {
        const contributor = await this.getOrCreateContributor(userId);

        if (contributor.badges.includes(badgeType)) {
            return { awarded: false, reason: 'Badge already earned' };
        }

        const badgeDefinition = this.getBadgeDefinition(badgeType);
        const qualifies = await this.checkBadgeQualification(userId, badgeDefinition);

        if (qualifies) {
            contributor.badges.push(badgeType);
            contributor.badgeTimestamps[badgeType] = Date.now();

            await this.notifyBadgeAwarded(userId, badgeType);
            await this.updateLeaderboard(userId);

            return {
                awarded: true,
                badge: badgeDefinition,
                newReputation: await this.calculateReputation(userId)
            };
        }

        return { awarded: false, reason: 'Requirements not met' };
    }

    async createCommunityChallenge(challengeData) {
        const challenge = {
            id: this.generateChallengeId(),
            title: challengeData.title,
            description: challengeData.description,
            targetType: challengeData.targetType, // 'data_completeness', 'accuracy_improvement', 'new_sources'
            location: challengeData.location, // geographic area
            startTime: Date.now(),
            endTime: Date.now() + this.config.challengeDuration,
            participants: [],
            goals: challengeData.goals,
            rewards: challengeData.rewards,
            progress: {},
            status: 'active'
        };

        this.challenges.set(challenge.id, challenge);
        await this.notifyCommunityOfChallenge(challenge);

        return challenge;
    }

    // Quality Assurance Automation
    async validateSubmission(submission) {
        const checks = {};

        // Format validation
        checks.formatValid = this.validateFormat(submission);

        // Source credibility check
        if (submission.source) {
            checks.sourceCredible = await this.checkSourceCredibility(submission.source);
        }

        // Data consistency check
        checks.consistencyScore = await this.checkDataConsistency(submission);

        // Temporal validation (dates, terms, etc.)
        checks.temporalValid = this.validateTemporal(submission);

        // Contact information validation
        if (submission.correction.contact) {
            checks.contactValid = await this.validateContactInfo(submission.correction.contact);
        }

        // Calculate overall confidence
        const confidence = this.calculateValidationConfidence(checks);

        return {
            checks,
            confidence,
            automated: true,
            timestamp: Date.now()
        };
    }

    async crossSourceVerification(submission) {
        try {
            const verificationSources = await this.getVerificationSources(submission.dataType);
            let confirmations = 0;
            let totalSources = 0;

            for (const source of verificationSources) {
                try {
                    const verified = await this.checkAgainstSource(submission, source);
                    totalSources++;
                    if (verified) confirmations++;
                } catch (error) {
                    console.warn(`Verification failed for source ${source.name}:`, error.message);
                }
            }

            const confidence = totalSources > 0 ? confirmations / totalSources : 0;

            return {
                confidence,
                confirmations,
                totalSources,
                timestamp: Date.now()
            };

        } catch (error) {
            console.error('Cross-source verification failed:', error);
            return { confidence: 0, error: error.message };
        }
    }

    // Machine Learning Anomaly Detection
    async detectAnomalies(submission) {
        try {
            const features = this.extractFeatures(submission);
            const anomalyScore = await this.anomalyDetector.predict(features);

            // Additional rule-based checks
            const ruleBasedFlags = this.checkAnomalyRules(submission);

            const combinedScore = (anomalyScore + ruleBasedFlags.score) / 2;

            return {
                score: combinedScore,
                isAnomalous: combinedScore > this.config.anomalyThreshold,
                mlScore: anomalyScore,
                ruleFlags: ruleBasedFlags.flags,
                timestamp: Date.now()
            };

        } catch (error) {
            console.error('Anomaly detection failed:', error);
            return { score: 0.5, error: error.message };
        }
    }

    // Open Source Transparency
    async getDataProvenance(dataId) {
        const provenance = {
            dataId,
            originalSources: [],
            communityContributions: [],
            verificationHistory: [],
            qualityScore: 0,
            lastUpdated: null,
            confidence: 0
        };

        // Get original sources
        provenance.originalSources = await this.getOriginalSources(dataId);

        // Get community contributions
        const contributions = Array.from(this.submissions.values())
            .filter(s => s.dataId === dataId && s.status === 'approved');

        provenance.communityContributions = contributions.map(c => ({
            contributorId: c.userId,
            timestamp: c.timestamp,
            changes: c.correction,
            votes: c.votes.length,
            confidence: c.confidence
        }));

        // Get verification history
        provenance.verificationHistory = await this.getVerificationHistory(dataId);

        // Calculate overall quality score
        provenance.qualityScore = await this.calculateDataQualityScore(dataId);
        provenance.confidence = await this.calculateDataConfidence(dataId);
        provenance.lastUpdated = Math.max(...contributions.map(c => c.timestamp));

        return provenance;
    }

    async createOpenAPI() {
        const apiEndpoints = {
            '/api/v1/data/{id}/provenance': {
                method: 'GET',
                description: 'Get complete data provenance and quality information',
                parameters: ['id'],
                response: 'Data provenance object with sources, contributions, and quality metrics'
            },
            '/api/v1/contributors/{id}/reputation': {
                method: 'GET',
                description: 'Get contributor reputation and statistics',
                parameters: ['id'],
                response: 'Contributor reputation data and activity history'
            },
            '/api/v1/quality/scores': {
                method: 'GET',
                description: 'Get quality scores for data points',
                parameters: ['dataType', 'location', 'timeRange'],
                response: 'Quality score distribution and statistics'
            },
            '/api/v1/challenges/active': {
                method: 'GET',
                description: 'Get active community challenges',
                parameters: ['location', 'type'],
                response: 'List of active challenges and participation data'
            }
        };

        return {
            version: '1.0.0',
            description: 'Open API for Union Civic Platform crowdsourced data quality system',
            endpoints: apiEndpoints,
            authentication: 'Optional API key for rate limiting',
            rateLimit: '1000 requests per hour for anonymous, 10000 for authenticated',
            license: 'MIT',
            dataFormats: ['JSON', 'CSV', 'XML'],
            realtime: 'WebSocket available at /ws/quality-updates'
        };
    }

    // Utility Methods
    generateSubmissionId() {
        return `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateChallengeId() {
        return `chg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    async getOrCreateContributor(userId) {
        if (!this.contributors.has(userId)) {
            this.contributors.set(userId, {
                id: userId,
                reputation: 0.5,
                totalSubmissions: 0,
                correctSubmissions: 0,
                totalVotes: 0,
                correctVotes: 0,
                badges: [],
                badgeTimestamps: {},
                joinDate: Date.now(),
                lastActivity: Date.now(),
                specializations: [],
                expertVerifications: 0,
                challengesCompleted: 0
            });
        }
        return this.contributors.get(userId);
    }

    checkRateLimit(userId) {
        const contributor = this.contributors.get(userId);
        if (!contributor) return true;

        const today = new Date().toDateString();
        if (!contributor.dailySubmissions) contributor.dailySubmissions = {};

        const todayCount = contributor.dailySubmissions[today] || 0;
        return todayCount < this.config.maxSubmissionsPerDay;
    }

    calculateVoteWeight(voter, submission) {
        let weight = 1.0;

        // Reputation weight
        weight *= (0.5 + voter.reputation);

        // Expertise weight
        if (voter.specializations.includes(submission.dataType)) {
            weight *= this.config.expertWeightMultiplier;
        }

        // Recent activity bonus
        const daysSinceLastActivity = (Date.now() - voter.lastActivity) / (24 * 60 * 60 * 1000);
        if (daysSinceLastActivity < 7) {
            weight *= 1.1;
        }

        return Math.min(weight, 3.0); // Cap at 3x weight
    }

    async checkConsensus(submissionId) {
        const submission = this.submissions.get(submissionId);
        if (!submission) return { hasConsensus: false };

        return await this.consensusEngine.evaluate(submission);
    }

    async startPeriodicTasks() {
        // Update reputations daily
        setInterval(() => this.updateAllReputations(), 24 * 60 * 60 * 1000);

        // Process verification queue every hour
        setInterval(() => this.processVerificationQueue(), 60 * 60 * 1000);

        // Update challenge progress every 6 hours
        setInterval(() => this.updateChallengeProgress(), 6 * 60 * 60 * 1000);

        // Retrain ML models weekly
        setInterval(() => this.retrainMLModels(), 7 * 24 * 60 * 60 * 1000);
    }

    async exportQualityMetrics() {
        return {
            totalContributors: this.contributors.size,
            activeContributors: Array.from(this.contributors.values())
                .filter(c => Date.now() - c.lastActivity < 30 * 24 * 60 * 60 * 1000).length,
            totalSubmissions: this.submissions.size,
            approvedSubmissions: Array.from(this.submissions.values())
                .filter(s => s.status === 'approved').length,
            averageQualityScore: await this.calculateAverageQualityScore(),
            activeChallenges: Array.from(this.challenges.values())
                .filter(c => c.status === 'active').length,
            dataProvenance: await this.generateProvenanceReport(),
            systemHealth: await this.getSystemHealth()
        };
    }
}

// Supporting Classes
class AnomalyDetectionEngine {
    constructor() {
        this.models = new Map();
        this.features = [
            'textLength', 'numericValues', 'contactChanges', 'sourceCredibility',
            'userReputation', 'timeOfDay', 'changesMagnitude', 'crossSourceMatch'
        ];
    }

    async predict(features) {
        // Simple ensemble approach using multiple detection methods
        const scores = [];

        // Statistical outlier detection
        scores.push(this.statisticalOutlierScore(features));

        // Pattern-based detection
        scores.push(this.patternAnomalyScore(features));

        // Behavioral anomaly detection
        scores.push(this.behavioralAnomalyScore(features));

        return scores.reduce((a, b) => a + b, 0) / scores.length;
    }

    statisticalOutlierScore(features) {
        // Implement statistical outlier detection
        return Math.random() * 0.3; // Placeholder
    }

    patternAnomalyScore(features) {
        // Implement pattern-based anomaly detection
        return Math.random() * 0.3; // Placeholder
    }

    behavioralAnomalyScore(features) {
        // Implement behavioral anomaly detection
        return Math.random() * 0.3; // Placeholder
    }
}

class ConsensusEngine {
    async evaluate(submission) {
        const votes = submission.votes;
        if (votes.length < 3) {
            return { hasConsensus: false, reason: 'Insufficient votes' };
        }

        // Weighted voting
        let approveWeight = 0;
        let rejectWeight = 0;
        let totalWeight = 0;

        votes.forEach(vote => {
            totalWeight += vote.weight;
            if (vote.vote === 'approve') {
                approveWeight += vote.weight;
            } else if (vote.vote === 'reject') {
                rejectWeight += vote.weight;
            }
        });

        const approveRatio = approveWeight / totalWeight;
        const rejectRatio = rejectWeight / totalWeight;

        if (approveRatio > 0.7) {
            return { hasConsensus: true, decision: 'approve', confidence: approveRatio };
        } else if (rejectRatio > 0.7) {
            return { hasConsensus: true, decision: 'reject', confidence: rejectRatio };
        }

        return { hasConsensus: false, reason: 'No clear consensus', approveRatio, rejectRatio };
    }
}

class GamificationEngine {
    getBadgeDefinitions() {
        return {
            'first_contributor': {
                name: 'First Contributor',
                description: 'Made your first data contribution',
                requirement: 'totalSubmissions >= 1'
            },
            'data_detective': {
                name: 'Data Detective',
                description: 'Found and corrected 10 data errors',
                requirement: 'correctSubmissions >= 10'
            },
            'consensus_builder': {
                name: 'Consensus Builder',
                description: 'Helped reach consensus on 25 submissions',
                requirement: 'correctVotes >= 25'
            },
            'local_expert': {
                name: 'Local Expert',
                description: 'Became an expert on local government data',
                requirement: 'localExpertise >= 50'
            },
            'quality_guardian': {
                name: 'Quality Guardian',
                description: 'Maintained 95% accuracy over 100 contributions',
                requirement: 'accuracy >= 0.95 && totalSubmissions >= 100'
            }
        };
    }

    async checkAchievements(userId, contributor) {
        const badges = this.getBadgeDefinitions();
        const newBadges = [];

        for (const [badgeId, badge] of Object.entries(badges)) {
            if (!contributor.badges.includes(badgeId)) {
                if (this.evaluateRequirement(badge.requirement, contributor)) {
                    newBadges.push(badgeId);
                }
            }
        }

        return newBadges;
    }

    evaluateRequirement(requirement, contributor) {
        // Simple requirement evaluation
        try {
            const accuracy = contributor.correctSubmissions / Math.max(contributor.totalSubmissions, 1);
            const context = { ...contributor, accuracy };
            return eval(requirement.replace(/(\w+)/g, 'context.$1'));
        } catch (error) {
            console.error('Error evaluating badge requirement:', error);
            return false;
        }
    }
}

module.exports = CrowdsourcedDataQualitySystem;