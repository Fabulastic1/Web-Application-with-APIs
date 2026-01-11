class TMDBAPI {
    constructor() {
        this.baseURL = CONFIG.TMDB_BASE_URL;
        this.apiKey = CONFIG.TMDB_API_KEY;
        this.imageBaseURL = CONFIG.TMDB_IMAGE_BASE_URL;
    }

    async makeRequest(endpoint) {
        try {
            const url = `${this.baseURL}${endpoint}${endpoint.includes('?') ? '&' : '?'}api_key=${this.apiKey}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`TMDB API error: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('TMDB API request failed:', error);
            throw error;
        }
    }

    async getTrendingMovies() {
        return this.makeRequest('/trending/movie/week');
    }

    async getPopularMovies(page = 1) {
        return this.makeRequest(`/movie/popular?page=${page}`);
    }

    async getTopRatedMovies(page = 1) {
        return this.makeRequest(`/movie/top_rated?page=${page}`);
    }

    async getMovies(page = 1, genreId = '', sortBy = 'popularity.desc') {
        if (sortBy === 'vote_average.desc') {
            if (genreId) {
                let endpoint = `/discover/movie?page=${page}&sort_by=vote_average.desc&vote_count.gte=500`;
                endpoint += `&with_genres=${genreId}`;
                return this.makeRequest(endpoint);
            } else {
                return this.makeRequest(`/movie/top_rated?page=${page}`);
            }
        }
        
        let endpoint = `/discover/movie?page=${page}&sort_by=${sortBy}`;
        if (genreId) {
            endpoint += `&with_genres=${genreId}`;
        }
        return this.makeRequest(endpoint);
    }

    async getTVShows(page = 1, genreId = '', sortBy = 'popularity.desc') {
        if (sortBy === 'vote_average.desc') {
            if (genreId) {
                let endpoint = `/discover/tv?page=${page}&sort_by=vote_average.desc&vote_count.gte=500`;
                endpoint += `&with_genres=${genreId}`;
                return this.makeRequest(endpoint);
            } else {
                return this.makeRequest(`/tv/top_rated?page=${page}`);
            }
        }
        
        let endpoint = `/discover/tv?page=${page}&sort_by=${sortBy}`;
        if (genreId) {
            endpoint += `&with_genres=${genreId}`;
        }
        return this.makeRequest(endpoint);
    }

    async getMovieDetails(movieId) {
        return this.makeRequest(`/movie/${movieId}`);
    }

    async getTVDetails(tvId) {
        return this.makeRequest(`/tv/${tvId}`);
    }

    async search(query, page = 1) {
        return this.makeRequest(`/search/multi?query=${encodeURIComponent(query)}&page=${page}`);
    }

    async getMovieGenres() {
        return this.makeRequest('/genre/movie/list');
    }

    async getTVGenres() {
        return this.makeRequest('/genre/tv/list');
    }

    getImageURL(path) {
        if (!path) {
            return 'https://via.placeholder.com/500x750?text=No+Image';
        }
        return `${this.imageBaseURL}${path}`;
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.getFullYear();
    }

    formatRating(rating) {
        if (!rating) return '0.0';
        return rating.toFixed(1);
    }

    calculateWeightedRating(voteAverage, voteCount, minVotes = 500, meanVote = 6.5) {
        if (!voteCount || voteCount === 0) return 0;
        
        const v = voteCount;
        const m = minVotes;
        const R = voteAverage;
        const C = meanVote;
        
        const weightedScore = (v / (v + m)) * R + (m / (v + m)) * C;
        return weightedScore;
    }

    sortByWeightedRating(movies, minVotes = 500, meanVote = 6.5) {
        const validMovies = movies.filter(m => (m.vote_count || 0) >= minVotes);
        
        if (validMovies.length > 0) {
            const sum = validMovies.reduce((acc, m) => acc + (m.vote_average || 0), 0);
            meanVote = sum / validMovies.length;
        }
        
        return movies.map(movie => ({
            ...movie,
            weighted_rating: this.calculateWeightedRating(
                movie.vote_average || 0,
                movie.vote_count || 0,
                minVotes,
                meanVote
            )
        })).sort((a, b) => b.weighted_rating - a.weighted_rating);
    }
}

const tmdbAPI = new TMDBAPI();
