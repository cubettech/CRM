# Cubet Custom CRM

A comprehensive Customer Relationship Management system built with React, Express, TypeScript, and PostgreSQL.

## Overview

This CRM helps sales teams manage their entire customer lifecycle from initial contact through to closed deals. It features a unified pipeline board, contact management, lead tracking, prospect qualification, deal tracking, and comprehensive reporting.

## Key Features

- **Unified Pipeline Board**: Visual Kanban-style board with 5 stages (Leads, Prospects, Proposal Sent, Won, Lost)
- **Contact Management**: CRUD operations with duplicate detection by email
- **Lead Tracking**: Contacts can be marked as leads with source attribution and owner assignment
- **Prospect Management**: Qualified opportunities with estimated values and stage tracking
- **Deal Management**: Auto-created when prospects are marked as won
- **Activity Tracking**: Log calls, emails, meetings, and notes
- **Audit Logging**: Track all status changes and lifecycle transitions
- **Reports & Analytics**: Pipeline value, conversion rates, leads by source
- **Role-Based Access Control (RBAC)**: Three user roles (admin, manager, sales_rep) with permission-based access
- **User Management**: Admin dashboard for creating users, assigning roles, and activating/deactivating accounts

## Data Model

### Core Entities
- **Contact**: Base entity for all people (firstName, lastName, email, company, etc.)
- **Lead**: A state on Contact (isLead=true) with leadSource, leadOwner, leadStatus
- **Prospect**: Qualified organization/opportunity with estimatedValue, presalesOwner
- **Deal**: Won deals only, auto-created from Prospect → Won transition
- **Activity**: Call, Email, Meeting, or Note linked to Contact/Prospect/Deal

### Pipeline Stages
1. **Lead**: New contacts marked as leads
2. **Prospect**: Converted leads with qualified opportunities
3. **Proposal Sent**: Active proposals pending decision
4. **Won**: Closed deals (creates Deal record)
5. **Lost**: Lost opportunities (requires reason + note)

## Tech Stack

- **Frontend**: React 18, TypeScript, TailwindCSS, shadcn/ui, TanStack Query
- **Backend**: Express.js, TypeScript, Drizzle ORM
- **Database**: PostgreSQL (Neon)
- **Authentication**: Email/Password with bcryptjs (session-based)
- **Email**: Resend (for password reset emails)
- **Charts**: Recharts

## Project Structure

```
client/src/
├── components/       # Reusable UI components
│   ├── ui/          # shadcn/ui components
│   ├── app-sidebar.tsx
│   ├── contact-dialog.tsx
│   ├── lead-action-dialog.tsx
│   ├── mark-as-lead-dialog.tsx
│   └── prospect-action-dialog.tsx
├── pages/           # Page components
│   ├── pipeline.tsx     # Main dashboard
│   ├── contacts.tsx     # Contact management
│   ├── leads.tsx        # Lead view
│   ├── prospects.tsx    # Prospect management
│   ├── deals.tsx        # Won deals
│   ├── activities.tsx   # Activity tracking
│   ├── reports.tsx      # Analytics
│   ├── settings.tsx     # Admin configuration
│   ├── audit-log.tsx    # Audit log viewer
│   ├── admin-users.tsx  # User management (admin only)
│   └── admin-roles.tsx  # Role management (admin only)
├── hooks/           # Custom React hooks
│   └── use-current-user.ts  # Current user context with role helpers
└── lib/             # Utility functions

server/
├── routes.ts        # API endpoints
├── storage.ts       # Database operations
├── db.ts           # Database connection
├── middleware/
│   └── rbac.ts     # Role-based access control middleware
└── replit_integrations/auth/  # Password-based authentication

shared/
├── schema.ts        # Drizzle schema & types
└── models/auth.ts   # Auth-related models
```

## API Endpoints

### Contacts
- `GET /api/contacts` - List all contacts
- `POST /api/contacts` - Create contact
- `PATCH /api/contacts/:id` - Update contact
- `DELETE /api/contacts/:id` - Delete contact

