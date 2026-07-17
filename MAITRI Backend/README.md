# MAITRI Backend

## Core Application Files
- **server.js** - Main application server with Express routes and database connection
- **.env** - Environment variables (database credentials, API keys)
- **package.json** - Node.js dependencies and scripts

## Folders
- **config/** - Database configuration
- **middleware/** - Authentication middleware
- **models/** - Database models (User.js)
- **routes/** - API endpoints (auth.js, chatbot.js)

## How to Run
```bash
# Start the server
node server.js

# Development mode with auto-restart
npm run dev
```

## API Endpoints
- **POST /api/auth/register** - User registration
- **POST /api/auth/login** - User authentication
- **GET /api/auth/profile** - Get user profile
- **POST /api/chatbot/chat** - AI chatbot responses
- **GET /api/health** - Server health check
