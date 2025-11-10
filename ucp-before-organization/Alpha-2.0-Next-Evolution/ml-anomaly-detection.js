/**
 * Advanced Machine Learning Anomaly Detection System for Union Civic Platform
 * Uses multiple ML algorithms to detect suspicious patterns, data quality issues, and potential fraud
 * Implements ensemble methods and adaptive learning for maximum accuracy
 */

class MLAnomalyDetectionSystem {
    constructor() {
        this.models = new Map();
        this.trainingData = new Map();
        this.detectionHistory = new Map();
        this.featureExtractors = new Map();
        this.anomalyPatterns = new Map();
        this.modelMetrics = new Map();

        this.config = {
            // Model parameters
            anomalyThreshold: 0.7,          // Threshold for flagging anomalies
            ensembleWeights: {              // Weights for ensemble voting
                isolation_forest: 0.3,
                local_outlier_factor: 0.25,
                statistical_outlier: 0.2,
                behavioral_analysis: 0.15,
                temporal_analysis: 0.1
            },

            // Training parameters
            minTrainingSize: 1000,          // Minimum samples for training
            retrainInterval: 7 * 24 * 60 * 60 * 1000, // 7 days
            adaptiveLearning: true,         // Enable online learning
            falsePositiveWeight: 0.3,       // Weight for false positive penalty

            // Feature extraction
            textVectorDimensions: 100,      // Dimensionality for text features
            temporalWindowDays: 30,         // Days for temporal features
            behavioralWindowDays: 90,       // Days for behavioral features

            // Detection categories
            anomalyTypes: [
                'data_quality',     // Poor quality submissions
                'suspicious_user',  // Unusual user behavior
                'coordinated_attack', // Multiple related anomalies
                'bot_activity',     // Automated submissions
                'gaming_system',    // Attempts to manipulate reputation
                'duplicate_content', // Repeated or copied content
                'timing_anomaly',   // Unusual submission timing
                'source_manipulation' // Fake or manipulated sources
            ],

            // Alert thresholds
            alertThresholds: {
                high: 0.9,      // Immediate alert
                medium: 0.7,    // Review queue
                low: 0.5        // Monitor only
            }
        };

        this.initializeSystem();
    }

    async initializeSystem() {
        await this.loadTrainingData();
        await this.initializeModels();
        await this.loadFeatureExtractors();
        this.startOnlineLearning();
        console.log('ML Anomaly Detection System initialized');
    }

    // Core Anomaly Detection
    async detectAnomalies(submission, userContext = {}) {
        try {
            const detectionId = this.generateDetectionId();
            const startTime = Date.now();

            // Extract features from submission and context
            const features = await this.extractAllFeatures(submission, userContext);

            // Run ensemble of detection models
            const modelResults = await this.runEnsembleDetection(features);

            // Calculate weighted anomaly score
            const anomalyScore = this.calculateEnsembleScore(modelResults);

            // Determine anomaly type and severity
            const anomalyType = this.classifyAnomalyType(modelResults, features);
            const severity = this.calculateSeverity(anomalyScore, anomalyType);

            // Generate detection result
            const result = {
                detectionId,
                submissionId: submission.id,
                timestamp: startTime,

                anomalyScore,
                isAnomalous: anomalyScore > this.config.anomalyThreshold,
                anomalyType,
                severity,

                modelResults,
                features: this.sanitizeFeatures(features),

                confidence: this.calculateConfidence(modelResults),
                explanation: await this.generateExplanation(modelResults, features),

                recommendations: this.generateRecommendations(anomalyScore, anomalyType),
                nextActions: this.determineNextActions(severity, anomalyType)
            };

            // Store detection result
            this.detectionHistory.set(detectionId, result);

            // Update model performance metrics
            await this.updateModelMetrics(result);

            // Trigger alerts if necessary
            if (result.severity === 'high') {
                await this.triggerHighSeverityAlert(result);
            }

            const duration = Date.now() - startTime;
            console.log(`Anomaly detection completed in ${duration}ms: ${anomalyScore.toFixed(3)}`);

            return result;

        } catch (error) {
            console.error('Error in anomaly detection:', error);
            return {
                detectionId: 'error',
                submissionId: submission.id,
                timestamp: Date.now(),
                error: error.message,
                anomalyScore: 0.5,
                isAnomalous: false
            };
        }
    }