### Lifecycle Transitions
- `POST /api/lifecycle/convert-to-prospect` - Convert lead to prospect
- `POST /api/lifecycle/mark-proposal-sent` - Move to proposal stage
- `POST /api/lifecycle/mark-won` - Mark as won (creates deal)
- `POST /api/lifecycle/mark-lost` - Mark as lost (requires reason)

### Settings
- `GET/POST/PATCH/DELETE /api/lead-sources` - Manage lead sources
- `GET/POST/PATCH/DELETE /api/loss-reasons` - Manage loss reasons

### Data Views
- `GET /api/pipeline` - Pipeline board data with stats
- `GET /api/reports` - Analytics and metrics
- `GET /api/prospects` - List prospects
- `GET /api/deals` - List deals
- `GET /api/activities` - List activities

### Custom Fields (Admin Only)
- `GET /api/custom-fields` - List all custom fields
- `POST /api/custom-fields` - Create custom field
- `PATCH /api/custom-fields/:id` - Update custom field
- `DELETE /api/custom-fields/:id` - Delete custom field

### Audit Logs
- `GET /api/audit-logs` - List audit logs with optional filters (entityType, action, startDate, endDate)

### Admin Routes (Admin Only)
- `GET /api/admin/users` - List all users
- `POST /api/admin/users` - Create new user
- `PATCH /api/admin/users/:id` - Update user (role, status)

## Development

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key (auto-provided)

### Commands
- `npm run dev` - Start development server
- `npm run db:push` - Push schema changes to database

## User Preferences

- Dark mode support (toggle in header)
- Professional blue color scheme
- Inter font family

## Recent Changes

- **January 2026**: Replaced Replit Auth with email/password authentication
  - Login and registration pages with secure password requirements (min 6 characters)
  - Passwords hashed with bcryptjs before storage
  - Session-based authentication with PostgreSQL session storage
  - Forgot password flow with email-based reset using Resend
  - Password reset tokens expire after 1 hour
  - Admin user creation requires password field
  - Email is immutable after user creation
- **January 2026**: Custom Fields management in Settings (admin-only)
  - Support for text, number, date, dropdown, and boolean field types
  - Fields can be assigned to contacts, prospects, or deals
  - Required/optional flag and active/inactive status
- **January 2026**: Audit Log viewer page with filtering by entity type, action, and date range
- **January 2026**: Enhanced Reports page with:
  - Pipeline Value by Stage breakdown (Forecast vs Revenue)
  - Average Time per Stage calculations
  - Advanced filters (Owner, Lead Source, Pipeline Stage)
- **January 2026**: Added Role-Based Access Control (RBAC) with three user roles
  - Admin: Full access including user management
  - Manager: Can view all data and manage team members
  - Sales Rep: Can manage own contacts, leads, and activities
- **January 2026**: Admin User Management page for creating/editing users and managing roles
- **January 2026**: RBAC middleware protects admin routes on backend
- **January 2026**: Frontend role guards redirect unauthorized users
- **January 2026**: Monthly Trend report calculates real data from contacts, prospects, and deals
- **January 2026**: Prospect dialog shows read-only state for won/lost prospects
- **January 2026**: Dynamic User Roles Management
  - Added roleDefinitions table for dynamic role management
  - Admin page for creating/editing/deleting custom roles
  - System roles (admin, manager, sales_rep) cannot be modified
  - User role column changed from enum to varchar for flexibility
- **January 2026**: Lead Toggle in Contacts List
  - Added toggle button column to contacts table for quick lead conversion
  - Toggle ON opens "Mark as Lead" dialog with lead source and owner selection
  - Toggle OFF removes lead status from contact
  - New GET /api/users endpoint for all authenticated users to fetch lead owners
- Initial MVP implementation with full pipeline functionality
- Seeded default lead sources and loss reasons
