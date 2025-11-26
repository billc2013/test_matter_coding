# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a physics simulation demonstrating conservation of momentum using Matter.js and React. The application visualizes elastic collisions between two boxes in a frictionless environment with configurable masses and velocities.

## Build and Development Commands

```bash
# Start development server (runs on localhost with hot reload)
npm run dev

# Build for production (compiles TypeScript and bundles with Vite)
npm run build

# Preview production build
npm run preview
```

## Architecture

### Tech Stack
- **Framework**: React 19.2 with functional components and hooks
- **Physics Engine**: Matter.js 0.20.0 for collision detection and physics simulation
- **Build Tool**: Vite 7.2.4
- **Language**: Mixed JSX and TypeScript (primary source files are JSX)

### Application Structure

**Entry Point**: `index.html` → `src/main.jsx` → `src/App.jsx`

**Main Component** (`src/App.jsx`):
- Implements the complete momentum simulation UI and physics
- Uses React refs to manage Matter.js engine, runner, and scene lifecycle
- Physics configuration: zero gravity, perfect elastic collisions (restitution: 1.0), no friction
- Real-time stats tracking via Matter.js Events system (`afterUpdate` event)
- Simulation resets on parameter changes via `useEffect` dependency on `params` state

**Physics Setup for sim 1**:
- Two boxes with configurable mass and velocity
- Bounded by four static walls with perfect elasticity
- Bodies configured with `inertia: Infinity` to prevent rotation
- Momentum calculation: p = m × v, tracked for both boxes and total system

**Physics Setup for sim 2**:
- Two boxes on a third surface that acts like a table but wihtout legs
- controls for velocity
- bodies configured with default friction and inertia values
- Box velocities displayed throughout the sim

**Alternative Implementation** (`src/sim_file.jsx`):
- Similar simulation but missing pause/play controls
- Can be used as reference or backup implementation

**Legacy Files**:
- `src/main_old.ts` - Previous TypeScript-based entry point
- `src/counter.ts` - Unused counter utility
- `src/claude.jsx` - Similar to `App.jsx` with minor differences

### TypeScript Configuration

Project uses strict TypeScript with bundler module resolution. Key compiler options:
- Target: ES2022
- Strict mode enabled with additional linting rules (noUnusedLocals, noUnusedParameters)
- `noEmit: true` (Vite handles bundling)
- Supports both `.ts` and `.jsx` files (mixed codebase)

## Matter.js Integration Patterns

When working with Matter.js in this project:

1. **Use best practices for working with Matter-js**
- rely on LLM training for best practices for coding matter-js in a react (.jsx and .ts) coding envrionment.