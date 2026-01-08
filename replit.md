# Inventory Management System

## Overview

This is a full-stack inventory management application built with React on the frontend and Express on the backend. The system allows users to create, read, update, and delete inventory items with custom IDs, descriptions, tags, and quantity tracking. The application uses a PostgreSQL database for persistent storage and features a modern, responsive UI with shadcn/ui components.

## Recent Changes

- **In-Memory Storage**: Replaced PostgreSQL database with in-memory storage for instant, reliable operation
  - Data is pre-seeded with sample inventory items on startup
  - Note: Data resets when server restarts (not persistent)
- **Import/Export**: Added data import/export functionality in Settings panel
  - Export: Download current inventory as JSON or CSV file
  - Import: Upload JSON or CSV files to add items to inventory
  - CSV format supports flexible column matching (ID, name, description, tags, quantity)
- **Quick Edit Mode**: Toggle switch in toolbar enables inline editing
  - Hover over name, description, or quantity fields to edit inline
  - Tags can be removed by clicking (shows X on hover)
  - Add tags via plus button dropdown with all available tags
- **Settings Panel**: Added comprehensive settings menu (gear icon in top-right)
  - Theme modes: Light, Dark, and System (auto-detect)
  - UI Scale: Small (14px), Medium (16px), Large (18px)
  - Custom Theme Colors: HSL format (e.g., "220 90% 56%") for Primary, Accent, and Background colors with live preview swatches
  - All preferences persist to localStorage under key "inventory-preferences"
- **Logging System**: Comprehensive logging added for both frontend and backend operations
  - Frontend logs: `[ACTION START/COMPLETE/ERROR]` with timestamps
  - Backend logs: `[BACKEND START/COMPLETE/ERROR]` with timestamps  
- **Wait-and-Check Verification**: After each mutation (create/update/delete), the frontend waits 500ms then verifies the action persisted to the backend via a GET request
- **UI Improvements**: Replaced "stock" terminology with "quantity" throughout the UI
- **Test IDs**: Added data-testid attributes to all interactive elements for e2e testing
- **Error Resilience**: Server gracefully handles database timeouts with 503 responses instead of crashing

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **Animations**: Framer Motion for smooth transitions
- **Forms**: React Hook Form with Zod validation

The frontend follows a component-based architecture with:
- Pages in `client/src/pages/`
- Reusable UI components in `client/src/components/ui/`
- Custom hooks in `client/src/hooks/`
- Shared utilities in `client/src/lib/`
- Context providers in `client/src/contexts/` (e.g., PreferencesContext for theme/settings)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Storage**: In-memory storage (MemStorage class)
- **API Design**: RESTful endpoints with type-safe route definitions
- **Validation**: Zod schemas shared between frontend and backend

The backend uses a storage pattern:
- `server/storage.ts` - In-memory storage implementation with CRUD operations
- `server/routes.ts` - Express route handlers

### Shared Code
- `shared/schema.ts` - Drizzle table definitions and Zod schemas
- `shared/routes.ts` - API route definitions with input/output types

This shared folder pattern ensures type safety across the full stack.

### Build System
- **Development**: Vite dev server with HMR
- **Production**: Vite builds the client, esbuild bundles the server
- **Database Migrations**: Drizzle Kit for schema management

## External Dependencies

### Storage
- **In-Memory**: JavaScript Map-based storage that resets on server restart

### UI Libraries
- **Radix UI**: Headless component primitives (dialogs, dropdowns, tooltips, etc.)
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel component
- **CMDK**: Command palette component
- **Vaul**: Drawer component

### Development Tools
- **Vite**: Build tool and dev server
- **TypeScript**: Type checking across the full stack
- **Tailwind CSS**: Utility-first CSS framework
- **PostCSS/Autoprefixer**: CSS processing

### Fonts
- Google Fonts: Outfit (display), Plus Jakarta Sans (body), Fira Code (mono)