import db from "../db.js";
import ErrorApi from "../utils/ErrorApi.js";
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

// The first charge moves next_billing_date past start_date, so until then they are equal.
function hasBeenCharged(subscriptionRow) {
  return subscriptionRow.next_billing_date > subscriptionRow.start_date;
}

async function deleteSubscription(subscriptionId, userId) {
  const getSubscriptionQuery =
    "select amount, start_date, next_billing_date from subscriptions where id = ? and user_id = ?";
  const deleteSubscriptionQuery =
    "delete from subscriptions where id = ? and user_id = ?";
  const updateBalanceQuery =
    "update users set balance = balance - ? where id = ?";
  const selectBalanceQuery = "select balance from users where id = ?";
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [subscriptionRow] = await connection.execute(
      getSubscriptionQuery,
      [subscriptionId, userId],
    );
    if (!subscriptionRow.length) {
      throw new ErrorApi("No subscription was found with the provided ID", 400);
    }
    const subscriptionAmount = subscriptionRow[0].amount;

    await connection.execute(deleteSubscriptionQuery, [subscriptionId, userId]);
    if (hasBeenCharged(subscriptionRow[0])) {
      await connection.execute(updateBalanceQuery, [
        subscriptionAmount,
        userId,
      ]);
    }
    const [userRows] = await connection.execute(selectBalanceQuery, [userId]);
    await connection.commit();
    return {
      userBalance: userRows[0]?.balance,
    };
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
    "select amount, subscription_name, subscription_category, start_date, length, next_billing_date from subscriptions where id = ? and user_id = ?";
  const updateBalanceQuery =
    "update users set balance = balance + ? where id = ?";
  const selectUserBalanceQuery = "select balance from users where id = ?";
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

    // Moving the start date can add the first charge or take it back
    const wasCharged = hasBeenCharged(current);
    const isCharged = billingCycleHasChanged ? startDate <= today : wasCharged;
    const oldAmount = subscriptionObj.currentAmount ?? Number(current.amount);
    const newAmount = subscriptionObj.amount ?? Number(current.amount);
    const balanceChange =
      (isCharged ? newAmount : 0) - (wasCharged ? oldAmount : 0);
    if (balanceChange !== 0) {
      await connection.execute(updateBalanceQuery, [balanceChange, userId]);
    }

    const [userRows] = await connection.execute(selectUserBalanceQuery, [
      userId,
    ]);
    await connection.commit();

    const { currentAmount, currentStartDate, ...cleanSubscriptionObj } =
      subscriptionObj;

    return {
      subscription: {
        id: subscriptionId,
        ...cleanSubscriptionObj,
        ...(updatedNextBillingDate
          ? { nextBillingDate: updatedNextBillingDate }
          : {}),
      },
      userBalance: userRows[0]?.balance,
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

  const updateBalanceQuery =
    "update users set balance = balance + ? where id = ?";
  const updateBalanceValues = [amount, userId];

  const getUserBalanceQuery = "select balance from users where id = ?";

  const isStartingTodayOrPast = startDate <= today;
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [subscriptionResult] = await connection.execute(
      insertSubscriptionQuery,
      insertSubscriptionValues,
    );

    if (isStartingTodayOrPast) {
      await connection.execute(updateBalanceQuery, updateBalanceValues);
    }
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

    const [userRows] = await connection.execute(getUserBalanceQuery, [userId]);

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
      userBalance: userRows[0]?.balance,
    };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to record subscription record", 500);
  } finally {
    connection.release();
  }
}

async function updateUserBalance() {
  const numberOfUsers = await db.execute("select count(*) from users");
  const retriveSubscriptionInfoQuery = "select ";
  for (let userRow = 0; userRow < numberOfUsers; userRow++) {}
}

export {
  getSubscriptions,
  deleteSubscription,
  uploadSubscription,
  updateSubscription,
};
