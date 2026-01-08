# Google OAuth Setup Instructions

## Fixing "redirect_uri_mismatch" Error

The error occurs when the redirect URI in your Google Cloud Console doesn't match what your application is sending.

## Step 1: Check Your Current Redirect URI

Your application uses the following redirect URI:
- **Production**: `https://tools-ansu.onrender.com/auth/google/callback`
- **Local Development**: `http://localhost:5000/auth/google/callback` (or your local port)

## Step 2: Add Redirect URIs to Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (or create one if needed)
3. Navigate to **APIs & Services** → **Credentials**
4. Click on your OAuth 2.0 Client ID (or create one if you don't have it)
5. Under **Authorized redirect URIs**, add these **exact** URIs (one per line):
   ```
   https://tools-ansu.onrender.com/auth/google/callback
   http://localhost:5000/auth/google/callback
   ```
   **Important**: 
   - No trailing slashes
   - Exact match required (case-sensitive)
   - Include both production and local development URIs

6. Click **Save**

## Step 3: Verify Environment Variables

Make sure these are set in Render (Environment tab):
- `GOOGLE_CLIENT_ID`: Your Google Client ID
- `GOOGLE_CLIENT_SECRET`: Your Google Client Secret
- `FRONTEND_URL`: `https://tools-ansu.onrender.com` (no trailing slash)

## Step 4: Test

1. After saving in Google Cloud Console, wait 1-2 minutes for changes to propagate
2. Try signing in with Google again
3. Check server logs for the redirect URI being used (it will be logged)

## Common Issues

### Issue: Still getting redirect_uri_mismatch
- **Solution**: Double-check the URI in Google Cloud Console matches exactly (no trailing slash, correct protocol http/https)
- Check server logs to see what redirect URI is being sent

### Issue: Changes not taking effect
- **Solution**: Google OAuth changes can take 1-2 minutes to propagate. Wait and try again.

### Issue: Local development not working
- **Solution**: Make sure `http://localhost:5000/auth/google/callback` (or your port) is added to authorized redirect URIs

## Current Configuration

Based on your `render.yaml`:
- Production URL: `https://tools-ansu.onrender.com`
- Redirect URI: `https://tools-ansu.onrender.com/auth/google/callback`

Make sure this **exact** URI is in your Google Cloud Console authorized redirect URIs list.
