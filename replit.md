# ProofWall - Live Social Proof Wall Platform

## Overview

ProofWall is a self-serve platform for creating and embedding live walls of customer activity (social posts, reviews, wallet connects). The platform features wall and post management, three subscription tiers (Free, Creator, Pro), theme/layout customization, embed code generation, and engagement tracking with Fire 🔥 and Views 👀 metrics.

The platform also includes user authentication, session management, and dashboard analytics with multiple authentication methods including traditional email/password, magic link authentication, and Web3 wallet integration (MetaMask).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: Radix UI primitives with shadcn/ui styling system
- **Styling**: Tailwind CSS with CSS variables for theming
- **Form Handling**: React Hook Form with Zod validation

**Design Decisions:**
- **Component Library**: Uses shadcn/ui's "new-york" style variant, providing a modern, accessible component system built on Radix UI primitives. This allows for customizable, production-ready components without runtime dependencies.
- **Styling Approach**: Tailwind CSS with CSS variables enables theme customization and maintains consistency across the application. The design system includes custom color schemes, shadows, and typography scales.
- **Client-Side Routing**: Wouter provides a minimal routing solution (1.5KB) suitable for single-page applications without the overhead of React Router.

**Key Pages:**
- Login/Signup with magic link support
- Dashboard with analytics and activity feed
- User profile management
- Admin audit log viewer (role-restricted)

### Backend Architecture

**Technology Stack:**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for HTTP server
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Authentication**: JWT (JSON Web Tokens) for stateless authentication
- **Password Hashing**: bcryptjs for secure password storage
- **Session Management**: Token-based sessions stored in database

**Design Decisions:**
- **JWT Authentication**: Chosen for stateless authentication, allowing horizontal scaling. Tokens are verified on each request and cross-referenced with database sessions for revocation support.
- **Middleware Pattern**: Express middleware handles authentication, logging, and request/response interception for consistent error handling and request tracking.
- **Database Sessions**: Despite using JWTs, sessions are tracked in the database to enable features like active session management, device tracking, and forced logout capabilities.

**API Structure:**
- RESTful endpoints under `/api/*` namespace
- Authentication endpoints: `/api/auth/*`
- User management: `/api/user/*`
- Dashboard data: `/api/dashboard/*`
- Admin endpoints: `/api/admin/*` (protected by admin role check)

### Data Storage

**Database Schema:**

The application uses PostgreSQL with the following core tables:

1. **users**: Stores user accounts
   - Primary authentication data (email, hashed password)
   - Profile information (name, company)
   - Web3 wallet address integration
   - Admin role flag
   - Timestamps for account creation and updates

2. **sessions**: Token-based session tracking
   - Links to user accounts
   - JWT token storage for validation
   - Device and IP address tracking
   - Expiration timestamps

3. **magicLinks**: Passwordless authentication tokens
   - Email-based authentication links
   - Single-use tokens with expiration
   - Usage tracking to prevent replay attacks

4. **auditLogs**: Comprehensive activity tracking
   - HTTP method and endpoint logging
   - Request/response body storage (JSONB)
   - Performance metrics (duration)
   - User agent and IP tracking
   - Status code recording

5. **apiStats**: API usage analytics (schema defined but implementation details not shown in provided files)

6. **walls**: ProofWall content walls
   - User-owned walls with unique slugs
   - Theme and layout customization options
   - Publishing status and visibility controls
   - Engagement metrics (heatCount, viewCount)
   - Plan-based stats display settings (showStatsOnEmbed)

7. **posts**: Social proof content items
   - Post type, author, content, and media
   - Source tracking (platform, URL)
   - Featured status flag

8. **wallPosts**: Many-to-many relationship between walls and posts
   - Links posts to specific walls
   - Order tracking for post display

9. **engagementEvents**: Server-side deduplication for engagement tracking
   - Records fire (🔥) and view (👀) events
   - IP-based deduplication (one per IP per day per event type)
   - Unique index on (wallId, eventType, ipAddress, eventDate)
   - Ensures accurate engagement metrics without client-side manipulation

**ORM Choice**: Drizzle ORM selected for:
- Type-safety with TypeScript
- SQL-like query building
- Lightweight runtime
- Direct PostgreSQL feature access
- Migration support via drizzle-kit

