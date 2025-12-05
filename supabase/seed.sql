-- Ensure necessary extensions are enabled for hashing and UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
DECLARE
    -- =====================================================================================
    -- PARAMETERS: CONFIGURATION
    -- =====================================================================================
    -- Update these phone numbers to real numbers if you want to test actual calls/SMS
    var_driver1_phone   text := '+15550000001';
    var_driver2_phone   text := '+15550000002';
    var_customer_phone  text := '+15551234567';

    var_password        text := 'password1!';
    -- =====================================================================================

    -- ID Placeholders
    new_driver1_id uuid := uuid_generate_v4();
    new_driver2_id uuid := uuid_generate_v4();
    new_customer_id uuid := uuid_generate_v4();

BEGIN
    -- 1. CREATE DRIVER 1 (driver1@owllogistics.com)
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, recovery_sent_at, last_sign_in_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        new_driver1_id,
        'authenticated',
        'authenticated',
        'driver1@owllogistics.com',
        crypt(var_password, gen_salt('bf')),
        now(), now(), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('full_name', 'John Driver', 'role', 'driver', 'phone_number', var_driver1_phone),
        now(), now(), '', '', '', ''
    );

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
        uuid_generate_v4(),
        new_driver1_id,
        format('{"sub":"%s","email":"%s"}', new_driver1_id::text, 'driver1@owllogistics.com')::jsonb,
        'email',
        new_driver1_id::text,
        now(), now(), now()
    );

    -- 2. CREATE DRIVER 2 (driver2@owllogistics.com)
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, recovery_sent_at, last_sign_in_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        new_driver2_id,
        'authenticated',
        'authenticated',
        'driver2@owllogistics.com',
        crypt(var_password, gen_salt('bf')),
        now(), now(), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('full_name', 'Jane Driver', 'role', 'driver', 'phone_number', var_driver2_phone),
        now(), now(), '', '', '', ''
    );

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
        uuid_generate_v4(),
        new_driver2_id,
        format('{"sub":"%s","email":"%s"}', new_driver2_id::text, 'driver2@owllogistics.com')::jsonb,
        'email',
        new_driver2_id::text,
        now(), now(), now()
    );

    -- 3. CREATE CUSTOMER (customer@owllogistics.com)
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, recovery_sent_at, last_sign_in_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        new_customer_id,
        'authenticated',
        'authenticated',
        'customer@owllogistics.com',
        crypt(var_password, gen_salt('bf')),
        now(), now(), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('full_name', 'Alice Customer', 'role', 'customer', 'phone_number', var_customer_phone),
        now(), now(), '', '', '', ''
    );

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
        uuid_generate_v4(),
        new_customer_id,
        format('{"sub":"%s","email":"%s"}', new_customer_id::text, 'customer@owllogistics.com')::jsonb,
        'email',
        new_customer_id::text,
        now(), now(), now()
    );

    -- 4. CREATE DELIVERIES
    -- Note: The 'on_auth_user_created' trigger created in the migration will have populated
    -- the public.profiles table for us based on the raw_user_meta_data provided above.

    -- Delivery 1: Assigned to Driver 1
    INSERT INTO public.orders (
        dropoff_address,
        status,
        customer_id,
        driver_id
    ) VALUES (
        '500 Residential Ave, Suburbia',
        'assigned',
        new_customer_id,
        new_driver1_id
    );

    -- Delivery 2: Assigned to Driver 2
    INSERT INTO public.orders (
        dropoff_address,
        status,
        customer_id,
        driver_id
    ) VALUES (
        '600 Condo Ln, Downtown',
        'assigned',
        new_customer_id,
        new_driver2_id
    );

    -- Delivery 3: Pending (Unassigned)
    INSERT INTO public.orders (
        dropoff_address,
        status,
        customer_id
    ) VALUES (
        '700 Main St, Center City',
        'pending',
        new_customer_id
    );

END $$;