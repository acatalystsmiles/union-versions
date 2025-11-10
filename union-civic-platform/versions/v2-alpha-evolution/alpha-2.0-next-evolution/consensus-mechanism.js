/**
 * Advanced Multi-User Consensus Mechanism for Union Civic Platform
 * Implements sophisticated consensus algorithms with weighted voting and conflict resolution
 * Ensures fair and accurate community-driven decision making
 */

class ConsensusMechanism {
    constructor() {
        this.submissions = new Map();
        this.votingRounds = new Map();
        this.conflictResolutions = new Map();
        this.expertPool = new Map();
        this.consensusHistory = new Map();

        this.config = {
            // Basic consensus requirements
            minVotesRequired: 3,
            maxVotesPerSubmission: 10,
            consensusThreshold: 0.7,        // 70% agreement required
            superMajorityThreshold: 0.8,    // 80% for immediate approval
            expertWeight: 2.0,              // Experts count 2x
            newUserWeight: 0.7,             // New users count 0.7x

            // Time-based factors
            votingWindowHours: 72,          // 3 days to vote
            extensionThreshold: 0.4,        // Extend if less than 40% consensus
            maxExtensions: 2,               // Maximum 2 extensions

            // Quality factors
            minReputationToVote: 0.3,       // Minimum reputation to vote
            qualityBoostThreshold: 0.9,     // High-quality submissions need fewer votes
            controversyThreshold: 0.6,      // Mark as controversial if opinions split

            // Conflict resolution
            escalationThreshold: 3,         // Escalate after 3 failed rounds
            expertInterventionThreshold: 5, // Call experts after 5 failed rounds

            // Fairness measures
            maxVotesPerUserPerDay: 20,
            preventSelfVoting: true,
            requireDiverseVoters: true,     // Voters from different reputation tiers

            // Advanced features
            enableLiquidDemocracy: false,   // Allow vote delegation
            enableQuadraticVoting: false,   // Quadratic voting for important decisions
            adaptiveThresholds: true        // Adjust thresholds based on submission quality
        };

        this.initializeMechanism();
    }

    async initializeMechanism() {
        await this.loadHistoricalData();
        await this.calibrateThresholds();
        this.startPeriodicTasks();
        console.log('Consensus Mechanism initialized');
    }

    // Core Consensus Evaluation
    async evaluateConsensus(submissionId, forceEvaluation = false) {
        try {
            const submission = this.submissions.get(submissionId);
            if (!submission) {
                throw new Error('Submission not found');
            }

            const votingRound = this.votingRounds.get(submissionId) ||
                               await this.createVotingRound(submissionId);

            // Check if voting window is still open
            if (!forceEvaluation && !this.isVotingWindowClosed(votingRound)) {
                return {
                    hasConsensus: false,
                    reason: 'voting_window_open',
                    timeRemaining: this.getTimeRemaining(votingRound),
                    currentState: await this.getCurrentVotingState(submissionId)
                };
            }

            // Evaluate current votes
            const consensus = await this.calculateConsensus(submissionId);

            // Check for immediate consensus (super majority)
            if (consensus.strength >= this.config.superMajorityThreshold) {
                return await this.finalizeConsensus(submissionId, consensus);
            }

            // Check for standard consensus
            if (consensus.strength >= this.config.consensusThreshold &&
                consensus.voteCount >= this.config.minVotesRequired) {
                return await this.finalizeConsensus(submissionId, consensus);
            }

            // Check for extension eligibility
            if (this.canExtendVoting(votingRound, consensus)) {
                return await this.extendVotingPeriod(submissionId, consensus);
            }

            // Check for escalation
            if (this.shouldEscalate(votingRound, consensus)) {
                return await this.escalateToExperts(submissionId, consensus);
            }

            // No consensus reached
            return await this.handleNoConsensus(submissionId, consensus);

        } catch (error) {
            console.error('Error evaluating consensus:', error);
            return { hasConsensus: false, error: error.message };
        }
    }

