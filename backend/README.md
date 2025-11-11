# Backend - Open Source Tracker

A well-organized Node.js/Express backend for the Open Source Tracker application.

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   │   ├── database.ts   # MongoDB connection
│   │   ├── env.ts        # Environment variables
│   │   └── passport.ts   # Passport OAuth strategies
│   ├── constants/        # Application constants
│   │   └── index.ts      # HTTP status codes, messages, etc.
│   ├── controllers/      # Request handlers
│   │   ├── authController.ts
│   │   ├── organizationController.ts
│   │   └── userController.ts
│   ├── errors/           # Custom error classes
│   │   └── AppError.ts
│   ├── middleware/       # Express middleware
│   │   ├── authMiddleware.ts
│   │   ├── errorHandler.ts
│   │   └── rateLimiter.ts
│   ├── models/           # Mongoose models
│   │   ├── Organization.ts
│   │   └── User.ts
│   ├── routes/           # Express routes
│   │   ├── authRoutes.ts
│   │   ├── healthRoutes.ts
│   │   ├── organizationRoutes.ts
│   │   └── userRoutes.ts
│   ├── scripts/          # Utility scripts
│   │   ├── import/       # Data import scripts
│   │   ├── scraping/     # Web scraping scripts
│   │   └── utilities/    # Helper utilities
│   ├── types/            # TypeScript type definitions
│   │   └── index.ts
│   ├── utils/            # Utility functions
│   │   ├── asyncHandler.ts
│   │   ├── passwordValidator.ts
│   │   └── tokenUtils.ts
│   ├── app.ts            # Express app configuration
│   └── server.ts         # Server entry point
├── .env                  # Environment variables (create from .env_examples)
├── .env_examples         # Example environment variables
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables:

```bash
cp .env_examples .env
# Edit .env with your configuration
```

3. Start development server:

```bash
npm run dev
```

## 📝 Available Scripts

### Development

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server

### Data Import Scripts

- `npm run import:gsoc` - Import GSoC data
- `npm run import:lfx` - Import LFX mentorship data
- `npm run import:esoc2025` - Import ESoC 2025 data
- `npm run import:sob2021:manual` - Import SoB 2021 data
- `npm run import:sob2022:manual` - Import SoB 2022 data
- `npm run import:sob2023:manual` - Import SoB 2023 data
- `npm run import:sob2024:manual` - Import SoB 2024 data
- `npm run import:sob2025:manual` - Import SoB 2025 data

### Utility Scripts

- `npm run find:github` - Find GitHub URLs
- `npm run find:github:web` - Find GitHub URLs via web search
- `npm run find:github:all` - Comprehensive GitHub URL search

### Code Quality

- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier

## 🏗️ Architecture

### Separation of Concerns

- **Controllers**: Handle business logic
- **Routes**: Define API endpoints
- **Middleware**: Process requests (auth, error handling, rate limiting)
- **Models**: Define data schemas
- **Services**: Reusable business logic (can be added as needed)
- **Utils**: Helper functions

### Error Handling

Centralized error handling with custom error classes:

- `AppError` - Base application error
- `ValidationError` - Validation failures
- `UnauthorizedError` - Authentication failures
- `NotFoundError` - Resource not found
- `ConflictError` - Resource conflicts

### Authentication

Multi-provider authentication support:

- Local (email/password)
- GitHub OAuth
- Google OAuth

JWT-based authentication with access and refresh tokens.

## 🔒 Environment Variables

Required environment variables (see `.env_examples`):

```env
PORT=4000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string

# OAuth
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# JWT & Session
JWT_SECRET=your_jwt_secret
SESSION_SECRET=your_session_secret

# URLs
BACKEND_URL=http://localhost:4000
FRONTEND_URL=http://localhost:3000
```

## 📚 API Endpoints

### Health Check

- `GET /health` - Server health status

### Authentication

- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify` - Verify token
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/change-password` - Change password
- `GET /api/auth/github` - GitHub OAuth
- `GET /api/auth/google` - Google OAuth

### Organizations

- `GET /api/organizations` - Get all organizations (with filtering)
- `GET /api/organizations/:slug` - Get organization by slug
- `GET /api/organizations/filters/options` - Get filter options

### User

- `GET /user/profile` - Get user profile (requires auth)

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: Passport.js, JWT
- **Validation**: Custom validators
- **TypeScript**: Full type safety
- **Code Quality**: ESLint, Prettier

## 📄 License

ISC