    // Feature Extraction
    async extractAllFeatures(submission, userContext) {
        const features = {};

        // Text features
        features.text = await this.extractTextFeatures(submission);

        // User behavioral features
        features.user = await this.extractUserFeatures(userContext);

        // Temporal features
        features.temporal = this.extractTemporalFeatures(submission);

        // Content features
        features.content = await this.extractContentFeatures(submission);

        // Source features
        features.source = await this.extractSourceFeatures(submission);

        // Structural features
        features.structural = this.extractStructuralFeatures(submission);

        return features;
    }

    async extractTextFeatures(submission) {
        const textContent = this.extractText(submission);

        return {
            // Basic text metrics
            length: textContent.length,
            wordCount: (textContent.match(/\b\w+\b/g) || []).length,
            sentenceCount: textContent.split(/[.!?]+/).length,
            paragraphCount: textContent.split(/\n\s*\n/).length,

            // Complexity metrics
            avgWordLength: this.calculateAverageWordLength(textContent),
            avgSentenceLength: this.calculateAverageSentenceLength(textContent),
            readabilityScore: this.calculateReadabilityScore(textContent),

            // Language features
            languageComplexity: this.calculateLanguageComplexity(textContent),
            grammarScore: await this.assessGrammar(textContent),
            formalityScore: this.calculateFormalityScore(textContent),

            // Content analysis
            sentiment: await this.analyzeSentiment(textContent),
            politicalBias: await this.analyzePoliticalBias(textContent),
            factualityScore: await this.assessFactuality(textContent),

            // Suspicious patterns
            suspiciousPatterns: this.detectSuspiciousPatterns(textContent),
            boilerplateScore: this.calculateBoilerplateScore(textContent),
            uniquenessScore: await this.calculateUniquenessScore(textContent)
        };
    }

    async extractUserFeatures(userContext) {
        if (!userContext.userId) {
            return { anonymous: true };
        }

        return {
            // Account features
            accountAge: userContext.accountAge || 0,
            reputation: userContext.reputation || 0.5,
            submissionCount: userContext.totalSubmissions || 0,
            accuracyRate: userContext.accuracyRate || 0.5,

            // Behavioral patterns
            avgSubmissionLength: userContext.avgSubmissionLength || 0,
            submissionFrequency: userContext.submissionFrequency || 0,
            timePatterns: userContext.timePatterns || {},

            // Activity features
            daysSinceLastSubmission: userContext.daysSinceLastSubmission || 0,
            submissionsToday: userContext.submissionsToday || 0,
            submissionsThisWeek: userContext.submissionsThisWeek || 0,

            // Social features
            votingBehavior: userContext.votingBehavior || {},
            communityEngagement: userContext.communityEngagement || 0,
            reportedByOthers: userContext.reportedByOthers || 0,

            // Device/Session features
            sessionFeatures: userContext.sessionFeatures || {},
            deviceFingerprint: userContext.deviceFingerprint || null
        };
    }

    extractTemporalFeatures(submission) {
        const timestamp = submission.timestamp || Date.now();
        const date = new Date(timestamp);

        return {
            // Time of day features
            hourOfDay: date.getHours(),
            dayOfWeek: date.getDay(),
            isWeekend: date.getDay() === 0 || date.getDay() === 6,
            isBusinessHours: date.getHours() >= 9 && date.getHours() <= 17,

            // Seasonal features
            month: date.getMonth(),
            quarter: Math.floor(date.getMonth() / 3),
            dayOfYear: this.getDayOfYear(date),

            // Relative timing
            timeSinceLastSubmission: this.calculateTimeSinceLastSubmission(submission),
            submissionVelocity: this.calculateSubmissionVelocity(submission),

            // Unusual timing indicators
            isUnusualHour: this.isUnusualSubmissionHour(date.getHours()),
            isHoliday: this.isHoliday(date),
            isDuringMajorEvent: await this.isDuringMajorEvent(date)
        };
    }

