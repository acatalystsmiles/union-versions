/**
 * Data Validation Pipeline for Union Civic Platform Scraping System
 * Implements comprehensive validation, cleaning, and quality assurance for scraped data
 * Ensures data integrity, consistency, and reliability for civic transparency
 */

class DataValidationPipeline {
    constructor() {
        this.validators = new Map();
        this.cleaners = new Map();
        this.qualityCheckers = new Map();
        this.validationHistory = new Map();
        this.dataSchemas = new Map();

        this.config = {
            // Validation thresholds
            qualityThresholds: {
                minimumDataCompleteness: 0.7,    // 70% of expected fields must be present
                maximumErrorRate: 0.05,          // 5% maximum error rate
                minimumConfidenceScore: 0.6,     // 60% minimum confidence
                textQualityThreshold: 0.5,       // 50% minimum text quality
                structuralIntegrityThreshold: 0.8 // 80% structural integrity
            },

            // Data quality metrics
            qualityMetrics: [
                'completeness',     // How complete is the data
                'accuracy',         // How accurate is the data
                'consistency',      // Internal consistency
                'timeliness',       // How recent is the data
                'validity',         // Does it conform to expected format
                'uniqueness',       // Is it duplicate data
                'integrity'         // Referential integrity
            ],

            // Validation rules by data type
            validationRules: {
                officials: {
                    required: ['name', 'title'],
                    optional: ['contact', 'term', 'district', 'party'],
                    formats: {
                        name: /^[A-Za-z\s\-\.\']{2,50}$/,
                        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        phone: /^[\+]?[\s\.\-\(\)]?[\d\s\.\-\(\)]{10,}$/
                    }
                },
                meetings: {
                    required: ['title', 'date'],
                    optional: ['time', 'location', 'agenda', 'documents'],
                    formats: {
                        date: /^\d{4}-\d{2}-\d{2}$/,
                        time: /^\d{1,2}:\d{2}(\s?(AM|PM))?$/i
                    }
                },
                documents: {
                    required: ['title', 'url', 'type'],
                    optional: ['size', 'description', 'date'],
                    formats: {
                        url: /^https?:\/\/.+/,
                        size: /^\d+(\.\d+)?\s?(B|KB|MB|GB)$/i
                    }
                },
                budget: {
                    required: ['category', 'amount', 'fiscalYear'],
                    optional: ['description', 'department', 'source'],
                    formats: {
                        amount: /^\$?[\d,]+(\.\d{2})?$/,
                        fiscalYear: /^\d{4}(-\d{4})?$/
                    }
                }
            },

            // Data cleaning rules
            cleaningRules: {
                trimWhitespace: true,
                normalizeSpacing: true,
                removeEmptyFields: true,
                standardizeFormats: true,
                deduplicateArrays: true,
                normalizeText: true
            },

            // Cross-validation settings
            crossValidation: {
                enabled: true,
                minimumSources: 2,
                agreementThreshold: 0.8,
                conflictResolution: 'majority_vote'
            }
        };

        this.initializePipeline();
    }

    async initializePipeline() {
        await this.loadDataSchemas();
        await this.setupValidators();
        await this.setupCleaners();
        await this.setupQualityCheckers();
        console.log('Data Validation Pipeline initialized');
    }

    // Main Validation Entry Point
    async validateScrapedData(rawData, dataType, source) {
        const validationId = this.generateValidationId();
        const startTime = Date.now();

        const result = {
            validationId,
            dataType,
            source,
            timestamp: startTime,

            // Input data
            rawData,

            // Processing results
            cleanedData: null,
            validatedData: null,

            // Quality metrics
            qualityScore: 0,
            completenessScore: 0,
            accuracyScore: 0,
            consistencyScore: 0,

            // Validation results
            isValid: false,
            errors: [],
            warnings: [],
            fixes: [],

            // Metadata
            processingTime: 0,
            confidence: 0
        };

        try {
            // Step 1: Schema validation
            const schemaValidation = await this.validateSchema(rawData, dataType);
            result.errors.push(...schemaValidation.errors);
            result.warnings.push(...schemaValidation.warnings);

            // Step 2: Data cleaning
            result.cleanedData = await this.cleanData(rawData, dataType);
            result.fixes.push(...result.cleanedData.fixes);

            // Step 3: Field validation
            const fieldValidation = await this.validateFields(result.cleanedData.data, dataType);
            result.errors.push(...fieldValidation.errors);
            result.warnings.push(...fieldValidation.warnings);

            // Step 4: Business logic validation
            const businessValidation = await this.validateBusinessLogic(result.cleanedData.data, dataType);
            result.errors.push(...businessValidation.errors);
            result.warnings.push(...businessValidation.warnings);

            // Step 5: Quality assessment
            const qualityAssessment = await this.assessDataQuality(result.cleanedData.data, dataType);
            result.qualityScore = qualityAssessment.overallScore;
            result.completenessScore = qualityAssessment.completeness;
            result.accuracyScore = qualityAssessment.accuracy;
            result.consistencyScore = qualityAssessment.consistency;

            // Step 6: Cross-validation (if multiple sources available)
            if (this.config.crossValidation.enabled) {
                const crossValidation = await this.performCrossValidation(result.cleanedData.data, dataType, source);
                result.crossValidationResult = crossValidation;
                if (crossValidation.conflicts.length > 0) {
                    result.warnings.push(...crossValidation.conflicts.map(c => `Cross-validation conflict: ${c.field}`));
                }
            }

            // Step 7: Final validation decision
            result.isValid = this.determineValidationResult(result);
            result.validatedData = result.isValid ? result.cleanedData.data : null;
            result.confidence = this.calculateConfidence(result);

            result.processingTime = Date.now() - startTime;

            // Store validation history
            this.validationHistory.set(validationId, result);

            console.log(`Validation completed for ${dataType} in ${result.processingTime}ms: ${result.isValid ? 'VALID' : 'INVALID'}`);

            return result;

        } catch (error) {
            result.errors.push(`Validation pipeline error: ${error.message}`);
            result.processingTime = Date.now() - startTime;
            console.error('Validation pipeline error:', error);
            return result;
        }
    }

    // Schema Validation
    async validateSchema(data, dataType) {
        const schema = this.dataSchemas.get(dataType);
        const errors = [];
        const warnings = [];

        if (!schema) {
            errors.push(`No schema defined for data type: ${dataType}`);
            return { errors, warnings };
        }

        // Check required fields
        for (const requiredField of schema.required || []) {
            if (!data || !data.hasOwnProperty(requiredField) ||
                data[requiredField] === null || data[requiredField] === undefined ||
                data[requiredField] === '') {
                errors.push(`Missing required field: ${requiredField}`);
            }
        }

        // Check data types
        if (schema.fieldTypes) {
            for (const [field, expectedType] of Object.entries(schema.fieldTypes)) {
                if (data && data.hasOwnProperty(field) && data[field] !== null) {
                    const actualType = typeof data[field];
                    if (actualType !== expectedType) {
                        if (expectedType === 'array' && !Array.isArray(data[field])) {
                            errors.push(`Field ${field} should be an array, got ${actualType}`);
                        } else if (expectedType !== 'array' && actualType !== expectedType) {
                            errors.push(`Field ${field} should be ${expectedType}, got ${actualType}`);
                        }
                    }
                }
            }
        }

        // Check array fields
        if (schema.arrayFields) {
            for (const arrayField of schema.arrayFields) {
                if (data && data.hasOwnProperty(arrayField) && !Array.isArray(data[arrayField])) {
                    errors.push(`Field ${arrayField} should be an array`);
                }
            }
        }

        // Check object structure
        if (schema.objectFields) {
            for (const [objectField, objectSchema] of Object.entries(schema.objectFields)) {
                if (data && data.hasOwnProperty(objectField) && data[objectField]) {
                    const objectValidation = await this.validateSchema(data[objectField], objectSchema);
                    errors.push(...objectValidation.errors.map(e => `${objectField}.${e}`));
                    warnings.push(...objectValidation.warnings.map(w => `${objectField}.${w}`));
                }
            }
        }

        return { errors, warnings };
    }

    // Data Cleaning
    async cleanData(rawData, dataType) {
        const cleanedData = JSON.parse(JSON.stringify(rawData)); // Deep clone
        const fixes = [];

        try {
            // Trim whitespace
            if (this.config.cleaningRules.trimWhitespace) {
                this.trimWhitespaceRecursive(cleanedData);
                fixes.push('Trimmed whitespace from all string fields');
            }

            // Normalize spacing
            if (this.config.cleaningRules.normalizeSpacing) {
                this.normalizeSpacingRecursive(cleanedData);
                fixes.push('Normalized spacing in text fields');
            }

            // Remove empty fields
            if (this.config.cleaningRules.removeEmptyFields) {
                const removedFields = this.removeEmptyFieldsRecursive(cleanedData);
                if (removedFields.length > 0) {
                    fixes.push(`Removed empty fields: ${removedFields.join(', ')}`);
                }
            }

            // Standardize formats
            if (this.config.cleaningRules.standardizeFormats) {
                const formatFixes = await this.standardizeFormats(cleanedData, dataType);
                fixes.push(...formatFixes);
            }

            // Deduplicate arrays
            if (this.config.cleaningRules.deduplicateArrays) {
                const deduplicationFixes = this.deduplicateArrays(cleanedData);
                fixes.push(...deduplicationFixes);
            }

            // Normalize text
            if (this.config.cleaningRules.normalizeText) {
                const textFixes = this.normalizeText(cleanedData);
                fixes.push(...textFixes);
            }

            // Type-specific cleaning
            const typeSpecificFixes = await this.performTypeSpecificCleaning(cleanedData, dataType);
            fixes.push(...typeSpecificFixes);

            return {
                data: cleanedData,
                fixes
            };

        } catch (error) {
            console.error('Data cleaning error:', error);
            return {
                data: rawData,
                fixes: [`Cleaning failed: ${error.message}`]
            };
        }
    }

    trimWhitespaceRecursive(obj) {
        if (typeof obj === 'string') {
            return obj.trim();
        } else if (Array.isArray(obj)) {
            return obj.map(item => this.trimWhitespaceRecursive(item));
        } else if (obj && typeof obj === 'object') {
            for (const key in obj) {
                obj[key] = this.trimWhitespaceRecursive(obj[key]);
            }
        }
        return obj;
    }

    normalizeSpacingRecursive(obj) {
        if (typeof obj === 'string') {
            return obj.replace(/\s+/g, ' ').trim();
        } else if (Array.isArray(obj)) {
            return obj.map(item => this.normalizeSpacingRecursive(item));
        } else if (obj && typeof obj === 'object') {
            for (const key in obj) {
                obj[key] = this.normalizeSpacingRecursive(obj[key]);
            }
        }
        return obj;
    }

    removeEmptyFieldsRecursive(obj, removedFields = []) {
        if (Array.isArray(obj)) {
            return obj.filter(item => {
                if (item === null || item === undefined || item === '') {
                    return false;
                }
                if (typeof item === 'object') {
                    this.removeEmptyFieldsRecursive(item, removedFields);
                    return Object.keys(item).length > 0;
                }
                return true;
            });
        } else if (obj && typeof obj === 'object') {
            for (const key in obj) {
                if (obj[key] === null || obj[key] === undefined || obj[key] === '' ||
                    (Array.isArray(obj[key]) && obj[key].length === 0) ||
                    (typeof obj[key] === 'object' && Object.keys(obj[key]).length === 0)) {
                    delete obj[key];
                    removedFields.push(key);
                } else if (typeof obj[key] === 'object') {
                    this.removeEmptyFieldsRecursive(obj[key], removedFields);
                }
            }
        }
        return removedFields;
    }

    async standardizeFormats(data, dataType) {
        const fixes = [];
        const rules = this.config.validationRules[dataType];

        if (!rules || !rules.formats) {
            return fixes;
        }

        for (const [field, format] of Object.entries(rules.formats)) {
            if (data && data.hasOwnProperty(field) && data[field]) {
                const originalValue = data[field];
                let standardizedValue = originalValue;

                switch (field) {
                    case 'phone':
                        standardizedValue = this.standardizePhoneNumber(originalValue);
                        break;
                    case 'email':
                        standardizedValue = this.standardizeEmail(originalValue);
                        break;
                    case 'date':
                        standardizedValue = this.standardizeDate(originalValue);
                        break;
                    case 'time':
                        standardizedValue = this.standardizeTime(originalValue);
                        break;
                    case 'name':
                        standardizedValue = this.standardizeName(originalValue);
                        break;
                    case 'amount':
                        standardizedValue = this.standardizeAmount(originalValue);
                        break;
                }

                if (standardizedValue !== originalValue) {
                    data[field] = standardizedValue;
                    fixes.push(`Standardized ${field}: "${originalValue}" → "${standardizedValue}"`);
                }
            }
        }

        return fixes;
    }

    standardizePhoneNumber(phone) {
        // Remove all non-digit characters
        const digits = phone.replace(/\D/g, '');

        // Format based on length
        if (digits.length === 10) {
            return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
        } else if (digits.length === 11 && digits[0] === '1') {
            return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
        }

        return phone; // Return original if can't standardize
    }

    standardizeEmail(email) {
        return email.toLowerCase().trim();
    }

    standardizeDate(date) {
        // Try to parse various date formats and return YYYY-MM-DD
        const dateObj = new Date(date);
        if (!isNaN(dateObj.getTime())) {
            return dateObj.toISOString().split('T')[0];
        }
        return date;
    }

    standardizeTime(time) {
        // Standardize to 24-hour format
        const timeMatch = time.match(/(\d{1,2}):(\d{2})(?:\s?(AM|PM))?/i);
        if (timeMatch) {
            let hours = parseInt(timeMatch[1]);
            const minutes = timeMatch[2];
            const period = timeMatch[3];

            if (period) {
                if (period.toUpperCase() === 'PM' && hours !== 12) {
                    hours += 12;
                } else if (period.toUpperCase() === 'AM' && hours === 12) {
                    hours = 0;
                }
            }

            return `${hours.toString().padStart(2, '0')}:${minutes}`;
        }
        return time;
    }

    standardizeName(name) {
        // Capitalize first letter of each word
        return name.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    standardizeAmount(amount) {
        // Standardize currency amounts
        const numericAmount = amount.replace(/[$,]/g, '');
        const parsed = parseFloat(numericAmount);
        if (!isNaN(parsed)) {
            return `$${parsed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
        return amount;
    }

    // Field Validation
    async validateFields(data, dataType) {
        const errors = [];
        const warnings = [];
        const rules = this.config.validationRules[dataType];

        if (!rules) {
            warnings.push(`No validation rules defined for data type: ${dataType}`);
            return { errors, warnings };
        }

        // Validate field formats
        if (rules.formats) {
            for (const [field, format] of Object.entries(rules.formats)) {
                if (data && data.hasOwnProperty(field) && data[field]) {
                    if (!format.test(data[field])) {
                        errors.push(`Field ${field} has invalid format: "${data[field]}"`);
                    }
                }
            }
        }

        // Validate field constraints
        if (rules.constraints) {
            for (const [field, constraints] of Object.entries(rules.constraints)) {
                if (data && data.hasOwnProperty(field) && data[field]) {
                    const fieldValue = data[field];

                    if (constraints.minLength && fieldValue.length < constraints.minLength) {
                        errors.push(`Field ${field} is too short (minimum ${constraints.minLength} characters)`);
                    }

                    if (constraints.maxLength && fieldValue.length > constraints.maxLength) {
                        errors.push(`Field ${field} is too long (maximum ${constraints.maxLength} characters)`);
                    }

                    if (constraints.allowedValues && !constraints.allowedValues.includes(fieldValue)) {
                        errors.push(`Field ${field} has invalid value: "${fieldValue}"`);
                    }

                    if (constraints.min && typeof fieldValue === 'number' && fieldValue < constraints.min) {
                        errors.push(`Field ${field} is below minimum value: ${constraints.min}`);
                    }

                    if (constraints.max && typeof fieldValue === 'number' && fieldValue > constraints.max) {
                        errors.push(`Field ${field} is above maximum value: ${constraints.max}`);
                    }
                }
            }
        }

        return { errors, warnings };
    }

    // Business Logic Validation
    async validateBusinessLogic(data, dataType) {
        const errors = [];
        const warnings = [];

        switch (dataType) {
            case 'officials':
                return await this.validateOfficialBusinessLogic(data);
            case 'meetings':
                return await this.validateMeetingBusinessLogic(data);
            case 'documents':
                return await this.validateDocumentBusinessLogic(data);
            case 'budget':
                return await this.validateBudgetBusinessLogic(data);
            default:
                return { errors, warnings };
        }
    }

    async validateOfficialBusinessLogic(data) {
        const errors = [];
        const warnings = [];

        // Check for reasonable names
        if (data.name) {
            if (data.name.length < 2) {
                errors.push('Official name is too short');
            }
            if (data.name.length > 50) {
                errors.push('Official name is too long');
            }
            if (!/^[A-Za-z\s\-\.\']+$/.test(data.name)) {
                warnings.push('Official name contains unusual characters');
            }
        }

        // Validate title
        if (data.title) {
            const commonTitles = [
                'mayor', 'councilman', 'councilwoman', 'councilmember', 'commissioner',
                'representative', 'senator', 'supervisor', 'alderman', 'alderwoman'
            ];
            const titleLower = data.title.toLowerCase();
            if (!commonTitles.some(title => titleLower.includes(title))) {
                warnings.push(`Unusual official title: ${data.title}`);
            }
        }

        // Validate contact information
        if (data.email && !this.isValidEmail(data.email)) {
            errors.push(`Invalid email format: ${data.email}`);
        }

        if (data.phone && !this.isValidPhoneNumber(data.phone)) {
            errors.push(`Invalid phone number format: ${data.phone}`);
        }

        // Check for term consistency
        if (data.termStart && data.termEnd) {
            const start = new Date(data.termStart);
            const end = new Date(data.termEnd);
            if (start >= end) {
                errors.push('Term start date must be before term end date');
            }
        }

        return { errors, warnings };
    }

    async validateMeetingBusinessLogic(data) {
        const errors = [];
        const warnings = [];

        // Validate meeting date
        if (data.date) {
            const meetingDate = new Date(data.date);
            const now = new Date();
            const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
            const oneYearFromNow = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());

            if (meetingDate < oneYearAgo) {
                warnings.push('Meeting date is more than one year ago');
            }
            if (meetingDate > oneYearFromNow) {
                warnings.push('Meeting date is more than one year in the future');
            }
        }

        // Validate meeting title
        if (data.title) {
            if (data.title.length < 5) {
                warnings.push('Meeting title is very short');
            }
            if (data.title.length > 200) {
                warnings.push('Meeting title is very long');
            }
        }

        // Validate agenda items
        if (data.agenda && Array.isArray(data.agenda)) {
            if (data.agenda.length === 0) {
                warnings.push('Meeting has no agenda items');
            }
            if (data.agenda.length > 50) {
                warnings.push('Meeting has unusually many agenda items');
            }
        }

        return { errors, warnings };
    }

    // Quality Assessment
    async assessDataQuality(data, dataType) {
        const assessment = {
            completeness: 0,
            accuracy: 0,
            consistency: 0,
            timeliness: 0,
            validity: 0,
            uniqueness: 0,
            integrity: 0,
            overallScore: 0
        };

        // Calculate completeness
        assessment.completeness = await this.calculateCompleteness(data, dataType);

        // Calculate accuracy (based on format validation and business logic)
        assessment.accuracy = await this.calculateAccuracy(data, dataType);

        // Calculate consistency (internal data consistency)
        assessment.consistency = await this.calculateConsistency(data, dataType);

        // Calculate timeliness (how recent the data is)
        assessment.timeliness = await this.calculateTimeliness(data, dataType);

        // Calculate validity (format and constraint validation)
        assessment.validity = await this.calculateValidity(data, dataType);

        // Calculate uniqueness (no duplicates)
        assessment.uniqueness = await this.calculateUniqueness(data, dataType);

        // Calculate integrity (referential integrity)
        assessment.integrity = await this.calculateIntegrity(data, dataType);

        // Calculate overall score
        assessment.overallScore = (
            assessment.completeness * 0.25 +
            assessment.accuracy * 0.20 +
            assessment.consistency * 0.15 +
            assessment.timeliness * 0.10 +
            assessment.validity * 0.15 +
            assessment.uniqueness * 0.10 +
            assessment.integrity * 0.05
        );

        return assessment;
    }

    async calculateCompleteness(data, dataType) {
        const rules = this.config.validationRules[dataType];
        if (!rules) return 0.5;

        const requiredFields = rules.required || [];
        const optionalFields = rules.optional || [];
        const totalFields = requiredFields.length + optionalFields.length;

        if (totalFields === 0) return 1.0;

        let presentFields = 0;
        let requiredPresent = 0;

        // Check required fields
        for (const field of requiredFields) {
            if (data && data.hasOwnProperty(field) && data[field] !== null && data[field] !== undefined && data[field] !== '') {
                presentFields++;
                requiredPresent++;
            }
        }

        // Check optional fields
        for (const field of optionalFields) {
            if (data && data.hasOwnProperty(field) && data[field] !== null && data[field] !== undefined && data[field] !== '') {
                presentFields++;
            }
        }

        // Required fields must be present for any score > 0
        if (requiredFields.length > 0 && requiredPresent < requiredFields.length) {
            return 0;
        }

        return presentFields / totalFields;
    }

    async calculateAccuracy(data, dataType) {
        // This would compare against known accurate data sources
        // For now, we'll use format validation as a proxy
        const formatValidation = await this.validateFields(data, dataType);
        const businessValidation = await this.validateBusinessLogic(data, dataType);

        const totalChecks = 10; // Assume 10 accuracy checks
        const errors = formatValidation.errors.length + businessValidation.errors.length;

        return Math.max(0, (totalChecks - errors) / totalChecks);
    }

    async calculateConsistency(data, dataType) {
        // Check for internal consistency
        let consistencyScore = 1.0;
        const inconsistencies = [];

        if (dataType === 'officials') {
            // Check name/title consistency
            if (data.name && data.title) {
                if (data.title.toLowerCase().includes('mayor') &&
                    data.name.toLowerCase().includes('council')) {
                    inconsistencies.push('Name suggests council member but title is mayor');
                }
            }

            // Check term dates
            if (data.termStart && data.termEnd) {
                const start = new Date(data.termStart);
                const end = new Date(data.termEnd);
                const termLength = (end - start) / (365.25 * 24 * 60 * 60 * 1000); // years

                if (termLength < 0.5 || termLength > 10) {
                    inconsistencies.push('Unusual term length');
                }
            }
        }

        // Reduce score for each inconsistency
        consistencyScore -= inconsistencies.length * 0.1;
        return Math.max(0, consistencyScore);
    }

    async calculateTimeliness(data, dataType) {
        // Check how recent the data is
        const now = new Date();
        let dataDate = null;

        if (data.extractedAt) {
            dataDate = new Date(data.extractedAt);
        } else if (data.lastUpdated) {
            dataDate = new Date(data.lastUpdated);
        } else if (data.date) {
            dataDate = new Date(data.date);
        } else {
            return 0.5; // Unknown timeliness
        }

        const daysSinceData = (now - dataDate) / (24 * 60 * 60 * 1000);

        // Data is most valuable when recent
        if (daysSinceData <= 1) return 1.0;
        if (daysSinceData <= 7) return 0.9;
        if (daysSinceData <= 30) return 0.8;
        if (daysSinceData <= 90) return 0.6;
        if (daysSinceData <= 365) return 0.4;

        return 0.2; // Very old data
    }

    // Cross-Validation
    async performCrossValidation(data, dataType, source) {
        if (!this.config.crossValidation.enabled) {
            return { conflicts: [], agreements: [], confidence: 1.0 };
        }

        // This would compare against other sources
        // For now, simulate cross-validation
        const result = {
            conflicts: [],
            agreements: [],
            confidence: 0.8,
            sourcesCompared: 1
        };

        return result;
    }

    // Utility Methods
    generateValidationId() {
        return `val_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    determineValidationResult(result) {
        // Data is valid if:
        // 1. No critical errors
        // 2. Quality score above threshold
        // 3. Completeness above threshold

        const hasCriticalErrors = result.errors.some(error =>
            error.includes('Missing required field') ||
            error.includes('invalid format')
        );

        if (hasCriticalErrors) {
            return false;
        }

        if (result.qualityScore < this.config.qualityThresholds.minimumDataCompleteness) {
            return false;
        }

        if (result.completenessScore < this.config.qualityThresholds.minimumDataCompleteness) {
            return false;
        }

        return true;
    }

    calculateConfidence(result) {
        let confidence = 1.0;

        // Reduce confidence for errors and warnings
        confidence -= result.errors.length * 0.1;
        confidence -= result.warnings.length * 0.05;

        // Factor in quality scores
        confidence *= result.qualityScore;

        // Factor in cross-validation if available
        if (result.crossValidationResult) {
            confidence *= result.crossValidationResult.confidence;
        }

        return Math.max(0, Math.min(1, confidence));
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhoneNumber(phone) {
        const phoneRegex = /^[\+]?[\s\.\-\(\)]?[\d\s\.\-\(\)]{10,}$/;
        return phoneRegex.test(phone);
    }

    async loadDataSchemas() {
        const schemas = {
            officials: {
                required: ['name', 'title'],
                optional: ['contact', 'term', 'district', 'party', 'email', 'phone'],
                fieldTypes: {
                    name: 'string',
                    title: 'string',
                    email: 'string',
                    phone: 'string',
                    district: 'string',
                    party: 'string'
                }
            },
            meetings: {
                required: ['title', 'date'],
                optional: ['time', 'location', 'agenda', 'documents'],
                fieldTypes: {
                    title: 'string',
                    date: 'string',
                    time: 'string',
                    location: 'string',
                    agenda: 'array',
                    documents: 'array'
                },
                arrayFields: ['agenda', 'documents']
            },
            documents: {
                required: ['title', 'url', 'type'],
                optional: ['size', 'description', 'date'],
                fieldTypes: {
                    title: 'string',
                    url: 'string',
                    type: 'string',
                    size: 'string',
                    description: 'string',
                    date: 'string'
                }
            }
        };

        for (const [type, schema] of Object.entries(schemas)) {
            this.dataSchemas.set(type, schema);
        }
    }

    async exportValidationMetrics() {
        const recent = Array.from(this.validationHistory.values())
            .filter(v => Date.now() - v.timestamp < 24 * 60 * 60 * 1000);

        return {
            timestamp: Date.now(),
            totalValidations: this.validationHistory.size,
            recentValidations: recent.length,
            validationSuccessRate: recent.filter(v => v.isValid).length / recent.length,
            averageQualityScore: recent.reduce((sum, v) => sum + v.qualityScore, 0) / recent.length,
            averageProcessingTime: recent.reduce((sum, v) => sum + v.processingTime, 0) / recent.length,
            commonErrors: this.calculateCommonErrors(recent),
            qualityTrends: this.calculateQualityTrends()
        };
    }

    calculateCommonErrors(validations) {
        const errorCounts = {};

        validations.forEach(validation => {
            validation.errors.forEach(error => {
                const errorType = error.split(':')[0]; // Get error type
                errorCounts[errorType] = (errorCounts[errorType] || 0) + 1;
            });
        });

        return Object.entries(errorCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([error, count]) => ({ error, count }));
    }
}

module.exports = DataValidationPipeline;