    async calculateConsensus(submissionId) {
        const submission = this.submissions.get(submissionId);
        const votes = submission.votes || [];

        if (votes.length === 0) {
            return {
                hasConsensus: false,
                strength: 0,
                decision: null,
                voteCount: 0,
                distribution: {},
                confidence: 0
            };
        }

        // Calculate weighted votes
        const weightedVotes = await this.calculateWeightedVotes(votes, submission);

        // Calculate vote distribution
        const distribution = this.calculateVoteDistribution(weightedVotes);

        // Determine strongest position
        const strongestPosition = this.getStrongestPosition(distribution);

        // Calculate consensus strength
        const consensusStrength = this.calculateConsensusStrength(distribution);

        // Calculate confidence metrics
        const confidence = await this.calculateConsensusConfidence(
            weightedVotes, distribution, submission
        );

        // Check for quality-based adjustments
        const adjustedThreshold = await this.calculateAdaptiveThreshold(submission);

        return {
            hasConsensus: consensusStrength >= adjustedThreshold,
            strength: consensusStrength,
            decision: strongestPosition.decision,
            voteCount: votes.length,
            weightedVoteCount: weightedVotes.reduce((sum, v) => sum + v.weight, 0),
            distribution,
            confidence,
            threshold: adjustedThreshold,
            analysis: {
                diversity: this.calculateVoterDiversity(votes),
                expertise: this.calculateExpertiseLevel(votes),
                controversy: this.calculateControversyScore(distribution),
                bias: await this.detectVotingBias(votes, submission)
            }
        };
    }

    async calculateWeightedVotes(votes, submission) {
        const weightedVotes = [];

        for (const vote of votes) {
            let weight = await this.calculateVoteWeight(vote, submission);

            // Apply reputation-based weighting
            const voterReputation = await this.getVoterReputation(vote.userId);
            weight *= this.getReputationMultiplier(voterReputation);

            // Apply expertise weighting
            if (await this.isExpertInDomain(vote.userId, submission.dataType)) {
                weight *= this.config.expertWeight;
            }

            // Apply new user adjustment
            if (await this.isNewUser(vote.userId)) {
                weight *= this.config.newUserWeight;
            }

            weightedVotes.push({
                ...vote,
                weight,
                originalWeight: 1.0
            });
        }

        return weightedVotes;
    }

    calculateVoteDistribution(weightedVotes) {
        const distribution = {
            approve: { count: 0, weight: 0, voters: [] },
            reject: { count: 0, weight: 0, voters: [] },
            needs_more_info: { count: 0, weight: 0, voters: [] },
            abstain: { count: 0, weight: 0, voters: [] }
        };

        weightedVotes.forEach(vote => {
            const position = vote.vote;
            if (distribution[position]) {
                distribution[position].count++;
                distribution[position].weight += vote.weight;
                distribution[position].voters.push(vote.userId);
            }
        });

        // Calculate percentages
        const totalWeight = Object.values(distribution)
            .reduce((sum, pos) => sum + pos.weight, 0);

        Object.keys(distribution).forEach(position => {
            distribution[position].percentage = totalWeight > 0 ?
                distribution[position].weight / totalWeight : 0;
        });

        return distribution;
    }

    getStrongestPosition(distribution) {
        let strongest = { decision: null, strength: 0 };

        Object.entries(distribution).forEach(([position, data]) => {
            if (data.percentage > strongest.strength) {
                strongest = { decision: position, strength: data.percentage };
            }
        });

        return strongest;
    }

    calculateConsensusStrength(distribution) {
        const positions = Object.values(distribution);
        positions.sort((a, b) => b.percentage - a.percentage);

        if (positions.length < 2) return positions[0]?.percentage || 0;

        // Consensus strength is the lead of the top position over the second
        const topPosition = positions[0].percentage;
        const secondPosition = positions[1].percentage;

        return topPosition - (secondPosition * 0.5); // Penalize close calls
    }

    async calculateConsensusConfidence(weightedVotes, distribution, submission) {
        let confidence = 0;

        // Base confidence from vote count
        const voteCountFactor = Math.min(1.0, weightedVotes.length / this.config.minVotesRequired);
        confidence += voteCountFactor * 0.3;

        // Confidence from consensus strength
        const strongest = this.getStrongestPosition(distribution);
        confidence += strongest.strength * 0.4;

        // Confidence from voter diversity
        const diversity = this.calculateVoterDiversity(weightedVotes);
        confidence += diversity * 0.2;

        // Confidence from submission quality
        const qualityScore = await this.getSubmissionQuality(submission);
        confidence += qualityScore * 0.1;

        return Math.min(1.0, confidence);
    }