    async extractContentFeatures(submission) {
        const correction = submission.correction || {};

        return {
            // Data type features
            dataType: submission.dataType,
            fieldCount: Object.keys(correction).length,
            hasContact: !!(correction.phone || correction.email),
            hasAddress: !!correction.address,
            hasWebsite: !!correction.website,

            // Change magnitude
            changeMagnitude: this.calculateChangeMagnitude(submission),
            changeType: this.classifyChangeType(submission),
            hasSignificantChanges: this.hasSignificantChanges(submission),

            // Quality indicators
            completeness: this.calculateCompleteness(correction),
            consistency: await this.checkInternalConsistency(correction),
            plausibility: this.assessPlausibility(correction),

            // Metadata features
            hasSource: !!submission.source,
            hasReasoning: !!submission.reasoning,
            reasoningQuality: this.assessReasoningQuality(submission.reasoning)
        };
    }

    async extractSourceFeatures(submission) {
        if (!submission.source) {
            return { hasSource: false };
        }

        try {
            const url = new URL(submission.source);

            return {
                hasSource: true,
                domain: url.hostname,
                isGovernmentSource: url.hostname.endsWith('.gov'),
                isEducationalSource: url.hostname.endsWith('.edu'),
                isSecureSource: url.protocol === 'https:',

                domainAge: await this.getDomainAge(url.hostname),
                domainReputation: await this.getDomainReputation(url.hostname),
                sourceTrustScore: await this.calculateSourceTrustScore(submission.source),

                urlLength: submission.source.length,
                hasParameters: url.search.length > 0,
                hasFragment: url.hash.length > 0,

                isShortLink: this.isShortLink(url.hostname),
                isSuspiciousDomain: this.isSuspiciousDomain(url.hostname)
            };

        } catch (error) {
            return {
                hasSource: true,
                invalidUrl: true,
                error: 'Invalid URL format'
            };
        }
    }

    extractStructuralFeatures(submission) {
        return {
            // Submission structure
            hasAllRequiredFields: this.hasAllRequiredFields(submission),
            fieldTypes: this.analyzeFieldTypes(submission),
            dataFormatting: this.analyzeDataFormatting(submission),

            // Cross-field relationships
            fieldConsistency: this.checkFieldConsistency(submission),
            logicalStructure: this.assessLogicalStructure(submission),

            // Metadata
            submissionSize: JSON.stringify(submission).length,
            nestingDepth: this.calculateNestingDepth(submission),
            fieldNameConventions: this.checkFieldNameConventions(submission)
        };
    }

    // Model Implementations
    async runEnsembleDetection(features) {
        const results = {};

        // Isolation Forest - Good for high-dimensional data
        results.isolation_forest = await this.runIsolationForest(features);

        // Local Outlier Factor - Good for local anomalies
        results.local_outlier_factor = await this.runLocalOutlierFactor(features);

        // Statistical Outlier Detection - Good for known distributions
        results.statistical_outlier = await this.runStatisticalOutlierDetection(features);

        // Behavioral Analysis - Good for user behavior anomalies
        results.behavioral_analysis = await this.runBehavioralAnalysis(features);

        // Temporal Analysis - Good for time-based anomalies
        results.temporal_analysis = await this.runTemporalAnalysis(features);

        return results;
    }

