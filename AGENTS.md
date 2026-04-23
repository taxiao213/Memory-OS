# AGENTS.md

## Project Overview

TypeScript monorepo (npm workspaces + Turborepo) for MemoryOS — a memory management and knowledge base system.

**Packages:** `@memory-os/core` (library), `@memory-os/mcp-server` (MCP server), `@memory-os/api-server` (Express API), `@memory-os/web` (React+Vite UI), `@memory-os/cli` (Commander.js CLI).

**Node.js:** >=18. All packages use ESM (`"type": "module"`), except `api-server` which uses CommonJS.

## Build & Run Commands

```bash
npm run build          # Build all packages (tsc + vite for web)
npm run dev            # Start web dev server (Vite on port 5173)
npm run clean          # Remove all dist/ dirs and server PID files

# Per-package (from packages/<pkg>/):
npm run build          # tsc (+ vite build for web)
npm run dev            # tsc --watch or vite dev
npm run lint           # eslint src --ext .ts{,.tsx}
```

## Testing

**Framework:** Vitest ^1.3.0 (no vitest config files — defaults used).

```bash
cd packages/<pkg> && npm test                    # Run all tests in package
cd packages/<pkg> && npx vitest run -t "name"    # Run single test by name
cd packages/<pkg> && npm run test:watch          # Watch mode (core only)

# E2E (Python Playwright, run from workspace root):
python3 test_memoryos.py
python3 test_language.py
```

**Note:** Test directories exist (`core/tests/`, `mcp-server/tests/`) but are currently empty. Add test files as `*.test.ts` in `src/`.

## Linting & Formatting

```bash
cd packages/<pkg> && npm run lint    # ESLint (TypeScript rules)
npx prettier --check "packages/*/src/**/*.{ts,tsx}"   # Check formatting
npx prettier --write "packages/*/src/**/*.{ts,tsx}"   # Fix formatting
```

**ESLint:** `eslint:recommended` + `@typescript-eslint/recommended`. Warns on `no-explicit-any` and `no-console`.

**Prettier:** Single quotes, semicolons, trailing commas (ES5), 100 char width, 2-space indent, LF line endings, arrow parens avoided for single params (`x => x` not `(x) => x`).

## Code Style

### TypeScript
- **Strict mode** enabled: `noImplicitAny`, `strictNullChecks`, `noUnusedLocals`, `noUnusedParameters`.
- Use explicit types for function parameters and return values.
- Prefer `Optional<T>` over `Union[T, None]` patterns; use `T | undefined` in TS.
- Avoid `any` — prefer `unknown` and narrow with type guards.
- ES modules (`import`/`export`), not CommonJS (`require`).

### Naming
- **Classes:** PascalCase (`MemoryManager`, `SearchEngine`)
- **Functions/methods:** camelCase (`processMemory`, `findByDate`)
- **Constants:** UPPER_SNAKE_CASE (`MAX_MEMORY_SIZE`)
- **Private members:** prefix with `_` (`_validateInput`)
- **Files:** camelCase for modules (`memoryStore.ts`), PascalCase for React components (`MemoryCard.tsx`)

### Imports
- Use named exports over default exports for libraries/utility modules.
- Default exports acceptable for React components and page-level modules.
- Group imports: (1) node builtins, (2) external packages, (3) `@memory-os/*` workspace deps, (4) local relative imports. Blank line between groups.
- Use `@/` path alias in `web` package (maps to `./src/`).

### React (web package)
- Use functional components with hooks.
- State management via Zustand stores.
- Tailwind CSS for styling, `clsx` + `tailwind-merge` for conditional classes.

### File Organization
- Keep files under 350 lines. Split large files into focused modules (utilities, constants, types, components).
- Separate concerns: types, utils, business logic into distinct files/modules.

### Error Handling
- Use specific error classes, not generic `Error`.
- Always provide context in error messages.
- Log errors with structured data — never log secrets, tokens, or PII.

### Comments
- Do not add comments unless explicitly asked.
- Use JSDoc for public API documentation when needed.

## Monorepo Structure

```
memory-os/
├── packages/
│   ├── core/src/          # Pure TS library (memory, search, knowledge, utils)
│   ├── mcp-server/src/    # MCP protocol server
│   ├── api-server/src/    # Express REST API (CommonJS)
│   ├── web/src/           # React SPA (Vite, Tailwind, Zustand)
│   └── cli/src/           # Commander.js + Ink CLI
├── turbo.json             # Turborepo task config
├── tsconfig.json          # Root TS config (all packages extend this)
├── .eslintrc.json         # Shared ESLint config
└── .prettierrc            # Shared Prettier config
```

**Dependency order:** `core` is the base; `mcp-server`, `api-server`, `cli` depend on it; `web` is standalone.

**Turborepo:** `build` tasks run in dependency order (`^build`). `test` and `lint` depend on `^build` completing first.

## CI/CD

