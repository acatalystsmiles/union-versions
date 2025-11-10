/**
 * Cross-Source Verification System for Union Civic Platform
 * Verifies data accuracy by checking against multiple FREE government and public data sources
 * Implements intelligent source ranking, conflict resolution, and confidence scoring
 */

class CrossSourceVerificationSystem {
    constructor() {
        this.dataSources = new Map();
        this.verificationResults = new Map();
        this.sourceCredibility = new Map();
        this.verificationCache = new Map();
        this.conflictResolutions = new Map();

        this.config = {
            // Source configuration
            primarySources: [
                'propublica_congress',
                'govtrack',
                'congress_gov',
                'openstates',
                'google_civic',
                'fec_api',
                'opensecrets'
            ],

            // Verification thresholds
            minSourcesRequired: 2,
            highConfidenceThreshold: 0.85,
            mediumConfidenceThreshold: 0.65,
            conflictThreshold: 0.3,

            // Source weights (based on reliability and freshness)
            sourceWeights: {
                'propublica_congress': 0.95,
                'govtrack': 0.90,
                'congress_gov': 0.98,
                'openstates': 0.85,
                'google_civic': 0.80,
                'fec_api': 0.95,
                'opensecrets': 0.85,
                'wikipedia': 0.60,
                'ballotpedia': 0.75,
                'vote_smart': 0.70
            },

            // API rate limits and settings
            rateLimits: {
                'propublica_congress': { requests: 5000, period: 'day' },
                'govtrack': { requests: 1000, period: 'hour' },
                'congress_gov': { requests: 5000, period: 'day' },
                'openstates': { requests: 1000, period: 'hour' },
                'google_civic': { requests: 25000, period: 'day' },
                'fec_api': { requests: 1000, period: 'hour' }
            },

            // Cache settings
            cacheExpiryHours: {
                contact: 24,        // Contact info expires daily
                biography: 168,     // Biography expires weekly
                voting_record: 12,  // Voting records expire every 12 hours
                committee: 48,      // Committee info expires every 2 days
                financial: 6,       // Financial data expires every 6 hours
                office_info: 72     // Office info expires every 3 days
            },

            // Timeout settings
            apiTimeout: 10000,      // 10 seconds
            maxRetries: 3,
            retryDelay: 1000,       // 1 second

            // Data matching thresholds
            nameMatchThreshold: 0.8,
            addressMatchThreshold: 0.7,
            phoneMatchThreshold: 0.9,
            exactMatchBonus: 0.2,

            // Conflict resolution
            conflictResolutionMethods: [
                'source_credibility',   // Use most credible source
                'majority_consensus',   // Use majority agreement
                'recency_weight',      // Prefer newer data
                'hybrid_approach'      // Combine multiple methods
            ]
        };

        this.initializeSystem();
    }

    async initializeSystem() {
        await this.initializeDataSources();
        await this.loadSourceCredibility();
        this.startPeriodicTasks();
        console.log('Cross-Source Verification System initialized');
    }

