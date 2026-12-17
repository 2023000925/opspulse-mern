const cron = require('node-cron');
const { runDueChecks } = require('../services/monitoringService');

let scheduledTask = null;

/**
 * Starts the periodic monitoring scheduler (ticks every 15 seconds and runs checks
 * for services whose configured monitoringInterval has elapsed).
 */
function startScheduler() {
  if (scheduledTask) {
    return scheduledTask;
  }

  scheduledTask = cron.schedule('*/15 * * * * *', async () => {
    try {
      await runDueChecks();
    } catch (err) {
      console.error('[OpsPulse Scheduler] Error executing scheduled checks:', err.message);
    }
  });

  return scheduledTask;
}

function stopScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}

module.exports = { startScheduler, stopScheduler };
