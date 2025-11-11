# Open Source Tracker - API Documentation

## Base URL
```
Development: http://localhost:4000
Production: [Your production URL]
```

## Table of Contents
1. [Authentication](#authentication)
2. [User Management](#user-management)
3. [Organizations](#organizations)
4. [Health Check](#health-check)
5. [Error Handling](#error-handling)
6. [Rate Limiting](#rate-limiting)

---

## Authentication

### 1. User Signup
**Endpoint:** `POST /api/auth/signup`

**Description:** Register a new user with email and password

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com",
  "username": "johndoe",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!"
}
```

**Validation Rules:**
- Email: Valid email format, max 255 characters
- Username: 3-30 characters, alphanumeric with underscores/hyphens, no reserved names
- Password: 8-128 characters, must contain uppercase, lowercase, number, and special character
- Passwords must match

**Success Response (201):**
```json
{
  "message": "User created successfully. Please check your email to verify your account.",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=johndoe",
    "provider": "local",
    "isEmailVerified": false,
    "accountStatus": "pending_verification",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "requiresEmailVerification": true
}
```

**Error Responses:**
- `400` - Validation error
- `409` - Email or username already exists
- `429` - Too many requests

---

### 2. User Login
**Endpoint:** `POST /api/auth/login`

**Description:** Authenticate user with email and password

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Success Response (200):**
```json
{
  "message": "Login successful",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=johndoe",
    "provider": "local",
    "isEmailVerified": true,
    "accountStatus": "active",
    "lastLoginAt": "2024-01-01T00:00:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "emailVerified": true
}
```

**Error Responses:**
- `401` - Invalid credentials / Account locked / Account suspended / Wrong provider
- `429` - Too many requests

**Account Locking:**
- After 5 failed login attempts, account is locked for 15 minutes
- Failed attempts reset on successful login

---

### 3. Verify Email
**Endpoint:** `POST /api/auth/verify-email`

**Description:** Verify user's email address with token

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "token": "32-character-hex-token"
}
```

**Success Response (200):**
```json
{
  "message": "Email verified successfully! You can now log in.",
  "success": true
}
```

**Error Responses:**
- `400` - Invalid or expired token / Email already verified

---

### 4. Resend Verification Email
**Endpoint:** `POST /api/auth/resend-verification`

**Description:** Resend email verification link

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Success Response (200):**
```json
{
  "message": "Verification email sent. Please check your inbox."
}
```

**Note:** Returns success even if email doesn't exist (security measure)

---

### 5. Forgot Password
**Endpoint:** `POST /api/auth/forgot-password`

**Description:** Request password reset email

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Success Response (200):**
```json
{
  "message": "If an account with that email exists, a password reset link has been sent"
}
```

**Note:** Returns success regardless of email existence (security measure)

---

### 6. Reset Password
**Endpoint:** `POST /api/auth/reset-password`

**Description:** Reset password using token from email

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "token": "32-character-hex-token",
  "newPassword": "NewSecurePass123!",
  "confirmPassword": "NewSecurePass123!"
}
```

**Success Response (200):**
```json
{
  "message": "Password reset successful. You can now log in with your new password."
}
```

**Error Responses:**
- `400` - Invalid/expired token or password validation failed

---

### 7. Change Password
**Endpoint:** `POST /api/auth/change-password`

**Description:** Change password for authenticated user

**Rate Limit:** 10 requests per 15 minutes

**Authentication:** Required (Bearer token)

**Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewSecurePass123!",
  "confirmPassword": "NewSecurePass123!"
}
```

**Success Response (200):**
```json
{
  "message": "Password changed successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses:**
- `401` - Current password incorrect / No token provided
- `400` - Validation failed / Cannot change password for OAuth accounts

**Note:** All refresh tokens are invalidated on password change

---

### 8. Verify Token
**Endpoint:** `GET /api/auth/verify`

**Description:** Verify if access token is valid and get user data

**Rate Limit:** 30 requests per minute

**Authentication:** Required (Bearer token)

**Success Response (200):**
```json
{
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=johndoe",
    "provider": "local",
    "isEmailVerified": true,
    "accountStatus": "active",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "valid": true
}
```

**Error Responses:**
- `401` - Invalid or expired token / User not found

---

### 9. Refresh Token
**Endpoint:** `POST /api/auth/refresh`

**Description:** Get new access and refresh tokens

**Rate Limit:** 20 requests per 15 minutes

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response (200):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "message": "Tokens refreshed successfully"
}
```

**Error Responses:**
- `401` - Invalid or expired refresh token

---

### 10. Logout
**Endpoint:** `POST /api/auth/logout`

**Description:** Logout user and invalidate refresh token

**Authentication:** Optional (Bearer token)

**Success Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

---

### 11. Check Email Availability
**Endpoint:** `POST /api/auth/check-email`

**Description:** Check if email is available for registration

**Rate Limit:** 10 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Success Response (200):**
```json
{
  "available": true,
  "message": "Email is available"
}
```

**Or:**
```json
{
  "available": false,
  "message": "User with this email already exists"
}
```

---

### 12. GitHub OAuth Login
**Endpoint:** `GET /api/auth/github`

**Description:** Initiate GitHub OAuth flow

**Rate Limit:** 10 requests per 15 minutes

**Redirect:** Redirects to GitHub for authorization

---

### 13. GitHub OAuth Callback
**Endpoint:** `GET /api/auth/github/callback`

**Description:** GitHub OAuth callback handler

**Rate Limit:** 10 requests per 15 minutes

**Success Redirect:**
```
{FRONTEND_URL}/auth/callback?token={accessToken}&refreshToken={refreshToken}&provider=github
```

**Error Redirect:**
```
{FRONTEND_URL}/login?error=github_auth_failed
```

---

### 14. Google OAuth Login
**Endpoint:** `GET /api/auth/google`

**Description:** Initiate Google OAuth flow

**Rate Limit:** 10 requests per 15 minutes

**Redirect:** Redirects to Google for authorization

---

### 15. Google OAuth Callback
**Endpoint:** `GET /api/auth/google/callback`

**Description:** Google OAuth callback handler

**Rate Limit:** 10 requests per 15 minutes

**Success Redirect:**
```
{FRONTEND_URL}/auth/callback?token={accessToken}&refreshToken={refreshToken}&provider=google
```

**Error Redirect:**
```
{FRONTEND_URL}/login?error=google_auth_failed
```

---

## User Management

### 1. Get User Profile
**Endpoint:** `GET /user/profile`

**Description:** Get authenticated user's profile

**Authentication:** Required (Bearer token)

**Success Response (200):**
```json
{
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "username": "johndoe",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=johndoe",
    "provider": "local",
    "isEmailVerified": true,
    "accountStatus": "active",
    "lastLoginAt": "2024-01-01T00:00:00.000Z",
    "lastLoginIp": "192.168.1.1",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error Responses:**
- `401` - No token provided / Invalid token
- `404` - User not found

---

## Organizations

### 1. Get All Organizations
**Endpoint:** `GET /api/organizations`

**Description:** Get list of organizations with filtering and pagination

**Query Parameters:**
- `page` (number, default: 1) - Page number
- `limit` (number, default: 20, max: 100) - Items per page
- `search` (string) - Search by organization name
- `programs` (string, comma-separated) - Filter by programs (e.g., "GSoC 2024,Season of Docs")
- `technologies` (string, comma-separated) - Filter by technologies (e.g., "Python,JavaScript")
- `topics` (string, comma-separated) - Filter by topics (e.g., "Web Development,AI")
- `category` (string) - Filter by category
- `sort` (string) - Sort field (e.g., "name", "-createdAt")

**Example Request:**
```
GET /api/organizations?page=1&limit=20&search=apache&programs=GSoC 2024&technologies=Java,Python&sort=name
```

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Apache Software Foundation",
      "slug": "apache-software-foundation",
      "description": "The Apache Software Foundation provides support for the Apache community of open-source software projects.",
      "website": "https://www.apache.org/",
      "github": "https://github.com/apache",
      "logo": "https://example.com/logo.png",
      "programs": ["GSoC 2024", "GSoC 2023"],
      "technologies": ["Java", "Python", "C++"],
      "topics": ["Web Development", "Cloud Computing"],
      "category": "Software Foundation",
      "yearsActive": [2024, 2023, 2022],
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalItems": 200,
    "itemsPerPage": 20,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

### 2. Get Organization by Slug
**Endpoint:** `GET /api/organizations/:slug`

**Description:** Get detailed information about a specific organization

**URL Parameters:**
- `slug` (string, required) - Organization slug

**Example Request:**
```
GET /api/organizations/apache-software-foundation
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Apache Software Foundation",
    "slug": "apache-software-foundation",
    "description": "The Apache Software Foundation provides support for the Apache community of open-source software projects.",
    "longDescription": "Detailed description...",
    "website": "https://www.apache.org/",
    "github": "https://github.com/apache",
    "twitter": "https://twitter.com/apache",
    "logo": "https://example.com/logo.png",
    "programs": ["GSoC 2024", "GSoC 2023", "GSoC 2022"],
    "technologies": ["Java", "Python", "C++", "JavaScript"],
    "topics": ["Web Development", "Cloud Computing", "Big Data"],
    "category": "Software Foundation",
    "yearsActive": [2024, 2023, 2022, 2021, 2020],
    "contactEmail": "dev@apache.org",
    "socialLinks": {
      "discord": "https://discord.gg/apache",
      "slack": "https://apache.slack.com"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error Responses:**
- `404` - Organization not found

---

### 3. Get Filter Options
**Endpoint:** `GET /api/organizations/filters/options`

**Description:** Get available filter options for organizations (programs, technologies, topics, categories)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "programs": [
      { "value": "GSoC 2024", "count": 150 },
      { "value": "GSoC 2023", "count": 145 },
      { "value": "Season of Docs 2024", "count": 50 }
    ],
    "technologies": [
      { "value": "Python", "count": 200 },
      { "value": "JavaScript", "count": 180 },
      { "value": "Java", "count": 150 }
    ],
    "topics": [
      { "value": "Web Development", "count": 120 },
      { "value": "Machine Learning", "count": 100 },
      { "value": "Cloud Computing", "count": 80 }
    ],
    "categories": [
      { "value": "Software Foundation", "count": 30 },
      { "value": "Open Source Project", "count": 150 },
      { "value": "Non-Profit", "count": 20 }
    ]
  }
}
```

---

## Health Check

### 1. Health Status
**Endpoint:** `GET /health`

**Description:** Check API and database health status

**Success Response (200):**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 12345.67,
  "database": "Connected"
}
```

---

## Error Handling

All error responses follow this format:

```json
{
  "error": "Error message here",
  "details": ["Optional array of detailed errors"]
}
```

### Common Error Status Codes
- `400` - Bad Request (validation errors, malformed data)
- `401` - Unauthorized (authentication required or failed)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `409` - Conflict (duplicate resource)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

---

## Rate Limiting

Rate limits are applied per IP address:

| Endpoint Type | Limit | Window |
|--------------|-------|--------|
| Authentication endpoints | 10 requests | 15 minutes |
| Token refresh | 20 requests | 15 minutes |
| Token verification | 30 requests | 1 minute |
| Other endpoints | Standard rate applies | - |

**Rate Limit Headers:**
```
RateLimit-Limit: 10
RateLimit-Remaining: 5
RateLimit-Reset: 1640000000
```

When rate limit is exceeded:
```json
{
  "error": "Too many authentication attempts, please try again after 15 minutes"
}
```

---

## Authentication Flow

### Standard Login Flow
1. User sends credentials to `/api/auth/login`
2. Server validates credentials and returns access + refresh tokens
3. Client stores tokens (access token in memory, refresh token in httpOnly cookie or secure storage)
4. Client includes access token in Authorization header for protected routes: `Authorization: Bearer {accessToken}`
5. When access token expires (15 minutes), use refresh token at `/api/auth/refresh` to get new tokens
6. On logout, call `/api/auth/logout` to invalidate refresh token

### OAuth Flow
1. User clicks "Login with GitHub/Google"
2. Frontend redirects to `/api/auth/github` or `/api/auth/google`
3. User authorizes on OAuth provider
4. Provider redirects to callback URL
5. Backend creates/updates user and redirects to frontend with tokens
6. Frontend extracts tokens from URL and stores them

---

## Token Management

### Access Token
- **Lifetime:** 15 minutes
- **Purpose:** Authenticate API requests
- **Storage:** Memory or session storage (never localStorage for security)
- **Header Format:** `Authorization: Bearer {accessToken}`

### Refresh Token
- **Lifetime:** 7 days
- **Purpose:** Obtain new access tokens
- **Storage:** httpOnly cookie (recommended) or secure storage
- **Security:** Invalidated on password change, logout, or suspicious activity

---

## Security Features

### Implemented Security Measures
1. **Password Requirements:**
   - Minimum 8 characters, maximum 128
   - Must contain uppercase, lowercase, number, and special character
   - Common passwords blocked

2. **Account Locking:**
   - Locks after 5 failed login attempts
   - Lock duration: 15 minutes
   - Automatic unlock after duration

3. **Email Verification:**
   - Required for local accounts
   - Token expires after 24 hours
   - Can resend verification email

4. **Rate Limiting:**
   - Per-IP rate limits on all auth endpoints
   - Progressive restrictions on repeated failures

5. **Audit Logging:**
   - All authentication events logged
   - Failed login attempts tracked
   - Password changes logged

6. **Input Validation:**
   - All inputs sanitized
   - SQL injection protection via Mongoose
   - XSS protection via express-validator

---

## Best Practices for API Consumers

### Security
1. Always use HTTPS in production
2. Store refresh tokens securely (httpOnly cookies preferred)
3. Never store tokens in localStorage
4. Implement token refresh logic before expiry
5. Handle 401 errors by refreshing token or redirecting to login
6. Clear tokens on logout

### Error Handling
1. Check HTTP status codes
2. Parse error messages from response body
3. Display user-friendly error messages
4. Log errors for debugging

### Performance
1. Implement request caching where appropriate
2. Use pagination for list endpoints
3. Minimize unnecessary API calls
4. Implement debouncing for search/filter operations

---

## Changelog

### Version 1.0.0 (Current)
- Initial API release
- Authentication system with local and OAuth providers
- User management
- Organization listing and filtering
- Email verification
- Password reset functionality
- Rate limiting and security features

---

## Support

For API issues or questions:
- GitHub Issues: [Repository URL]
- Email: [Support email]
- Documentation: [Documentation URL]

---

**Last Updated:** November 2025

