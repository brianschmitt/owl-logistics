# Using Twilio Proxy for Number Masking

This app manually implements number masking by using a single proxy number as the `callerId` on all outbound calls and routing inbound calls through `voice-webhook.ts`. Twilio Proxy is a purpose-built product that handles this automatically.

## What Twilio Proxy Does

Twilio Proxy manages masked communication sessions between two parties:

- Assigns proxy numbers from a pool
- Routes voice calls and SMS between participants without revealing real numbers
- Handles session lifecycle (create, extend, expire)
- Supports multiple concurrent sessions with different proxy numbers

## How This App Does It Today (Manual Approach)

```
Customer calls +1PROXY --> voice-webhook.ts --> lookup caller in demo-config
                                            --> find their active order
                                            --> dial driver's SDK client (or PSTN fallback)
                                            --> callerId = PROXY_NUMBER
```

All routing logic lives in `voice-webhook.ts`. A single proxy number serves all users. The backend must know who is calling whom and maintain that mapping via `demo-config.json`.

## How It Would Work With Twilio Proxy

```
Customer calls +1PROXY --> Proxy Service --> routes to driver's real number
                                        --> callerId = proxy number
                                        --> no custom webhook needed
```

### Setup

1. Create a Proxy Service in the Twilio Console (or via API)
2. Add phone numbers to the service's number pool
3. When an order is assigned, create a Proxy Session with two participants:

```javascript
const session = await client.proxy.v1
  .services(proxyServiceSid)
  .sessions.create({ uniqueName: `order-${orderId}` });

await client.proxy.v1
  .services(proxyServiceSid)
  .sessions(session.sid)
  .participants.create({
    friendlyName: 'Driver',
    identifier: driverPhone,
  });

await client.proxy.v1
  .services(proxyServiceSid)
  .sessions(session.sid)
  .participants.create({
    friendlyName: 'Customer',
    identifier: customerPhone,
  });
```

4. Each participant gets a proxy number. When either calls their assigned proxy number, Proxy routes to the other participant automatically.

### What You'd Remove

- `voice-webhook.ts` inbound PSTN routing logic (Scenario 2)
- `pstn-fallback.ts` (Proxy handles retries/timeouts)
- Manual caller lookup against `demo-config.json`
- The single `PROXY_NUMBER` env var (replaced by a number pool)

### What You'd Keep

- `voice-webhook.ts` Scenario 1 (outbound VoIP via SDK -- Proxy doesn't intercept SDK calls)
- Token vending (`get-token.ts`)
- Conversations chat (Proxy handles voice/SMS, not Conversations)
- Event logging

## Number Allocation: Key Difference

**Manual (this app):** One proxy number handles everything. The webhook identifies who's calling by matching their phone number against `demo-config.json`, then routes accordingly. This works because the system has full context -- it knows "this caller is customer-1, their active order is with driver-1, so connect them."

The limitation: if the same customer has two active orders with two different drivers, the webhook has to guess which driver they want (currently picks the first `assigned` order). There's no way for them to choose.

**Workaround:** Assign each driver their own proxy number. The customer's delivery notification says "call +1DRIVER_A_PROXY for your order." The webhook identifies the driver by which proxy number was dialed rather than looking up the caller. This keeps the pool small (1 number per active driver) while eliminating inbound ambiguity.

**Twilio Proxy:** Each active order gets its own session (driver <-> customer pair). Proxy assigns a proxy number per session from a pool. The customer dials the specific number to reach a specific driver -- no lookup logic needed. Pool size ≈ peak concurrent active orders.

## Tradeoffs

| | Manual (current) | Manual (per-driver number) | Twilio Proxy |
|:--|:-----------------|:---------------------------|:-------------|
| **Numbers needed** | 1 total | 1 per active driver | ~1 per active order (pool sized to peak) |
| **Routing logic** | Webhook matches caller phone to order | Webhook matches dialed number to driver | Managed by Proxy service |
| **Ambiguity** | Breaks if customer has 2+ active drivers | None (customer dials driver-specific number) | None (each order has unique proxy number) |
| **SMS masking** | Via Conversations API | Via Conversations API | Included automatically |
| **Session expiry** | Manual | Manual | Configurable TTL per session |
| **VoIP SDK calls** | Handled via TwiML App | Handled via TwiML App | Still need TwiML App for SDK calls |
| **Complexity** | Custom TwiML in webhooks | Same + number provisioning | Managed service, minimal code |
| **Cost** | 1 phone number/month | 1 per driver/month | Pool sized to peak active orders |
| **Intercept hooks** | Full control via webhook | Full control via webhook | Intercept callbacks for logging/modification |

## Number Reuse Within the Pool

A single proxy number *can* serve multiple sessions as long as no participant appears in two sessions on the same number. Proxy manages this automatically from your pool:

- Customer-1 <-> Driver-A via `+1PROXY` -- works
- Customer-2 <-> Driver-B via `+1PROXY` -- works (no overlapping participants)
- Customer-1 <-> Driver-B via `+1PROXY` -- **conflict** (Customer-1 already on that number)

In practice, a logistics app where each customer has one active delivery at a time can often get by with a small pool (even 1 number). The pool only grows when participants overlap.

## When to Use Proxy

- Multiple concurrent driver-customer pairs needing isolation
- SMS masking needed alongside voice
- You want session TTL (auto-expire after delivery complete)
- You prefer managed routing over custom TwiML logic

## When to Keep Manual

- Single demo number is sufficient
- You need VoIP SDK call routing (Proxy doesn't manage client-side SDK calls)
- You want full control over fallback behavior (preflight, callback mode)
- Cost-sensitive: one number vs. a pool

## Hybrid Approach

Use Proxy for PSTN voice/SMS masking while keeping the VoIP SDK path through TwiML:

1. SDK outbound calls still go through `voice-webhook.ts` (TwiML App)
2. PSTN inbound/outbound uses Proxy sessions
3. Add an Intercept Callback URL to log events to Sync (replaces manual `logEvent` calls in webhooks)

This gives you managed PSTN masking plus the preflight/fallback UX for in-app calls.

## Resources

- [Proxy API docs](https://www.twilio.com/docs/proxy/api)
- [Proxy quickstart](https://www.twilio.com/docs/proxy/quickstart)
- [Session lifecycle](https://www.twilio.com/docs/proxy/api/session)
