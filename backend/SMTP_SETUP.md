# SMTP Email Configuration Guide

To send OTP emails to real Gmail addresses, you need to configure Gmail SMTP in your `.env` file.

## Step 1: Enable 2-Step Verification on Gmail

1. Go to your Google Account: https://myaccount.google.com/
2. Click on **Security** in the left sidebar
3. Under "Signing in to Google", enable **2-Step Verification** (if not already enabled)

## Step 2: Generate Gmail App Password

1. Go to: https://myaccount.google.com/apppasswords
2. Or navigate: Google Account → Security → 2-Step Verification → App passwords
3. Select **Mail** as the app
4. Select **Other (Custom name)** as the device
5. Enter a name like "OS Atlas Backend" or "Password Reset Service"
6. Click **Generate**
7. **Copy the 16-character password** (you'll see it only once!)

## Step 3: Configure .env File

Add these lines to your `backend/.env` file:

```env
# Gmail SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-character-app-password
SMTP_FROM=your-email@gmail.com
```

### Example:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=john.doe@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_FROM=john.doe@gmail.com
```

**Important Notes:**

- Use the **App Password** (16 characters), NOT your regular Gmail password
- Remove spaces from the app password when adding to .env (or keep them, both work)
- The `SMTP_USER` and `SMTP_FROM` should be the same Gmail address

## Step 4: Restart Your Backend Server

After updating the `.env` file, restart your backend server:

```bash
# Stop the current server (Ctrl+C)
# Then restart
npm run dev
```

## Step 5: Test Email Sending

1. Request a password reset from the frontend
2. Check your Gmail inbox (and spam folder)
3. You should receive the OTP email

## Troubleshooting

### "Invalid login" or "Authentication failed"

- Make sure you're using the **App Password**, not your regular Gmail password
- Verify 2-Step Verification is enabled
- Check that the app password was copied correctly (no extra spaces)

### "Connection timeout" or "Connection refused"

- Check your firewall/antivirus isn't blocking port 587
- Try using port 465 with `SMTP_SECURE=true` instead:
  ```env
  SMTP_PORT=465
  SMTP_SECURE=true
  ```

### Emails going to spam

- This is normal for automated emails
- Check your spam/junk folder
- Consider using a professional email service (SendGrid, Mailgun) for production

### Still not receiving emails?

- Check backend console logs for error messages
- Verify all SMTP variables are set correctly in `.env`
- Make sure the backend server was restarted after updating `.env`
- In development mode, OTP is also logged to console - check there too

## Alternative: Other Email Providers

### Outlook/Hotmail

```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
SMTP_FROM=your-email@outlook.com
```

### SendGrid (Production Recommended)

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
SMTP_FROM=noreply@yourdomain.com
```

### Mailgun (Production Recommended)

```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-mailgun-username
SMTP_PASS=your-mailgun-password
SMTP_FROM=noreply@yourdomain.com
```

## Development Mode (No SMTP)

If you don't configure SMTP, the system will use **Ethereal Email** (test account) in development mode:

- Emails won't be sent to real addresses
- Check backend console for preview URLs
- OTP is logged to console for testing