    // Main Verification Entry Point
    async verifySubmission(submission) {
        try {
            const verificationId = this.generateVerificationId();
            const startTime = Date.now();

            console.log(`Starting cross-source verification ${verificationId} for submission ${submission.id}`);

            // Initialize result object
            const result = {
                verificationId,
                submissionId: submission.id,
                dataType: submission.dataType,
                timestamp: startTime,

                sources: [],
                matches: [],
                conflicts: [],

                overallConfidence: 0,
                verificationStatus: 'unknown',

                details: {},
                recommendations: []
            };

            // Get applicable sources for this data type
            const applicableSources = this.getApplicableSources(submission.dataType);

            // Check cache first
            const cachedResult = await this.checkVerificationCache(submission);
            if (cachedResult && this.isCacheValid(cachedResult, submission.dataType)) {
                console.log(`Using cached verification result for ${submission.id}`);
                return cachedResult;
            }

            // Run verification against each source
            const verificationPromises = applicableSources.map(source =>
                this.verifyAgainstSource(submission, source)
            );

            const sourceResults = await Promise.allSettled(verificationPromises);

            // Process results
            for (let i = 0; i < sourceResults.length; i++) {
                const sourceResult = sourceResults[i];
                const sourceName = applicableSources[i];

                if (sourceResult.status === 'fulfilled' && sourceResult.value.success) {
                    result.sources.push(sourceResult.value);

                    if (sourceResult.value.matches) {
                        result.matches.push({
                            source: sourceName,
                            confidence: sourceResult.value.confidence,
                            matchedFields: sourceResult.value.matchedFields,
                            data: sourceResult.value.data
                        });
                    }
                } else {
                    console.warn(`Verification failed for source ${sourceName}:`,
                               sourceResult.reason?.message || 'Unknown error');
                }
            }

            // Analyze results and detect conflicts
            result.conflicts = this.detectConflicts(result.matches);

            // Calculate overall confidence
            result.overallConfidence = this.calculateOverallConfidence(result.matches, result.conflicts);

            // Determine verification status
            result.verificationStatus = this.determineVerificationStatus(result.overallConfidence, result.matches.length);

            // Generate recommendations
            result.recommendations = this.generateRecommendations(result);

            // Store detailed analysis
            result.details = {
                sourceCount: result.sources.length,
                matchCount: result.matches.length,
                conflictCount: result.conflicts.length,
                averageSourceConfidence: this.calculateAverageConfidence(result.matches),
                strongestSource: this.findStrongestSource(result.matches),
                consensusAgreement: this.calculateConsensusAgreement(result.matches)
            };

            // Cache the result
            await this.cacheVerificationResult(submission, result);

            // Store in history
            this.verificationResults.set(verificationId, result);

            const duration = Date.now() - startTime;
            console.log(`Cross-source verification completed in ${duration}ms: ${result.verificationStatus}`);

            return result;

        } catch (error) {
            console.error('Error in cross-source verification:', error);
            return {
                verificationId: 'error',
                submissionId: submission.id,
                timestamp: Date.now(),
                error: error.message,
                overallConfidence: 0,
                verificationStatus: 'error',
                sources: [],
                matches: [],
                conflicts: []
            };
        }
    }

    // Source-Specific Verification Methods
    async verifyAgainstSource(submission, sourceName) {
        try {
            const source = this.dataSources.get(sourceName);
            if (!source) {
                throw new Error(`Unknown source: ${sourceName}`);
            }

            // Check rate limits
            if (!await this.checkRateLimit(sourceName)) {
                throw new Error(`Rate limit exceeded for ${sourceName}`);
            }

            // Route to appropriate verification method
            switch (sourceName) {
                case 'propublica_congress':
                    return await this.verifyAgainstProPublica(submission);
                case 'govtrack':
                    return await this.verifyAgainstGovTrack(submission);
                case 'congress_gov':
                    return await this.verifyAgainstCongressGov(submission);
                case 'openstates':
                    return await this.verifyAgainstOpenStates(submission);
                case 'google_civic':
                    return await this.verifyAgainstGoogleCivic(submission);
                case 'fec_api':
                    return await this.verifyAgainstFEC(submission);
                case 'opensecrets':
                    return await this.verifyAgainstOpenSecrets(submission);
                case 'wikipedia':
                    return await this.verifyAgainstWikipedia(submission);
                case 'ballotpedia':
                    return await this.verifyAgainstBallotpedia(submission);
                default:
                    throw new Error(`No verification method for ${sourceName}`);
            }

        } catch (error) {
            return {
                success: false,
                source: sourceName,
                error: error.message,
                timestamp: Date.now()
            };
        }
    }

    async verifyAgainstProPublica(submission) {
        // Simulate ProPublica Congress API verification
        await this.simulateAPIDelay(500);

        const official = this.extractOfficialName(submission);
        if (!official) {
            return { success: false, error: 'No official name provided' };
        }

        // Simulate API response
        const apiResponse = this.simulateProPublicaResponse(official);

        if (!apiResponse.results || apiResponse.results.length === 0) {
            return {
                success: true,
                source: 'propublica_congress',
                matches: false,
                confidence: 0.1,
                reason: 'No matching official found'
            };
        }

        const match = apiResponse.results[0];
        const matchedFields = this.compareSubmissionWithProPublica(submission, match);

        return {
            success: true,
            source: 'propublica_congress',
            matches: matchedFields.totalMatches > 0,
            confidence: this.calculateMatchConfidence(matchedFields),
            matchedFields: matchedFields.fields,
            data: match,
            totalMatches: matchedFields.totalMatches
        };
    }