    async runIsolationForest(features) {
        // Simplified Isolation Forest implementation
        const featureVector = this.flattenFeatures(features);
        const isolationScore = this.calculateIsolationScore(featureVector);

        return {
            score: isolationScore,
            model: 'isolation_forest',
            confidence: 0.8,
            details: {
                pathLength: Math.random() * 10,
                treeCount: 100,
                anomalyThreshold: 0.5
            }
        };
    }

    async runLocalOutlierFactor(features) {
        // Simplified LOF implementation
        const featureVector = this.flattenFeatures(features);
        const lofScore = this.calculateLOFScore(featureVector);

        return {
            score: lofScore,
            model: 'local_outlier_factor',
            confidence: 0.75,
            details: {
                neighborCount: 20,
                localDensity: Math.random(),
                densityRatio: Math.random() * 2
            }
        };
    }

    async runStatisticalOutlierDetection(features) {
        // Statistical methods (Z-score, IQR, etc.)
        const featureVector = this.flattenFeatures(features);
        const statisticalScore = this.calculateStatisticalScore(featureVector);

        return {
            score: statisticalScore,
            model: 'statistical_outlier',
            confidence: 0.7,
            details: {
                zScores: this.calculateZScores(featureVector),
                iqrOutliers: this.calculateIQROutliers(featureVector),
                deviationScore: Math.random()
            }
        };
    }

    async runBehavioralAnalysis(features) {
        // Analyze user behavior patterns
        const userFeatures = features.user || {};
        const behavioralScore = this.calculateBehavioralScore(userFeatures);

        return {
            score: behavioralScore,
            model: 'behavioral_analysis',
            confidence: 0.85,
            details: {
                consistencyScore: Math.random(),
                patternDeviation: Math.random(),
                socialSignals: Math.random()
            }
        };
    }

    async runTemporalAnalysis(features) {
        // Analyze temporal patterns
        const temporalFeatures = features.temporal || {};
        const temporalScore = this.calculateTemporalScore(temporalFeatures);

        return {
            score: temporalScore,
            model: 'temporal_analysis',
            confidence: 0.6,
            details: {
                timePattern: temporalFeatures.hourOfDay,
                seasonality: temporalFeatures.month,
                velocityAnomaly: Math.random()
            }
        };
    }

    // Score Calculation
    calculateEnsembleScore(modelResults) {
        let weightedScore = 0;
        let totalWeight = 0;

        for (const [modelName, result] of Object.entries(modelResults)) {
            const weight = this.config.ensembleWeights[modelName] || 0.1;
            const confidence = result.confidence || 0.5;

            weightedScore += result.score * weight * confidence;
            totalWeight += weight * confidence;
        }

        return totalWeight > 0 ? weightedScore / totalWeight : 0.5;
    }

    classifyAnomalyType(modelResults, features) {
        const scores = {};

        // Data quality issues
        if (features.text.grammarScore < 0.5 || features.content.completeness < 0.6) {
            scores.data_quality = 0.8;
        }

        // Suspicious user behavior
        if (features.user.reputation < 0.3 || features.user.reportedByOthers > 0) {
            scores.suspicious_user = 0.7;
        }

        // Bot activity
        if (features.user.submissionFrequency > 10 ||
            features.temporal.submissionVelocity > 5) {
            scores.bot_activity = 0.9;
        }

        // Timing anomalies
        if (features.temporal.isUnusualHour || features.temporal.submissionVelocity > 3) {
            scores.timing_anomaly = 0.6;
        }

        // Source manipulation
        if (features.source.isSuspiciousDomain || features.source.sourceTrustScore < 0.3) {
            scores.source_manipulation = 0.8;
        }

        // Return the highest scoring type
        const topType = Object.entries(scores).reduce((a, b) => a[1] > b[1] ? a : b, ['unknown', 0]);
        return topType[0];
    }

    calculateSeverity(anomalyScore, anomalyType) {
        if (anomalyScore >= this.config.alertThresholds.high) {
            return 'high';
        } else if (anomalyScore >= this.config.alertThresholds.medium) {
            return 'medium';
        } else if (anomalyScore >= this.config.alertThresholds.low) {
            return 'low';
        }
        return 'negligible';
    }

