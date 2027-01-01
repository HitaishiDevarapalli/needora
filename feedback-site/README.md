# Needora feedback site

A small separate site: four feedback forms and a private dashboard. Plain HTML, CSS and JavaScript, no build step.

- `/customer`, `/business`, `/website`, `/admin`: the forms. Add `#problem` to open only the problem page.
- `/dashboard`: the answers, for Needora admins only (same sign-in as Needora Admin).

On Vercel: import this repository again as a second project and set **Root Directory** to `feedback-site`. No environment variables are needed.
The table, the private picture bucket and their rules are in `supabase/migrations/20270101090000_app_feedback.sql`.