    async verifyAgainstGovTrack(submission) {
        await this.simulateAPIDelay(300);

        const official = this.extractOfficialName(submission);
        if (!official) {
            return { success: false, error: 'No official name provided' };
        }

        const apiResponse = this.simulateGovTrackResponse(official);

        if (!apiResponse.objects || apiResponse.objects.length === 0) {
            return {
                success: true,
                source: 'govtrack',
                matches: false,
                confidence: 0.1,
                reason: 'No matching official found'
            };
        }

        const match = apiResponse.objects[0];
        const matchedFields = this.compareSubmissionWithGovTrack(submission, match);

        return {
            success: true,
            source: 'govtrack',
            matches: matchedFields.totalMatches > 0,
            confidence: this.calculateMatchConfidence(matchedFields),
            matchedFields: matchedFields.fields,
            data: match,
            totalMatches: matchedFields.totalMatches
        };
    }

    async verifyAgainstOpenStates(submission) {
        // Only verify state-level officials
        if (!this.isStateLevelSubmission(submission)) {
            return {
                success: true,
                source: 'openstates',
                matches: false,
                confidence: 0,
                reason: 'Not applicable to state-level data'
            };
        }

        await this.simulateAPIDelay(400);

        const official = this.extractOfficialName(submission);
        const state = this.extractState(submission);

        const apiResponse = this.simulateOpenStatesResponse(official, state);

        if (!apiResponse.results || apiResponse.results.length === 0) {
            return {
                success: true,
                source: 'openstates',
                matches: false,
                confidence: 0.1,
                reason: 'No matching state official found'
            };
        }

        const match = apiResponse.results[0];
        const matchedFields = this.compareSubmissionWithOpenStates(submission, match);

        return {
            success: true,
            source: 'openstates',
            matches: matchedFields.totalMatches > 0,
            confidence: this.calculateMatchConfidence(matchedFields),
            matchedFields: matchedFields.fields,
            data: match,
            totalMatches: matchedFields.totalMatches
        };
    }

    async verifyAgainstGoogleCivic(submission) {
        await this.simulateAPIDelay(200);

        const address = this.extractAddress(submission);
        if (!address) {
            return {
                success: true,
                source: 'google_civic',
                matches: false,
                confidence: 0,
                reason: 'No address provided for civic lookup'
            };
        }

        const apiResponse = this.simulateGoogleCivicResponse(address);

        if (!apiResponse.officials || apiResponse.officials.length === 0) {
            return {
                success: true,
                source: 'google_civic',
                matches: false,
                confidence: 0.1,
                reason: 'No officials found for address'
            };
        }

        const matchedFields = this.compareSubmissionWithGoogleCivic(submission, apiResponse);

        return {
            success: true,
            source: 'google_civic',
            matches: matchedFields.totalMatches > 0,
            confidence: this.calculateMatchConfidence(matchedFields),
            matchedFields: matchedFields.fields,
            data: apiResponse,
            totalMatches: matchedFields.totalMatches
        };
    }

    async verifyAgainstFEC(submission) {
        // Only verify financial data
        if (submission.dataType !== 'financial') {
            return {
                success: true,
                source: 'fec_api',
                matches: false,
                confidence: 0,
                reason: 'Not applicable to non-financial data'
            };
        }

        await this.simulateAPIDelay(600);

        const official = this.extractOfficialName(submission);
        const apiResponse = this.simulateFECResponse(official);

        if (!apiResponse.results || apiResponse.results.length === 0) {
            return {
                success: true,
                source: 'fec_api',
                matches: false,
                confidence: 0.1,
                reason: 'No FEC data found'
            };
        }

        const matchedFields = this.compareSubmissionWithFEC(submission, apiResponse);

        return {
            success: true,
            source: 'fec_api',
            matches: matchedFields.totalMatches > 0,
            confidence: this.calculateMatchConfidence(matchedFields),
            matchedFields: matchedFields.fields,
            data: apiResponse,
            totalMatches: matchedFields.totalMatches
        };
    }

