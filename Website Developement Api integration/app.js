// Main Application Logic

let currentPage = {  // This tracks the current page with categories 
    movies: 1,
    tv: 1,
    search: 1
};


// Track previous page for back button
let previousPageState = null;

// this function retrieves the wishlist from localStorage
function getWishlist() {
    const wishlist = localStorage.getItem('movieWishlist');
    return wishlist ? JSON.parse(wishlist) : [];
}

// this function saves the wishlist to localStorage
function saveWishlist(wishlist) {
    localStorage.setItem('movieWishlist', JSON.stringify(wishlist));
}

// Adding itens to wishlist and checking if already exists
function addToWishlist(movie) {
    const wishlist = getWishlist();
    // Check if already in wishlist
    if (!wishlist.find(item => item.id === movie.id && item.type === movie.type)) {
        wishlist.push(movie);
        saveWishlist(wishlist);
        return true;
    }
    return false;
}

// this function removes an item from the wishlist
function removeFromWishlist(movieId, type) {
    const wishlist = getWishlist();
    const filtered = wishlist.filter(item => !(item.id === movieId && item.type === type));
    saveWishlist(filtered);
    return filtered.length !== wishlist.length;
}

// this function checks if a movie is already in the wishlist
function isInWishlist(movieId, type) {
    const wishlist = getWishlist();
    return wishlist.some(item => item.id === movieId && item.type === type);
}

// This function saves the current page state to return to it when you press back
function saveCurrentPage(page, data = {}) {
    const pageState = {
        page: page,
        data: data,
        timestamp: Date.now()
    };
    sessionStorage.setItem('currentPage', JSON.stringify(pageState));
}

// This function restores the saved page state when you press back
function restorePageState() {
    const savedState = sessionStorage.getItem('currentPage');
    if (savedState) {
        try {
            const state = JSON.parse(savedState);
            // Restore page if saved within last hour
            if (Date.now() - state.timestamp < 3600000) {
                return state;
            }
        } catch (e) {
            console.error('Error restoring page state:', e);
        }
    }
    return null;
}

// initializing the app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // Checking if API keys are configured
    if (CONFIG.TMDB_API_KEY === null) {
        showError('Put the TMDB API key in config.js');
        return;
    }

    // Setting up event listeners
    setupEventListeners();

    // Loading the genres
    await loadGenres();

    // This function restores the saved page state when you press back
    const savedState = restorePageState();
    if (savedState) {
        await restorePage(savedState);
    } else {
        // Load home page 
        await loadHomePage();
    }
}

async function restorePage(state) {
    const { page, data } = state;
    
    switch (page) {
        case 'home':
            await loadHomePage();
            break;
        case 'movies':
            if (data.page) currentPage.movies = data.page;
            if (data.genre) document.getElementById('genreFilter').value = data.genre;
            if (data.sort) document.getElementById('sortFilter').value = data.sort;
            await loadMoviesPage();
            break;
        case 'tv':
            if (data.page) currentPage.tv = data.page;
            if (data.genre) document.getElementById('tvGenreFilter').value = data.genre;
            if (data.sort) document.getElementById('tvSortFilter').value = data.sort;
            await loadTVPage();
            break;
        case 'search':
            if (data.query) {
                document.getElementById('searchInput').value = data.query;
                await handleSearch();
            }
            break;
        case 'detail':
            if (data.id && data.type) {
                await showMovieDetails(data.id, data.type);
            }
            break;
        case 'wishlist':
            loadWishlistPage();
            break;
        default:
            await loadHomePage();
    }
}