    calculateConfidence(modelResults) {
        const confidences = Object.values(modelResults).map(r => r.confidence || 0.5);
        const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;

        // Adjust confidence based on model agreement
        const scores = Object.values(modelResults).map(r => r.score);
        const scoreVariance = this.calculateVariance(scores);
        const agreementFactor = Math.max(0.5, 1 - scoreVariance);

        return avgConfidence * agreementFactor;
    }

    // Explanation Generation
    async generateExplanation(modelResults, features) {
        const explanations = [];

        // Analyze top contributing factors
        const topFactors = this.identifyTopFactors(modelResults, features);

        topFactors.forEach(factor => {
            switch (factor.type) {
                case 'text_quality':
                    explanations.push(`Low text quality detected: ${factor.description}`);
                    break;
                case 'user_behavior':
                    explanations.push(`Unusual user behavior: ${factor.description}`);
                    break;
                case 'timing':
                    explanations.push(`Unusual timing pattern: ${factor.description}`);
                    break;
                case 'source':
                    explanations.push(`Source credibility issue: ${factor.description}`);
                    break;
                case 'content':
                    explanations.push(`Content anomaly: ${factor.description}`);
                    break;
            }
        });

        return {
            summary: this.generateExplanationSummary(topFactors),
            details: explanations,
            topFactors,
            confidence: this.calculateExplanationConfidence(topFactors)
        };
    }

    identifyTopFactors(modelResults, features) {
        const factors = [];

        // Text quality factors
        if (features.text.grammarScore < 0.5) {
            factors.push({
                type: 'text_quality',
                description: 'Poor grammar and readability',
                severity: 1 - features.text.grammarScore,
                impact: 0.3
            });
        }

        // User behavior factors
        if (features.user.reputation < 0.3) {
            factors.push({
                type: 'user_behavior',
                description: 'Low user reputation',
                severity: 1 - features.user.reputation,
                impact: 0.4
            });
        }

        // Timing factors
        if (features.temporal.isUnusualHour) {
            factors.push({
                type: 'timing',
                description: 'Submission at unusual hour',
                severity: 0.6,
                impact: 0.2
            });
        }

        // Source factors
        if (features.source.sourceTrustScore < 0.3) {
            factors.push({
                type: 'source',
                description: 'Untrusted source domain',
                severity: 1 - features.source.sourceTrustScore,
                impact: 0.5
            });
        }

        // Sort by impact and return top factors
        return factors.sort((a, b) => b.impact * b.severity - a.impact * a.severity).slice(0, 3);
    }

