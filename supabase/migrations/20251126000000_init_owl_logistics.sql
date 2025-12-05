-- =============================================================================
-- 1. CONFIGURATION & ENUMS
-- =============================================================================

-- Create custom types for status and roles
create type public.order_status as enum ('pending', 'assigned', 'picked_up', 'delivered', 'cancelled');
create type public.user_role as enum ('driver', 'customer', 'dispatcher');

-- =============================================================================
-- 2. PROFILES (Users)
-- =============================================================================

create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  full_name text,
  role user_role default 'customer',
  phone_number text
);

-- RLS: Profiles
alter table public.profiles enable row level security;

-- Everyone can read profiles (needed for drivers to see customer names and vice versa)
create policy "Public profiles are viewable by everyone."
  on profiles for select
  using (true);

-- Users can insert their own profile (handled by trigger usually, but good fallback)
create policy "Users can insert their own profile."
  on profiles for insert
  with check (auth.uid() = id);

-- Users can update their own profile
create policy "Users can update own profile."
  on profiles for update
  using (auth.uid() = id);

-- =============================================================================
-- 3. ORDERS (Deliveries)
-- =============================================================================

create table public.orders (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,

  -- Locations
  dropoff_address text not null,

  -- State
  status order_status default 'pending',

  -- Relationships
  customer_id uuid references public.profiles(id),
  driver_id uuid references public.profiles(id),

  -- Integrations
  conversation_sid text -- Link to Twilio Chat
);

-- RLS: Orders
alter table public.orders enable row level security;

-- Customers can only see their own orders
create policy "Customers see own orders"
  on orders for select
  using (auth.uid() = customer_id);

-- Drivers can see all orders (For this demo app, to pick them up)
create policy "Drivers see all orders"
  on orders for select
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'driver')
  );

-- Drivers can update orders (e.g. set status, add proof)
create policy "Drivers can update orders"
  on orders for update
  using (
    exists (select 1 from profiles where id = auth.uid() and role = 'driver')
  );

-- =============================================================================
-- 4. EVENTS (App Logging)
-- =============================================================================

create table public.events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references auth.users(id),
  event_type text not null,
  payload jsonb,
  meta jsonb
);

-- RLS: Events
alter table public.events enable row level security;

-- Users can log their own events
create policy "Users can insert their own events"
  on public.events for insert
  with check (auth.uid() = user_id);

-- Users can view their own history
create policy "Users can view their own events"
  on public.events for select
  using (auth.uid() = user_id);

-- =============================================================================
-- 5. TWILIO EVENT STREAM (Webhook Sink)
-- =============================================================================

create table public.twilio_event_logs (
  id uuid default gen_random_uuid() primary key,
  received_at timestamp with time zone default timezone('utc'::text, now()) not null,
  event_id text,
  event_type text,
  event_source text,
  payload jsonb
);

-- RLS: Twilio Logs
alter table public.twilio_event_logs enable row level security;

-- No public access policies.
-- Only the 'service_role' (Edge Functions) can insert/read this table.

-- =============================================================================
-- 7. AUTOMATION TRIGGERS
-- =============================================================================

-- Function to handle new user creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role, phone_number)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'customer'),
    new.raw_user_meta_data->>'phone_number'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger execution
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
