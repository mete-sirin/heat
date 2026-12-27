import db from "../db.js";
import { saveCharges } from "../models/chargesModel.js";
import { getNextBillingDate, isRent } from "../utils/helperFunctions.js";
async function runBilling() {
  const connection = await db.getConnection();
  try {
    const [dueSubscriptions] = await connection.execute(
      "select * from subscriptions where next_billing_date <= curDate()",
    );
    if (dueSubscriptions.length === 0) {
      console.log("No User is due for a update.");
      return;
    }
    for (const subscription of dueSubscriptions) {
      try {
        await connection.beginTransaction();
        // A date that was already charged is skipped, so only the next date moves
        await saveCharges(connection, subscription, [subscription.next_billing_date]);
        if (isRent(subscription.subscription_category)) {
          const nextBillingDate = getNextBillingDate(
            subscription.start_date,
            subscription.length,
            subscription.next_billing_date,
            subscription.subscription_category,
          );
          await connection.execute(
            "update subscriptions set next_billing_date = ? where id = ?",
            [nextBillingDate, subscription.id],
          );
        } else {
          await connection.execute(
            "update subscriptions set next_billing_date = date_add(next_billing_date, interval ? day) where id = ?",
            [subscription.length, subscription.id],
          );
        }
        await connection.commit();
        console.log(
          `User : ${subscription.user_id} Subscription : ${subscription.id} was billed. Amount : ${subscription.amount}`,
        );
      } catch (err) {
        await connection.rollback();
        console.log(err);
        console.error(
          `Failed to update subscription : ${subscription.id} for user : ${subscription.user_id} :: ${err}`,
        );
      }
    }
  } catch (err) {
    await connection.rollback();
    console.log(err);
  } finally {
    connection.release();
  }
}

export default runBilling;
