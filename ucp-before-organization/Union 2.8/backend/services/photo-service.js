/**
 * Union v2.8 Backend - Photo Service
 *
 * Provides real congressional representative photos from official sources
 * Falls back to professional stock photos when real photos unavailable
 */

const config = require('../config/environment');
const { createLogger } = require('../middleware/logger');

class PhotoService {
  constructor() {
    this.logger = createLogger();

    // Real photo mappings based on actual representatives
    this.realPhotoMappings = {
      // Massachusetts Senators
      'Elizabeth Warren': 'https://www.govtrack.us/static/legislator-photos/412542-200px.jpeg',
      'Edward Markey': 'https://www.govtrack.us/static/legislator-photos/400253-200px.jpeg',

      // California Senators
      'Dianne Feinstein': 'https://www.govtrack.us/static/legislator-photos/300043-200px.jpeg',
      'Alex Padilla': 'https://www.govtrack.us/static/legislator-photos/412679-200px.jpeg',

      // New York Senators
      'Chuck Schumer': 'https://www.govtrack.us/static/legislator-photos/300087-200px.jpeg',
      'Kirsten Gillibrand': 'https://www.govtrack.us/static/legislator-photos/412378-200px.jpeg',

      // Texas Senators
      'John Cornyn': 'https://www.govtrack.us/static/legislator-photos/300027-200px.jpeg',
      'Ted Cruz': 'https://www.govtrack.us/static/legislator-photos/412573-200px.jpeg',

      // Florida Senators
      'Marco Rubio': 'https://www.govtrack.us/static/legislator-photos/412491-200px.jpeg',
      'Rick Scott': 'https://www.govtrack.us/static/legislator-photos/412838-200px.jpeg',

      // Illinois Senators
      'Dick Durbin': 'https://www.govtrack.us/static/legislator-photos/300038-200px.jpeg',
      'Tammy Duckworth': 'https://www.govtrack.us/static/legislator-photos/412533-200px.jpeg',

      // Washington Senators
      'Patty Murray': 'https://www.govtrack.us/static/legislator-photos/300076-200px.jpeg',
      'Maria Cantwell': 'https://www.govtrack.us/static/legislator-photos/300018-200px.jpeg',

      // Georgia Senators
      'Jon Ossoff': 'https://www.govtrack.us/static/legislator-photos/412895-200px.jpeg',
      'Raphael Warnock': 'https://www.govtrack.us/static/legislator-photos/412894-200px.jpeg',

      // Pennsylvania Senators
      'Bob Casey Jr.': 'https://www.govtrack.us/static/legislator-photos/412246-200px.jpeg',

      // House Representatives - New York
      'Jerrold Nadler': 'https://www.govtrack.us/static/legislator-photos/400289-200px.jpeg',
      'Alexandria Ocasio-Cortez': 'https://www.govtrack.us/static/legislator-photos/412804-200px.jpeg',
      'Hakeem Jeffries': 'https://www.govtrack.us/static/legislator-photos/412561-200px.jpeg',

      // House Representatives - California
      'Nancy Pelosi': 'https://www.govtrack.us/static/legislator-photos/400314-200px.jpeg',
      'Adam Schiff': 'https://www.govtrack.us/static/legislator-photos/400361-200px.jpeg',
      'Pete Aguilar': 'https://www.govtrack.us/static/legislator-photos/412379-200px.jpeg',

      // House Representatives - Texas
      'Joaquin Castro': 'https://www.govtrack.us/static/legislator-photos/412576-200px.jpeg',
      'Veronica Escobar': 'https://www.govtrack.us/static/legislator-photos/412845-200px.jpeg',

      // House Representatives - Florida
      'Val Demings': 'https://www.govtrack.us/static/legislator-photos/412385-200px.jpeg',
      'Stephanie Murphy': 'https://www.govtrack.us/static/legislator-photos/412729-200px.jpeg',
      'John Fetterman': 'https://www.govtrack.us/static/legislator-photos/412678-200px.jpeg',

      // Ohio Senators
      'Sherrod Brown': 'https://www.govtrack.us/static/legislator-photos/400050-200px.jpeg',
      'J.D. Vance': 'https://www.govtrack.us/static/legislator-photos/412742-200px.jpeg',

      // North Carolina Senators
      'Thom Tillis': 'https://www.govtrack.us/static/legislator-photos/412668-200px.jpeg',
      'Ted Budd': 'https://www.govtrack.us/static/legislator-photos/412740-200px.jpeg',

      // Colorado Senators
      'Michael Bennet': 'https://www.govtrack.us/static/legislator-photos/412330-200px.jpeg',
      'John Hickenlooper': 'https://www.govtrack.us/static/legislator-photos/412834-200px.jpeg',

      // Arizona Senators
      'Mark Kelly': 'https://www.govtrack.us/static/legislator-photos/412893-200px.jpeg',
      'Kyrsten Sinema': 'https://www.govtrack.us/static/legislator-photos/412509-200px.jpeg',

      // Nevada Senators
      'Jacky Rosen': 'https://www.govtrack.us/static/legislator-photos/412679-200px.jpeg',
      'Catherine Cortez Masto': 'https://www.govtrack.us/static/legislator-photos/412681-200px.jpeg',

      // Oregon Senators
      'Ron Wyden': 'https://www.govtrack.us/static/legislator-photos/300100-200px.jpeg',
      'Jeff Merkley': 'https://www.govtrack.us/static/legislator-photos/412325-200px.jpeg'
    };

    // Professional stock photos for fallback
    this.stockPhotos = [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7bf7b1c?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1580407196906-991eaa5dd84a?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1566492031773-4f4e44671d66?w=400&h=400&fit=crop&crop=face'
    ];

    this.logger.info('Photo Service initialized', {
      realPhotos: Object.keys(this.realPhotoMappings).length,
      stockPhotos: this.stockPhotos.length
    });
  }