function setupEventListeners() {
    // This handles the navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            if (page === 'wishlist') {
                loadWishlistPage();
            } else {
                showPage(page);
            }
        });
    });

    // This function handles the search
    document.getElementById('searchBtn').addEventListener('click', handleSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });

    // This handles pagination (Previous and Next buttons)
    document.getElementById('prevPage').addEventListener('click', () => {
        if (currentPage.movies > 1) {
            currentPage.movies--;
            loadMoviesPage();
        }
    });

    document.getElementById('nextPage').addEventListener('click', () => {
        currentPage.movies++;
        loadMoviesPage();
    });

    document.getElementById('tvPrevPage').addEventListener('click', () => {
        if (currentPage.tv > 1) {
            currentPage.tv--;
            loadTVPage();
        }
    });

    document.getElementById('tvNextPage').addEventListener('click', () => {
        currentPage.tv++;
        loadTVPage();
    });

    // This handles the sort and filter changes
    document.getElementById('genreFilter').addEventListener('change', () => {
        currentPage.movies = 1;
        loadMoviesPage();
    });

    document.getElementById('sortFilter').addEventListener('change', () => {
        currentPage.movies = 1;
        loadMoviesPage();
    });

    document.getElementById('tvGenreFilter').addEventListener('change', () => {
        currentPage.tv = 1;
        loadTVPage();
    });

    document.getElementById('tvSortFilter').addEventListener('change', () => {
        currentPage.tv = 1;
        loadTVPage();
    });

    // This is the function for the back button
    document.getElementById('backBtn').addEventListener('click', () => {
        // Use previous page state if available, otherwise use saved state
        if (previousPageState) {
            restorePage(previousPageState);
            previousPageState = null; // Clearing the pagestate once the back button has been used
        } else {
            const savedState = restorePageState();
            if (savedState && savedState.page !== 'detail') {
                restorePage(savedState);
            } else {
                showPage('home');
            }
        }
    });
}

// This function loads the genres from TMDB and the filter dropdowns
async function loadGenres() {
    try {
        const [movieGenres, tvGenres] = await Promise.all([
            tmdbAPI.getMovieGenres(),
            tmdbAPI.getTVGenres()
        ]);

        // Loading the genre filters
        const movieGenreFilter = document.getElementById('genreFilter');
        const tvGenreFilter = document.getElementById('tvGenreFilter');
        
        movieGenres.genres.forEach(genre => {  
            const option = document.createElement('option');
            option.value = genre.id;
            option.textContent = genre.name;
            movieGenreFilter.appendChild(option);
        });

        tvGenres.genres.forEach(genre => {
            const option = document.createElement('option');
            option.value = genre.id;
            option.textContent = genre.name;
            tvGenreFilter.appendChild(option);
        });
    } catch (error) {
        console.error('Failed to load genres:', error);
    }
}

// This function loads the home page with trending, popular, and top rated movies
async function loadHomePage() {
    showLoading(true);
    showPage('home');
    try {
        const [trending, popular, topRated] = await Promise.all([
            tmdbAPI.getTrendingMovies(),
            tmdbAPI.getPopularMovies(1),
            tmdbAPI.getTopRatedMovies(1)
        ]);

        displayMovies(trending.results.slice(0, 10), 'trendingMovies', 'movie', true);
        displayMovies(popular.results.slice(0, 10), 'popularMovies', 'movie', true);
        
        // this function sorts top rated by weighted rating
        const topRatedSorted = tmdbAPI.sortByWeightedRating(topRated.results);
        displayMovies(topRatedSorted.slice(0, 10), 'topRatedMovies', 'movie', true);
    } catch (error) {
        showError('Failed to load movies. Please check your API key.');
    } finally {
        showLoading(false);
    }
}

// This function loads the movies page with filters and sorting
async function loadMoviesPage() {
    showLoading(true);
    const genreId = document.getElementById('genreFilter').value;
    const sortBy = document.getElementById('sortFilter').value;
    showPage('movies');
    try {
        let data = await tmdbAPI.getMovies(currentPage.movies, genreId, sortBy);
        let results = data.results;
        
        // applying weighted rating when you sort by the filters
        if (sortBy === 'vote_average.desc' && genreId) {
            results = tmdbAPI.sortByWeightedRating(results);
        }
        // Otherwise TMDB's top_rated is already weighted
        
        displayMovies(results, 'moviesList', 'movie', true);
        
        // updating the pages
        document.getElementById('currentPage').textContent = `Page ${currentPage.movies}`;
        document.getElementById('prevPage').disabled = currentPage.movies === 1;
        document.getElementById('nextPage').disabled = currentPage.movies >= data.total_pages;
    } catch (error) {
        showError('Failed to load movies.');
    } finally {
        showLoading(false);
    }
}

