# Where to Find Your $300 Free Credits

## 📍 Location in Google Cloud Console

### Option 1: Billing Account Credits Page (Easiest)

1. **Go to Billing Account:**
   ```
   https://console.cloud.google.com/billing
   ```

2. **Click on your billing account** (e.g., "My Billing Account 1")

3. **Look for "Credits" in the left sidebar:**
   - Under "Cost optimization" section
   - Click on **"Credits"**

4. **You'll see:**
   - Available credits
   - Credit expiration dates
   - Credit usage history

### Option 2: Billing Account Overview

1. **Go to:**
   ```
   https://console.cloud.google.com/billing?project=create-a-project-a5c4c
   ```

2. **In the right panel**, look for:
   - **"Credits"** section
   - Shows available credits and expiration

### Option 3: Cost Breakdown

1. **Go to Billing → Cost breakdown:**
   ```
   https://console.cloud.google.com/billing/costs
   ```

2. **Look for "Credits"** in the cost breakdown chart
   - Credits are applied automatically to reduce your bill

## 🎁 When Do You Get Free Credits?

### New Google Cloud Accounts:
- **$300 free credits** are automatically added when you:
  1. Create a new Google Cloud account
  2. Link a billing account for the first time
  3. They're valid for **90 days** from account creation

### Free Tier (Always Free):
- Some services have **always-free tiers** that don't use credits
- Cloud Run: First 2 million requests/month are FREE
- Cloud Run: First 360,000 GB-seconds/month are FREE

## 💡 How Credits Work

1. **Credits are applied automatically** to your bill
2. **You only pay** if you exceed your credits
3. **Credits expire** after 90 days (for new accounts)
4. **Check expiration** in the Credits page

## 🔍 Quick Check via Command Line

Run this to see your billing account:

```bash
gcloud billing accounts list
```

## 📊 What You Should See

In the Credits page, you should see something like:

```
Available Credits: $300.00
Expiration Date: [90 days from account creation]
Used: $0.00
Remaining: $300.00
```

## ⚠️ Important Notes

- **Credits are per billing account**, not per project
- If you have multiple projects, they share the same credits
- Credits are used automatically - you don't need to "activate" them
- After credits expire, you'll be charged for usage

## 🚀 Next Steps

Once you see your credits are available:

1. **Link billing to your project** (if not already done):
   ```
   https://console.cloud.google.com/billing?project=create-a-project-a5c4c
   ```

2. **Deploy your app:**
   ```bash
   cd backend
   ./check-and-deploy.sh
   ```

Your credits will automatically be applied to any charges!


