# Travix CRM project rules

- Figma Dashboard source is the [Travix CRM Dashboard frame](https://www.figma.com/design/2tZGgMLG7P3CGstYNBKZuR/Team-3---CRM-Travel-B2B?node-id=2258-3244).
- Figma is the visual source of truth.
- Use the connected Figma MCP to inspect frames, components, variants, and design tokens before implementation.
- Preserve the existing React, TypeScript, Vite, Tailwind CSS, and component architecture.
- Change only the affected components. Do not redesign unrelated sections.
- Compare Figma with React and summarize differences before editing.
- Run the existing build and relevant tests before proposing a commit.
- Create a descriptive feature branch for approved design changes.
- Use GitHub pull requests and Vercel Preview for verification.
- Never merge or deploy to production without explicit user approval.
- Never modify the original Figma file without explicit permission.
- Never commit credentials, tokens, or environment secrets.

## Team Collaboration & Git Workflow

1. Each collaborator must create a separate, descriptive feature branch from the latest `origin/main` before making code changes.
2. Never commit or push directly to `main`.
3. Submit all changes through GitHub pull requests targeting `main`.
4. Each pull request must describe the changes, affected components, Figma references, and validation results.
5. Before proposing a pull request, run `npm run build` and any relevant tests.
6. Collaborators must not merge their own pull requests without explicit approval from the repository owner.
7. Never modify another collaborator's active branch without permission.
8. Never force-push to `main` or delete `main`.
9. Never change Vercel production settings or trigger a manual production deployment without the owner's permission.
10. Before starting work, fetch the latest changes and check for potential conflicts.
11. Keep shared React components and design tokens consistent with Figma.
12. If uncertain about ownership, overlapping work, or merge conflicts, stop and ask before changing code.
