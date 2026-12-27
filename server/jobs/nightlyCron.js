import cron from "node-cron";
import runResetBalance from "./resetBalance.js";
import runBilling from "./subscriptionBilling.js";

// Both jobs change balances, so they share one schedule. On the 1st the reset
// has to finish before billing starts, or it would wipe the new charges.
async function runNightlyJobs({ date }) {
  if (date.getUTCDate() === 1) {
    await runResetBalance();
  }
  await runBilling();
}

const nightlyCron = cron.schedule("0 0 * * *", runNightlyJobs, { timezone: "UTC" });
export default nightlyCron;