// This function loads the TV shows page with filters and sorting
async function loadTVPage() {
    showLoading(true);
    const genreId = document.getElementById('tvGenreFilter').value;
    const sortBy = document.getElementById('tvSortFilter').value;
    showPage('tv');
    try {
        let data = await tmdbAPI.getTVShows(currentPage.tv, genreId, sortBy);
        let results = data.results;
        
        if (sortBy === 'vote_average.desc' && genreId) {
            results = tmdbAPI.sortByWeightedRating(results);
        }
        
        displayMovies(results, 'tvShowsList', 'tv', true);
        
        document.getElementById('tvCurrentPage').textContent = `Page ${currentPage.tv}`;
        document.getElementById('tvPrevPage').disabled = currentPage.tv === 1;
        document.getElementById('tvNextPage').disabled = currentPage.tv >= data.total_pages;
    } catch (error) {
        showError('Failed to load TV shows.');
    } finally {
        showLoading(false);
    }
}

// this function handles the search functionality
async function handleSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;

    showLoading(true);
    showPage('search');
    try {
        const data = await tmdbAPI.search(query);
        displayMovies(data.results, 'searchResults', 'mixed', true);
    } catch (error) {
        showError('Search failed.');
    } finally {
        showLoading(false);
    }
}

// this function displays a list of movies or TV shows in a given container
function displayMovies(movies, containerId, type = 'movie', showWishlistBtn = true) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    if (!movies || movies.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1;">No results found.</p>';
        return;
    }

    movies.forEach(item => {
        // Skiping the item if it doesn't have required properties
        if (!item.poster_path && !item.backdrop_path) return;

        const card = document.createElement('div');
        card.className = 'movie-card';
        
        const mediaType = item.media_type || type;
        const id = item.id;
        const title = item.title || item.name;
        const releaseDate = item.release_date || item.first_air_date;
        const rating = item.vote_average;
        const inWishlist = isInWishlist(id, mediaType);

        card.innerHTML = `
            <div class="movie-poster-container">
                <img src="${tmdbAPI.getImageURL(item.poster_path)}" alt="${title}" class="movie-poster" onerror="this.src='https://via.placeholder.com/500x750?text=No+Image'">
                ${showWishlistBtn ? `<button class="wishlist-btn ${inWishlist ? 'in-wishlist' : ''}" data-id="${id}" data-type="${mediaType}" data-title="${title.replace(/"/g, '&quot;')}" data-poster="${item.poster_path || ''}" data-rating="${rating}" data-date="${releaseDate || ''}">
                    <span class="wishlist-icon">${inWishlist ? '❤️' : '🤍'}</span>
                </button>` : ''}
            </div>
            <div class="movie-info">
                <h3 class="movie-title">${title}</h3>
                <div class="movie-meta">
                    <span class="movie-rating">
                        <span class="rating-star">★</span>
                        ${tmdbAPI.formatRating(rating)}
                    </span>
                    <span class="movie-year">${tmdbAPI.formatDate(releaseDate)}</span>
                </div>
            </div>
        `;

        // Adding click handler to the item card 
        const posterContainer = card.querySelector('.movie-poster-container');
        const poster = card.querySelector('.movie-poster');
        poster.addEventListener('click', (e) => {
            if (e.target !== card.querySelector('.wishlist-btn')) {
                showMovieDetails(id, mediaType);
            }
        });

        // this function handles the wishlist button click
        if (showWishlistBtn) {
            const wishlistBtn = card.querySelector('.wishlist-btn');
            wishlistBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleWishlist(wishlistBtn, id, mediaType, title, item.poster_path, rating, releaseDate);
            });
        }

        container.appendChild(card);
    });
}

// this function toggles the wishlist status of a movie
function toggleWishlist(button, id, type, title, poster, rating, date) {
    const inWishlist = isInWishlist(id, type);
    
    if (inWishlist) {
        removeFromWishlist(id, type);
        button.classList.remove('in-wishlist');
        button.querySelector('.wishlist-icon').textContent = '🤍';
    } else {
        const movie = {
            id: id,
            type: type,
            title: title,
            poster_path: poster,
            vote_average: rating,
            release_date: date || (type === 'tv' ? '' : ''),
            first_air_date: type === 'tv' ? date : ''
        };
        addToWishlist(movie);
        button.classList.add('in-wishlist');
        button.querySelector('.wishlist-icon').textContent = '❤️';
    }
    
    // Updating the wishlist page if it's currently visible
    if (document.getElementById('wishlistPage').classList.contains('active')) {
        loadWishlistPage();
    }
}

// this function loads and displays the wishlist page
function loadWishlistPage() {
    showPage('wishlist');
    const wishlist = getWishlist();
    const container = document.getElementById('wishlistContent');
    const emptyState = document.getElementById('emptyWishlist');
    
    if (wishlist.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        displayMovies(wishlist, 'wishlistContent', 'mixed', true);
    }
}

