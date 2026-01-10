# Environment Variables

This document describes all environment variables used by the application.

## Server Configuration

### `PORT` (Optional)
- **Default**: `5000`
- **Description**: Port number for the server to listen on
- **Example**: `PORT=5000`

### `NODE_ENV` (Required for Production)
- **Default**: `development`
- **Description**: Environment mode (`development` or `production`)
- **Example**: `NODE_ENV=production`

### `SESSION_SECRET` (Required for Production)
- **Default**: `inventory-dev-secret-key` (development only)
- **Description**: Secret key for encrypting session cookies. Generate a secure random string for production.
- **Example**: `SESSION_SECRET=your-secure-random-string-here`
- **Note**: In production, use a long, random, and unique string. Never commit this value.

### `DATA_DIR` (Optional)
- **Default**: `./data`
- **Description**: Directory path for storing persistent data files (SQLite databases, JSON files)
- **Example**: `DATA_DIR=/data`

## Word API Configuration

### `WORDS_API_KEY` (Optional)
- **Description**: API key for WordsAPI (RapidAPI) to fetch word lists for word-based games (Wordle, Crossword, Word Search)
- **Where to get**: https://rapidapi.com/dpventures/api/wordsapi/
- **Example**: `WORDS_API_KEY=your-rapidapi-key-here`
- **Note**: 
  - If not provided, the app will use a free public API (Random Words API) which doesn't require authentication
  - The free API works but may have rate limits and less reliable word lists
  - For production use, consider getting a WordsAPI key for better reliability and word quality

## OAuth Configuration (If using Google OAuth)

### `GOOGLE_CLIENT_ID` (Optional)
- **Description**: Google OAuth Client ID
- **Example**: `GOOGLE_CLIENT_ID=your-google-client-id`

### `GOOGLE_CLIENT_SECRET` (Optional)
- **Description**: Google OAuth Client Secret
- **Example**: `GOOGLE_CLIENT_SECRET=your-google-client-secret`

### `FRONTEND_URL` (Optional)
- **Description**: Frontend URL for OAuth redirects
- **Example**: `FRONTEND_URL=https://your-domain.com`

## Local Development Setup

For local development, create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development
SESSION_SECRET=your-dev-secret-key
WORDS_API_KEY=your-rapidapi-key-here  # Optional
```

**Important**: The `.env` file is gitignored and should never be committed to version control.

## Production Deployment (Render)

When deploying to Render or similar platforms, set environment variables through the platform's dashboard or configuration file. See `render.yaml` for Render-specific configuration.
