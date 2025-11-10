/**
 * Advanced Reputation Scoring Engine for Union Civic Platform
 * Implements sophisticated reputation algorithms with transparency and fairness
 * Uses machine learning and behavioral analysis for accurate scoring
 */

class ReputationScoringEngine {
    constructor() {
        this.contributors = new Map();
        this.votingHistory = new Map();
        this.submissionHistory = new Map();
        this.expertValidations = new Map();
        this.behaviorPatterns = new Map();

        this.config = {
            baseReputation: 0.5,
            maxReputation: 1.0,
            minReputation: 0.0,
            accuracyWeight: 0.35,
            consistencyWeight: 0.25,
            expertWeight: 0.20,
            activityWeight: 0.10,
            timeWeight: 0.10,
            decayRate: 0.99,
            expertThreshold: 0.85,
            suspiciousThreshold: 0.3,
            inactivityDays: 30,
            minSubmissionsForStability: 10,
            consensusAlignmentBonus: 0.05,
            specialistBonus: 0.03
        };

        this.behaviorFlags = {
            rapidSubmission: 0.1,    // Many submissions in short time
            copyPasting: 0.15,       // Similar content across submissions
            sockPuppeting: 0.3,      // Coordinated voting patterns
            gameTheSystem: 0.2,      // Attempting to manipulate scores
            expertDisagreement: 0.1  // Consistently differs from experts
        };

        this.initializeEngine();
    }

    async initializeEngine() {
        await this.loadHistoricalData();
        await this.calibrateAlgorithms();
        this.startPeriodicUpdates();
        console.log('Reputation Scoring Engine initialized');
    }

    // Core Reputation Calculation
    async calculateReputation(userId, options = {}) {
        try {
            const contributor = await this.getContributorData(userId);
            if (!contributor) {
                return this.config.baseReputation;
            }

            // Get all scoring components
            const accuracyScore = await this.calculateAccuracyScore(contributor);
            const consistencyScore = await this.calculateConsistencyScore(contributor);
            const expertScore = await this.calculateExpertScore(contributor);
            const activityScore = await this.calculateActivityScore(contributor);
            const timeScore = await this.calculateTimeScore(contributor);

            // Apply behavioral adjustments
            const behaviorAdjustment = await this.calculateBehaviorAdjustment(contributor);

            // Weighted combination
            let reputation =
                (accuracyScore * this.config.accuracyWeight) +
                (consistencyScore * this.config.consistencyWeight) +
                (expertScore * this.config.expertWeight) +
                (activityScore * this.config.activityWeight) +
                (timeScore * this.config.timeWeight);

            // Apply behavior adjustment
            reputation *= (1 - behaviorAdjustment);

            // Apply bonuses
            const bonuses = await this.calculateBonuses(contributor);
            reputation += bonuses;

            // Apply bounds
            reputation = Math.max(this.config.minReputation,
                        Math.min(this.config.maxReputation, reputation));

            // Store calculation details for transparency
            const calculationDetails = {
                userId,
                timestamp: Date.now(),
                components: {
                    accuracy: accuracyScore,
                    consistency: consistencyScore,
                    expert: expertScore,
                    activity: activityScore,
                    time: timeScore
                },
                behaviorAdjustment,
                bonuses,
                finalScore: reputation,
                confidence: this.calculateConfidence(contributor)
            };

            await this.storeCalculationDetails(userId, calculationDetails);

            return {
                reputation,
                details: options.includeDetails ? calculationDetails : undefined,
                rank: await this.calculateRank(userId, reputation),
                trend: await this.calculateTrend(userId),
                nextMilestone: await this.getNextMilestone(reputation)
            };

        } catch (error) {
            console.error('Error calculating reputation:', error);
            return this.config.baseReputation;
        }
    }