    // Data Comparison Methods
    compareSubmissionWithProPublica(submission, proPublicaData) {
        const fields = {};
        let totalMatches = 0;

        // Name comparison
        if (submission.correction.name && proPublicaData.first_name && proPublicaData.last_name) {
            const fullName = `${proPublicaData.first_name} ${proPublicaData.last_name}`;
            const nameMatch = this.calculateNameSimilarity(submission.correction.name, fullName);
            fields.name = {
                submitted: submission.correction.name,
                source: fullName,
                similarity: nameMatch,
                matches: nameMatch > this.config.nameMatchThreshold
            };
            if (fields.name.matches) totalMatches++;
        }

        // Party comparison
        if (submission.correction.party && proPublicaData.party) {
            const partyMatch = submission.correction.party.toLowerCase() === proPublicaData.party.toLowerCase();
            fields.party = {
                submitted: submission.correction.party,
                source: proPublicaData.party,
                matches: partyMatch
            };
            if (partyMatch) totalMatches++;
        }

        // State comparison
        if (submission.correction.state && proPublicaData.state) {
            const stateMatch = submission.correction.state.toLowerCase() === proPublicaData.state.toLowerCase();
            fields.state = {
                submitted: submission.correction.state,
                source: proPublicaData.state,
                matches: stateMatch
            };
            if (stateMatch) totalMatches++;
        }

        // Office comparison
        if (submission.correction.office && proPublicaData.title) {
            const officeMatch = this.compareOfficeTitle(submission.correction.office, proPublicaData.title);
            fields.office = {
                submitted: submission.correction.office,
                source: proPublicaData.title,
                similarity: officeMatch,
                matches: officeMatch > 0.7
            };
            if (fields.office.matches) totalMatches++;
        }

        return { fields, totalMatches };
    }

    compareSubmissionWithGovTrack(submission, govTrackData) {
        const fields = {};
        let totalMatches = 0;

        // Name comparison
        if (submission.correction.name && govTrackData.name) {
            const nameMatch = this.calculateNameSimilarity(submission.correction.name, govTrackData.name);
            fields.name = {
                submitted: submission.correction.name,
                source: govTrackData.name,
                similarity: nameMatch,
                matches: nameMatch > this.config.nameMatchThreshold
            };
            if (fields.name.matches) totalMatches++;
        }

        // State comparison
        if (submission.correction.state && govTrackData.state) {
            const stateMatch = submission.correction.state === govTrackData.state;
            fields.state = {
                submitted: submission.correction.state,
                source: govTrackData.state,
                matches: stateMatch
            };
            if (stateMatch) totalMatches++;
        }

        // Birthday comparison (if available)
        if (submission.correction.birthday && govTrackData.birthday) {
            const birthdayMatch = submission.correction.birthday === govTrackData.birthday;
            fields.birthday = {
                submitted: submission.correction.birthday,
                source: govTrackData.birthday,
                matches: birthdayMatch
            };
            if (birthdayMatch) totalMatches++;
        }

        return { fields, totalMatches };
    }

    // Conflict Detection and Resolution
    detectConflicts(matches) {
        const conflicts = [];

        if (matches.length < 2) {
            return conflicts; // Need at least 2 sources to detect conflicts
        }

        // Group matches by field
        const fieldGroups = {};
        matches.forEach(match => {
            Object.keys(match.matchedFields).forEach(fieldName => {
                if (!fieldGroups[fieldName]) {
                    fieldGroups[fieldName] = [];
                }
                fieldGroups[fieldName].push({
                    source: match.source,
                    value: match.matchedFields[fieldName].source,
                    confidence: match.confidence
                });
            });
        });

        // Check for conflicts in each field
        Object.entries(fieldGroups).forEach(([fieldName, sources]) => {
            if (sources.length > 1) {
                const uniqueValues = [...new Set(sources.map(s => s.value.toLowerCase()))];

                if (uniqueValues.length > 1) {
                    // Conflict detected
                    const conflict = {
                        field: fieldName,
                        sources: sources,
                        conflictLevel: this.calculateConflictLevel(sources),
                        resolution: this.resolveConflict(sources)
                    };
                    conflicts.push(conflict);
                }
            }
        });

        return conflicts;
    }

    resolveConflict(sources) {
        // Use source credibility weighting
        let bestSource = sources[0];
        let highestScore = 0;

        sources.forEach(source => {
            const credibility = this.config.sourceWeights[source.source] || 0.5;
            const score = credibility * source.confidence;

            if (score > highestScore) {
                highestScore = score;
                bestSource = source;
            }
        });

        return {
            method: 'source_credibility',
            resolvedValue: bestSource.value,
            resolvedSource: bestSource.source,
            confidence: highestScore
        };
    }

