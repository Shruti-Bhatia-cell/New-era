# Daydot accounts

Daydot opens with a fictional demo. Demo edits reset on reload or sign-out. Earlier versions saved tasks in browser storage. This version leaves that data in the browser and never reads or uploads it.

## Enable private accounts

1. Create or open a Supabase project. Run [daydot.sql](supabase/daydot.sql) in its SQL Editor. The table policies allow authenticated users to access only their own workspace.
2. Enable email and password sign-in and keep email confirmation enabled. Set the Site URL to `https://shruti-bhatia-cell.github.io/New-era/`. Add that URL to the redirect allowlist. For local testing, also allow the localhost URL you intend to use.
3. Copy the project URL and the publishable key into [auth-config.js](auth-config.js). Use only the publishable key in the website. Host the configured files over HTTPS or use localhost for testing.
4. Test with two accounts and separate browser profiles. Confirm each account starts empty, saves its tasks after reloading, and sees the fictional demo after signing out. Verify each account sees only the tasks it created.

For a public signup, [configure Supabase's custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) to deliver confirmation emails to visitors.