### Authentication & Authorization

**Multi-Method Authentication:**

1. **Email/Password**:
   - Passwords hashed using bcryptjs (10 salt rounds)
   - Minimum 8-character requirement enforced
   - JWT tokens issued upon successful authentication

2. **Magic Links**:
   - Passwordless authentication via email
   - Time-limited, single-use tokens
   - Automatic account creation for new users
   - Development mode includes token in response for testing

3. **Web3 Wallet (MetaMask)**:
   - Optional wallet connection for user accounts
   - Ethers.js library for Web3 interactions
   - Wallet address stored in user profile
   - Balance checking capability

**Session Management:**
- JWT tokens stored in localStorage (client-side)
- Server-side session validation on each request
- Token expiration checking
- Multi-device session tracking
- Session revocation support

**Authorization Levels:**
- Regular users: Access to personal dashboard and profile
- Admin users: Additional access to audit logs and system-wide analytics
- Role-based route protection on both frontend and backend

### External Dependencies

**Third-Party Services:**

1. **Neon Database**:
   - Serverless PostgreSQL provider
   - Configured via `DATABASE_URL` environment variable
   - WebSocket support for real-time connections
   - Automatic connection pooling

2. **MetaMask/Web3**:
   - Browser extension integration
   - Ethers.js v6 for blockchain interactions
   - Ethereum wallet address management
   - Balance queries

**Key NPM Packages:**

- **@neondatabase/serverless**: Neon's PostgreSQL driver with WebSocket support
- **drizzle-orm**: Type-safe ORM for PostgreSQL
- **jsonwebtoken**: JWT creation and verification
- **bcryptjs**: Password hashing
- **zod**: Runtime type validation and schema definition
- **@tanstack/react-query**: Async state management
- **ethers**: Ethereum blockchain library
- **@radix-ui/***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **wouter**: Minimalist routing library

**Development Tools:**

- **Vite**: Build tool with HMR and optimized builds
- **TypeScript**: Static type checking
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript bundler for production builds
- **Replit plugins**: Development environment integration (cartographer, dev banner, runtime error overlay)

**Environment Variables Required:**
- `DATABASE_URL`: PostgreSQL connection string (Neon Database)
- `SESSION_SECRET`: JWT signing secret (defaults to "your-secret-key" - should be changed in production)
- `NODE_ENV`: Environment mode (development/production)

## Recent Changes

### Engagement Tracking & Server-Side Deduplication (October 2025)

**Implemented comprehensive engagement tracking system with server-side deduplication:**

1. **Database Schema:**
   - Created `engagementEvents` table with unique index on (wallId, eventType, ipAddress, eventDate)
   - Prevents duplicate engagement events at the database level

2. **IP Extraction & Trust Proxy:**
   - Enabled Express `trust proxy` setting for correct IP extraction behind proxies/CDNs
   - Created `getClientIp()` helper function with fallback chain:
     - Primary: x-forwarded-for header (first IP)
     - Secondary: req.ip (with trust proxy enabled)
     - Fallback: fingerprint from user-agent + accept-language

3. **Transaction-Based Deduplication:**
   - Updated `incrementHeat()` and `incrementView()` to use database transactions
   - Uses `INSERT ... ON CONFLICT DO NOTHING` to prevent transaction aborts
   - Returns `alreadyRecorded` flag when duplicate detected
   - Ensures consistency between dedupe records and engagement counts

4. **API Endpoints:**
   - POST /api/walls/slug/:slug/fire - Add fire (deduplicated per IP per day)
   - POST /api/walls/slug/:slug/view - Track view (deduplicated per IP per day)
   - Both return success status, counts, and alreadyRecorded flag

5. **Security & Reliability:**
   - IP-based deduplication prevents client-side manipulation
   - Transaction atomicity ensures data consistency
   - Fingerprint fallback prevents global blocking when IP unavailable
   - Tested end-to-end with successful duplicate prevention

**Key Files Modified:**
- `server/index.ts` - Added trust proxy configuration
- `server/routes.ts` - Added getClientIp() helper and updated engagement routes
- `server/storage.ts` - Implemented transaction-based dedupe logic
- `shared/schema.ts` - Added engagementEvents table schema