    calculateConflictLevel(sources) {
        const uniqueValues = [...new Set(sources.map(s => s.value.toLowerCase()))];
        const maxSources = sources.length;
        const maxAgreement = Math.max(...uniqueValues.map(value =>
            sources.filter(s => s.value.toLowerCase() === value).length
        ));

        return 1 - (maxAgreement / maxSources);
    }

    // Confidence Calculation
    calculateOverallConfidence(matches, conflicts) {
        if (matches.length === 0) {
            return 0;
        }

        // Base confidence from source agreements
        const sourceConfidences = matches.map(match => {
            const sourceWeight = this.config.sourceWeights[match.source] || 0.5;
            return match.confidence * sourceWeight;
        });

        const weightedAverage = sourceConfidences.reduce((a, b) => a + b, 0) / sourceConfidences.length;

        // Penalty for conflicts
        const conflictPenalty = conflicts.length > 0 ?
            conflicts.reduce((sum, conflict) => sum + conflict.conflictLevel, 0) / conflicts.length * 0.3 : 0;

        // Bonus for multiple source agreement
        const consensusBonus = matches.length > 2 ? 0.1 : 0;

        // Bonus for high-credibility sources
        const highCredibilityBonus = matches.some(match =>
            this.config.sourceWeights[match.source] > 0.9) ? 0.1 : 0;

        const finalConfidence = Math.max(0, Math.min(1,
            weightedAverage - conflictPenalty + consensusBonus + highCredibilityBonus
        ));

        return finalConfidence;
    }

    calculateMatchConfidence(matchedFields) {
        const fields = matchedFields.fields;
        const fieldCount = Object.keys(fields).length;

        if (fieldCount === 0) {
            return 0;
        }

        let totalConfidence = 0;
        let weightedCount = 0;

        Object.entries(fields).forEach(([fieldName, fieldData]) => {
            const fieldWeight = this.getFieldWeight(fieldName);

            if (fieldData.matches) {
                const fieldConfidence = fieldData.similarity || 1.0;
                totalConfidence += fieldConfidence * fieldWeight;
                weightedCount += fieldWeight;
            }
        });

        return weightedCount > 0 ? totalConfidence / weightedCount : 0;
    }

    getFieldWeight(fieldName) {
        const weights = {
            name: 1.0,
            party: 0.8,
            state: 0.9,
            office: 0.9,
            phone: 0.7,
            email: 0.7,
            address: 0.6,
            birthday: 0.8,
            website: 0.5
        };

        return weights[fieldName] || 0.5;
    }

    // Utility Methods
    getApplicableSources(dataType) {
        const sourceMap = {
            contact: ['propublica_congress', 'govtrack', 'openstates', 'google_civic'],
            biography: ['propublica_congress', 'govtrack', 'wikipedia', 'ballotpedia'],
            voting_record: ['propublica_congress', 'govtrack', 'vote_smart'],
            committee: ['propublica_congress', 'govtrack', 'congress_gov'],
            office_info: ['propublica_congress', 'openstates', 'google_civic', 'ballotpedia'],
            financial: ['fec_api', 'opensecrets', 'propublica_congress']
        };

        return sourceMap[dataType] || this.config.primarySources;
    }

    extractOfficialName(submission) {
        return submission.correction.name ||
               submission.correction.officialName ||
               submission.officialName ||
               null;
    }

    extractState(submission) {
        return submission.correction.state ||
               submission.state ||
               this.extractStateFromAddress(submission.correction.address) ||
               null;
    }

    extractAddress(submission) {
        return submission.correction.address ||
               submission.address ||
               null;
    }

    isStateLevelSubmission(submission) {
        const office = submission.correction.office || submission.office || '';
        const stateLevelKeywords = ['state', 'governor', 'legislature', 'assembly', 'senate'];

        return stateLevelKeywords.some(keyword =>
            office.toLowerCase().includes(keyword)
        );
    }

