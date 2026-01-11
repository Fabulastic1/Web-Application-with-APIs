// WatchMode API Functions

// Configuration
class WatchModeAPI {
    constructor() {
        this.baseURL = CONFIG.WATCHMODE_BASE_URL;
        this.apiKey = CONFIG.WATCHMODE_API_KEY;
    }

    async makeRequest(endpoint) {
        try {
            const url = `${this.baseURL}${endpoint}${endpoint.includes('?') ? '&' : '?'}apiKey=${this.apiKey}`;
            console.log('WatchMode API request URL:', url);
            const response = await fetch(url);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('WatchMode API error response:', response.status, errorText);
                throw new Error(`WatchMode API error: ${response.status} - ${errorText}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('WatchMode API request failed:', error);
            throw error;
        }
    }

    // Searching for titles by TMDB ID
    async searchByTMDBId(tmdbId, type = 'movie') {
        try {
            const searchField = type === 'movie' ? 'tmdb_movie_id' : 'tmdb_tv_id';
            const searchResponse = await this.makeRequest(`/search/?search_field=${searchField}&search_value=${tmdbId}`);
            
            console.log('WatchMode search response:', searchResponse);
            
            // Checking different possible response formats
            let titleResults = [];
            if (searchResponse.title_results) {
                titleResults = searchResponse.title_results;
            } else if (Array.isArray(searchResponse)) {
                titleResults = searchResponse;
            } else if (searchResponse.results) {
                titleResults = searchResponse.results;
            }
            
            // if it found results, get sources
            if (titleResults && titleResults.length > 0) {
                const watchmodeId = titleResults[0].id;
                console.log('Found WatchMode ID:', watchmodeId);
                const sourcesResponse = await this.makeRequest(`/title/${watchmodeId}/sources/`);
                console.log('WatchMode sources response:', sourcesResponse);
                
                // Formatting the sources response
                if (sourcesResponse.sources) {
                    return sourcesResponse;
                } else if (Array.isArray(sourcesResponse)) {
                    return { sources: sourcesResponse };
                } else {
                    return { sources: [] };
                }
            }
            
            console.log('No WatchMode results found for TMDB ID:', tmdbId);
            return { sources: [] };
        } catch (error) {
            console.error('WatchMode search failed:', error);
            console.error('Error details:', error.message);
            // Returning null if response is empty 
            return { sources: [] };
        }
    }

    // Format the names 
    formatSourceName(source) {
        const sourceName = source.name || source.source_name || source.platform || 'Unknown';
        
        const nameMap = {
            'netflix': 'Netflix',
            'amazon_prime': 'Amazon Prime',
            'amazon_prime_video': 'Amazon Prime',
            'disney_plus': 'Disney+',
            'disneyplus': 'Disney+',
            'hulu': 'Hulu',
            'hbo_max': 'HBO Max',
            'hbo': 'HBO Max',
            'paramount_plus': 'Paramount+',
            'paramountplus': 'Paramount+',
            'peacock': 'Peacock',
            'apple_tv': 'Apple TV+',
            'appletv': 'Apple TV+',
            'showtime': 'Showtime',
            'starz': 'Starz',
            'crunchyroll': 'Crunchyroll',
            'discovery_plus': 'Discovery+',
            'discoveryplus': 'Discovery+',
            'espn_plus': 'ESPN+',
            'espnplus': 'ESPN+',
            'fubo_tv': 'FuboTV',
            'fubotv': 'FuboTV',
            'youtube': 'YouTube',
            'youtube_premium': 'YouTube Premium'
        };
        
        const lowerName = sourceName.toLowerCase().replace(/\s+/g, '_');
        return nameMap[lowerName] || nameMap[sourceName.toLowerCase()] || sourceName;
    }

    // Formatting the type of source 
    formatSourceType(source) {
        const sourceType = source.type || source.source_type || source.purchase_type || 'Unknown';
        
        const typeMap = {
            'free': 'Free',
            'subscription': 'Subscription',
            'rent': 'Rent',
            'rental': 'Rent',
            'buy': 'Buy',
            'purchase': 'Buy'
        };
        
        const lowerType = sourceType.toLowerCase();
        return typeMap[lowerType] || sourceType;
    }

    // Loading platform icons
    getPlatformIcon(platformName) {
        // Mapping platform names to their domain names for loading logos
        const domainMap = {
            'Netflix': 'netflix.com',
            'Amazon Prime': 'primevideo.com',
            'Disney+': 'disneyplus.com',
            'Hulu': 'hulu.com',
            'HBO Max': 'hbomax.com',
            'Paramount+': 'paramountplus.com',
            'Peacock': 'peacocktv.com',
            'Apple TV+': 'tv.apple.com',
            'Showtime': 'sho.com',
            'Starz': 'starz.com',
            'Crunchyroll': 'crunchyroll.com',
            'Discovery+': 'discoveryplus.com',
            'ESPN+': 'espn.com',
            'FuboTV': 'fubo.tv',
            'YouTube': 'youtube.com',
            'YouTube Premium': 'youtube.com'
        };
        
        const domain = domainMap[platformName];
        
        if (domain) {
            // Using Clearbit Logo API to load logos 
            return `<img src="https://logo.clearbit.com/${domain}" alt="${platformName}" class="platform-logo" onerror="this.onerror=null; this.src='https://www.google.com/s2/favicons?domain=${domain}&sz=128';" />`;
        }
        
        // Using generic logos if specific logo is not found
        return `<div class="platform-logo-fallback">${platformName.charAt(0)}</div>`;
    }

    // Fetching streaming URLs
    getStreamingUrl(platformName, movieTitle, tmdbId) {
        const encodedTitle = encodeURIComponent(movieTitle);
        const urlMap = {
            'Netflix': `https://www.netflix.com/search?q=${encodedTitle}`,
            'Amazon Prime': `https://www.amazon.com/s?k=${encodedTitle}&i=prime-instant-video`,
            'Disney+': `https://www.disneyplus.com/search?q=${encodedTitle}`,
            'Hulu': `https://www.hulu.com/search?q=${encodedTitle}`,
            'HBO Max': `https://www.hbomax.com/search?q=${encodedTitle}`,
            'Paramount+': `https://www.paramountplus.com/search?q=${encodedTitle}`,
            'Peacock': `https://www.peacocktv.com/search?q=${encodedTitle}`,
            'Apple TV+': `https://tv.apple.com/search?term=${encodedTitle}`,
            'Showtime': `https://www.sho.com/search?q=${encodedTitle}`,
            'Starz': `https://www.starz.com/us/en/search?q=${encodedTitle}`,
            'Crunchyroll': `https://www.crunchyroll.com/search?q=${encodedTitle}`,
            'Discovery+': `https://www.discoveryplus.com/search?q=${encodedTitle}`,
            'ESPN+': `https://www.espn.com/watch/search?q=${encodedTitle}`,
            'FuboTV': `https://www.fubo.tv/search?q=${encodedTitle}`,
            'YouTube': `https://www.youtube.com/results?search_query=${encodedTitle}`,
            'YouTube Premium': `https://www.youtube.com/results?search_query=${encodedTitle}`
        };
        
        return urlMap[platformName] || `https://www.google.com/search?q=${encodedTitle}+streaming`;
    }

    // Removing duplicate sources
    deduplicateSources(sources) {
        const platformMap = new Map();
        
        sources.forEach(source => {
            const platformName = this.formatSourceName(source);
            const sourceType = this.formatSourceType(source);
            
            // If platform is not already added, add it
            if (!platformMap.has(platformName)) {
                platformMap.set(platformName, {
                    name: platformName,
                    type: sourceType,
                    originalSource: source
                });
            } else {
                const existing = platformMap.get(platformName);
                // Prioritizing subscription over rent/buy
                const typePriority = { 'Subscription': 3, 'Free': 2, 'Rent': 1, 'Buy': 0 };
                if (typePriority[sourceType] > typePriority[existing.type]) {
                    existing.type = sourceType;
                    existing.originalSource = source;
                }
            }
        });
        
        return Array.from(platformMap.values());
    }
}

// Creating a global instance
const watchmodeAPI = new WatchModeAPI();