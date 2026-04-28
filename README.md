# HFCL Admin Client

A web-based administration dashboard for **HFCL** (Himachal Futuristic Communications Ltd.) to manage industrial plant operations, device assignments, and workforce configuration. Built for internal teams to register and monitor plant sites, configure shifts, track assigned devices, and maintain operational records.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| UI Components | shadcn/ui (Radix UI primitives) |
| Tables | TanStack Table v8 |
| Validation | Zod v4 |
| HTTP Client | Axios |
| Notifications | Sonner |
| Package Manager | pnpm |

---

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_BACKEND_API_URL` before running.

---

## Folder Structure

```
hfcl-admin-client/
│
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Root layout (fonts, global providers)
│   ├── globals.css
│   ├── login/
│   │   └── page.tsx                  # /login
│   └── (dashboard)/                  # Route group — wraps all authenticated pages
│       ├── layout.tsx                # Dashboard shell (sidebar + header)
│       ├── page.tsx                  # / (dashboard home)
│       └── (administration)/         # Route group — admin modules
│           └── plant-management/
│               ├── layout.tsx        # Mounts PlantProvider (shared state)
│               ├── page.tsx          # /plant-management (list)
│               ├── add/
│               │   └── page.tsx      # /plant-management/add
│               └── [id]/
│                   ├── page.tsx      # /plant-management/[id] (view)
│                   └── edit/
│                       └── page.tsx  # /plant-management/[id]/edit
│
├── components/
│   ├── ui/                           # Base UI primitives (shadcn/ui)
│   │   ├── button.tsx
│   │   ├── badge.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── sheet.tsx
│   │   ├── table.tsx
│   │   └── ...
│   ├── pages/                        # Full page-level components
│   │   └── plant-management/
│   │       ├── index.tsx             # List page (table, search, filters)
│   │       ├── view.tsx              # View page (detail cards)
│   │       └── edit.tsx              # Add / Edit form page
│   ├── app-sidebar.tsx               # Main navigation sidebar
│   ├── site-header.tsx               # Top header bar
│   ├── nav-main.tsx                  # Primary nav links
│   ├── nav-user.tsx                  # User profile nav item
│   └── login-form.tsx                # Login form component
│
├── lib/
│   ├── schema/
│   │   └── plant.schema.ts           # Zod schemas + all derived types
│   ├── data/
│   │   └── plants.ts                 # Dummy plant + device seed data
│   ├── context/
│   │   └── plant.context.tsx         # PlantProvider + usePlants hook
│   ├── helper/
│   │   └── axiosInstance.ts          # Axios instance with auth interceptors
│   ├── routes/
│   │   └── auth.route.ts             # Auth API route constants
│   └── utils.ts                      # cn() utility (clsx + tailwind-merge)
│
├── hooks/
│   └── use-mobile.ts                 # Responsive breakpoint hook
│
├── routes/
│   └── auth.route.ts                 # Client-side route path constants
│
└── public/
    └── images/                       # Static assets
```

---

## Frontend Architecture

### Routing

The app uses **Next.js App Router** with two route groups:

- `(dashboard)` — authenticated shell with sidebar and header. All admin pages live here.
- `(administration)` — nested group for admin modules (currently plant management, expandable to more).

Route groups use parenthesised folder names so they don't appear in the URL.

### State Management

Shared state within a module is handled via **React Context**, scoped to the module's layout. For example, `PlantProvider` is mounted in `app/(dashboard)/(administration)/plant-management/layout.tsx`, which means all plant sub-routes share the same in-memory plant list without prop drilling or global state.

```
PlantProvider (layout.tsx)
├── /plant-management            → usePlants() → plants[]
├── /plant-management/add        → usePlants() → createPlant()
├── /plant-management/[id]       → usePlants() → getPlantById(), toggleStatus(), deletePlant()
└── /plant-management/[id]/edit  → usePlants() → updatePlant()
```

### Schema & Types

All domain types are **derived from Zod schemas** — no duplicate manual interfaces. The single source of truth is `lib/schema/plant.schema.ts`:

```ts
export const plantSchema = z.object({ ... })
export type Plant = z.infer<typeof plantSchema>
```

Runtime validation and compile-time types are always in sync.

### Component Conventions

- **`app/*/page.tsx`** — thin route entry points that just render the corresponding component from `components/pages/`.
- **`components/pages/`** — actual page logic and UI, all `"use client"` components.
- **`components/ui/`** — stateless, reusable primitives. Never import page-level concerns.

### HTTP / API Layer

`lib/helper/axiosInstance.ts` exports a pre-configured Axios instance that:
- Reads `NEXT_PUBLIC_BACKEND_API_URL` from environment
- Sends cookies with every request (`withCredentials: true`)
- Attaches auth tokens via a request interceptor
- Handles 401 responses and token refresh via a response interceptor

---

## Module: Plant Management

| Route | Component | Description |
|---|---|---|
| `/plant-management` | `index.tsx` | Searchable, filterable, paginated table of all plants |
| `/plant-management/add` | `edit.tsx` | Form to register a new plant |
| `/plant-management/[id]` | `view.tsx` | Read-only detail view with action bar |
| `/plant-management/[id]/edit` | `edit.tsx` | Pre-populated edit form |

**Features:**
- Create, view, and edit plant records (name, location code, shift configuration, assigned devices)
- Activate / deactivate plants
- Delete guard — plants with historical records cannot be deleted
- Auto-generated Plant ID (`PLT-001`, `PLT-002`, …)
- All data is tagged with the plant's ID for traceability
