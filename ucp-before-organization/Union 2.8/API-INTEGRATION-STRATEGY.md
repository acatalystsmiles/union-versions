# Union v2.8 - Updated API Integration Strategy

## Current Congressional Data API Landscape (2024/2025)

### ❌ **No Longer Available**
- **ProPublica Congress API** - Discontinued
- **Google Representatives API** - Being sunset April 2025

### ✅ **Available APIs - UPDATED**

#### **Tier 1: Official Government APIs**

1. **Congress.gov API** (api.congress.gov)
   - **Official Library of Congress API**
   - Member lookup: `/member/{bioguideId}`, `/member` (all members)
   - Bills, amendments, committee info, Congressional Record
   - **Rate limit**: 5,000 requests/hour
   - **API key**: Free from api.data.gov
   - **Status**: ✅ Active (launched 2022)

2. **GovInfo API** (api.govinfo.gov)
   - **Government Publishing Office (GPO)**
   - Bill Status data, Congressional Record, Committee Reports
   - Bulk data repository access
   - **API key**: Free from api.data.gov
   - **Status**: ✅ Active

#### **Tier 2: ZIP Code → District Mapping**

3. **Google Civic Information API**
   - ZIP code → congressional district mapping
   - **Rate limit**: 25,000 queries/day free
   - **Status**: ⚠️ Representatives endpoint being phased out April 2025
   - **Alternative**: Division search may still work

#### **Tier 3: Enhanced Data & Photos**

4. **ProPublica Campaign Finance API**
   - **Still Available!** (only Congress API was discontinued)
   - Campaign finance data 1980-present
   - Daily FEC filing updates
   - **Rate limit**: 5,000 requests/day
   - **Status**: ✅ Active

5. **GovTrack**
   - Comprehensive member photos and data
   - JSON API available
   - **Photos**: `https://www.govtrack.us/static/legislator-photos/{id}-200px.jpeg`
   - **Status**: ✅ Active (unofficial but reliable)

## **🎯 Recommended Multi-Tier Integration Strategy**

### **Primary Data Flow (Optimal)**
```
1. ZIP Code → Google Civic API → Congressional District + OCD IDs
2. District/State → Congress.gov API → Official Representative Data
3. Representative → GovTrack → High-Quality Photos
4. Representative → ProPublica Campaign Finance → Financial Data
5. Cache Everything → Enhanced Mock Data (fallback)
```

### **Key Integration Points**

**Tier 1: Core Representative Data**
- **Congress.gov API**: Official member data, committees, terms, contact info
- **Google Civic API**: ZIP-to-district mapping (while still available)

**Tier 2: Enhanced Information**
- **GovTrack**: Professional photos and additional bio data
- **ProPublica Campaign Finance**: Contribution and spending data

**Tier 3: Robust Fallbacks**
- **Enhanced mock data**: Our current 48 ZIP codes with real senator names
- **GovTrack photos**: Backup photo service with consistent URLs
- **Static ZIP mappings**: Our expanded district mapping system

## **Implementation Plan**

### **Step 3A: Hybrid API Integration**

1. **Google Civic Service** (ZIP → District)
   ```javascript
   const civicResponse = await fetch(
     `https://www.googleapis.com/civicinfo/v2/representatives?address=${zipCode}&key=${apiKey}`
   );
   ```

2. **Congress.gov Service** (District → Representatives)
   ```javascript
   const congressResponse = await fetch(
     `https://api.congress.gov/v3/member?currentMember=true&api_key=${apiKey}`
   );
   ```

3. **GovTrack Service** (Photos & Enhanced Data)
   ```javascript
   const govTrackPhoto = `https://www.govtrack.us/static/legislator-photos/${govtrackId}-200px.jpeg`;
   ```

### **Advantages of This Approach**

✅ **Official Data**: Congress.gov provides authoritative legislative data
✅ **ZIP Mapping**: Google Civic handles address → district conversion
✅ **Photo Coverage**: GovTrack has comprehensive photo library
✅ **Fallback Ready**: Our mock system handles API failures
✅ **Performance**: Caching reduces API calls

### **API Key Requirements**

1. **Google Civic Information API**
   - Free: 25,000 requests/day
   - Register at Google Cloud Console

2. **Congress.gov API**
   - Free: No stated limits
   - Register at api.data.gov

3. **GovTrack**
   - No API key required for basic usage
   - Photos publicly accessible

## **Migration Strategy**

### **Current State**
- 48 ZIP codes with mock data
- 30 real photos via direct GovTrack URLs
- Professional caching and performance monitoring

### **Target State**
- **Any US ZIP code supported**
- **Real congressional data** from official sources
- **Live updates** when representatives change
- **Fallback to enhanced mock data**

### **Implementation Steps**

1. **Create API service layer**
   - Google Civic integration
   - Congress.gov integration
   - GovTrack photo service

2. **Implement fallback chain**
   - Live APIs → Enhanced mock data → Generic fallback

3. **Add data validation**
   - Verify API response formats
   - Handle rate limiting gracefully
   - Cache for optimal performance

4. **Update frontend**
   - Handle loading states
   - Display data source attribution
   - Graceful error handling

## **Expected Outcomes**

### **Coverage**
- From **48 ZIP codes** → **All US ZIP codes**
- From **17 states** → **All 50 states + territories**
- From **mock data** → **Real congressional data**

### **Data Quality**
- **Current committee assignments**
- **Real contact information**
- **Official photos when available**
- **Live legislative activity**

### **Performance**
- **Cached responses** for popular ZIP codes
- **< 500ms average response time**
- **Graceful degradation** on API failures
- **Comprehensive error handling**

## **Next Steps**

1. **Get API Keys**
   - Register for Google Civic Information API
   - Register for Congress.gov API

2. **Build Integration Services**
   - ZIP → District mapping service
   - Congressional data retrieval service
   - Enhanced photo service

3. **Update Architecture**
   - Modify congressional-service.js
   - Add new API integration layers
   - Enhance caching for API responses

4. **Test & Validate**
   - Test with various ZIP codes
   - Validate data accuracy
   - Ensure fallback reliability

**This hybrid approach gives us the best of all worlds: official data, comprehensive coverage, and reliable fallbacks!**