import db from "../db.js";
import ErrorApi from "../utils/ErrorApi.js";
import { getBalance } from "./balanceModel.js";
import { deleteChargesSince, saveCharges, updateCharges } from "./chargesModel.js";
import {
  buildSelectQuery,
  formatCreatedAtForUser,
  getChargeDates,
  getNextBillingDate,
  getTodayForUser,
  isRent,
  sanitizeSubscriptionInput,
} from "../utils/helperFunctions.js";

async function getSubscriptions(userId, queryObj, userTimezone) {
  const filterRules = {
    subscription_category: {
      column: "subscription_category",
      op: "=",
    },
    exclude_category: {
      column: "subscription_category",
      op: "!=",
    },
    amount_gte: {
      column: "amount",
      op: ">=",
    },
    amount_lte: {
      column: "amount",
      op: "<=",
    },
  };
  const { recordQuery, metaDataQuery, valuesForRecords, valuesForMetaData } =
    buildSelectQuery({
      table: "subscriptions",
      userId,
      queryObj,
      filterRules,
      userTimezone,
    });
  const [[rows], [results]] = await Promise.all([
    db.execute(recordQuery, valuesForRecords),
    db.execute(metaDataQuery, valuesForMetaData),
  ]);

  rows.forEach((el) => {
    const formattedTime = formatCreatedAtForUser(el.created_at, userTimezone);
    el.created_at = formattedTime;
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

// Past charges stay, because the money was spent. The foreign key clears their subscription_id.
async function deleteSubscription(subscriptionId, userId, userTimeZone) {
  const deleteSubscriptionQuery =
    "delete from subscriptions where id = ? and user_id = ?";
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [deleteResult] = await connection.execute(deleteSubscriptionQuery, [
      subscriptionId,
      userId,
    ]);
    if (deleteResult.affectedRows === 0) {
      throw new ErrorApi("No subscription was found with the provided ID", 400);
    }
    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();
    return { userBalance };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to delete subscription record", 500);
  } finally {
    await connection.release();
  }
}

async function updateSubscription(
  subscriptionObj,
  subscriptionId,
  userId,
  userTimeZone,
) {
  const { query, values } = sanitizeSubscriptionInput(
    subscriptionObj,
    subscriptionId,
    userId,
  );
  const getSubscriptionQuery =
    "select amount, subscription_name, subscription_category, start_date, length from subscriptions where id = ? and user_id = ?";
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [currentRows] = await connection.execute(getSubscriptionQuery, [
      subscriptionId,
      userId,
    ]);
    if (!currentRows.length) {
      throw new ErrorApi("No subscription was found with the provided ID", 400);
    }
    const current = currentRows[0];
    await connection.execute(query, values);

    // The client sends these fields on every edit, so compare them with the stored values
    const startDate = subscriptionObj.startDate ?? current.start_date;
    const length = subscriptionObj.length ?? current.length;
    const category =
      subscriptionObj.subscriptionCategory ?? current.subscription_category;
    const billingCycleHasChanged =
      startDate !== current.start_date ||
      length !== current.length ||
      isRent(category) !== isRent(current.subscription_category);
    const today = getTodayForUser(userTimeZone);

    let updatedNextBillingDate;
    if (billingCycleHasChanged) {
      updatedNextBillingDate = getNextBillingDate(
        startDate,
        length,
        today,
        category,
      );
      await connection.execute(
        "update subscriptions set next_billing_date = ? where id = ? and user_id = ?",
        [updatedNextBillingDate, subscriptionId, userId],
      );
    }

    // An edit changes this month's charges. Earlier months keep what was paid.
    const monthStart = `${today.slice(0, 7)}-01`;
    const updatedSubscription = {
      id: subscriptionId,
      user_id: userId,
      subscription_name:
        subscriptionObj.subscriptionName ?? current.subscription_name,
      subscription_category: category,
      amount: subscriptionObj.amount ?? current.amount,
    };
    if (billingCycleHasChanged) {
      const billingDates = getChargeDates(startDate, length, today, category);
      await deleteChargesSince(connection, subscriptionId, monthStart);
      await saveCharges(
        connection,
        updatedSubscription,
        billingDates.filter((date) => date >= monthStart),
      );
    }
    await updateCharges(connection, updatedSubscription, monthStart);

    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();

    return {
      subscription: {
        id: subscriptionId,
        ...subscriptionObj,
        ...(updatedNextBillingDate
          ? { nextBillingDate: updatedNextBillingDate }
          : {}),
      },
      userBalance,
    };
  } catch (err) {
    await connection.rollback();
    if (err instanceof ErrorApi) throw err;
    throw new ErrorApi("Failed to update subscription record", 500);
  } finally {
    await connection.release();
  }
}
async function uploadSubscription(subscriptionObj, userId, userTimeZone) {
  const { subscriptionName, subscriptionCategory, amount, startDate, length } =
    subscriptionObj;

  const insertSubscriptionQuery =
    "insert into subscriptions (subscription_name, subscription_category, amount, start_date, length, user_id, next_billing_date) values (?, ?, ?, ?, ?, ?, ?)";

  const category = subscriptionCategory ?? "Generic";
  const today = getTodayForUser(userTimeZone);
  const nextBillingDateValue = getNextBillingDate(
    startDate,
    length,
    today,
    category,
  );
  const insertSubscriptionValues = [
    subscriptionName,
    category,
    amount,
    startDate,
    length,
    userId,
    nextBillingDateValue,
  ];

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [subscriptionResult] = await connection.execute(
      insertSubscriptionQuery,
      insertSubscriptionValues,
    );

    await saveCharges(
      connection,
      {
        id: subscriptionResult.insertId,
        user_id: userId,
        subscription_name: subscriptionName,
        subscription_category: category,
        amount,
      },
      getChargeDates(startDate, length, today, category),
    );

    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();

    return {
      subscription: {
        id: subscriptionResult.insertId,
        subscriptionName,
        subscriptionCategory: category,
        amount,
        startDate,
        length,
        nextBillingDateValue,
      },
      userBalance,
    };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to record subscription record", 500);
  } finally {
    connection.release();
  }
}

export {
  getSubscriptions,
  deleteSubscription,
  uploadSubscription,
  updateSubscription,
};
