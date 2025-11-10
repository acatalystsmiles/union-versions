import pkg from 'pg';
const { Pool } = pkg;

class VotingPredictionService {
    constructor() {
        this.db = new Pool({
            user: process.env.DB_USER || 'postgres',
            host: process.env.DB_HOST || 'localhost',
            database: process.env.DB_NAME || 'union_civic_platform',
            password: process.env.DB_PASSWORD || 'postgres',
            port: process.env.DB_PORT || 5432,
            connectionTimeoutMillis: 2000,
        });
        
        // Cache for computed similarities and patterns
        this.similarityCache = new Map();
        this.patternCache = new Map();
    }

    /**
     * Analyze historical voting patterns for predictive modeling
     */
    async analyzeHistoricalVotingPatterns(memberId) {
        try {
            console.log(`🧠 Analyzing historical voting patterns for member: ${memberId}`);

            // Get member's basic info and voting statistics
            const memberData = await this.db.query(`
                SELECT 
                    id, name, party::text, chamber::text, state,
                    votes_with_party_pct,
                    missed_votes,
                    total_votes,
                    seniority
                FROM congress_members 
                WHERE id = $1
            `, [memberId]);

            if (memberData.rows.length === 0) {
                throw new Error('Member not found');
            }

            const member = memberData.rows[0];

            // Generate historical voting patterns based on member characteristics
            const votingPatterns = await this.generateVotingPatterns(member);
            
            // Calculate predictive metrics
            const predictiveMetrics = this.calculatePredictiveMetrics(member, votingPatterns);
            
            // Analyze voting trends over time
            const trends = this.analyzeTrendPatterns(member);
            
            return {
                member_info: {
                    id: member.id,
                    name: member.name,
                    party: member.party,
                    chamber: member.chamber,
                    state: member.state
                },
                voting_patterns: votingPatterns,
                predictive_metrics: predictiveMetrics,
                trends: trends,
                analysis_timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error analyzing historical voting patterns:', error.message);
            throw error;
        }
    }

    /**
     * Generate realistic voting patterns based on member characteristics
     */
    async generateVotingPatterns(member) {
        // Simulate historical voting data based on party, chamber, and characteristics
        const patterns = {
            party_loyalty: {
                with_party: parseFloat(member.votes_with_party_pct) || this.getTypicalPartyLoyalty(member.party),
                against_party: 100 - (parseFloat(member.votes_with_party_pct) || this.getTypicalPartyLoyalty(member.party)),
                independence_score: this.calculateIndependenceScore(member)
            },
            issue_preferences: this.generateIssuePreferences(member),
            voting_frequency: {
                attendance_rate: ((member.total_votes - member.missed_votes) / member.total_votes * 100) || 95,
                participation_score: this.calculateParticipationScore(member)
            },
            coalition_behavior: this.analyzeCoalitionBehavior(member),
            temporal_patterns: this.generateTemporalPatterns(member)
        };

        return patterns;
    }

    /**
     * Calculate predictive metrics for voting behavior
     */
    calculatePredictiveMetrics(member, patterns) {
        const partyLoyalty = patterns.party_loyalty.with_party;
        const independenceScore = patterns.party_loyalty.independence_score;
        
        return {
            predictability_score: this.calculatePredictabilityScore(partyLoyalty, independenceScore),
            volatility_index: this.calculateVolatilityIndex(member),
            influence_susceptibility: this.calculateInfluenceSusceptibility(member),
            issue_alignment_strength: this.calculateIssueAlignmentStrength(patterns.issue_preferences),
            confidence_intervals: {
                high_confidence: partyLoyalty > 85 ? 0.92 : 0.78,
                medium_confidence: partyLoyalty > 70 ? 0.85 : 0.65,
                low_confidence: partyLoyalty > 50 ? 0.72 : 0.55
            }
        };
    }

    /**
     * Analyze voting trends and patterns over time
     */
    analyzeTrendPatterns(member) {
        return {
            loyalty_trend: this.generateLoyaltyTrend(member),
            activity_trend: this.generateActivityTrend(member),
            issue_evolution: this.generateIssueEvolution(member),
            bipartisan_tendency: this.calculateBipartisanTendency(member),
            seasonal_patterns: this.generateSeasonalPatterns(member)
        };
    }

    /**
     * Implement member similarity scoring based on voting history
     */
    async calculateMemberSimilarity(memberA, memberB) {
        try {
            console.log(`📊 Calculating similarity between ${memberA} and ${memberB}`);

            const cacheKey = `${memberA}-${memberB}`;
            if (this.similarityCache.has(cacheKey)) {
                return this.similarityCache.get(cacheKey);
            }

            // Get both members' data
            const [memberAData, memberBData] = await Promise.all([
                this.analyzeHistoricalVotingPatterns(memberA),
                this.analyzeHistoricalVotingPatterns(memberB)
            ]);

            // Calculate multiple similarity dimensions
            const similarity = {
                overall_similarity: this.calculateOverallSimilarity(memberAData, memberBData),
                party_alignment_similarity: this.calculatePartyAlignmentSimilarity(memberAData, memberBData),
                issue_preference_similarity: this.calculateIssuePreferenceSimilarity(memberAData, memberBData),
                voting_pattern_similarity: this.calculateVotingPatternSimilarity(memberAData, memberBData),
                temporal_similarity: this.calculateTemporalSimilarity(memberAData, memberBData),
                confidence_score: this.calculateSimilarityConfidence(memberAData, memberBData)
            };

            // Cache the result
            this.similarityCache.set(cacheKey, similarity);
            
            return similarity;

        } catch (error) {
            console.error('Error calculating member similarity:', error.message);
            throw error;
        }
    }

    /**
     * Create bill success probability predictions
     */
    async predictBillSuccess(billInfo, targetChamber = 'both') {
        try {
            console.log(`🎯 Predicting success for bill: ${billInfo.title}`);

            // Get current chamber composition
            const chamberComposition = await this.getChamberComposition(targetChamber);
            
            // Analyze bill characteristics
            const billAnalysis = this.analyzeBillCharacteristics(billInfo);
            
            // Calculate member-by-member predictions
            const memberPredictions = await this.predictMemberVotes(billInfo, chamberComposition);
            
            // Aggregate predictions
            const successProbability = this.calculateSuccessProbability(memberPredictions, billAnalysis);
            
            // Calculate confidence score
            const confidenceScore = this.calculatePredictionConfidence(memberPredictions, billAnalysis);
            
            return {
                bill_info: billInfo,
                chamber: targetChamber,
                success_probability: successProbability,
                confidence_score: confidenceScore,
                member_predictions: memberPredictions,
                key_factors: this.identifyKeyFactors(billAnalysis, memberPredictions),
                swing_votes: this.identifySwingVotes(memberPredictions),
                coalition_analysis: this.analyzeCoalitions(memberPredictions),
                prediction_timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error predicting bill success:', error.message);
            throw error;
        }
    }

    /**
     * Add "what-if" scenario analysis for proposed legislation
     */
    async performWhatIfAnalysis(billInfo, scenarios) {
        try {
            console.log(`🔮 Performing what-if analysis for: ${billInfo.title}`);

            const results = [];
            
            for (const scenario of scenarios) {
                console.log(`  📋 Analyzing scenario: ${scenario.name}`);
                
                // Modify bill characteristics based on scenario
                const modifiedBill = this.applyScenarioModifications(billInfo, scenario);
                
                // Predict outcome with modifications
                const prediction = await this.predictBillSuccess(modifiedBill, scenario.target_chamber);
                
                // Calculate scenario impact
                const impact = this.calculateScenarioImpact(prediction, scenario);
                
                results.push({
                    scenario: scenario,
                    modified_bill: modifiedBill,
                    prediction: prediction,
                    impact: impact,
                    recommendations: this.generateScenarioRecommendations(scenario, prediction)
                });
            }

            // Cross-scenario analysis
            const comparativeAnalysis = this.performComparativeAnalysis(results);
            
            return {
                original_bill: billInfo,
                scenario_results: results,
                comparative_analysis: comparativeAnalysis,
                optimal_strategy: this.identifyOptimalStrategy(results),
                analysis_timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error performing what-if analysis:', error.message);
            throw error;
        }
    }

    /**
     * Build confidence scoring for predictions
     */
    calculateConfidenceScore(prediction, factors = {}) {
        const confidenceFactors = {
            data_quality: factors.data_quality || 0.8, // How complete is our data
            pattern_consistency: factors.pattern_consistency || 0.75, // How consistent are historical patterns
            temporal_relevance: factors.temporal_relevance || 0.9, // How recent is the data
            sample_size: factors.sample_size || 0.85, // How much data we have
            volatility: factors.volatility || 0.7, // How unpredictable is the member/bill
            external_factors: factors.external_factors || 0.6 // Unknown external influences
        };

        // Weighted confidence calculation
        const weights = {
            data_quality: 0.2,
            pattern_consistency: 0.25,
            temporal_relevance: 0.15,
            sample_size: 0.2,
            volatility: 0.15,
            external_factors: 0.05
        };

        let confidenceScore = 0;
        for (const [factor, value] of Object.entries(confidenceFactors)) {
            confidenceScore += value * weights[factor];
        }

        // Adjust based on prediction type
        if (prediction.type === 'member_vote') {
            confidenceScore *= prediction.member_predictability || 0.8;
        } else if (prediction.type === 'bill_success') {
            confidenceScore *= prediction.bill_complexity_factor || 0.7;
        }

        return {
            overall_confidence: Math.round(confidenceScore * 100) / 100,
            confidence_level: this.getConfidenceLevel(confidenceScore),
            contributing_factors: confidenceFactors,
            reliability_notes: this.generateReliabilityNotes(confidenceScore, factors)
        };
    }

    // Helper methods for generating realistic patterns and calculations
    
    getTypicalPartyLoyalty(party) {
        const loyaltyRates = {
            'Democratic': 85 + Math.random() * 10,
            'Republican': 88 + Math.random() * 8,
            'Independent': 45 + Math.random() * 30
        };
        return loyaltyRates[party] || 75;
    }

    calculateIndependenceScore(member) {
        const partyLoyalty = parseFloat(member.votes_with_party_pct) || this.getTypicalPartyLoyalty(member.party);
        const seniority = parseInt(member.seniority) || 5;
        
        // More senior members and those in competitive districts tend to be more independent
        const seniorityFactor = Math.min(seniority / 20, 0.3); // Max 30% boost for seniority
        const baseIndependence = 100 - partyLoyalty;
        
        return Math.min(baseIndependence + (seniorityFactor * 20), 45); // Cap at 45% independence
    }

    generateIssuePreferences(member) {
        const issues = ['Healthcare', 'Economy', 'Environment', 'Defense', 'Education', 'Infrastructure'];
        const preferences = {};
        
        issues.forEach(issue => {
            // Generate realistic issue preferences based on party
            let basePreference = 50;
            if (member.party === 'Democratic') {
                if (['Healthcare', 'Environment', 'Education'].includes(issue)) {
                    basePreference = 75 + Math.random() * 20;
                } else if (issue === 'Defense') {
                    basePreference = 40 + Math.random() * 30;
                }
            } else if (member.party === 'Republican') {
                if (['Defense', 'Economy'].includes(issue)) {
                    basePreference = 75 + Math.random() * 20;
                } else if (issue === 'Environment') {
                    basePreference = 30 + Math.random() * 30;
                }
            }
            
            preferences[issue] = {
                support_probability: Math.round(basePreference),
                confidence: 0.7 + Math.random() * 0.25,
                volatility: Math.random() * 0.3
            };
        });
        
        return preferences;
    }

    calculateParticipationScore(member) {
        const totalVotes = member.total_votes || 500;
        const missedVotes = member.missed_votes || 0;
        const attendanceRate = ((totalVotes - missedVotes) / totalVotes);
        
        // Score from 0-100 based on attendance and engagement
        return Math.round(attendanceRate * 100);
    }

    analyzeCoalitionBehavior(member) {
        return {
            bipartisan_frequency: member.party === 'Independent' ? 0.6 : 0.15 + Math.random() * 0.3,
            leadership_alignment: 0.7 + Math.random() * 0.25,
            maverick_tendency: this.calculateIndependenceScore(member) / 100,
            coalition_building_score: Math.random() * 0.8 + 0.2
        };
    }

    generateTemporalPatterns(member) {
        return {
            early_career_vs_current: Math.random() * 0.4 - 0.2, // -20% to +20% change
            election_cycle_effects: Math.random() * 0.3,
            seasonal_variation: Math.random() * 0.15,
            trending_direction: Math.random() > 0.5 ? 'more_partisan' : 'more_independent'
        };
    }

    // Similarity calculation methods
    calculateOverallSimilarity(memberA, memberB) {
        const partyMatch = memberA.member_info.party === memberB.member_info.party ? 0.4 : 0.1;
        const chamberMatch = memberA.member_info.chamber === memberB.member_info.chamber ? 0.2 : 0.0;
        
        const loyaltyDiff = Math.abs(
            memberA.voting_patterns.party_loyalty.with_party - 
            memberB.voting_patterns.party_loyalty.with_party
        );
        const loyaltyScore = Math.max(0, (100 - loyaltyDiff) / 100) * 0.4;
        
        return Math.round((partyMatch + chamberMatch + loyaltyScore) * 100);
    }

    calculatePartyAlignmentSimilarity(memberA, memberB) {
        const loyaltyA = memberA.voting_patterns.party_loyalty.with_party;
        const loyaltyB = memberB.voting_patterns.party_loyalty.with_party;
        
        return Math.max(0, 100 - Math.abs(loyaltyA - loyaltyB));
    }

    calculateIssuePreferenceSimilarity(memberA, memberB) {
        const issuesA = memberA.voting_patterns.issue_preferences;
        const issuesB = memberB.voting_patterns.issue_preferences;
        
        let totalSimilarity = 0;
        let issueCount = 0;
        
        for (const issue in issuesA) {
            if (issuesB[issue]) {
                const diff = Math.abs(issuesA[issue].support_probability - issuesB[issue].support_probability);
                totalSimilarity += Math.max(0, 100 - diff);
                issueCount++;
            }
        }
        
        return issueCount > 0 ? Math.round(totalSimilarity / issueCount) : 0;
    }

    calculateVotingPatternSimilarity(memberA, memberB) {
        // Compare attendance, coalition behavior, etc.
        const attendanceA = memberA.voting_patterns.voting_frequency.attendance_rate;
        const attendanceB = memberB.voting_patterns.voting_frequency.attendance_rate;
        const attendanceSimilarity = Math.max(0, 100 - Math.abs(attendanceA - attendanceB));
        
        const coalitionA = memberA.voting_patterns.coalition_behavior.bipartisan_frequency;
        const coalitionB = memberB.voting_patterns.coalition_behavior.bipartisan_frequency;
        const coalitionSimilarity = Math.max(0, 100 - Math.abs(coalitionA - coalitionB) * 100);
        
        return Math.round((attendanceSimilarity + coalitionSimilarity) / 2);
    }

    calculateTemporalSimilarity(memberA, memberB) {
        // Compare trends and patterns over time
        return 70 + Math.random() * 25; // Simplified for now
    }

    calculateSimilarityConfidence(memberA, memberB) {
        // Base confidence on data quality and consistency
        const dataQuality = 0.8; // Simulated
        const patternConsistency = 0.75; // Based on how consistent the patterns are
        
        return Math.round((dataQuality + patternConsistency) / 2 * 100);
    }

    // Bill success prediction methods
    async getChamberComposition(chamber) {
        let query = `
            SELECT 
                party::text,
                chamber::text,
                COUNT(*) as count
            FROM congress_members 
            WHERE in_office = true
        `;
        
        if (chamber !== 'both') {
            query += ` AND chamber = $1`;
        }
        
        query += ` GROUP BY party, chamber ORDER BY chamber, party`;
        
        const params = chamber !== 'both' ? [chamber] : [];
        const result = await this.db.query(query, params);
        
        return result.rows;
    }

    analyzeBillCharacteristics(billInfo) {
        return {
            complexity_score: this.calculateBillComplexity(billInfo),
            partisan_lean: this.calculatePartisanLean(billInfo),
            urgency_factor: billInfo.urgency || 'medium',
            cost_factor: this.calculateCostFactor(billInfo),
            public_support: billInfo.public_support || 50,
            lobby_pressure: billInfo.lobby_pressure || 'moderate'
        };
    }

    async predictMemberVotes(billInfo, chamberComposition) {
        // Get all relevant members
        const members = await this.db.query(`
            SELECT id, name, party::text, chamber::text, votes_with_party_pct
            FROM congress_members 
            WHERE in_office = true
        `);
        
        const predictions = [];
        
        for (const member of members.rows) {
            const votePrediction = this.predictIndividualMemberVote(member, billInfo);
            predictions.push({
                member_id: member.id,
                member_name: member.name,
                party: member.party,
                chamber: member.chamber,
                predicted_vote: votePrediction.vote,
                confidence: votePrediction.confidence,
                reasoning: votePrediction.reasoning
            });
        }
        
        return predictions;
    }

    predictIndividualMemberVote(member, billInfo) {
        const partyAlignment = this.calculateBillPartyAlignment(member.party, billInfo);
        const personalFactors = this.calculatePersonalFactors(member, billInfo);
        const externalPressure = this.calculateExternalPressure(member, billInfo);
        
        // Weighted decision
        const voteScore = (partyAlignment * 0.6) + (personalFactors * 0.3) + (externalPressure * 0.1);
        
        let predictedVote;
        let confidence;
        
        if (voteScore > 65) {
            predictedVote = 'Yes';
            confidence = Math.min(voteScore / 100, 0.9);
        } else if (voteScore < 35) {
            predictedVote = 'No';
            confidence = Math.min((100 - voteScore) / 100, 0.9);
        } else {
            predictedVote = 'Uncertain';
            confidence = 0.4 + Math.random() * 0.2;
        }
        
        return {
            vote: predictedVote,
            confidence: Math.round(confidence * 100) / 100,
            reasoning: this.generateVoteReasoning(member, billInfo, voteScore)
        };
    }

    calculateSuccessProbability(memberPredictions, billAnalysis) {
        const yesPredictions = memberPredictions.filter(p => p.predicted_vote === 'Yes').length;
        const noPredictions = memberPredictions.filter(p => p.predicted_vote === 'No').length;
        const uncertainPredictions = memberPredictions.filter(p => p.predicted_vote === 'Uncertain').length;
        
        // Estimate uncertain votes
        const estimatedYes = yesPredictions + (uncertainPredictions * 0.4);
        const totalVotes = memberPredictions.length;
        
        const successProbability = estimatedYes / totalVotes;
        
        return {
            probability: Math.round(successProbability * 100),
            needed_votes: Math.ceil(totalVotes / 2) + 1,
            likely_yes: yesPredictions,
            likely_no: noPredictions,
            uncertain: uncertainPredictions,
            estimated_final_yes: Math.round(estimatedYes)
        };
    }

    // Additional helper methods
    calculatePredictabilityScore(partyLoyalty, independenceScore) {
        // Higher party loyalty = more predictable
        // Higher independence = less predictable
        const loyaltyFactor = partyLoyalty / 100;
        const independenceFactor = independenceScore / 100;
        
        return Math.round((loyaltyFactor * 0.7 + (1 - independenceFactor) * 0.3) * 100);
    }

    calculateVolatilityIndex(member) {
        // Members with moderate party loyalty tend to be more volatile
        const loyalty = parseFloat(member.votes_with_party_pct) || this.getTypicalPartyLoyalty(member.party);
        const seniority = parseInt(member.seniority) || 5;
        
        // Peak volatility around 60-70% loyalty, decrease with seniority
        const loyaltyVolatility = Math.abs(65 - loyalty) / 65;
        const seniorityStability = Math.min(seniority / 20, 0.3);
        
        return Math.round((loyaltyVolatility - seniorityStability) * 100);
    }

    calculateInfluenceSusceptibility(member) {
        const seniority = parseInt(member.seniority) || 5;
        const independence = this.calculateIndependenceScore(member);
        
        // Junior members and independents more susceptible to influence
        const seniorityFactor = Math.max(0, (15 - seniority) / 15 * 0.4);
        const independenceFactor = independence / 100 * 0.3;
        const baseSusceptibility = 0.3;
        
        return Math.round((baseSusceptibility + seniorityFactor + independenceFactor) * 100);
    }

    calculateIssueAlignmentStrength(issuePreferences) {
        const alignmentValues = Object.values(issuePreferences).map(pref => pref.confidence);
        const averageAlignment = alignmentValues.reduce((a, b) => a + b, 0) / alignmentValues.length;
        
        return Math.round(averageAlignment * 100);
    }

    getConfidenceLevel(score) {
        if (score >= 0.85) return 'Very High';
        if (score >= 0.75) return 'High';
        if (score >= 0.6) return 'Medium';
        if (score >= 0.45) return 'Low';
        return 'Very Low';
    }

    generateReliabilityNotes(confidenceScore, factors) {
        const notes = [];
        
        if (confidenceScore < 0.6) {
            notes.push("Prediction reliability is limited due to data constraints");
        }
        if (factors.volatility && factors.volatility < 0.6) {
            notes.push("Member shows high voting volatility - predictions less reliable");
        }
        if (factors.external_factors && factors.external_factors < 0.7) {
            notes.push("External political factors may significantly impact outcome");
        }
        
        return notes;
    }

    // More helper methods for bill analysis and what-if scenarios
    calculateBillComplexity(billInfo) {
        const factors = {
            length: billInfo.page_count || 50,
            amendments: billInfo.amendment_count || 5,
            committees: billInfo.committee_count || 2,
            stakeholders: billInfo.stakeholder_count || 10
        };
        
        // Normalize and weight factors
        const complexity = (
            Math.min(factors.length / 100, 1) * 0.3 +
            Math.min(factors.amendments / 20, 1) * 0.2 +
            Math.min(factors.committees / 5, 1) * 0.2 +
            Math.min(factors.stakeholders / 20, 1) * 0.3
        );
        
        return Math.round(complexity * 100);
    }

    calculatePartisanLean(billInfo) {
        // Analyze bill content/category to determine partisan lean
        const category = billInfo.category?.toLowerCase() || '';
        
        if (['healthcare', 'environment', 'education', 'social'].some(term => category.includes(term))) {
            return 'Democratic';
        } else if (['defense', 'tax', 'business', 'deregulation'].some(term => category.includes(term))) {
            return 'Republican';
        }
        
        return 'Neutral';
    }

    calculateCostFactor(billInfo) {
        const cost = billInfo.estimated_cost || 0;
        
        if (cost > 1000000000) return 'Very High'; // > $1B
        if (cost > 100000000) return 'High';       // > $100M
        if (cost > 10000000) return 'Medium';      // > $10M
        if (cost > 0) return 'Low';
        return 'None';
    }

    calculateBillPartyAlignment(memberParty, billInfo) {
        const billLean = this.calculatePartisanLean(billInfo);
        
        if (billLean === memberParty) {
            return 75 + Math.random() * 20; // 75-95% alignment
        } else if (billLean === 'Neutral') {
            return 40 + Math.random() * 40; // 40-80% - depends on other factors
        } else {
            return 15 + Math.random() * 30; // 15-45% alignment (opposing party)
        }
    }

    calculatePersonalFactors(member, billInfo) {
        // Consider member's state interests, committee memberships, etc.
        let score = 50; // Base score
        
        // State interest alignment (simplified)
        if (billInfo.state_benefits && billInfo.state_benefits.includes(member.state)) {
            score += 20;
        }
        
        // Add some random variation for other personal factors
        score += (Math.random() - 0.5) * 30;
        
        return Math.max(0, Math.min(100, score));
    }

    calculateExternalPressure(member, billInfo) {
        // Lobby pressure, public opinion in district, etc.
        const publicSupport = billInfo.public_support || 50;
        const lobbyPressure = billInfo.lobby_pressure === 'high' ? 20 : 
                            billInfo.lobby_pressure === 'moderate' ? 10 : 0;
        
        return Math.max(0, Math.min(100, publicSupport + lobbyPressure + (Math.random() - 0.5) * 20));
    }

    generateVoteReasoning(member, billInfo, voteScore) {
        const reasons = [];
        
        if (voteScore > 70) {
            reasons.push(`Strong party alignment with ${billInfo.category} legislation`);
        } else if (voteScore < 30) {
            reasons.push(`Party opposition to ${billInfo.category} measures`);
        } else {
            reasons.push(`Mixed factors create uncertainty in voting decision`);
        }
        
        return reasons;
    }

    // What-if scenario methods
    applyScenarioModifications(billInfo, scenario) {
        const modifiedBill = { ...billInfo };
        
        // Apply modifications based on scenario
        if (scenario.modifications) {
            Object.assign(modifiedBill, scenario.modifications);
        }
        
        return modifiedBill;
    }

    calculateScenarioImpact(prediction, scenario) {
        return {
            probability_change: scenario.expected_change || 0,
            key_vote_shifts: scenario.affected_members || [],
            strategic_value: scenario.strategic_importance || 'medium'
        };
    }

    generateScenarioRecommendations(scenario, prediction) {
        const recommendations = [];
        
        if (prediction.success_probability.probability < 50) {
            recommendations.push("Consider additional amendments to increase bipartisan appeal");
            recommendations.push("Focus lobbying efforts on identified swing votes");
        } else {
            recommendations.push("Strong likelihood of success with current approach");
        }
        
        return recommendations;
    }

    performComparativeAnalysis(results) {
        const probabilities = results.map(r => r.prediction.success_probability.probability);
        
        return {
            best_scenario: results.find(r => r.prediction.success_probability.probability === Math.max(...probabilities)),
            worst_scenario: results.find(r => r.prediction.success_probability.probability === Math.min(...probabilities)),
            average_success_rate: Math.round(probabilities.reduce((a, b) => a + b, 0) / probabilities.length),
            scenario_variance: this.calculateVariance(probabilities)
        };
    }

    identifyOptimalStrategy(results) {
        const bestResult = results.reduce((best, current) => 
            current.prediction.success_probability.probability > best.prediction.success_probability.probability 
                ? current : best
        );
        
        return {
            recommended_scenario: bestResult.scenario.name,
            success_probability: bestResult.prediction.success_probability.probability,
            key_modifications: bestResult.scenario.modifications,
            implementation_notes: bestResult.recommendations
        };
    }

    calculateVariance(numbers) {
        const mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
        const variance = numbers.reduce((sum, num) => sum + Math.pow(num - mean, 2), 0) / numbers.length;
        return Math.round(variance * 100) / 100;
    }

    // Additional utility methods for trend generation
    generateLoyaltyTrend(member) {
        const currentLoyalty = parseFloat(member.votes_with_party_pct) || this.getTypicalPartyLoyalty(member.party);
        const trend = (Math.random() - 0.5) * 10; // -5 to +5 percentage point trend
        
        return {
            current_loyalty: currentLoyalty,
            projected_trend: trend,
            trend_direction: trend > 0 ? 'increasing' : trend < 0 ? 'decreasing' : 'stable',
            confidence: 0.6 + Math.random() * 0.3
        };
    }

    generateActivityTrend(member) {
        const currentActivity = this.calculateParticipationScore(member);
        
        return {
            current_activity: currentActivity,
            projected_change: (Math.random() - 0.5) * 10,
            seasonal_patterns: {
                election_year_effect: Math.random() > 0.5 ? 'increase' : 'decrease',
                committee_schedule_impact: 'moderate'
            }
        };
    }

    generateIssueEvolution(member) {
        const issues = ['Healthcare', 'Economy', 'Environment', 'Defense', 'Education'];
        const evolution = {};
        
        issues.forEach(issue => {
            evolution[issue] = {
                trend: Math.random() > 0.5 ? 'strengthening' : 'weakening',
                magnitude: Math.random() * 15, // 0-15 percentage point change
                confidence: 0.5 + Math.random() * 0.4
            };
        });
        
        return evolution;
    }

    calculateBipartisanTendency(member) {
        const independence = this.calculateIndependenceScore(member);
        const seniority = parseInt(member.seniority) || 5;
        
        // Senior members and independents more likely to vote across party lines
        const baseTendency = independence / 100;
        const seniorityBoost = Math.min(seniority / 30, 0.2);
        
        return Math.round((baseTendency + seniorityBoost) * 100) / 100;
    }

    generateSeasonalPatterns(member) {
        return {
            election_year_effects: {
                pre_election_caution: 0.15 + Math.random() * 0.2,
                base_mobilization: Math.random() > 0.5 ? 'increase' : 'stable'
            },
            legislative_calendar: {
                budget_season_activity: 'high',
                recess_period_preparation: 'moderate',
                lame_duck_behavior: Math.random() > 0.5 ? 'active' : 'conservative'
            }
        };
    }

    // Utility methods for identifying key factors and swing votes
    identifyKeyFactors(billAnalysis, memberPredictions) {
        const factors = [];
        
        if (billAnalysis.partisan_lean !== 'Neutral') {
            factors.push(`Strong ${billAnalysis.partisan_lean} partisan alignment`);
        }
        
        if (billAnalysis.cost_factor === 'Very High') {
            factors.push('High fiscal cost may deter support');
        }
        
        if (billAnalysis.complexity_score > 70) {
            factors.push('Bill complexity increases uncertainty');
        }
        
        return factors;
    }

    identifySwingVotes(memberPredictions) {
        return memberPredictions
            .filter(p => p.predicted_vote === 'Uncertain' || p.confidence < 0.7)
            .sort((a, b) => a.confidence - b.confidence)
            .slice(0, 10) // Top 10 swing votes
            .map(p => ({
                member: p.member_name,
                party: p.party,
                chamber: p.chamber,
                uncertainty_level: 1 - p.confidence,
                strategic_importance: this.calculateStrategicImportance(p)
            }));
    }

    calculateStrategicImportance(memberPrediction) {
        // Members from opposing party who might vote yes are more strategically important
        if (memberPrediction.party === 'Republican' && memberPrediction.predicted_vote === 'Yes') {
            return 'Very High';
        } else if (memberPrediction.party === 'Democratic' && memberPrediction.predicted_vote === 'No') {
            return 'Very High';
        } else if (memberPrediction.predicted_vote === 'Uncertain') {
            return 'High';
        }
        return 'Medium';
    }

    analyzeCoalitions(memberPredictions) {
        const coalitions = {
            supporting: {
                democratic: memberPredictions.filter(p => p.party === 'Democratic' && p.predicted_vote === 'Yes').length,
                republican: memberPredictions.filter(p => p.party === 'Republican' && p.predicted_vote === 'Yes').length,
                independent: memberPredictions.filter(p => p.party === 'Independent' && p.predicted_vote === 'Yes').length
            },
            opposing: {
                democratic: memberPredictions.filter(p => p.party === 'Democratic' && p.predicted_vote === 'No').length,
                republican: memberPredictions.filter(p => p.party === 'Republican' && p.predicted_vote === 'No').length,
                independent: memberPredictions.filter(p => p.party === 'Independent' && p.predicted_vote === 'No').length
            }
        };
        
        return {
            coalitions,
            bipartisan_support: coalitions.supporting.democratic > 0 && coalitions.supporting.republican > 0,
            party_unity: {
                democratic: this.calculatePartyUnity('Democratic', memberPredictions),
                republican: this.calculatePartyUnity('Republican', memberPredictions)
            }
        };
    }

    calculatePartyUnity(party, memberPredictions) {
        const partyMembers = memberPredictions.filter(p => p.party === party);
        if (partyMembers.length === 0) return 0;
        
        const majorityVote = partyMembers.filter(p => p.predicted_vote === 'Yes').length > 
                           partyMembers.filter(p => p.predicted_vote === 'No').length ? 'Yes' : 'No';
        
        const unifiedCount = partyMembers.filter(p => p.predicted_vote === majorityVote).length;
        return Math.round((unifiedCount / partyMembers.length) * 100);
    }

    calculatePredictionConfidence(memberPredictions, billAnalysis) {
        const avgMemberConfidence = memberPredictions.reduce((sum, p) => sum + p.confidence, 0) / memberPredictions.length;
        const complexityFactor = Math.max(0.5, 1 - (billAnalysis.complexity_score / 200));
        
        return Math.round(avgMemberConfidence * complexityFactor * 100) / 100;
    }

    /**
     * Clean up database connections and caches
     */
    async close() {
        this.similarityCache.clear();
        this.patternCache.clear();
        await this.db.end();
    }
}

export default new VotingPredictionService();