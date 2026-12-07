# Belize Class Club Portal

Management portal for Condomínio Belize Class Club. React + TypeScript + Vite + Tailwind + shadcn/ui,
backed by Supabase (Postgres, Auth, Edge Functions), deployed to GitHub Pages.

## Access model

- Members are created **only by admins** (single or spreadsheet import). Public signup is disabled in Supabase Auth.
- Login is passwordless: a 6-digit e-mail code (or the e-mail link, same browser).
- Everything requires an **active** member. A non-admin left without any unit is deactivated automatically;
  admins may have no unit (system maintainer).
- Roles: `condomino` (read + comment), `conselho` (manage pautas, official opinions), `admin` (everything + members).

## Layout

```
src/features/auth     login, session/profile context, guards, profile page
src/features/dashboard  Início: KPIs, recent activity feed, upcoming deadlines
src/features/pautas   Pautas & Obras module (list, detail page with stage timeline, CRUD, comments)
src/features/admin    member management (list, create/edit, deactivate, spreadsheet import)
src/shared            Supabase client, generated DB types, shell, shadcn/ui components
src/shared/theme      theme provider, appearance settings (mode, palette, text size)
supabase/schema.sql   full schema (tables, RLS, functions, triggers); apply to a clean project
supabase/functions    admin-members Edge Function (service-role operations)
supabase/templates    login e-mail template (PT-BR), applied once custom SMTP is configured
```

## Theming

- Three attributes on `<html>`: `data-mode` (light/dark), `data-theme` (palette: belize (default), navy, garden,
  terracotta, graphite) and `data-text-size` (sm to xl). Users pick them in "Meu perfil"; the header toggles light/dark.
- `belize` mirrors the public site's tokens (BelizeClassClub/site, `src/styles/global.css`): besides the brand color
  it tints neutrals and paints the sidebar and login backdrop with the site's navy -> petrol gradient.
- All tokens live in `src/index.css` as complete `oklch()` colors (one format, no HSL triples), mapped in
  `@theme inline`. A palette overrides only the brand tokens, for both modes.
- Components use token classes only: `bg-primary/10`, `text-success`, `bg-cat-lazer/15`, Badge variants
  `success | warning | info | brand | destructive | secondary`. Never raw Tailwind palette classes
  (`bg-amber-100`), or palettes and dark mode stop applying to that element.
- `index.html` applies the saved preferences before first paint; its storage keys mirror
  `src/shared/theme/theme-config.ts`.

## Local development

```bash
cp .env.example .env   # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev            # http://localhost:5173
```

Regenerate DB types after schema changes:

```bash
npx supabase gen types typescript --remote --schema public > src/shared/lib/database.types.ts
```

Deploy the Edge Function:

```bash
npx supabase functions deploy admin-members --use-api --no-verify-jwt
```

`--no-verify-jwt` is intentional: the function validates the caller's session and admin role itself.

## Deploy

Pushes to `main` build and publish to GitHub Pages (`.github/workflows/deploy.yml`), served at https://portal.belizeclassclub.com.br (custom domain set in the repo's Pages settings; DNS: CNAME `portal` -> `belizeclassclub.github.io` at registro.br). The old `belizeclassclub.github.io/portal/` address redirects there.
Repository secrets required: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Custom SMTP (required before onboarding residents)

Supabase's built-in e-mail only delivers to members of the Supabase organization and is heavily rate limited.
Configure the condo Gmail as SMTP (Supabase dashboard → Authentication → SMTP):

- Host `smtp.gmail.com`, port `465`, user = condo Gmail address, password = a Gmail **app password**
  (requires 2-step verification on that account).
- Then apply `supabase/templates/magic_link.html` as the Magic Link template (subject:
  "Seu código de acesso - Belize Class Club") so residents receive the 6-digit code in Portuguese.
