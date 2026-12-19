# Supabase setup for the hackathon

1. Apply migrations in order: `0001_initial_schema.sql`, then `0002_api_permissions_and_event_lifecycle.sql`. If 0001 is already applied, apply 0002 only. Run `seed.sql` once for clearly labelled demo records.
2. In Supabase Authentication, create a demo organizer and a separate student account. Keep their passwords private. In the SQL Editor as a database administrator, link the organizer's existing Auth user UUID to the seeded mosque organization:

```sql
insert into public.organization_members (organization_id, user_id, role)
values ('11111111-1111-4111-8111-111111111101', '<organizer-auth-user-uuid>', 'admin')
on conflict (organization_id, user_id) do nothing;
```

Replace the placeholder with the actual UUID. Do not give students an organization membership.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the local or deployment environment. Use the publishable key. Browser clients authenticate with Supabase Auth and send the user's access token as `Authorization: Bearer <access-token>` to organizer and saved-event routes.
4. Verify students can discover and save events, organizers can create a draft, publish, confirm, edit and cancel it, and a cancelled event cannot be reconfirmed. Check that ordinary students cannot edit events and that public Supabase requests cannot read `confirmed_by`.

No service-role key is needed by the public application. Do not commit credentials.

Open /organizer and sign in with the demo organizer account. When the public Supabase URL and key are configured at build time, the dashboard uses the real API automatically. Set NEXT_PUBLIC_USE_API=false only for the labelled browser-only demo. Rebuild after changing public environment variables.
