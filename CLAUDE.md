# Activepieces — Coding Rules

## Coding Conventions

- **No `any` type** — Use proper type definitions or `unknown` with type guards.
- **No type casting** — Do not use `as SomeType` to force types. Remove unnecessary casts.
- **No deprecated APIs** — Check JSDoc before using any library method. If it carries `@deprecated`, use the recommended replacement (e.g. prefer `z.enum` over `z.nativeEnum`).
- **Go-style error handling** — Use `tryCatch` / `tryCatchSync` from `@activepieces/shared`.
- **Named parameters** — Always use a single destructured object parameter instead of positional arguments for functions with more than one parameter.
- **Exported types and constants at end of file** — Place them after all logic (functions, hooks, components, classes). This keeps logic front and centre and groups the public contract at a predictable location.
- **Helper functions** — Define non-exported helpers outside of const declarations.
- **Comments** — Only comment to explain *why* something is done, never *what* the code is doing.
- **Util file exports** — Group multiple plain functions/constants into a single named `const` and export that object (e.g. `export const myUtils = { fn1, fn2 }`). **React components** should be **named exports** — do not bundle them into a wrapper object.
- **File order** — Imports → Exported functions/constants → Helper functions → Types.

## Server Backend (`packages/server/api`)

### Tech Stack

- **Framework**: Fastify 5
- **ORM**: TypeORM with PostgreSQL
- **Job Queues**: BullMQ
- **Cache/Redis**: ioredis
- **Observability**: OpenTelemetry
- **Language**: TypeScript (strict)

### Project Structure

- `src/app/` — Feature modules (flows, pieces, tables, authentication, webhooks, etc.)
- `src/app/database/` — Database migrations and connection setup (TypeORM)
- `src/app/helper/` — Shared server utilities

### Patterns

- **Controllers**: Use `FastifyPluginAsyncTypebox` pattern for route definitions with TypeBox schema validation.
- **HTTP methods**: Use `POST` for all create and update operations.
- **Feature modules**: Each module typically has controller, service, and entity files.
- **Array columns in TypeORM entities**: Always use this pattern:
  ```ts
  columnName: {
      type: String,
      array: true,
      nullable: false,
  }
  ```

### Database Migrations