    // Adaptive Threshold Calculation
    async calculateAdaptiveThreshold(submission) {
        if (!this.config.adaptiveThresholds) {
            return this.config.consensusThreshold;
        }

        let threshold = this.config.consensusThreshold;

        // Adjust based on submission quality
        const qualityScore = await this.getSubmissionQuality(submission);
        if (qualityScore > this.config.qualityBoostThreshold) {
            threshold -= 0.1; // Lower threshold for high-quality submissions
        }

        // Adjust based on data importance
        const importance = await this.getDataImportance(submission);
        if (importance > 0.8) {
            threshold += 0.1; // Higher threshold for important data
        }

        // Adjust based on controversy history
        const controversyScore = await this.getControversyHistory(submission.dataType);
        if (controversyScore > 0.7) {
            threshold += 0.05; // Higher threshold for controversial topics
        }

        return Math.max(0.6, Math.min(0.9, threshold)); // Bounds: 60%-90%
    }

    // Conflict Resolution
    async handleNoConsensus(submissionId, consensus) {
        const submission = this.submissions.get(submissionId);
        const votingRound = this.votingRounds.get(submissionId);

        // Mark as controversial if opinions are split
        if (consensus.analysis.controversy > this.config.controversyThreshold) {
            submission.flags = submission.flags || [];
            submission.flags.push('controversial');
        }

        // Different strategies based on the situation
        if (consensus.voteCount < this.config.minVotesRequired) {
            return await this.requestMoreVotes(submissionId);
        }

        if (consensus.analysis.expertise < 0.5) {
            return await this.requestExpertOpinions(submissionId);
        }

        // Split decision - require more evidence
        return {
            hasConsensus: false,
            decision: 'needs_more_evidence',
            reason: 'insufficient_consensus',
            nextSteps: [
                'Provide additional sources',
                'Clarify the proposed changes',
                'Wait for expert review'
            ],
            analysis: consensus.analysis
        };
    }

    async escalateToExperts(submissionId, consensus) {
        const expertPanel = await this.assembleExpertPanel(submissionId);

        const escalation = {
            submissionId,
            timestamp: Date.now(),
            reason: 'insufficient_consensus',
            expertPanel,
            originalConsensus: consensus,
            status: 'pending_expert_review'
        };

        this.conflictResolutions.set(submissionId, escalation);

        // Notify experts
        await this.notifyExpertPanel(expertPanel, submissionId);

        return {
            hasConsensus: false,
            decision: 'escalated_to_experts',
            expertPanel: expertPanel.map(e => ({ id: e.id, reputation: e.reputation })),
            timeline: '48-72 hours for expert review'
        };
    }

    async assembleExpertPanel(submissionId) {
        const submission = this.submissions.get(submissionId);
        const dataType = submission.dataType;

        // Find experts in the relevant domain
        const experts = Array.from(this.expertPool.values())
            .filter(expert =>
                expert.specializations.includes(dataType) &&
                expert.reputation > this.config.expertWeight &&
                expert.available
            )
            .sort((a, b) => b.reputation - a.reputation)
            .slice(0, 3); // Select top 3 experts

        return experts;
    }

    // Voting Window Management
    async createVotingRound(submissionId) {
        const round = {
            submissionId,
            startTime: Date.now(),
            endTime: Date.now() + (this.config.votingWindowHours * 60 * 60 * 1000),
            extensions: 0,
            status: 'active'
        };

        this.votingRounds.set(submissionId, round);
        return round;
    }

    isVotingWindowClosed(votingRound) {
        return Date.now() > votingRound.endTime;
    }

    getTimeRemaining(votingRound) {
        const remaining = votingRound.endTime - Date.now();
        return Math.max(0, remaining);
    }

    canExtendVoting(votingRound, consensus) {
        return votingRound.extensions < this.config.maxExtensions &&
               consensus.strength < this.config.extensionThreshold;
    }

    async extendVotingPeriod(submissionId, consensus) {
        const votingRound = this.votingRounds.get(submissionId);

        votingRound.extensions++;
        votingRound.endTime += (24 * 60 * 60 * 1000); // Extend by 24 hours

        await this.notifyVotingExtension(submissionId);

        return {
            hasConsensus: false,
            decision: 'voting_extended',
            newDeadline: votingRound.endTime,
            reason: 'insufficient_votes',
            currentState: consensus
        };
    }

    // Quality and Bias Detection
    calculateVoterDiversity(votes) {
        const reputationRanges = { low: 0, medium: 0, high: 0 };

        votes.forEach(vote => {
            const rep = vote.voterReputation || 0.5;
            if (rep < 0.4) reputationRanges.low++;
            else if (rep < 0.7) reputationRanges.medium++;
            else reputationRanges.high++;
        });

        const total = votes.length;
        const diversity = 1 - Math.max(
            reputationRanges.low / total,
            reputationRanges.medium / total,
            reputationRanges.high / total
        );

        return diversity;
    }

