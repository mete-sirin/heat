import cron from "node-cron";
import runBilling from "./subscriptionBilling.js";

const nightlyCron = cron.schedule("0 0 * * *", runBilling, { timezone: "UTC" });
export default nightlyCron;
