# 🔧 Wishlist Feature Troubleshooting

## ✅ What I Just Fixed

1. **Added detailed logging** to `WishlistButton.tsx`
2. **Better error handling** with user-friendly alerts
3. **Token validation** before API calls
4. **Restarted backend** to load latest routes

## 📝 How to Debug

### Step 1: Check Browser Console
Open your browser console (F12 or Cmd+Option+I) and look for:

**When you click the heart button**, you should see:
```
Wishlist action: {
  action: "add" or "remove",
  endpoint: "http://localhost:4000/api/wishlist/add",
  organizationId: "..."
}
Response status: 200
Wishlist updated successfully: {...}
```

**If you see errors**, they'll show:
- `"No auth token found"` → You need to log in
- `"Response status: 401"` → Token expired, log in again
- `"Response status: 400"` → Bad request, check the data
- `"Response status: 500"` → Backend error, check backend logs

### Step 2: Verify You're Logged In

In browser console, run:
```javascript
console.log('Token:', localStorage.getItem('auth_token'))
console.log('User:', JSON.parse(localStorage.getItem('user') || 'null'))
```

**Expected**: You should see a long token string
**If null**: You need to log in first!

### Step 3: Check Backend is Running

Open terminal and run:
```bash
curl http://localhost:4000/health
```

**Expected**: `{"status":"ok","timestamp":"..."}`
**If error**: Backend is not running, start it with `npm run dev`

### Step 4: Test Wishlist API Directly

Get an organization ID from the page (right-click any card, inspect, find the `_id`)

Then in browser console:
```javascript
fetch('http://localhost:4000/api/wishlist/add', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + localStorage.getItem('auth_token')
  },
  body: JSON.stringify({
    organization_id: 'YOUR_ORG_ID_HERE'
  })
})
.then(r => r.json())
.then(data => console.log('Success:', data))
.catch(err => console.error('Error:', err))
```

## 🐛 Common Issues & Solutions

### Issue 1: "Wishlist action failed: {}"

**Cause**: Most likely authentication issue
**Solutions**:
1. ✅ Log out and log in again
2. ✅ Check that you're using GitHub or Google OAuth
3. ✅ Clear browser cache and cookies
4. ✅ Restart browser

### Issue 2: Heart Icon Not Showing

**Cause**: Component rendering issue
**Solutions**:
1. ✅ Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
2. ✅ Check browser console for errors
3. ✅ Make sure backend is running

### Issue 3: "Failed to add to wishlist: Unauthorized"

**Cause**: Token is invalid or expired
**Solutions**:
1. ✅ Log in again to get a fresh token
2. ✅ Check that `localStorage.getItem('auth_token')` exists
3. ✅ Verify token is being sent in Authorization header

### Issue 4: Nothing Happens When Clicking Heart

**Cause**: JavaScript error or API call failing silently
**Solutions**:
1. ✅ Open browser console to see errors
2. ✅ Check Network tab (F12 → Network) for API calls
3. ✅ Look for any red errors in console

### Issue 5: Backend Returns 500 Error

**Cause**: Database or server error
**Solutions**:
1. ✅ Check backend terminal for error messages
2. ✅ Verify MongoDB is connected
3. ✅ Check database connection string in `.env`

## 🎯 Quick Test Checklist

Run through this checklist:

- [ ] Backend is running (`http://localhost:4000/health` works)
- [ ] Frontend is running (`http://localhost:3000` works)
- [ ] You're logged in (see your profile/username in UI)
- [ ] Browser console shows no errors on page load
- [ ] When clicking heart, console shows "Wishlist action" log
- [ ] Network tab shows POST request to `/api/wishlist/add` or `/remove`
- [ ] Response is 200 OK

## 📊 What the Logs Mean

### Good Logs (Success)
```
Wishlist action: { action: "add", ... }
Response status: 200
Wishlist updated successfully: { message: "Added to wishlist", ... }
```

### Bad Logs (Need to Fix)
```
No auth token found
→ Solution: Log in again
```

```
Response status: 401
Wishlist action failed: { error: "Unauthorized" }
→ Solution: Token expired, log in again
```

```
Response status: 400
Wishlist action failed: { error: "organization_id is required" }
→ Solution: Bug in code, report this
```

```
Network error. Please check your connection
→ Solution: Backend not running or network issue
```

## 🚀 Next Steps

1. **Refresh your browser** (hard refresh with Ctrl+Shift+R)
2. **Open browser console** (F12)
3. **Make sure you're logged in**
4. **Click a heart icon** on any organization card
5. **Watch the console logs** - they'll tell you exactly what's happening!

If you see detailed logs now, great! If not, share what you see in the console and I'll help debug further.

---

## 📞 Still Not Working?

If you've tried all of the above and it's still not working, please provide:

1. **Browser console logs** (everything that appears when you click the heart)
2. **Backend terminal logs** (any errors when the request comes in)
3. **Network tab info** (Status code of the API request)
4. **Are you logged in?** (Check if you see your profile in the UI)

This will help me identify the exact issue!