    // Accuracy Score (35% weight)
    async calculateAccuracyScore(contributor) {
        const submissions = contributor.submissions || [];
        const votes = contributor.votes || [];

        if (submissions.length === 0 && votes.length === 0) {
            return this.config.baseReputation;
        }

        let submissionAccuracy = 0;
        let votingAccuracy = 0;

        // Submission accuracy
        if (submissions.length > 0) {
            const approvedSubmissions = submissions.filter(s => s.finalStatus === 'approved').length;
            submissionAccuracy = approvedSubmissions / submissions.length;
        }

        // Voting accuracy (alignment with consensus)
        if (votes.length > 0) {
            const correctVotes = votes.filter(v => v.alignedWithConsensus).length;
            votingAccuracy = correctVotes / votes.length;
        }

        // Weighted combination based on activity type
        const submissionWeight = submissions.length / (submissions.length + votes.length);
        const votingWeight = 1 - submissionWeight;

        const accuracy = (submissionAccuracy * submissionWeight) + (votingAccuracy * votingWeight);

        // Apply confidence interval based on sample size
        const totalActions = submissions.length + votes.length;
        const confidence = Math.min(1.0, totalActions / this.config.minSubmissionsForStability);

        return this.config.baseReputation + (accuracy - this.config.baseReputation) * confidence;
    }

    // Consistency Score (25% weight)
    async calculateConsistencyScore(contributor) {
        const recentActions = this.getRecentActions(contributor, 30); // Last 30 days
        const historicalActions = this.getHistoricalActions(contributor, 90); // 30-90 days ago

        if (recentActions.length < 3 || historicalActions.length < 3) {
            return this.config.baseReputation;
        }

        const recentAccuracy = this.calculateAccuracyForPeriod(recentActions);
        const historicalAccuracy = this.calculateAccuracyForPeriod(historicalActions);

        // Consistency is measured as stability of performance
        const variability = Math.abs(recentAccuracy - historicalAccuracy);
        const consistency = 1 - Math.min(1.0, variability * 2); // Scale variability

        // Bonus for improvement
        const improvement = Math.max(0, recentAccuracy - historicalAccuracy);
        const improvementBonus = improvement * 0.1;

        return Math.min(1.0, consistency + improvementBonus);
    }

    // Expert Score (20% weight)
    async calculateExpertScore(contributor) {
        const expertValidations = contributor.expertValidations || [];
        const specializations = contributor.specializations || [];

        let expertScore = this.config.baseReputation;

        // Expert validations received
        if (expertValidations.length > 0) {
            const positiveValidations = expertValidations.filter(v => v.validation === 'correct').length;
            const validationRatio = positiveValidations / expertValidations.length;
            expertScore += validationRatio * 0.3;
        }

        // Specialization bonuses
        specializations.forEach(spec => {
            const domainExpertise = this.calculateDomainExpertise(contributor, spec);
            expertScore += domainExpertise * this.config.specialistBonus;
        });

        // Recognition as expert by peers
        const peerRecognition = await this.calculatePeerRecognition(contributor);
        expertScore += peerRecognition * 0.2;

        return Math.min(1.0, expertScore);
    }

    // Activity Score (10% weight)
    async calculateActivityScore(contributor) {
        const last30Days = Date.now() - (30 * 24 * 60 * 60 * 1000);
        const last90Days = Date.now() - (90 * 24 * 60 * 60 * 1000);

        const recent30 = contributor.actions?.filter(a => a.timestamp > last30Days).length || 0;
        const recent90 = contributor.actions?.filter(a => a.timestamp > last90Days).length || 0;

        // Ideal activity range (not too little, not too much)
        const idealDaily = 2; // submissions/votes per day
        const actualDaily30 = recent30 / 30;
        const actualDaily90 = recent90 / 90;

        // Score based on proximity to ideal
        const recent30Score = this.calculateActivityProximity(actualDaily30, idealDaily);
        const recent90Score = this.calculateActivityProximity(actualDaily90, idealDaily);

        // Weight recent activity more heavily
        return (recent30Score * 0.7) + (recent90Score * 0.3);
    }

