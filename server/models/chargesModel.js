// Every function takes the caller's connection, so charges are saved in the same
// transaction as the change that caused them.

/**
 * Saves one charge per billing date. A date that was already charged is skipped.
 *
 * @param {Object} connection - Connection with an open transaction.
 * @param {Object} subscription - Row from the subscriptions table.
 * @param {string[]} billingDates - Dates as YYYY-MM-DD.
 * @returns {Promise<number>} Number of charges that were new.
 */
async function saveCharges(connection, subscription, billingDates) {
  if (billingDates.length === 0) return 0;

  const rows = billingDates.map((billingDate) => [
    subscription.user_id,
    subscription.id,
    subscription.subscription_name,
    subscription.subscription_category,
    subscription.amount,
    billingDate,
  ]);
  // query() instead of execute(): only query() expands a list of rows
  const [result] = await connection.query(
    "insert ignore into subscription_charges (user_id, subscription_id, subscription_name, subscription_category, amount, billing_date) values ?",
    [rows],
  );
  return result.affectedRows;
}

async function deleteChargesSince(connection, subscriptionId, fromDate) {
  await connection.execute(
    "delete from subscription_charges where subscription_id = ? and billing_date >= ?",
    [subscriptionId, fromDate],
  );
}

// A new name or category applies to every charge. A new price only applies from
// fromDate on, because earlier charges were paid at the old price.
async function updateCharges(connection, subscription, fromDate) {
  await connection.execute(
    "update subscription_charges set subscription_name = ?, subscription_category = ?, amount = case when billing_date >= ? then ? else amount end where subscription_id = ?",
    [
      subscription.subscription_name,
      subscription.subscription_category,
      fromDate,
      subscription.amount,
      subscription.id,
    ],
  );
}

export { saveCharges, deleteChargesSince, updateCharges };