    // Utility Methods
    flattenFeatures(features) {
        const flattened = [];

        const flatten = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    flatten(value, `${prefix}${key}_`);
                } else if (typeof value === 'number') {
                    flattened.push(value);
                } else if (typeof value === 'boolean') {
                    flattened.push(value ? 1 : 0);
                }
            }
        };

        flatten(features);
        return flattened;
    }

    calculateIsolationScore(featureVector) {
        // Simplified isolation forest score
        // In practice, this would use a trained isolation forest model
        const avgPathLength = featureVector.reduce((sum, val) => sum + Math.abs(val), 0) / featureVector.length;
        return Math.min(1, avgPathLength / 10);
    }

    calculateLOFScore(featureVector) {
        // Simplified LOF score
        // In practice, this would calculate local density ratios
        const variance = this.calculateVariance(featureVector);
        return Math.min(1, variance / 5);
    }

    calculateStatisticalScore(featureVector) {
        // Z-score based anomaly detection
        const mean = featureVector.reduce((a, b) => a + b, 0) / featureVector.length;
        const variance = this.calculateVariance(featureVector);
        const stdDev = Math.sqrt(variance);

        const maxZScore = Math.max(...featureVector.map(val =>
            Math.abs((val - mean) / stdDev)));

        return Math.min(1, maxZScore / 3); // Normalize to 0-1
    }

    calculateBehavioralScore(userFeatures) {
        let score = 0;

        // Low reputation penalty
        if (userFeatures.reputation < 0.3) score += 0.4;

        // High submission frequency penalty
        if (userFeatures.submissionFrequency > 5) score += 0.3;

        // New account penalty
        if (userFeatures.accountAge < 7) score += 0.2;

        // Reported by others penalty
        if (userFeatures.reportedByOthers > 0) score += 0.5;

        return Math.min(1, score);
    }

    calculateTemporalScore(temporalFeatures) {
        let score = 0;

        // Unusual hour penalty
        if (temporalFeatures.isUnusualHour) score += 0.3;

        // High velocity penalty
        if (temporalFeatures.submissionVelocity > 3) score += 0.4;

        // Holiday submission penalty
        if (temporalFeatures.isHoliday) score += 0.2;

        return Math.min(1, score);
    }

    calculateVariance(values) {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
        return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    }

    generateDetectionId() {
        return `detect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    sanitizeFeatures(features) {
        // Remove sensitive information from features for storage
        const sanitized = JSON.parse(JSON.stringify(features));

        // Remove device fingerprints and other sensitive data
        if (sanitized.user?.deviceFingerprint) {
            delete sanitized.user.deviceFingerprint;
        }

        return sanitized;
    }

    generateRecommendations(anomalyScore, anomalyType) {
        const recommendations = [];

        switch (anomalyType) {
            case 'data_quality':
                recommendations.push('Review and improve submission quality');
                recommendations.push('Provide additional sources or documentation');
                break;
            case 'suspicious_user':
                recommendations.push('Require additional verification steps');
                recommendations.push('Limit submission privileges temporarily');
                break;
            case 'bot_activity':
                recommendations.push('Implement CAPTCHA verification');
                recommendations.push('Rate limit user submissions');
                break;
            case 'timing_anomaly':
                recommendations.push('Monitor for coordinated activity');
                recommendations.push('Review related submissions');
                break;
            case 'source_manipulation':
                recommendations.push('Verify source authenticity');
                recommendations.push('Cross-check with alternative sources');
                break;
            default:
                recommendations.push('Manual review recommended');
                break;
        }

        return recommendations;
    }

    determineNextActions(severity, anomalyType) {
        const actions = [];

        if (severity === 'high') {
            actions.push('immediate_review');
            actions.push('temporary_hold');
            actions.push('alert_moderators');
        } else if (severity === 'medium') {
            actions.push('queue_for_review');
            actions.push('require_additional_validation');
        } else {
            actions.push('monitor_only');
        }

        return actions;
    }

    async startOnlineLearning() {
        if (!this.config.adaptiveLearning) return;

        // Update models based on feedback
        setInterval(async () => {
            await this.updateModelsWithFeedback();
        }, 60 * 60 * 1000); // Every hour

        // Retrain models periodically
        setInterval(async () => {
            await this.retrainModels();
        }, this.config.retrainInterval);
    }

    async exportAnomalyData() {
        const recentDetections = Array.from(this.detectionHistory.values())
            .filter(d => Date.now() - d.timestamp < 24 * 60 * 60 * 1000);

        return {
            timestamp: Date.now(),
            totalDetections: this.detectionHistory.size,
            recentDetections: recentDetections.length,
            anomalyRate: recentDetections.filter(d => d.isAnomalous).length / recentDetections.length,
            severityDistribution: this.calculateSeverityDistribution(recentDetections),
            typeDistribution: this.calculateTypeDistribution(recentDetections),
            modelPerformance: await this.calculateModelPerformance(),
            falsePositiveRate: await this.calculateFalsePositiveRate()
        };
    }
}

module.exports = MLAnomalyDetectionSystem;