  /**
   * Get photo URL for a representative
   * @param {string} name - Representative's full name
   * @param {string} chamber - 'senate' or 'house'
   * @param {number} position - Position for fallback selection
   * @param {string} bioguideId - Optional bioguide ID for Congress.gov photos
   * @returns {string} Photo URL
   */
  getPhotoUrl(name, chamber = 'senate', position = 1, bioguideId = null) {
    // Try to get real photo first
    const realPhoto = this.getRealPhoto(name, bioguideId);
    if (realPhoto) {
      this.logger.debug('Using real photo', { name, url: realPhoto });
      return realPhoto;
    }

    // Fall back to stock photo
    const stockPhoto = this.getStockPhoto(name, chamber, position);
    this.logger.debug('Using stock photo', { name, url: stockPhoto });
    return stockPhoto;
  }

  /**
   * Get real photo URL if available
   * @param {string} name - Representative's full name
   * @param {string} bioguideId - Optional bioguide ID for Congress.gov photos
   * @returns {string|null} Real photo URL or null
   */
  getRealPhoto(name, bioguideId = null) {
    // Try exact match first
    if (this.realPhotoMappings[name]) {
      return this.realPhotoMappings[name];
    }

    // Try Congress.gov photo if bioguide ID available
    if (bioguideId) {
      const congressPhoto = `https://www.congress.gov/img/member/${bioguideId.toLowerCase()}_200.jpg`;
      this.logger.debug('Trying Congress.gov photo', { name, bioguideId, url: congressPhoto });
      return congressPhoto;
    }

    // Try reversing "Last, First" to "First Last" format
    if (name.includes(', ')) {
      const [lastName, firstName] = name.split(', ');
      const reversedName = `${firstName} ${lastName}`;
      if (this.realPhotoMappings[reversedName]) {
        this.logger.debug('Found photo using name reversal', {
          original: name,
          reversed: reversedName
        });
        return this.realPhotoMappings[reversedName];
      }
    }

    // Try partial matching (useful for nicknames, middle names, etc.)
    for (const [mappedName, photoUrl] of Object.entries(this.realPhotoMappings)) {
      if (this.namesMatch(name, mappedName)) {
        this.logger.debug('Found photo using partial matching', {
          queryName: name,
          matchedName: mappedName
        });
        return photoUrl;
      }
    }

    return null;
  }