    calculateNameSimilarity(name1, name2) {
        if (!name1 || !name2) return 0;

        // Normalize names
        const norm1 = name1.toLowerCase().replace(/[^a-z\s]/g, '').trim();
        const norm2 = name2.toLowerCase().replace(/[^a-z\s]/g, '').trim();

        if (norm1 === norm2) return 1.0;

        // Calculate Levenshtein distance ratio
        const distance = this.levenshteinDistance(norm1, norm2);
        const maxLength = Math.max(norm1.length, norm2.length);

        return maxLength > 0 ? 1 - (distance / maxLength) : 0;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];

        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }

        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }

        return matrix[str2.length][str1.length];
    }

    compareOfficeTitle(submitted, source) {
        if (!submitted || !source) return 0;

        const norm1 = submitted.toLowerCase().replace(/[^a-z\s]/g, '');
        const norm2 = source.toLowerCase().replace(/[^a-z\s]/g, '');

        // Check for keyword matches
        const keywords1 = norm1.split(/\s+/);
        const keywords2 = norm2.split(/\s+/);

        const matchCount = keywords1.filter(word =>
            keywords2.some(word2 => word.includes(word2) || word2.includes(word))
        ).length;

        return matchCount / Math.max(keywords1.length, keywords2.length);
    }

    // Mock API Response Generators
    simulateProPublicaResponse(officialName) {
        return {
            status: 'OK',
            results: [{
                id: '12345',
                first_name: officialName.split(' ')[0],
                last_name: officialName.split(' ').slice(1).join(' '),
                party: ['Republican', 'Democratic'][Math.floor(Math.random() * 2)],
                state: ['CA', 'TX', 'NY', 'FL'][Math.floor(Math.random() * 4)],
                title: 'Representative',
                phone: '202-225-1234',
                office: '123 Capitol Building'
            }]
        };
    }

    simulateGovTrackResponse(officialName) {
        return {
            meta: { total_count: 1 },
            objects: [{
                id: 67890,
                name: officialName,
                state: ['CA', 'TX', 'NY', 'FL'][Math.floor(Math.random() * 4)],
                party: ['Republican', 'Democrat'][Math.floor(Math.random() * 2)],
                birthday: '1965-05-15',
                current_role: {
                    title: 'Representative',
                    state: 'CA'
                }
            }]
        };
    }

    async simulateAPIDelay(ms) {
        await new Promise(resolve => setTimeout(resolve, ms));
    }

    async checkRateLimit(sourceName) {
        // Simplified rate limiting check
        // In a real implementation, this would track actual API usage
        return true;
    }

    determineVerificationStatus(confidence, matchCount) {
        if (matchCount === 0) {
            return 'no_matches';
        } else if (confidence >= this.config.highConfidenceThreshold) {
            return 'verified';
        } else if (confidence >= this.config.mediumConfidenceThreshold) {
            return 'partially_verified';
        } else {
            return 'low_confidence';
        }
    }

    generateRecommendations(result) {
        const recommendations = [];

        if (result.matches.length === 0) {
            recommendations.push('No matching data found in external sources');
            recommendations.push('Consider providing additional identifying information');
        } else if (result.conflicts.length > 0) {
            recommendations.push('Conflicting information detected across sources');
            recommendations.push('Manual review recommended to resolve discrepancies');
        } else if (result.overallConfidence < this.config.mediumConfidenceThreshold) {
            recommendations.push('Low confidence in verification results');
            recommendations.push('Additional sources or information may be needed');
        } else {
            recommendations.push('Verification successful with good confidence');
        }

        return recommendations;
    }

    generateVerificationId() {
        return `verify_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    async startPeriodicTasks() {
        // Update source credibility scores daily
        setInterval(() => this.updateSourceCredibility(), 24 * 60 * 60 * 1000);

        // Clean verification cache every 6 hours
        setInterval(() => this.cleanVerificationCache(), 6 * 60 * 60 * 1000);

        // Generate verification reports weekly
        setInterval(() => this.generateVerificationReport(), 7 * 24 * 60 * 60 * 1000);
    }

    async exportVerificationData() {
        const recentVerifications = Array.from(this.verificationResults.values())
            .filter(v => Date.now() - v.timestamp < 24 * 60 * 60 * 1000);

        return {
            timestamp: Date.now(),
            totalVerifications: this.verificationResults.size,
            recentVerifications: recentVerifications.length,
            verificationRate: recentVerifications.filter(v => v.verificationStatus === 'verified').length / recentVerifications.length,
            averageConfidence: recentVerifications.reduce((sum, v) => sum + v.overallConfidence, 0) / recentVerifications.length,
            sourceUsage: this.calculateSourceUsage(recentVerifications),
            conflictRate: recentVerifications.filter(v => v.conflicts.length > 0).length / recentVerifications.length,
            cacheHitRate: await this.calculateCacheHitRate()
        };
    }
}

module.exports = CrossSourceVerificationSystem;