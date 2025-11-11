# 🎉 Wishlist & Compare Features - User Guide

## ✅ What's Been Implemented

### 1. **❤️ Wishlist Feature**

Save your favorite organizations and come back to them later!

#### Features:
- **Heart Button**: Click the heart icon on any organization card to save it
- **Visual Feedback**: Filled heart = saved, empty heart = not saved
- **Instant Updates**: No page reload needed
- **Authentication**: Must be signed in to use wishlist
- **Dedicated Page**: View all saved organizations at `/wishlist`

#### How to Use:
1. **Sign In** (required for wishlist)
2. **Browse Organizations** on the main page
3. **Click the heart icon** (❤️) on any organization card
4. **View Your Wishlist** by going to `/wishlist` or clicking "My Wishlist" in navigation
5. **Remove Items** from wishlist page with the 🗑️ button

#### Wishlist Page Features:
- View all saved organizations
- Quick actions: View Details or Remove
- Empty state guidance when no items saved
- Shows count of saved organizations

---

### 2. **🔄 Compare Feature**

Compare multiple organizations side-by-side before making your decision!

#### Features:
- **Compare Up to 5 Organizations** at once
- **Side-by-Side Comparison Table** with key metrics
- **Smart Selection**: Checkboxes on organization cards
- **Visual Counter**: See how many orgs selected
- **Disabled State**: Button disabled until 2+ selected

#### How to Use:
1. **Check "Compare" Box** on organization cards (top-right corner)
2. **Select 2-5 Organizations** you want to compare
3. **Click "🔄 Compare (X)" Button** that appears
4. **View Comparison Page** with side-by-side details

#### Comparison Shows:
- **Visual Headers**: Logo + Name for each organization
- **Description**: Truncated summary
- **Programs**: GSoC, LFX, SoB, ESoC badges
- **Years Active**: All participation years
- **Category**: Main category tag
- **Technologies**: Tech stack (up to 10 shown)
- **GitHub**: Direct link to repository
- **Website**: Official site link
- **Quick Actions**: View detailed page for each

---

## 📍 Where to Find Features

### Main Page (`/`)
- **Heart Icons**: Top-right of each organization card
- **Compare Checkboxes**: Top-right of each organization card (next to heart)
- **Compare Button**: Appears in search bar area when orgs selected

### Wishlist Page (`/wishlist`)
- Access from navigation (when signed in)
- Shows all saved organizations
- Remove and view detail buttons

### Compare Page (`/compare`)
- Opens automatically when you click "Compare" button
- Shows side-by-side table
- Can return to main page to select different orgs

---

## 🎨 UI Elements

### Organization Card Updates

**NEW Top-Right Corner:**
```
┌─────────────────────────────┐
│  [✓ Compare]  [❤️]         │ ← New additions
│                              │
│  [Logo]  Organization Name   │
│                              │
│  Description...              │
│  • Programs • Years • Tech   │
└─────────────────────────────┘
```

### Compare Button (appears when selections made)
```
[🔄 Compare (3)]
```
- Blue button
- Shows count
- Disabled if less than 2 selected
- Hover shows helpful tooltip

### Wishlist Button States
```
❤️  = Saved (filled heart, red)
🤍 = Not saved (empty heart, gray)
⏳ = Processing
```

---

## 🔐 Authentication Notes

### Wishlist Feature:
- ✅ **Requires Login**: Must be signed in
- ✅ **Auto-redirect**: Takes you to `/login` if not authenticated
- ✅ **Per-User**: Each user has their own wishlist
- ✅ **Persistent**: Wishlist saved in database

### Compare Feature:
- ❌ **No Login Required**: Works for everyone
- ✅ **Works Immediately**: Select and compare instantly
- ✅ **Session-Based**: Selections cleared on page refresh

---

## 💡 Tips & Best Practices

### Wishlist:
1. **Save Early, Decide Later**: Save any interesting orgs while browsing
2. **Add Notes**: (Coming soon) Add personal notes to each saved org
3. **Quick Access**: Use wishlist as your shortlist for applications
4. **Compare from Wishlist**: (Coming soon) Compare directly from wishlist

### Compare:
1. **Start with 2-3**: Don't overwhelm yourself with too many
2. **Similar Categories**: Compare orgs in similar tech stacks
3. **Check Years Active**: More years = more experience with mentorship
4. **Technology Match**: Look for your preferred tech stack
5. **GitHub Activity**: Click GitHub links to check recent commits

---

## 🚀 Quick Start Examples

### Example 1: Finding Beginner-Friendly Python Organizations
1. Filter by **Difficulty: Beginner**
2. Filter by **Technology: Python**
3. Check **Compare** on 3-4 organizations
4. Click **🔄 Compare** button
5. Review side-by-side
6. Click **❤️** on your favorite
7. View details and apply!

### Example 2: Building Your Application Shortlist
1. Browse organizations by category
2. Click **❤️** on 10-15 interesting orgs
3. Go to **`/wishlist`**
4. Select **2-3 favorites** using Compare
5. Compare them side-by-side
6. Make final decision!

---

## 📊 Feature Comparison

| Feature | Wishlist | Compare |
|---------|----------|---------|
| **Login Required** | ✅ Yes | ❌ No |
| **Max Items** | Unlimited | 5 at once |
| **Persistent** | ✅ Database | ❌ Session |
| **Add Notes** | 🚧 Coming | N/A |
| **Share** | 🚧 Coming | 🚧 Coming |

---

## 🔧 Technical Details

### Backend APIs:

**Wishlist:**
- `GET /api/wishlist` - Get user's wishlist
- `POST /api/wishlist/add` - Add organization
- `POST /api/wishlist/remove` - Remove organization
- `GET /api/wishlist/check/:id` - Check if in wishlist

**Compare:**
- `POST /api/organizations/compare` - Get multiple orgs for comparison
  - Body: `{ slugs: ["org1", "org2", ...] }`
  - Returns: Array of organization objects

### Frontend Components:
- `WishlistButton.tsx` - Heart icon button
- `OrganizationCard.tsx` - Updated with wishlist & compare
- `OrganizationGrid.tsx` - Passes compare props
- `/wishlist/page.tsx` - Wishlist page
- `/compare/page.tsx` - Comparison page

---

## 🐛 Troubleshooting

### Wishlist Not Working?
- ✅ Make sure you're signed in
- ✅ Check browser console for errors
- ✅ Verify backend is running (`http://localhost:4000`)
- ✅ Clear browser cache and try again

### Compare Button Not Appearing?
- ✅ Select at least 1 organization (button appears immediately)
- ✅ Check that checkboxes are visible
- ✅ Refresh the page

### Empty Wishlist Page?
- ✅ Add some organizations first using ❤️ button
- ✅ Check if you're signed in with the correct account

---

## 🎯 Next Steps

Ready to try it out? Here's your action plan:

1. **Refresh your browser** (Ctrl+R / Cmd+R)
2. **Sign in** to your account
3. **Browse organizations** and click some ❤️ hearts
4. **Check some "Compare" boxes**
5. **Click the blue Compare button**
6. **Visit `/wishlist` to see your saved orgs**

Enjoy your enhanced organization browsing experience! 🚀


