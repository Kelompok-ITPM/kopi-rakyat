<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:prisma-agent-rules -->

## This is Not the Prisma you know

- ESM only (`"type": "module"`), and a driver adapter is mandatory: `new PrismaClient({ adapter })` with `PrismaMariaDb`.
- The generator is `prisma-client` and its `output` is required. Import from the generated path, not from `@prisma/client`.
- `prisma.config.ts` replaces `url` inside the `datasource` block, and `.env` is no longer auto-loaded — import `dotenv/config` yourself.
- `prisma migrate dev` no longer runs `prisma generate` or the seed. Run both explicitly.

<!-- END:prisma-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:context-agent -->

## Project Context (Kopi Rakyat)

Read only the context files relevant to your branch of work before editing code or making decisions; for full-stack feature work, read in this order:

1. **Product scope & domain** — `.agents/context/project-overview.md` (routes, product catalog, variant/pricing rules, out-of-scope boundaries, raw asset inventory)
2. **Architecture & boundaries** — `.agents/context/architecture-context.md` (Next.js 16 server-first stack, Prisma 7 MariaDB, Cloudinary `lib/storage.ts`, dual-port admin isolation via `proxy.ts`, invariants)
3. **UI & design tokens** — `.agents/context/ui-context.md` (light-mode roastery palette, Tailwind v4 `@theme inline` tokens, Montserrat + `lucide-react`, shadcn/ui foundation rules)
4. **Implementation rules** — `.agents/context/code-standards.md` (TypeScript strict, RSC/Server Actions, Prisma 7, Zod validation, styling, file organization)
5. **Workflow & scoping** — `.agents/context/ai-workflow-rules.md` (incremental units, splitting rules, protected `components/ui/*`, definition of done)
6. **Tooling & MCP policy** — `.agents/context/ai-tooling.md` (phase-to-skill/MCP map, doc lookup requirements, hard limits)
7. **Live state & decisions** — `.agents/context/progress-tracker.md` (current phase, completed units, open questions, architecture decisions)
8. **Per-feature specs** — `.agents/feature-specs/frontend/` (`f-1`–`f-11`) and `.agents/feature-specs/backend/` (`b-1`–`b-6`, with `.drawio` diagrams in `diagrams/`) — read the matching spec before implementing a specific page or module

Keep `.agents/context/progress-tracker.md` synchronized after each meaningful implementation unit. When an implementation changes scope, architecture, tokens, or standards, update the authoritative context file first.

## Scope Boundary (Excluded Paths)

Stay inside `kopi-rakyat/` for all application code and context. Treat `../.agents/` (`/MeneProject/ProjectUAS/.agents/`) as excluded: it belongs to academic report authoring, not this codebase.

## Git Workflow

- After completing each step in `.agents/context/progress-tracker.md`, run `git add` and `git commit` with a clear, concise Indonesian commit message.
- Do not run `git push`; notify the owner so they can push.

<!-- END:context-agent -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