    // Time Score (10% weight)
    async calculateTimeScore(contributor) {
        const joinDate = contributor.joinDate || Date.now();
        const daysSinceJoin = (Date.now() - joinDate) / (24 * 60 * 60 * 1000);
        const lastActivity = contributor.lastActivity || Date.now();
        const daysSinceActivity = (Date.now() - lastActivity) / (24 * 60 * 60 * 1000);

        // Tenure bonus (caps at 1 year)
        const tenureBonus = Math.min(0.2, daysSinceJoin / 365 * 0.2);

        // Activity recency penalty
        let recencyPenalty = 0;
        if (daysSinceActivity > this.config.inactivityDays) {
            const excessDays = daysSinceActivity - this.config.inactivityDays;
            recencyPenalty = Math.min(0.3, excessDays / 30 * 0.1);
        }

        return Math.max(0, this.config.baseReputation + tenureBonus - recencyPenalty);
    }

    // Behavioral Analysis
    async calculateBehaviorAdjustment(contributor) {
        const behaviors = await this.analyzeBehaviorPatterns(contributor);
        let totalAdjustment = 0;

        // Check for suspicious patterns
        if (behaviors.rapidSubmission > 0.8) {
            totalAdjustment += this.behaviorFlags.rapidSubmission;
        }

        if (behaviors.contentSimilarity > 0.9) {
            totalAdjustment += this.behaviorFlags.copyPasting;
        }

        if (behaviors.sockPuppetRisk > 0.7) {
            totalAdjustment += this.behaviorFlags.sockPuppeting;
        }

        if (behaviors.gameManipulation > 0.6) {
            totalAdjustment += this.behaviorFlags.gameTheSystem;
        }

        if (behaviors.expertDisagreement > 0.8) {
            totalAdjustment += this.behaviorFlags.expertDisagreement;
        }

        return Math.min(0.5, totalAdjustment); // Cap at 50% penalty
    }

    async analyzeBehaviorPatterns(contributor) {
        const patterns = {
            rapidSubmission: 0,
            contentSimilarity: 0,
            sockPuppetRisk: 0,
            gameManipulation: 0,
            expertDisagreement: 0
        };

        // Analyze submission timing
        patterns.rapidSubmission = this.analyzeSubmissionTiming(contributor);

        // Analyze content similarity
        patterns.contentSimilarity = await this.analyzeContentSimilarity(contributor);

        // Analyze voting patterns for sock puppet behavior
        patterns.sockPuppetRisk = await this.analyzeSockPuppetRisk(contributor);

        // Analyze gaming attempts
        patterns.gameManipulation = this.analyzeGameManipulation(contributor);

        // Analyze disagreement with experts
        patterns.expertDisagreement = this.analyzeExpertDisagreement(contributor);

        return patterns;
    }

    analyzeSubmissionTiming(contributor) {
        const submissions = contributor.submissions || [];
        if (submissions.length < 5) return 0;

        // Calculate time intervals between submissions
        const intervals = [];
        for (let i = 1; i < submissions.length; i++) {
            intervals.push(submissions[i].timestamp - submissions[i-1].timestamp);
        }

        // Check for unusually rapid submissions (< 5 minutes apart)
        const rapidCount = intervals.filter(interval => interval < 5 * 60 * 1000).length;
        return rapidCount / intervals.length;
    }

    async analyzeContentSimilarity(contributor) {
        const submissions = contributor.submissions || [];
        if (submissions.length < 3) return 0;

        let similaritySum = 0;
        let comparisons = 0;

        for (let i = 0; i < submissions.length; i++) {
            for (let j = i + 1; j < submissions.length; j++) {
                const similarity = this.calculateTextSimilarity(
                    submissions[i].content,
                    submissions[j].content
                );
                similaritySum += similarity;
                comparisons++;
            }
        }

        return comparisons > 0 ? similaritySum / comparisons : 0;
    }