    calculateExpertiseLevel(votes) {
        const expertVotes = votes.filter(vote => vote.isExpert).length;
        return expertVotes / votes.length;
    }

    calculateControversyScore(distribution) {
        const positions = Object.values(distribution);
        const max = Math.max(...positions.map(p => p.percentage));
        const secondMax = positions
            .map(p => p.percentage)
            .sort((a, b) => b - a)[1] || 0;

        // More controversial if top two positions are close
        return 1 - (max - secondMax);
    }

    async detectVotingBias(votes, submission) {
        const biasIndicators = {
            temporal: this.detectTemporalBias(votes),
            coordination: await this.detectCoordinatedVoting(votes),
            sockpuppet: await this.detectSockpuppetVoting(votes),
            brigading: this.detectBrigading(votes, submission)
        };

        return biasIndicators;
    }

    detectTemporalBias(votes) {
        // Check if votes came in unusual patterns (all at once, etc.)
        const timestamps = votes.map(v => v.timestamp).sort();
        const intervals = [];

        for (let i = 1; i < timestamps.length; i++) {
            intervals.push(timestamps[i] - timestamps[i-1]);
        }

        // Check for clustering (many votes in short time)
        const shortIntervals = intervals.filter(i => i < 5 * 60 * 1000).length; // < 5 minutes
        return shortIntervals / intervals.length;
    }

    // Utility Methods
    async getVoterReputation(userId) {
        // This would integrate with the reputation system
        return 0.7; // Placeholder
    }

    getReputationMultiplier(reputation) {
        if (reputation < this.config.minReputationToVote) return 0;
        return 0.5 + reputation; // Range: 0.5 to 1.5
    }

    async isExpertInDomain(userId, dataType) {
        const expert = this.expertPool.get(userId);
        return expert && expert.specializations.includes(dataType);
    }

    async isNewUser(userId) {
        // Check if user joined recently or has few contributions
        return false; // Placeholder
    }

    async finalizeConsensus(submissionId, consensus) {
        const submission = this.submissions.get(submissionId);

        submission.status = consensus.decision;
        submission.consensusReached = Date.now();
        submission.finalConsensus = consensus;

        // Store in consensus history
        this.consensusHistory.set(submissionId, {
            timestamp: Date.now(),
            decision: consensus.decision,
            strength: consensus.strength,
            confidence: consensus.confidence,
            participants: submission.votes.length
        });

        // Update contributor reputations based on alignment with consensus
        await this.updateReputationsAfterConsensus(submissionId, consensus);

        return {
            hasConsensus: true,
            decision: consensus.decision,
            strength: consensus.strength,
            confidence: consensus.confidence,
            finalizedAt: Date.now()
        };
    }

    async updateReputationsAfterConsensus(submissionId, consensus) {
        const submission = this.submissions.get(submissionId);

        submission.votes.forEach(vote => {
            const alignedWithConsensus = vote.vote === consensus.decision;
            vote.alignedWithConsensus = alignedWithConsensus;
            // This would trigger reputation updates in the reputation system
        });
    }

    async startPeriodicTasks() {
        // Check for expired voting windows every hour
        setInterval(() => this.processExpiredVotingWindows(), 60 * 60 * 1000);

        // Calibrate thresholds daily
        setInterval(() => this.calibrateThresholds(), 24 * 60 * 60 * 1000);

        // Clean up old data weekly
        setInterval(() => this.cleanupOldData(), 7 * 24 * 60 * 60 * 1000);
    }

    async processExpiredVotingWindows() {
        for (const [submissionId, round] of this.votingRounds.entries()) {
            if (round.status === 'active' && this.isVotingWindowClosed(round)) {
                await this.evaluateConsensus(submissionId, true);
            }
        }
    }

    async exportConsensusData() {
        return {
            timestamp: Date.now(),
            totalSubmissions: this.submissions.size,
            activeVotingRounds: Array.from(this.votingRounds.values())
                .filter(r => r.status === 'active').length,
            consensusSuccessRate: this.calculateSuccessRate(),
            averageVotingTime: this.calculateAverageVotingTime(),
            config: this.config
        };
    }

    calculateSuccessRate() {
        const total = this.consensusHistory.size;
        const successful = Array.from(this.consensusHistory.values())
            .filter(h => h.decision !== 'no_consensus').length;

        return total > 0 ? successful / total : 0;
    }
}

module.exports = ConsensusMechanism;