// this function shows the movie details page
async function showMovieDetails(id, type = 'movie') {
    showLoading(true);
    showPage('detail');
    saveCurrentPage('detail', { id, type });
    
    try {
        const details = type === 'tv' 
            ? await tmdbAPI.getTVDetails(id)
            : await tmdbAPI.getMovieDetails(id);

        // Loading streaming availability
        let streamingSources = [];
        if (CONFIG.WATCHMODE_API_KEY && CONFIG.WATCHMODE_API_KEY !== 'YOUR_WATCHMODE_API_KEY_HERE') {
            try {
                console.log('Fetching streaming availability for:', id, type);
                const watchmodeData = await watchmodeAPI.searchByTMDBId(id, type);
                const rawSources = watchmodeData.sources || [];
                // removing the duplicate sources
                streamingSources = watchmodeAPI.deduplicateSources(rawSources);
                console.log('Streaming sources found:', streamingSources.length);
            } catch (error) {
                console.error('WatchMode API error:', error);
                console.error('Error stack:', error.stack);
            }
        } else {
            console.log('WatchMode API key not configured');
        }

        displayMovieDetails(details, type, streamingSources, id);
    } catch (error) {
        showError('Failed to load movie details.');
    } finally {
        showLoading(false);
    }
}

// this function loads and displays the movie details in the detail page
function displayMovieDetails(details, type, streamingSources, tmdbId) {
    const container = document.getElementById('movieDetails'); 
    const title = details.title || details.name;
    const releaseDate = details.release_date || details.first_air_date;
    const rating = details.vote_average;
    const overview = details.overview;
    const genres = details.genres || [];
    const posterPath = details.poster_path || details.backdrop_path;
    const inWishlist = isInWishlist(tmdbId, type);

    const genresHTML = genres.map(genre => 
        `<span class="genre-tag">${genre.name}</span>`
    ).join('');

    const streamingHTML = streamingSources.length > 0
        ? `
            <div class="streaming-section">
                <h3 class="streaming-title">Where to Watch</h3>
                <div class="streaming-grid">
                    ${streamingSources.map(source => {
                        const platformName = source.name;
                        const streamingUrl = watchmodeAPI.getStreamingUrl(platformName, title, tmdbId);
                        const icon = watchmodeAPI.getPlatformIcon(platformName);
                        return `
                            <a href="${streamingUrl}" target="_blank" rel="noopener noreferrer" class="streaming-card-link">
                                <div class="streaming-card">
                                    <div class="streaming-icon">${icon}</div>
                                    <div class="streaming-name">${platformName}</div>
                                    <div class="streaming-type">${source.type}</div>
                                </div>
                            </a>
                        `;
                    }).join('')}
                </div>
            </div>
        `
        : '<div class="no-streaming">Streaming availability information not available.</div>';

    container.innerHTML = `
        <div class="movie-detail-header">
            <div class="movie-detail-poster">
                <img src="${tmdbAPI.getImageURL(posterPath)}" alt="${title}" onerror="this.src='https://via.placeholder.com/500x750?text=No+Image'">
            </div>
            <div class="movie-detail-info">
                <div class="movie-detail-title-row">
                    <h1 class="movie-detail-title">${title}</h1>
                    <button class="wishlist-btn-detail ${inWishlist ? 'in-wishlist' : ''}" data-id="${tmdbId}" data-type="${type}" data-title="${title.replace(/"/g, '&quot;')}" data-poster="${posterPath || ''}" data-rating="${rating}" data-date="${releaseDate || ''}">
                        <span class="wishlist-icon">${inWishlist ? '❤️' : '🤍'}</span>
                        <span class="wishlist-text">${inWishlist ? 'In Wishlist' : 'Add to Wishlist'}</span>
                    </button>
                </div>
                <div class="movie-detail-meta">
                    <span class="movie-detail-rating">
                        <span class="rating-star">★</span>
                        ${tmdbAPI.formatRating(rating)} / 10
                    </span>
                    <span>•</span>
                    <span>${tmdbAPI.formatDate(releaseDate)}</span>
                    ${details.runtime ? `<span>•</span><span>${details.runtime} min</span>` : ''}
                    ${details.number_of_seasons ? `<span>•</span><span>${details.number_of_seasons} Seasons</span>` : ''}
                </div>
                <div class="movie-detail-genres">
                    ${genresHTML}
                </div>
                <p class="movie-detail-overview">${overview || 'No overview available.'}</p>
            </div>
        </div>
        <div class="movie-detail-body">
            ${streamingHTML}
        </div>
    `;

    // This function handles the wishlist button in the movie detail page
    const wishlistBtn = container.querySelector('.wishlist-btn-detail');
    if (wishlistBtn) {
        wishlistBtn.addEventListener('click', () => {
            const movie = {
                id: tmdbId,
                type: type,
                title: title,
                poster_path: posterPath,
                vote_average: rating,
                release_date: releaseDate || (type === 'tv' ? '' : ''),
                first_air_date: type === 'tv' ? releaseDate : ''
            };
            toggleWishlistDetail(wishlistBtn, movie);
        });
    }
}