- Before creating or modifying a migration, **read the [Database Migrations Playbook](https://www.activepieces.com/docs/handbook/engineering/playbooks/database-migration)** first.
- Migrations are generated and managed via TypeORM.
- Never modify entities directly without a migration.
- Keep enterprise features isolated in `src/app/ee/`.

### Engine Error Handling

- **Always throw `ExecutionError` subclasses** (from `@activepieces/shared`) instead of plain `Error`. The engine uses `tryCatchAndThrowOnEngineError` which only propagates errors of type `ExecutionErrorType.ENGINE` — plain `Error` instances are silently swallowed and treated as user-level failures.
- Use `EngineGenericError` for engine-level failures (e.g. failed API calls to the server).
- Use existing specific error classes (`ConnectionNotFoundError`, `StorageLimitError`, `PausedFlowTimeoutError`, etc.) when applicable.

## Web Frontend (`packages/web`)

### Tech Stack

- **Framework**: React 18 with React Router v6
- **Build**: Vite
- **UI Components**: Shadcn/Radix UI (`src/components/ui/`)
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form + Zod validation
- **Styling**: Tailwind CSS
- **Flow Builder**: XYFlow for visual flow editor
- **Language**: TypeScript (strict)

### Project Structure

- `src/components/ui/` — Shared Shadcn/Radix UI primitives
- `src/features/` — Feature-based folders (flows, pieces, tables, auth, billing, etc.)
- `src/lib/` — Shared utilities and helpers
- `src/app/` — App-level routing and layout

### Tailwind / Styling

- **Always use `cn()` from `@/lib/utils` for className composition.** It uses `clsx` + `tailwind-merge` and handles conflicts and conditionals correctly. Never use template literals or string concatenation for `className` props.
- **Never use negative margins** (`-mt-`, `-mb-`, `-mx-`, etc.). Use `gap`, `padding`, or `space-*` utilities instead.

### Components

- **Reuse existing components before creating new ones.** Search the repo for existing implementations before building something new.
- **If an existing component isn't a perfect fit**, extend it (e.g. add an optional prop) in a backwards-compatible way rather than creating a parallel one.

### React Hook Form

- **Always use `zodResolver`** — Wire the Zod schema directly to the form: `useForm({ resolver: zodResolver(MySchema) })`.
- **Always set `defaultValues`** — Prevents uncontrolled→controlled warnings and ensures clean resets.
- **Use `mode: 'onChange'`** — Gives immediate validation feedback as the user types.
- **Reset forms via `key`, not `form.reset()`** — When a dialog or parent re-opens, pass a new `key` to the form component so React remounts it cleanly:
  ```tsx
  <MyForm key={open ? 'open' : 'closed'} />
  ```
- **Separate dialog state from form logic** — The dialog component owns `open` state; the form is a separate child component. Do this from the start:
  ```tsx
  const MyDialog: React.FC<Props> = ({ open, onOpenChange }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <MyForm key={open ? 'open' : 'closed'} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  );
  ```
- **Always use `<FormField>` + `render` prop** — Wrap every field in `<FormField name="..." render={({ field }) => <FormItem>...</FormItem>} />`. Always include `<FormMessage />` inside `<FormItem>`.
- **Use `form.watch()` for conditional rendering** — When a field value controls what other fields or UI is shown. Do not mirror form values into separate `useState`.
- **Use `form.setValue()` for cascading field updates** — When changing one field should reset or update related fields.
- **Server errors go to `root.serverError`** — Set with `form.setError('root.serverError', { type: 'manual', message: '...' })`. Clear at the top of `handleSubmit`. Render below the fields, outside `<ScrollArea>`.
- **Wrap the `<form>` element in `<Form {...form}>`** — Use `form.handleSubmit(handleSubmit)` on the native `<form>`. Submit button must be inside `<form>` with `type="submit"`. Cancel buttons must have `type="button"`.

### React Patterns

**Never use `useEffect` for:**

- Deriving state from props or other state — calculate directly in the component body.
- Reacting to user interactions — use event handlers instead.
- Reinitializing component state when a prop changes — have the parent pass a new `key`.
- Chaining state updates — derive the value during render or handle it in the event handler.
- Transforming data for rendering — calculate inline during render.
- Passing data upward to a parent — lift state up or use a shared store.

### Query Feature Guards

When a server endpoint is gated by `platformMustHaveFeatureEnabled` (returns HTTP 402), the corresponding `useQuery` hook **must** include `enabled: platform.plan.<flag>` so the request never fires when the feature is off.

```ts
const { platform } = platformHooks.useCurrentPlatform();
return useQuery({
  queryKey: [...],
  queryFn: ...,
  enabled: platform.plan.someFeatureEnabled,
});
```

- If the query already has an `enabled` condition, combine them: `enabled: !!existing && platform.plan.<flag>`.
- For pages with plan-gated content, also wrap with `LockedFeatureGuard`.

### Query Error Handling

- Add `meta: { showErrorDialog: true }` to `useQuery` hooks that fetch primary page data (table rows, list data).
- **Do NOT add** `showErrorDialog` to minor/auxiliary queries (feature flags, piece metadata, single-item fetches).
- Rule of thumb: if the query failure would leave the user staring at an empty page with no explanation, it should have `showErrorDialog`.

## Verification

- Always run `npm run lint-dev` before considering a task complete.

## Useful Links

- [Database Migrations Playbook](https://www.activepieces.com/docs/handbook/engineering/playbooks/database-migration)
- [TypeORM Migrations Docs](https://orkhan.gitbook.io/typeorm/docs/migrations)