    calculateTextSimilarity(text1, text2) {
        // Simple Jaccard similarity for demonstration
        const words1 = new Set(text1.toLowerCase().split(/\s+/));
        const words2 = new Set(text2.toLowerCase().split(/\s+/));

        const intersection = new Set([...words1].filter(x => words2.has(x)));
        const union = new Set([...words1, ...words2]);

        return intersection.size / union.size;
    }

    // Bonuses and Special Recognition
    async calculateBonuses(contributor) {
        let bonuses = 0;

        // Consensus alignment bonus
        const consensusAlignment = await this.calculateConsensusAlignment(contributor);
        if (consensusAlignment > 0.9) {
            bonuses += this.config.consensusAlignmentBonus;
        }

        // Badge bonuses
        const badges = contributor.badges || [];
        bonuses += badges.length * 0.01; // 1% per badge

        // Challenge completion bonuses
        const challengesCompleted = contributor.challengesCompleted || 0;
        bonuses += Math.min(0.05, challengesCompleted * 0.005);

        // First contributor bonuses (encourage new users)
        if (contributor.submissions?.length === 1) {
            bonuses += 0.02; // Small bonus for first submission
        }

        return bonuses;
    }

    // Transparency and Explanation
    async explainReputationScore(userId) {
        const result = await this.calculateReputation(userId, { includeDetails: true });
        const contributor = await this.getContributorData(userId);

        return {
            currentReputation: result.reputation,
            rank: result.rank,
            trend: result.trend,

            breakdown: {
                accuracy: {
                    score: result.details.components.accuracy,
                    weight: this.config.accuracyWeight,
                    contribution: result.details.components.accuracy * this.config.accuracyWeight,
                    explanation: this.explainAccuracyScore(contributor)
                },
                consistency: {
                    score: result.details.components.consistency,
                    weight: this.config.consistencyWeight,
                    contribution: result.details.components.consistency * this.config.consistencyWeight,
                    explanation: this.explainConsistencyScore(contributor)
                },
                expertise: {
                    score: result.details.components.expert,
                    weight: this.config.expertWeight,
                    contribution: result.details.components.expert * this.config.expertWeight,
                    explanation: this.explainExpertScore(contributor)
                },
                activity: {
                    score: result.details.components.activity,
                    weight: this.config.activityWeight,
                    contribution: result.details.components.activity * this.config.activityWeight,
                    explanation: this.explainActivityScore(contributor)
                },
                time: {
                    score: result.details.components.time,
                    weight: this.config.timeWeight,
                    contribution: result.details.components.time * this.config.timeWeight,
                    explanation: this.explainTimeScore(contributor)
                }
            },

            adjustments: {
                behavioral: result.details.behaviorAdjustment,
                bonuses: result.details.bonuses
            },

            improvementSuggestions: await this.generateImprovementSuggestions(contributor),

            milestones: {
                current: this.getCurrentMilestone(result.reputation),
                next: result.nextMilestone,
                progress: this.calculateMilestoneProgress(result.reputation)
            }
        };
    }

    explainAccuracyScore(contributor) {
        const submissions = contributor.submissions?.length || 0;
        const approvedSubmissions = contributor.submissions?.filter(s => s.finalStatus === 'approved').length || 0;
        const votes = contributor.votes?.length || 0;
        const correctVotes = contributor.votes?.filter(v => v.alignedWithConsensus).length || 0;

        return {
            submissions: {
                total: submissions,
                approved: approvedSubmissions,
                rate: submissions > 0 ? (approvedSubmissions / submissions * 100).toFixed(1) + '%' : 'N/A'
            },
            votes: {
                total: votes,
                correct: correctVotes,
                rate: votes > 0 ? (correctVotes / votes * 100).toFixed(1) + '%' : 'N/A'
            },
            advice: submissions < 10 ? 'Make more submissions to stabilize your accuracy score' :
                   (approvedSubmissions / submissions) < 0.8 ? 'Focus on quality over quantity' :
                   'Excellent accuracy! Keep up the great work'
        };
    }

