# Wishlist API Testing Guide

## Quick Debug Steps

### 1. Check if backend is running
```bash
curl http://localhost:4000/health
```

### 2. Test Authentication Token
First, get your auth token from browser console:
```javascript
console.log(localStorage.getItem('auth_token'))
```

### 3. Test Wishlist Endpoints

#### Get Wishlist (requires auth)
```bash
curl -X GET http://localhost:4000/api/wishlist \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Check if organization is in wishlist
```bash
curl -X GET http://localhost:4000/api/wishlist/check/ORGANIZATION_ID \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Add to Wishlist
```bash
curl -X POST http://localhost:4000/api/wishlist/add \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"organization_id": "ORGANIZATION_ID"}'
```

#### Remove from Wishlist
```bash
curl -X POST http://localhost:4000/api/wishlist/remove \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"organization_id": "ORGANIZATION_ID"}'
```

## Common Issues

### Issue 1: Empty Error Response `{}`
**Cause**: Authentication token is invalid or missing
**Fix**: 
1. Make sure you're logged in
2. Check `localStorage.getItem('auth_token')` exists
3. Token might be expired - try logging in again

### Issue 2: 401 Unauthorized
**Cause**: No token or invalid token
**Fix**: Log in again to get a fresh token

### Issue 3: 400 Bad Request
**Cause**: Missing or invalid organization_id
**Fix**: Make sure the organization_id is a valid MongoDB ObjectId

### Issue 4: 404 Not Found
**Cause**: Route not registered or organization doesn't exist
**Fix**: Check backend logs, ensure routes are loaded

## Frontend Debugging

Add this to your browser console to monitor requests:
```javascript
// Monitor all fetch requests
const originalFetch = window.fetch;
window.fetch = function(...args) {
    console.log('Fetch:', args);
    return originalFetch.apply(this, args)
        .then(response => {
            console.log('Response:', response.status, response);
            return response;
        });
};
```

## Expected Response Formats

### Success - Add to Wishlist
```json
{
  "message": "Added to wishlist",
  "wishlist": {
    "_id": "...",
    "user_id": "...",
    "items": [
      {
        "organization_id": { /* full org object */ },
        "added_at": "2025-01-01T00:00:00.000Z",
        "notes": ""
      }
    ]
  }
}
```

### Success - Check Wishlist
```json
{
  "in_wishlist": true
}
```

### Error - Not Authenticated
```json
{
  "error": "Unauthorized"
}
```

### Error - Already in Wishlist
```json
{
  "error": "Organization already in wishlist"
}
```