// this function toggles the wishlist status from the detail page
function toggleWishlistDetail(button, movie) {
    const inWishlist = isInWishlist(movie.id, movie.type);
    
    if (inWishlist) {
        removeFromWishlist(movie.id, movie.type);
        button.classList.remove('in-wishlist');
        button.querySelector('.wishlist-icon').textContent = '🤍';
        button.querySelector('.wishlist-text').textContent = 'Add to Wishlist';
    } else {
        addToWishlist(movie);
        button.classList.add('in-wishlist');
        button.querySelector('.wishlist-icon').textContent = '❤️';
        button.querySelector('.wishlist-text').textContent = 'In Wishlist';
    }
    
    // Updating the wishlist page if it's currently visible
    if (document.getElementById('wishlistPage').classList.contains('active')) {
        loadWishlistPage();
    }
}

// this function shows the specified page and manages navigation state
function showPage(pageName, saveState = true) {
    // Saving current page as previous before navigating to detail page so you can return to it when you press the back button 
    if (pageName === 'detail') {
        const currentActivePage = document.querySelector('.page.active');
        if (currentActivePage) {
            const currentPageId = currentActivePage.id;
            const pageNameMap = {
                'homePage': 'home',
                'moviesPage': 'movies',
                'tvPage': 'tv',
                'searchPage': 'search',
                'wishlistPage': 'wishlist'
            };
            const currentPageName = pageNameMap[currentPageId];
            if (currentPageName) {
                const stateData = {};
                switch (currentPageName) {
                    case 'movies':
                        stateData.page = currentPage.movies;
                        stateData.genre = document.getElementById('genreFilter').value;
                        stateData.sort = document.getElementById('sortFilter').value;
                        break;
                    case 'tv':
                        stateData.page = currentPage.tv;
                        stateData.genre = document.getElementById('tvGenreFilter').value;
                        stateData.sort = document.getElementById('tvSortFilter').value;
                        break;
                    case 'search':
                        stateData.query = document.getElementById('searchInput').value;
                        break;
                }
                previousPageState = {
                    page: currentPageName,
                    data: stateData
                };
            }
        }
    }
    
    // Hiding all the pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Showing the selected page
    const pageMap = {
        'home': 'homePage',
        'movies': 'moviesPage',
        'tv': 'tvPage',
        'search': 'searchPage',
        'detail': 'detailPage',
        'wishlist': 'wishlistPage'
    };
    
    // Activating the selected page
    const pageId = pageMap[pageName];
    if (pageId) {
        document.getElementById(pageId).classList.add('active');
    }

    // Updating the nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageName) {
            link.classList.add('active');
        }
    });

    // Saving the current page state for back navigation
    if (saveState && pageName !== 'detail') {
        const stateData = {};
        switch (pageName) {
            case 'movies':
                stateData.page = currentPage.movies;
                stateData.genre = document.getElementById('genreFilter').value;
                stateData.sort = document.getElementById('sortFilter').value;
                break;
            case 'tv':
                stateData.page = currentPage.tv;
                stateData.genre = document.getElementById('tvGenreFilter').value;
                stateData.sort = document.getElementById('tvSortFilter').value;
                break;
            case 'search':
                stateData.query = document.getElementById('searchInput').value;
                break;
        }
        saveCurrentPage(pageName, stateData);
    }
}

// this function shows or hides the loading spinner
function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.classList.add('active');
    } else {
        spinner.classList.remove('active');
    }
}

// this function shows an error message to the user
function showError(message) {
    alert(message);
    console.error(message);
}