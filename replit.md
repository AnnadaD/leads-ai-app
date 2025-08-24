# CRM360 - AI-first SMB Messaging CRM

## Overview

CRM360 is an AI-powered, multi-channel customer relationship management system designed specifically for small and medium businesses in India. The application provides a unified inbox for managing customer conversations across WhatsApp, Instagram, SMS, and Email, with intelligent AI-assisted features for triage, sentiment analysis, and automated responses. The system supports multilingual communication (English, Hindi, Hinglish) and includes India-specific workflows for UPI payments, GST invoicing, and local business needs.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The application uses React with TypeScript as the primary frontend framework, built with Vite for fast development and bundling. The UI is constructed using shadcn/ui components with Tailwind CSS for styling, providing a modern and responsive design system. State management is handled through Zustand stores for predictable and lightweight state handling, particularly for inbox management and authentication states.

### Backend Architecture
The backend is built with Express.js running on Node.js, using a RESTful API design pattern. The server handles authentication through Replit's OAuth system with session management, provides CRUD operations for all entities, and includes mock AI endpoints for intelligent features. The architecture follows a modular approach with separate route handlers, storage abstraction layers, and middleware for authentication and logging.

### Database Design
The system uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema supports multi-channel messaging with dedicated tables for customers, threads, messages, AI triage data, quick replies, inventory management, invoices, and marketing campaigns. Session storage is implemented for authentication persistence, and the design allows for horizontal scaling and complex querying patterns.

### Component Architecture
The frontend follows a component-based architecture with clear separation of concerns. Components are organized into feature-specific modules (inbox, customers, catalog, analytics) with shared UI components and utility functions. The inbox system uses a three-panel layout with advanced filtering, real-time conversation threading, and AI-powered assistance panels.

### AI Integration Design
AI features are integrated through dedicated API endpoints that handle intelligent triage, sentiment analysis, auto-tagging, and response suggestions. The system is designed to work with mock AI responses during development while maintaining clear interfaces for future integration with production AI services.

### Authentication & Authorization
Authentication is handled through Replit's OAuth system with role-based access control. The system supports different user roles (agent, manager, admin) with appropriate permission levels. Session management uses PostgreSQL-backed storage for persistence and security.

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database for production deployment
- **Drizzle ORM**: Type-safe database access layer with migration support
- **connect-pg-simple**: PostgreSQL session store for authentication persistence

### UI & Component Libraries
- **Radix UI**: Accessible, unstyled UI components for complex interactions
- **shadcn/ui**: Pre-built component library built on Radix UI primitives
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Recharts**: Chart library for analytics and data visualization

### State Management & Data Fetching
- **Zustand**: Lightweight state management for client-side application state
- **TanStack Query**: Server state management with caching, synchronization, and background updates
- **React Hook Form**: Form validation and management with Zod schema validation

### Authentication & Security
- **Replit Auth**: OAuth-based authentication system integrated with Replit platform
- **Passport.js**: Authentication middleware for Node.js applications
- **express-session**: Session middleware with PostgreSQL backing

### Development & Build Tools
- **Vite**: Fast build tool and development server for React applications
- **TypeScript**: Type safety across the entire application stack
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Cartographer**: Development tooling for Replit environment integration

### Utility Libraries
- **date-fns**: Date manipulation and formatting utilities
- **clsx**: Conditional CSS class composition
- **zod**: Runtime type validation for API requests and responses
- **wouter**: Lightweight client-side routing for React applications