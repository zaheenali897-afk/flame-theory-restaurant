# Installed skills

These are instruction files for Claude Code, kept in `.claude/skills`. They do not ship with the website. Each was read for unsafe commands, hidden text and requests for secrets before it was added, and none may override the security rules in [Architecture](ARCHITECTURE.md).

"Used" marks the skills opened and followed while building this version. The rest are there for later work.

| Skill | Source | Kind | For |
| --- | --- | --- | --- |
| `gsap-core` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | Tween basics |
| `gsap-timeline` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | Sequencing |
| `gsap-scrolltrigger` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | Scroll scenes |
| `gsap-plugins` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | SplitText and others |
| `gsap-react` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | Used: `useGSAP` clean-up rules |
| `gsap-performance` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | Official | Cheap properties to animate |
| `prisma-upgrade-v7` | [prisma/skills](https://github.com/prisma/skills) | Official | Used: driver adapter and config for Prisma 7 |
| `prisma-client-api` | [prisma/skills](https://github.com/prisma/skills) | Official | Queries |
| `prisma-cli` | [prisma/skills](https://github.com/prisma/skills) | Official | Migrations |
| `neon-postgres` | [neondatabase/agent-skills](https://github.com/neondatabase/agent-skills) | Official | Pooled and direct connections |
| `supabase` | [supabase/agent-skills](https://github.com/supabase/agent-skills) | Official | Storage |
| `supabase-postgres-best-practices` | [supabase/agent-skills](https://github.com/supabase/agent-skills) | Official | Indexes and queries |
| `react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Official | React performance |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Official | Interface review |
| `deploy-to-vercel` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Official | Deployment |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | Official | Used: art direction |
| `webapp-testing` | [anthropics/skills](https://github.com/anthropics/skills) | Official | Playwright |
| `threejs-react-three-fiber` | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Community | R3F patterns |
| `threejs-shaders` | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Community | Shaders |
| `threejs-performance` | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Community | 3D budgets |

The chart on the admin overview also followed the `dataviz` skill that comes with Claude Code.

No skill was found that was worth adding for restaurant ordering, content management or accessibility testing. Accessibility was checked with axe-core instead.
