# Galaxy Login Orb

## Overview

A stunning 4K-ready galaxy-themed login system for VPS, cloud storage, email, and server authentication. The project transforms a 3D Galaxy Orb visualization into a comprehensive login interface with advanced security features, constellation-based input forms, and rich space aesthetics suitable for enterprise server infrastructure. The interface features enhanced nebula atomization with 15000+ particles and nearly transparent login forms that seamlessly blend with the cosmic background.

## User Preferences

Preferred communication style: Simple, everyday language.
Visual Priority: Galaxy nebula aesthetics should take precedence - login interface must be nearly transparent to showcase the stunning cosmic visualization.
Nebula Enhancement: Prefers enhanced atomization of outer rings with better particle distribution for more realistic space effects.
Quality Standard: Wants visuals "100 times better" and professional-grade quality that avoids looking "cheap" - requires cinematic-level effects.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite for development and build tooling
- **UI Components**: Comprehensive shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming and custom design tokens
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (@tanstack/react-query) for server state management
- **3D Graphics**: Three.js integration for complex galaxy visualization with OrbitControls, EffectComposer, and UnrealBloomPass

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Development**: Hot reloading with tsx for server-side development
- **Storage Interface**: Abstracted storage layer with in-memory implementation for user management
- **API Design**: RESTful API structure with /api prefix routing

### Data Layer
- **ORM**: Drizzle ORM configured for PostgreSQL with Neon Database serverless driver
- **Schema Management**: Centralized schema definitions in shared directory with Zod validation
- **Database**: PostgreSQL with connection pooling and session storage via connect-pg-simple
- **Migrations**: Drizzle Kit for schema migrations and database operations

### Development Tooling
- **Build System**: Vite with React plugin and TypeScript support
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Development Experience**: Replit integration with runtime error modal and cartographer plugin
- **Path Mapping**: Organized imports with @ aliases for clean project structure

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Hook Form with Zod resolvers
- **Build Tools**: Vite, TypeScript, esbuild for production builds
- **UI Library**: Complete shadcn/ui component suite with Radix UI primitives

### 3D Graphics and Visualization
- **Three.js**: Core 3D library with TypeScript definitions (@types/three)
- **Post-processing**: EffectComposer and UnrealBloomPass for visual effects
- **Controls**: OrbitControls for interactive camera movement

### Database and Backend Services
- **Neon Database**: Serverless PostgreSQL with @neondatabase/serverless driver
- **Drizzle ORM**: Type-safe database operations with drizzle-orm and drizzle-zod
- **Session Management**: PostgreSQL session store with connect-pg-simple

### Development and Quality Tools
- **Replit Integration**: Development banner and cartographer for enhanced debugging
- **Styling**: Tailwind CSS with PostCSS and Autoprefixer
- **Utilities**: Class variance authority, clsx, date-fns for common operations