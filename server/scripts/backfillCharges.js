// One-off: saves the charges that existing subscriptions had before subscription_charges
// existed. Run it from server/ once the table and the new code are in production:
//   node scripts/backfillCharges.js          shows what would be saved
//   node scripts/backfillCharges.js --save   saves it
// Charges that are already saved are skipped, so running it twice adds nothing.
import db from "../db.js";
import { saveCharges } from "../models/chargesModel.js";
import { getChargeDates, getTodayForUser } from "../utils/helperFunctions.js";

const shouldSave = process.argv.includes("--save");
const today = getTodayForUser("UTC");
const connection = await db.getConnection();

try {
  await connection.beginTransaction();
  const [subscriptions] = await connection.execute("select * from subscriptions");
  let total = 0;

  for (const subscription of subscriptions) {
    // Billing saves the charge for next_billing_date itself, so stop before it
    const billingDates = getChargeDates(
      subscription.start_date,
      subscription.length,
      today,
      subscription.subscription_category,
    ).filter((date) => date < subscription.next_billing_date);

    const saved = await saveCharges(connection, subscription, billingDates);
    total += saved;
    console.log(
      `Subscription ${subscription.id}: ${saved} new of ${billingDates.length} charges`,
    );
  }

  if (shouldSave) {
    await connection.commit();
    console.log(`Saved ${total} charges for ${subscriptions.length} subscriptions.`);
  } else {
    await connection.rollback();
    console.log(`Would save ${total} charges. Nothing was saved; add --save to save them.`);
  }
} catch (err) {
  await connection.rollback();
  console.error("Backfill failed, nothing was saved:", err);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
