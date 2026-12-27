import db from "../db.js";
import { getCurrentMonthRange } from "../utils/helperFunctions.js";

/**
 * Adds up what a user has spent this month: spendings plus subscription charges.
 * The month follows the user's time zone, so nothing has to be reset on the 1st.
 *
 * @param {number} userId
 * @param {string} userTimeZone
 * @param {Object} [connection] - Pass it inside a transaction, to include unsaved changes.
 * @returns {Promise<string>} Total as a decimal string, like other amounts from MySQL.
 */
async function getBalance(userId, userTimeZone, connection = db) {
  const { start, end, firstDay, nextFirstDay } = getCurrentMonthRange(userTimeZone);
  const balanceQuery = `
    select
      (select coalesce(sum(amount), 0) from spendings
        where user_id = ? and created_at >= ? and created_at < ?) +
      (select coalesce(sum(amount), 0) from subscription_charges
        where user_id = ? and billing_date >= ? and billing_date < ?) as balance
  `;
  const [rows] = await connection.execute(balanceQuery, [
    userId,
    start,
    end,
    userId,
    firstDay,
    nextFirstDay,
  ]);
  return rows[0].balance;
}

export { getBalance };