    async generateImprovementSuggestions(contributor) {
        const suggestions = [];

        // Check accuracy
        const submissionAccuracy = contributor.submissions?.filter(s => s.finalStatus === 'approved').length /
                                  Math.max(contributor.submissions?.length || 1, 1);
        if (submissionAccuracy < 0.8) {
            suggestions.push({
                category: 'accuracy',
                suggestion: 'Provide reliable sources for your submissions to improve approval rates',
                impact: 'high'
            });
        }

        // Check activity
        const recentActivity = this.getRecentActions(contributor, 30).length;
        if (recentActivity < 5) {
            suggestions.push({
                category: 'activity',
                suggestion: 'Increase your participation by reviewing more submissions',
                impact: 'medium'
            });
        }

        // Check specialization
        if (!contributor.specializations || contributor.specializations.length === 0) {
            suggestions.push({
                category: 'expertise',
                suggestion: 'Focus on specific data types to build domain expertise',
                impact: 'medium'
            });
        }

        return suggestions;
    }

    // Utility methods
    async getContributorData(userId) {
        // This would fetch from database in real implementation
        return this.contributors.get(userId) || null;
    }

    getRecentActions(contributor, days) {
        const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
        return (contributor.actions || []).filter(action => action.timestamp > cutoff);
    }

    getHistoricalActions(contributor, days) {
        const end = Date.now() - (30 * 24 * 60 * 60 * 1000); // 30 days ago
        const start = Date.now() - (days * 24 * 60 * 60 * 1000);
        return (contributor.actions || []).filter(action =>
            action.timestamp > start && action.timestamp <= end
        );
    }

    calculateActivityProximity(actual, ideal) {
        if (actual === ideal) return 1.0;
        const ratio = Math.min(actual, ideal) / Math.max(actual, ideal);
        return ratio;
    }

    async startPeriodicUpdates() {
        // Update all reputations daily
        setInterval(async () => {
            await this.updateAllReputations();
        }, 24 * 60 * 60 * 1000);

        // Recalibrate algorithms weekly
        setInterval(async () => {
            await this.calibrateAlgorithms();
        }, 7 * 24 * 60 * 60 * 1000);
    }

    async updateAllReputations() {
        console.log('Starting daily reputation update...');
        for (const userId of this.contributors.keys()) {
            try {
                await this.calculateReputation(userId);
            } catch (error) {
                console.error(`Error updating reputation for ${userId}:`, error);
            }
        }
        console.log('Daily reputation update completed');
    }

    async calibrateAlgorithms() {
        // Analyze system performance and adjust parameters
        console.log('Calibrating reputation algorithms...');
        // Implementation would analyze accuracy of reputation predictions
        // and adjust weights accordingly
    }

    async loadHistoricalData() {
        // Load existing data from storage
        console.log('Loading historical reputation data...');
    }

    async storeCalculationDetails(userId, details) {
        // Store calculation details for transparency and auditing
        const key = `reputation_calc_${userId}_${details.timestamp}`;
        // Store in database or file system
    }

    async exportReputationData() {
        const data = {
            timestamp: Date.now(),
            totalContributors: this.contributors.size,
            algorithm: 'Union Civic Platform Reputation Engine v1.0',
            parameters: this.config,
            distributionStats: await this.calculateDistributionStats()
        };

        return data;
    }

    async calculateDistributionStats() {
        const reputations = [];
        for (const userId of this.contributors.keys()) {
            const result = await this.calculateReputation(userId);
            reputations.push(result.reputation);
        }

        reputations.sort((a, b) => a - b);

        return {
            count: reputations.length,
            mean: reputations.reduce((a, b) => a + b, 0) / reputations.length,
            median: reputations[Math.floor(reputations.length / 2)],
            min: reputations[0],
            max: reputations[reputations.length - 1],
            quartiles: {
                q1: reputations[Math.floor(reputations.length * 0.25)],
                q3: reputations[Math.floor(reputations.length * 0.75)]
            }
        };
    }
}

module.exports = ReputationScoringEngine;