- **GitLab CI** (`.gitlab-ci.yml`): build → test → publish → verify. Publishes to NPM on tags.
- **GitHub Actions** (`.github/workflows/publish.yml`): build + test → publish on release creation.
- Both use Node 20. Tests currently have `allow_failure: true` / `continue-on-error: true`.

## Key Libraries

| Library | Usage |
|---------|-------|
| `gray-matter` | Frontmatter parsing (core) |
| `marked` | Markdown processing (core) |
| `chokidar` | File watching (core) |
| `@modelcontextprotocol/sdk` | MCP protocol (mcp-server) |
| `express` | HTTP server (api-server) |
| `zustand` | State management (web) |
| `axios` | HTTP client (web) |
| `react-router-dom` | Routing (web) |
| `commander` + `ink` | CLI framework (cli) |

## Project Memory

### Session Notes (2026-03-21)
- **Node.js version:** v24.11.1 (compatible with >=18 requirement)
- **npm version:** 11.6.2
- **Core package:** Already built (dist/ exists with index.js, index.d.ts, etc.)
- **Web dev server:** Running on http://localhost:5173/ (PID: 94577)
- **Dependencies:** Root and web packages have node_modules; core uses workspace linking
- **Project structure:** Well-organized monorepo with clear separation of concerns
- **Current state:** Functional web UI, core library ready, MCP server and API server ready for integration

### Verified Features (task.md requirements - all passing)
All feature categories tested and verified working:
- **IDE/CLI Source Tag Selector** ✅ — Button selector with 9 predefined options + custom source input (preserved across sessions)
- **Memory Title Input** ✅ — Dedicated title field in new memory form
- **Memory Creation/Save** ✅ — Auto-saves to localStorage as `.md`, toast notification on success (no system dialog)
- **Delete Functionality** ✅ — Single delete (🗑️ button) and batch delete (checkboxes + select all)
- **Dashboard Statistics** ✅ — Total memories, AI tools (source count), storage — all real-time
- **Calendar View** ✅ — Month/week/day views with correct local timezone dates
- **Knowledge Base** ✅ — Tag cloud (consistent 14px font), project categorization, trend analysis
- **Settings** ✅ — Theme (light/dark Catppuccin Mocha), language (zh-CN/en), data export/import, Obsidian sync (ZIP export)
- **Memory Filters** ✅ — Time filter, tag filter (`#tag` buttons), project filter (dropdown)
- **Memory Cards** ✅ — Show title, content preview, project name (`📁 project`), tags (`#tag`), source icon, preview/download buttons
- **About Page** ✅ — Project intro, GitHub link, WeChat contact

### Recent Changes (2026-03-21)
- `packages/web/src/App.tsx`:
  - Replaced source text input with button selector (9 IDE/CLI options + custom input)
  - Added `newMemoryTitle` state and title input field in new memory modal
  - Added `isRefreshing` state with loading animation on refresh button
  - Added toast notification system (replaces alert() for success messages)
  - Added `previewMemory` state with preview modal
  - Added `downloadMemoryMd` function for explicit download
  - Added `selectedProject` state and project filter dropdown on memories page
  - Added custom source persistence (`memory-custom-sources` localStorage key)
  - Fixed knowledge base tag cloud (consistent 14px font, shows user tags not sources)
  - Fixed knowledge base → memories navigation (passes tag/project filter correctly)
  - Added project name (`📁 project`) display on dashboard and memories page cards
  - Added preview (`👁️ 预览`) and download (`⬇️ 下载`) buttons with text + icon
  - Replaced Obsidian sync API calls with client-side ZIP export
  - Removed sync button from header
  - Improved dark theme (Catppuccin Mocha palette)
  - Fixed import to support bold metadata format (`**日期**: xxx`) in addition to YAML frontmatter
  - Added About page with project intro, GitHub, WeChat contact info

### Known Issues & TODOs
- [ ] Unit tests missing (core/tests/, mcp-server/tests/ empty)
- [ ] web/src/App.tsx is ~4000 lines (needs refactoring to meet 350-line limit)
- [ ] Tailwind config missing in web package (despite being a dependency)
- [ ] PostCSS config missing in web package (despite being a dependency)
- [ ] api-server uses CommonJS while rest of project uses ESM
- [ ] No TypeScript strict mode enforcement in web package (noUnusedLocals/noUnusedParameters disabled)
- [ ] Zustand and React Router in dependencies but not used (useState + state-based nav instead)
- [ ] MemoryCard.tsx component exists but unused in App.tsx
- [ ] API URL hardcoded to `http://localhost:3000` (should be configurable)

### Quick Start (Verified)
```bash
cd memory-os
npm run dev          # Start web UI on http://localhost:5173
npm run web:status   # Check if running
npm run web:stop     # Stop the server
```

### Architecture Notes
- **Core library** handles all memory CRUD, search, and knowledge operations
- **MCP server** exposes core functionality as tools for AI models
- **API server** provides REST endpoints for web UI
- **Web UI** uses useState for state (not Zustand), state-based nav (not React Router), inline styles (not Tailwind)
- **CLI** offers terminal access to all features via Commander.js
