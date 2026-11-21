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
