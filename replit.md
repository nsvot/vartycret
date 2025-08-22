# Overview

Vartycret is a personal, single-user, end-to-end encrypted document management application. It provides a secure environment for creating, editing, and organizing documents with client-side encryption ensuring that only the user can access their content. The application features a dark-themed interface with rich text editing capabilities, folder organization with configurable TTL (time-to-live) settings, and automated cleanup of inactive content.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript running on Vite for development and build tooling
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design system
- **Styling**: Tailwind CSS with dark theme configuration and custom color variables
- **Rich Text Editing**: TipTap editor with extensions for formatting, links, images, and code blocks
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Authentication**: Session-based authentication with Google OAuth integration

## Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon serverless PostgreSQL with connection pooling
- **Authentication**: Replit Auth system with Passport.js and OpenID Connect strategy
- **Session Management**: Express sessions stored in PostgreSQL with connect-pg-simple
- **API Design**: RESTful API endpoints with JSON request/response format

## Security & Encryption Design
- **End-to-End Encryption**: AES-GCM 256-bit encryption implemented client-side using CryptoJS
- **Key Management**: Master key derivation using PBKDF2 with 100,000 iterations, stored locally in browser
- **Data Protection**: Content Encryption Keys (CEK) for each document, encrypted with master key
- **Server Security**: Server only stores encrypted ciphertext, IVs, and encrypted CEKs
- **User Privacy**: User IDs are hashed using SHA-256 before storage, ensuring non-reversible mapping

## Data Architecture
- **Database Schema**: Separate tables for users, folders, files, attachments, and sessions
- **Folder TTL System**: Configurable time-to-live with automatic soft-delete and permanent cleanup
- **File Versioning**: Basic versioning support for conflict resolution during concurrent edits
- **Attachment Handling**: Encrypted blob storage for file attachments with reference tracking

## Development & Build System
- **Build Tool**: Vite with React plugin for fast development and optimized production builds
- **TypeScript**: Strict type checking across client, server, and shared code
- **Code Organization**: Monorepo structure with shared schema between frontend and backend
- **Development Server**: Vite dev server with middleware integration for API routes

# External Dependencies

## Core Infrastructure
- **Neon Database**: Serverless PostgreSQL database hosting with connection pooling
- **Replit Platform**: Development environment and deployment platform with integrated authentication

## Authentication Services
- **Google OAuth**: OAuth 2.0 integration for user authentication via Google accounts
- **Replit Auth**: Platform-provided authentication service with OpenID Connect support

## UI & Styling Libraries
- **Radix UI**: Headless component primitives for accessibility and behavior
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent iconography

## Rich Text & Media
- **TipTap**: Extensible rich text editor with collaborative editing capabilities
- **Image Processing**: Client-side image handling for document attachments

## Encryption & Security
- **CryptoJS**: Client-side cryptographic library for AES encryption and key derivation
- **Web Crypto API**: Browser-native cryptographic functions for secure key generation

## Development Tools
- **Drizzle Kit**: Database migrations and schema management
- **TypeScript**: Static type checking and enhanced developer experience
- **ESBuild**: Fast JavaScript bundling for production builds