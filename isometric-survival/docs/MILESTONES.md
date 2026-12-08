
# Milestones

## M0 - Design

Status: Complete

## M1 - Project Foundation

Status: Complete

## M2 - Core Architecture

Status: Complete through M2.06

Systems:
- Game Runtime
- Application Bootstrap
- Typed Event Bus
- Plugin Manager
- State Manager
- Asset Manager
- Performance Manager
- Lifecycle Management

## M3 - Isometric World

Status: In Progress

### M3.01 - Coordinate System

- Tile to world conversion
- World to tile conversion
- Negative coordinate support
- Coordinate unit tests

### M3.02 - Tilemap

- Procedural terrain atlas
- Isometric Phaser Tilemap
- Ground rendering
- Chunk-based rendering

### M3.03 - Camera

- Camera initialization
- Camera pan
- Camera zoom
- Responsive viewport

### M3.04 - Depth Sorting

- Foot-point depth calculation
- Phaser depth adapter
- Depth unit tests

### M3.05 - Chunk Manager

- Chunk coordinate
- Chunk key
- Active chunk tracking
- Chunk neighborhood

### M3.06 - Chunk Generation

- Deterministic seed
- Coordinate-based generation
- 16 x 16 tile generation

### M3.07 - Chunk Loading

- Active chunk generation
- Phaser tilemap creation
- Chunk rendering

### M3.08 - Chunk Unloading

- Inactive chunk detection
- Tilemap destruction
- Cache cleanup
- Memory cleanup

### M3 Acceptance Criteria

- Isometric world visible.
- Camera can move.
- Chunks can load.
- Chunks can unload.
- World coordinates remain consistent.
- Unit tests pass.
- Typecheck passes.
- Production build succeeds.

## M4 - Player System

- Player Entity
- Player Movement
- Animation
- Collision
- Touch Controls
- Keyboard Controls
- Interaction System

## M5 - Survival System

- Health
- Hunger
- Thirst
- Stamina
- Fixed Tick Simulation
- State Machine

## M6 - Inventory and Crafting

- Resource Nodes
- Gathering
- Inventory
- Item Definition
- Item Stacking
- Crafting Recipes
- Basic Building

## M7 - Save System

- IndexedDB
- Save Repository
- Autosave
- Manual Save
- Migration
- Export
- Import

## M8 - Plugin System

- Plugin Registry
- Plugin API
- Plugin Lifecycle
- Dependencies
- Permissions
- Content Pack
- Integrity Check
- Rollback

## M9 - Mobile Optimization

- Responsive Layout
- Touch UI
- Quality Settings
- Asset Optimization
- Chunk Performance
- PWA
- Service Worker
- Offline Cache

## M10 - Final QA

- Regression Test
- Browser Test
- Performance Test
- Security Review
- Storage Review
- Mobile Device Test
- Production Build
- Deployment

## Development Rules

- One milestone at a time.
- Do not skip acceptance criteria.
- Do not claim tests pass without actual results.
- Preserve previous working systems.
- Record important changes in CHANGELOG.md.
