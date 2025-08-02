# RizeOS Network - Job & Networking Portal

## Overview

RizeOS Network is a full-stack web application that serves as a comprehensive Job & Networking Portal with AI-powered features and Web3 blockchain payment integration. The platform enables users to create professional profiles, post and discover job opportunities, engage in social networking through posts, and leverage AI for intelligent job matching and skill extraction. Built as a modern single-page application, it combines React frontend with Express backend, PostgreSQL database via Drizzle ORM, and integrates OpenAI for AI capabilities alongside Web3 wallets for blockchain payments.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client application uses React with TypeScript, built on Vite for development and bundling. The UI is constructed with shadcn/ui components built on Radix UI primitives, styled with Tailwind CSS. State management is handled through TanStack Query for server state and React hooks for local state. The routing system uses Wouter for lightweight client-side navigation. The application follows a component-based architecture with clear separation between pages, reusable components, and UI primitives.

### Backend Architecture
The server implements a RESTful API using Express.js with TypeScript. Authentication is handled through Replit's OpenID Connect integration with session-based state management using connect-pg-simple for session storage in PostgreSQL. The API follows a modular structure with separate route handlers, middleware for authentication, and service layers for external integrations. Error handling is centralized with proper HTTP status codes and structured error responses.

### Database Design
PostgreSQL database accessed through Drizzle ORM provides type-safe database operations. The schema includes core entities: users (with profile information and skills), jobs (with required skills and payment status), posts (for social feed), job applications (linking users to jobs), transactions (tracking blockchain payments), and sessions (for authentication). The database uses UUID primary keys and includes proper indexing for performance. Drizzle migrations handle schema evolution and deployment.

### Authentication & Authorization
Implements OpenID Connect through Replit's authentication service, providing secure user registration and login. Session management uses PostgreSQL-backed sessions with configurable TTL. The system includes middleware for route protection and user context injection. User profiles are automatically created on first login and can be updated through dedicated profile endpoints.

### AI Integration
OpenAI GPT-4o integration provides intelligent features including automated skill extraction from user bios/resumes, job-candidate compatibility scoring based on skills and experience, and personalized job recommendations. The AI service uses structured prompts for consistent results and includes proper error handling for API failures. All AI features are designed to enhance user experience while maintaining performance.

### Web3 Payment System
Blockchain payment integration supports multiple cryptocurrencies (ETH, MATIC, SOL) through MetaMask and Phantom wallet connections. Users must pay platform fees before posting jobs, with transactions verified on-chain. The system includes configurable admin wallets for different networks and basic transaction validation. Payment status is tracked in the database and linked to job postings.

### Build & Deployment
Development environment uses Vite with hot module replacement and TypeScript compilation. Production builds are optimized with code splitting and asset optimization. The server is bundled using esbuild for Node.js deployment. Environment configuration supports different database connections and API keys for development and production environments.

## External Dependencies

### Database & ORM
- **Neon Database**: PostgreSQL database hosting with connection pooling via @neondatabase/serverless
- **Drizzle ORM**: Type-safe database operations with schema management and migrations

### Authentication
- **Replit Auth**: OpenID Connect provider for user authentication and authorization
- **connect-pg-simple**: PostgreSQL session store for server-side session management

### AI Services
- **OpenAI API**: GPT-4o model for skill extraction, job matching, and recommendation features

### Blockchain & Web3
- **MetaMask**: Ethereum wallet integration for blockchain payments
- **Phantom Wallet**: Solana wallet integration for SOL payments

### UI & Styling
- **shadcn/ui**: Pre-built component library based on Radix UI primitives
- **Radix UI**: Accessible component primitives for complex UI interactions
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Vite**: Build tool and development server with React plugin
- **TypeScript**: Type safety and developer experience
- **TanStack Query**: Server state management and data fetching
- **React Hook Form**: Form handling with validation
- **Zod**: Runtime type validation and schema definition