# 🔐 Authentication Debug Guide

## 🎯 What I Just Added

### 1. **New Header Component** with:
- ✅ **Logout Button** - Click to sign out
- ✅ **User Avatar & Name** - Shows when logged in
- ✅ **Login/Signup Buttons** - Shows when logged out
- ✅ **Wishlist Link** - Quick access to your saved orgs
- ✅ **Theme Switcher** - Dark/Light mode

### 2. **Enhanced Auth Logging**
The auth callback now logs every step in the console so you can see exactly what's happening during login.

---

## 🚀 How to Test Login & Wishlist

### Step 1: Start Fresh
```javascript
// Clear everything in browser console
localStorage.clear()
location.reload()
```

### Step 2: Click Login
1. Go to `http://localhost:3000`
2. Click **"Login"** button in the top-right header
3. Click **"Continue with GitHub"** or **"Continue with Google"**

### Step 3: Watch Console Logs
Open browser console (F12) and you should see:

```
✅ Auth callback: Token received eyJhbGciOiJIUzI1NiIsI...
✅ Auth callback: Provider: github
✅ Auth callback: Token stored in localStorage
✅ Auth callback: Refreshing user data...
✅ Auth callback: User data refreshed successfully
✅ Auth callback: Redirecting to home page
```

### Step 4: Verify Login Success
After successful login, you should see:
- ✅ Your **avatar and username** in the top-right header
- ✅ A **"Logout"** button
- ✅ A **"❤️ Wishlist"** link in the navigation

### Step 5: Test Wishlist
1. Click the **heart icon** ❤️ on any organization card
2. Console should show:
```
Wishlist action: { action: "add", endpoint: "...", organizationId: "..." }
Response status: 200
Wishlist updated successfully: {...}
```
3. Heart should turn **solid red** (filled)
4. Click **"❤️ Wishlist"** in header to see your saved orgs

### Step 6: Test Logout
1. Click **"Logout"** button in header
2. You should be redirected to `/login`
3. Header should show **"Login"** and **"Sign Up"** buttons again

---

## 🐛 Troubleshooting

### Issue 1: "Wishlist and Compare not working after login"

**Check 1: Are you actually logged in?**
```javascript
console.log('Token:', localStorage.getItem('auth_token'))
console.log('User:', JSON.parse(localStorage.getItem('user') || 'null'))
```
- Should see a token string
- Should see user object with username/avatar

**Check 2: Do you see your username in header?**
- Look for your avatar/name in top-right
- If you see "Login" button → You're not logged in
- If you see "Logout" button → You're logged in ✅

**Check 3: Console errors?**
- Look for any red errors in console
- Look for the auth callback logs

### Issue 2: Login Button Clicked but Nothing Happens

**Possible causes:**
1. Backend not running → Check `http://localhost:4000/health`
2. OAuth not configured → Check `.env` file has GitHub/Google credentials
3. Redirect URI mismatch → Check OAuth app settings

**Quick test:**
```bash
# Check backend is running
curl http://localhost:4000/health

# Should return:
{"status":"ok","timestamp":"..."}
```

### Issue 3: After GitHub/Google Auth, I'm Not Logged In

**Debug steps:**
1. Open browser console BEFORE clicking login
2. Click "Continue with GitHub/Google"
3. After returning, look for the `✅ Auth callback` logs
4. If you see `❌ Auth callback: No token received` → Backend issue
5. If you see network errors → Backend not responding

**Check backend terminal** for errors when you login:
```
POST /api/auth/github/callback
GET /api/auth/verify
```

### Issue 4: Logout Button Not Showing

**This means you're not logged in.**

Try:
1. Clear localStorage: `localStorage.clear()`
2. Refresh page
3. Click Login again
4. Watch console for auth callback logs

---

## 📊 Expected Behavior

### When NOT Logged In:
```
Header shows:
  [Logo] Organizations         [Login] [Sign Up] [🌙]
```

### When Logged In:
```
Header shows:
  [Logo] Organizations ❤️ Wishlist    [@avatar Username] [Logout] [🌙]
```

### Wishlist Feature:
- ❤️ **Empty heart** = Not saved
- ❤️ **Filled red heart** = Saved to wishlist
- Click heart → Saves/removes from wishlist
- Click "❤️ Wishlist" in header → See all saved orgs

### Compare Feature (works without login):
- ☑️ Check "Compare" box on 2-5 org cards
- 🔄 **"Compare (X)"** button appears
- Click button → Opens comparison page

---

## 🎯 Quick Success Test

Run this in console after "logging in":

```javascript
// Test 1: Check if logged in
const token = localStorage.getItem('auth_token')
const user = localStorage.getItem('user')
console.log('✅ Token exists:', !!token)
console.log('✅ User exists:', !!user)

// Test 2: Try to fetch wishlist
fetch('http://localhost:4000/api/wishlist', {
  headers: { 'Authorization': 'Bearer ' + token }
})
.then(r => r.json())
.then(d => console.log('✅ Wishlist API works:', d))
.catch(e => console.error('❌ Wishlist API failed:', e))
```

**Expected output:**
```
✅ Token exists: true
✅ User exists: true
✅ Wishlist API works: { wishlist: { items: [] } }
```

---

## 🔥 Nuclear Option (If Nothing Works)

```javascript
// 1. Clear everything
localStorage.clear()
sessionStorage.clear()

// 2. Hard refresh
location.reload(true)

// 3. Close browser completely
// 4. Restart browser
// 5. Go to http://localhost:3000
// 6. Click Login
// 7. Watch console logs carefully
```

---

## ✨ What Should Work Now

After this update:
1. ✅ **Login button** in header (top-right)
2. ✅ **Logout button** appears after login
3. ✅ **User avatar/name** displayed when logged in
4. ✅ **Wishlist link** in navigation (when logged in)
5. ✅ **Detailed console logs** for debugging auth
6. ✅ **Heart icons work** after login
7. ✅ **Compare works** (with or without login)

---

**Try it now!**
1. Refresh your browser (Cmd/Ctrl + Shift + R)
2. Look for the new header with Login button
3. Click Login → Continue with GitHub/Google
4. Watch the console logs
5. After successful login, you should see your name in the header!


