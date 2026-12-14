# Admin Dashboard Setup — KIYO BOUTIQUE

The `/admin` route is strictly protected:
- Public admin registration does **not** exist.
- Database trigger `prevent_role_escalation()` blocks any user from updating their own `role` column to `'admin'`.
- Only accounts whose `public.profiles.role` equals `'admin'` can view all orders, manage products, upload to `product-images` storage, or modify `site_settings`.

## Create Your First Administrator Account

1. **Register a normal user account** on `/account` (or create the user in Supabase Dashboard → **Authentication → Users → Add User**).
2. Open Supabase **SQL Editor** and promote that user by email:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin-email@kiyoboutique.in';
   ```
3. Verify the role updated:
   ```sql
   SELECT id, email, role FROM public.profiles WHERE role = 'admin';
   ```
4. Navigate to `/admin` and sign in with that administrator email and password.
