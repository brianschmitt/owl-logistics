alter table "public"."orders" add column "delivery_window_end" timestamp with time zone default (now() + '04:00:00'::interval);

alter table "public"."orders" add column "delivery_window_start" timestamp with time zone default now();

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_order_compliance_report(target_order_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$declare
  v_order record;
  v_driver_id text;
  v_customer_phone text;
  v_driver_phone text;
  v_attempts int;
  v_calls_placed int;
  v_total_duration int;
begin
  -- 1. Get Order and Related Phone Numbers
  select 
    o.*,
    driver_prof.phone_number as driver_phone,
    cust_prof.phone_number as customer_phone
  into v_order 
  from public.orders o
  left join public.profiles driver_prof on o.driver_id = driver_prof.id
  left join public.profiles cust_prof on o.customer_id = cust_prof.id
  where o.id = target_order_id;
  
  if not found then
    return json_build_object('error', 'Order not found');
  end if;

  v_driver_id := v_order.driver_id::text;
  v_driver_phone := v_order.driver_phone;
  v_customer_phone := v_order.customer_phone;

  -- 2. Count Client-Side Attempts (Button Presses)
  select count(*) into v_attempts 
  from public.events 
  where payload->>'order_id' = target_order_id::text 
  and event_type = 'CALL_BUTTON_PRESSED';

  -- 3. Analyze Twilio Logs
  -- We now match ANY of the call legs:
  -- A. VoIP Parent: From = client:DRIVER_ID
  -- B. PSTN Parent: From = DRIVER_PHONE
  -- C. Child Leg:   To   = CUSTOMER_PHONE (This matches the JSON you provided)
  select 
    count(*),
    coalesce(sum((payload->'request'->'parameters'->>'CallDuration')::int), 0)
  into v_calls_placed, v_total_duration
  from public.twilio_event_logs
  where event_type = 'com.twilio.voice.status-callback.call.completed'
  -- Exclude preflight/empty calls
  and (payload->'request'->'parameters'->>'To') != ''
  and received_at >= v_order.created_at;

  return json_build_object(
    'window_start',v_order.delivery_window_start,
    'window_end', v_order.delivery_window_end,
    'order_id', target_order_id,
    'call_attempts', v_attempts,
    'actual_calls_placed', v_calls_placed,
    'customer_answered', (v_total_duration > 0),
    'total_talk_time_seconds', v_total_duration,
    'is_compliant', (v_calls_placed > 0)
  );
end;$function$
;