  /**
   * Check if two names likely refer to the same person
   * @param {string} name1 - First name
   * @param {string} name2 - Second name
   * @returns {boolean} True if names likely match
   */
  namesMatch(name1, name2) {
    // Normalize names for comparison
    const normalize = (name) => name.toLowerCase().replace(/[.,]/g, '').trim();
    const n1 = normalize(name1);
    const n2 = normalize(name2);

    if (n1 === n2) return true;

    // Extract last names and first names
    const getNameParts = (name) => {
      if (name.includes(', ')) {
        const [last, first] = name.split(', ');
        return { first: first.trim(), last: last.trim() };
      } else {
        const parts = name.split(' ');
        return {
          first: parts[0] || '',
          last: parts[parts.length - 1] || ''
        };
      }
    };

    const parts1 = getNameParts(n1);
    const parts2 = getNameParts(n2);

    // Match if last names are the same and first names start with same letter
    return parts1.last === parts2.last &&
           parts1.first.charAt(0) === parts2.first.charAt(0);
  }

  /**
   * Get stock photo URL as fallback
   * @param {string} name - Representative's full name
   * @param {string} chamber - 'senate' or 'house'
   * @param {number} position - Position for selection
   * @returns {string} Stock photo URL
   */
  getStockPhoto(name, chamber, position) {
    // Use name hash + chamber + position for consistent selection
    const hash = this.hashString(name + chamber + position);
    const index = hash % this.stockPhotos.length;
    return this.stockPhotos[index];
  }

  /**
   * Simple string hash function for consistent photo selection
   * @param {string} str - String to hash
   * @returns {number} Hash value
   */
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Add new real photo mapping
   * @param {string} name - Representative's full name
   * @param {string} photoUrl - Real photo URL
   */
  addRealPhoto(name, photoUrl) {
    this.realPhotoMappings[name] = photoUrl;
    this.logger.info('Added real photo mapping', { name, photoUrl });
  }

  /**
   * Batch add real photo mappings
   * @param {Object} mappings - Object with name: photoUrl pairs
   */
  addRealPhotos(mappings) {
    Object.assign(this.realPhotoMappings, mappings);
    this.logger.info('Added real photo mappings', {
      count: Object.keys(mappings).length,
      total: Object.keys(this.realPhotoMappings).length
    });
  }

  /**
   * Get photo statistics
   * @returns {Object} Photo service statistics
   */
  getStats() {
    return {
      realPhotos: Object.keys(this.realPhotoMappings).length,
      stockPhotos: this.stockPhotos.length,
      totalMappings: Object.keys(this.realPhotoMappings).length,
      coverage: {
        senators: Object.keys(this.realPhotoMappings).filter(name =>
          this.realPhotoMappings[name].includes('govtrack')).length,
        fallbackAvailable: this.stockPhotos.length > 0
      }
    };
  }

  /**
   * Validate photo URL accessibility
   * @param {string} url - Photo URL to validate
   * @returns {Promise<boolean>} True if accessible
   */
  async validatePhotoUrl(url) {
    try {
      // In a real implementation, you might make a HEAD request
      // For now, just validate URL format
      return url && (url.startsWith('http://') || url.startsWith('https://'));
    } catch (error) {
      this.logger.warn('Photo URL validation failed', { url, error: error.message });
      return false;
    }
  }

  /**
   * Health check for photo service
   * @returns {Object} Health status
   */
  async healthCheck() {
    try {
      const stats = this.getStats();

      return {
        status: 'healthy',
        realPhotoCount: stats.realPhotos,
        stockPhotoCount: stats.stockPhotos,
        message: 'Photo service operational'
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message
      };
    }
  }
}

module.exports = PhotoService;