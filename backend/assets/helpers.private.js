function logEvent(context, eventType, identity, payload) {
  const client = context.getTwilioClient();
  return client.sync.v1
    .services(context.SYNC_SERVICE_SID)
    .syncLists('event-log')
    .syncListItems.create({
      data: {
        eventType,
        identity: identity || 'system',
        payload: payload || {},
        timestamp: new Date().toISOString(),
      },
    })
    .catch((err) => console.error('[logEvent] failed:', err.message));
}

module.exports = { logEvent };
