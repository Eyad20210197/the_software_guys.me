export function startFollowUpReminderScheduler({
  salesService,
  intervalSeconds = 60,
  leadMinutes = 15,
  logger = console,
}) {
  if (!intervalSeconds || intervalSeconds <= 0) {
    return { stop() {} };
  }

  let running = false;
  let stopped = false;

  async function tick() {
    if (running || stopped) return;
    running = true;
    try {
      await salesService.dispatchDueFollowUpReminders({ leadMinutes });
    } catch (error) {
      logger.error(
        JSON.stringify({
          type: "follow_up_reminder_tick_failed",
          name: error?.name || "Error",
        }),
      );
    } finally {
      running = false;
    }
  }

  const initialTimer = setTimeout(tick, 5000);
  initialTimer.unref();
  const interval = setInterval(tick, intervalSeconds * 1000);
  interval.unref();

  return {
    stop() {
      stopped = true;
      clearTimeout(initialTimer);
      clearInterval(interval);
    },
  };
}
