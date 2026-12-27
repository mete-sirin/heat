import db from "../db.js";
import ErrorApi from "../utils/ErrorApi.js";
import { getBalance } from "./balanceModel.js";
import { buildSelectQuery, formatCreatedAtForUser } from "../utils/helperFunctions.js";

async function getCharges(userId, queryObj, userTimeZone) {
  // billing_date is a plain date, so unlike created_at it needs no time zone conversion
  const filterRules = {
    billing_date_gte: { column: "billing_date", op: ">=" },
    billing_date_lte: { column: "billing_date", op: "<=" },
  };
  const { recordQuery, metaDataQuery, valuesForRecords, valuesForMetaData } =
    buildSelectQuery({
      table: "subscription_charges",
      userId,
      queryObj,
      filterRules,
      userTimezone: userTimeZone,
    });
  const [[rows], [results]] = await Promise.all([
    db.execute(recordQuery, valuesForRecords),
    db.execute(metaDataQuery, valuesForMetaData),
  ]);

  rows.forEach((el) => {
    el.created_at = formatCreatedAtForUser(el.created_at, userTimeZone);
  });

  const { limit, page } = queryObj;
  const totalCount = Number(results[0]?.total ?? 0);
  const totalPages = Math.ceil(totalCount / limit) || 1;

  return {
    data: rows,
    pagination: {
      totalCount,
      pageSize: limit,
      currentPage: page,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

// Nightly billing doesn't bring a deleted charge back, because it only moves forward
// from next_billing_date.
async function deleteCharge(chargeId, userId, userTimeZone) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [deleteResult] = await connection.execute(
      "delete from subscription_charges where id = ? and user_id = ?",
      [chargeId, userId],
    );
    if (deleteResult.affectedRows === 0) {
      throw new ErrorApi("No charge was found with the provided ID", 400);
    }
    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();
    return { userBalance };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to delete charge record", 500);
  } finally {
    connection.release();
  }
}

// The functions below take the caller's connection, so charges are saved in the same
// transaction as the change that caused them.

/**
 * Saves one charge per billing date. A date that was already charged is skipped.
 *
 * @param {Object} connection - Connection with an open transaction.
 * @param {Object} subscription - Row from the subscriptions table.
 * @param {string[]} billingDates - Dates as YYYY-MM-DD.
 */
async function saveCharges(connection, subscription, billingDates) {
  if (billingDates.length === 0) return;

  const rows = billingDates.map((billingDate) => [
    subscription.user_id,
    subscription.id,
    subscription.subscription_name,
    subscription.subscription_category,
    subscription.amount,
    billingDate,
  ]);
  // query() instead of execute(): only query() expands a list of rows
  await connection.query(
    "insert ignore into subscription_charges (user_id, subscription_id, subscription_name, subscription_category, amount, billing_date) values ?",
    [rows],
  );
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

export { getCharges, deleteCharge, saveCharges, deleteChargesSince, updateCharges };
