# Authentication Migration & UI Refactor - CHANGES Report

## Overview
This document tracks the evolution of the Manshya platform, including the migration of authentication logic to Next.js and the comprehensive UI/UX refactor.

## Part 1: Auth Migration (Completed)
Authentication logic (register/login/logout) was moved from `apps/api` (Elysia) to `apps/web` (Next.js) to leverage Next.js features and simplify state management.

### Key Changes
- **Auth API**: Moved to `apps/web/app/api/auth/*`. Uses `postgres` (postgres.js) and `argon2`.
- **Session**: HttpOnly cookies (`session_token`) managed by Next.js.
- **Shared Package**: Created `@manshya/shared` for shared types/schemas.
- **Legacy API**: `apps/api` cleaned up (auth routes removed), now focuses on business logic/data.

---

## Part 2: UI/UX Refactor (Completed)
A complete redesign of the user interface to ensure a modern, accessible, and responsive experience.

### Key Features
- **Modern Design System**: Rebuilt using **Tailwind CSS v4** and **shadcn/ui** components.
- **Theme Support**: Added Light/Dark mode toggle using `next-themes`.
- **Responsive Navigation**:
  - Desktop: Fixed header with frosted glass effect (backdrop-blur).
  - Mobile: Hamburger menu with slide-in animation.
  - Scroll-aware: Hides on scroll down, shows on scroll up (smart navbar).
- **New Routes**:
  - `/`: Completely redesigned Landing Page with GSAP animations and semantic structure.
  - `/vote`: Public page for community polls (Placeholder).
  - `/dashboard`: Protected Admin dashboard with role-based access control.

### Fixes & Improvements
- **Next.js 16 Compatibility**: Fixed "Promise enumeration" errors by removing improper usage of `params` props in Client Components.
- **Auth Pages**:
  - Unified Login/Register tabs in `/auth`.
  - Added session redirect: If logged in, `/auth` redirects to `/vote`.
  - Step-by-step registration flow improvements.
- **Typography**: Standardized usage of **Cairo** font with multiple weights.
- **Performance**: Optimized animations using GSAP Context and proper React cleanup.

### How to use the new features
1. **Theme Toggle**: Click the Sun/Moon icon in the navbar.
2. **Admin Dashboard**: Log in with an admin account and visit `/dashboard`.
3. **Public Voting**: Visit `/vote` (accessible to all).

## Architecture Status

```mermaid
graph TD
    User[User Browser]
    
    subgraph "Next.js (Web App :3000)"
        UI[New UI / Theme Provider]
        AuthUI[Auth Pages / Forms]
        NextAPI[Next.js API Routes]
    end
    
    subgraph "Elysia (Backend API :3001)"
        APIServer[Elysia Server]
        WSS[WebSocket Server]
    end
    
    DB[(PostgreSQL)]
    
    User --> UI
    UI --> NextAPI
    UI --> APIServer
    NextAPI --> DB
    APIServer --> DB
    
    classDef new fill:#e1f5fe,stroke:#01579b,stroke-width:2px;
    class UI,AuthUI,NextAPI new;
```
