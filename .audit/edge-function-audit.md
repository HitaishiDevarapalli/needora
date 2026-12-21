# Needora Edge Function Audit

| Function | Purpose | Deployment status | Frontend integration | Test status |
|---|---|---|---|---|
| `directory-categories` | Reads active Needora categories through the private directory service | Pending — Supabase CLI access token/login unavailable | Frontend integration controlled by `NEEDORA_EDGE_DIRECTORY=1` | Local source checked; deployed test pending |
| `nearby-merchants` | Performs private nearby merchant directory queries | Pending — Supabase CLI access token/login unavailable | Frontend integration controlled by `NEEDORA_EDGE_DIRECTORY=1` | Local source checked; deployed test pending |

## Security findings

- Both functions use server-side environment variables and a service-role client.
- `verify_jwt = true` is enabled in `supabase/config.toml`.
- Private `_shared/internal-read.ts` restricts internal function access; service-role credentials must remain server-side.
- Frontend code does not read Edge Function service-role credentials.

## Required deployment

1. Run `npx supabase login`.
2. Link the project with `npx supabase link --project-ref <project-ref>`.
3. Deploy:
   - `npx supabase functions deploy directory-categories`
   - `npx supabase functions deploy nearby-merchants`
4. Set `NEEDORA_EDGE_DIRECTORY=1` only after deployed endpoint tests pass.
