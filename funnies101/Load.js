document.addEventListener('DOMContentLoaded', function () {
    let movies = []; // Holds movies
    let currentIndex = 0;
    const moviesPerPage = 50;

    // Load movies from JSON and starts display
    function loadMovies() {
        fetch('/funnies/movies.json') // Movie file location
            .then(response => response.json())
            .then(data => {
                movies = data;
                displayMovies();
            })
            .catch(error => console.error('Error loading movies:', error));
    }

    // Display movies in the list
    function displayMovies() {
        const container = document.querySelector('.movie-list');
        for (let i = currentIndex; i < currentIndex + moviesPerPage && i < movies.length; i++) {
            const movie = movies[i];
            const movieElement = document.createElement('div');
            movieElement.className = 'movie-grid-row';
            movieElement.innerHTML = `
                <div>${movie.Name}</div>
                <div>${movie.Genre || 'N/A'}</div>
                <div>${movie.Date || 'N/A'}</div>
                <div>${movie.Ranking || 'N/A'}</div>
                <div>${movie['M/TV'] || 'N/A'}</div>
                <div>${movie[""] || 'No comment'}</div>`
                ;

             // Wrap the movieElement in a link if necessary i still don't really know what that means
         const linkElement = document.createElement('a');
            linkElement.href = `${movie.Name.trim().replace(/\s+/g, '').toLowerCase()}.html`; // Example: 'code8.html'
            linkElement.className = 'movie-grid-link';
            linkElement.appendChild(movieElement);
            container.appendChild(linkElement);
        }
        currentIndex += moviesPerPage;

        // Hide Load More button if all movies are displayed
        if (currentIndex >= movies.length) {
            document.getElementById('loadMoreButton').style.display = 'none';
        }
    }

    // Sees when the button is clicked
    document.getElementById('loadMoreButton').addEventListener('click', displayMovies);

    // Initial call to load movies
    loadMovies();
});