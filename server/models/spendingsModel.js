import db from "../db.js";
import ErrorApi from "../utils/ErrorApi.js";
import { getBalance } from "./balanceModel.js";
import {
  buildSelectQuery,
  formatCreatedAtForUser,
  sanitizeSpendingInput,
} from "../utils/helperFunctions.js";

async function getSpendings(userId, queryObj, userTimezone) {
  const filterRules = {
    spending_category: {
      column: "spending_category",
      op: "=",
    },
    payment_method: { column: "payment_method", op: "=" },
    amount_gte: {
      column: "amount",
      op: ">=",
    },
    amount_lte: {
      column: "amount",
      op: "<=",
    },
    start_date: {
      column: "created_at",
      op: ">=",
    },
    end_date: {
      column: "created_at",
      op: "<=",
    },
  };

  const { recordQuery, metaDataQuery, valuesForMetaData, valuesForRecords } =
    buildSelectQuery({
      table: "spendings",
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

async function uploadSpending(spendingObj, userId, userTimeZone) {
  const { spendingName, spendingCategory, amount, paymentMethod } = spendingObj;

  const insertSpendingQuery =
    "insert into spendings (user_id, spending_name, spending_category, amount, payment_method) values (?, ?, ?, ?, ?)";

  const category = spendingCategory ?? "Generic";
  const method = paymentMethod ?? "cash";

  const insertSpendingValues = [userId, spendingName, category, amount, method];

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [spendingResult] = await connection.execute(
      insertSpendingQuery,
      insertSpendingValues,
    );
    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();
    return {
      spending: {
        id: spendingResult.insertId,
        spendingName,
        spendingCategory: category,
        amount,
        paymentMethod: method,
      },
      userBalance,
    };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to create spending record", 500);
  } finally {
    connection.release();
  }
}

async function deleteSpending(spendingId, userId, userTimeZone) {
  const deleteSpendingQuery =
    "delete from spendings where id = ? and user_id = ?";

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const [deleteResult] = await connection.execute(deleteSpendingQuery, [
      spendingId,
      userId,
    ]);

    if (deleteResult.affectedRows === 0) {
      throw new ErrorApi("No spending was found with the provided ID", 400);
    }

    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();
    return {
      spendingId,
      userBalance,
    };
  } catch (error) {
    await connection.rollback();
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi("Failed to delete spending record", 500);
  } finally {
    connection.release();
  }
}

async function updateSpending(spendingObj, spendingId, userId, userTimeZone) {
  const { updateSpendingQuery, values } = sanitizeSpendingInput(
    spendingObj,
    spendingId,
    userId,
  );

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [spendingUpdateResult] = await connection.execute(
      updateSpendingQuery,
      values,
    );

    if (spendingUpdateResult.affectedRows === 0) {
      throw new ErrorApi("No spending was found with the provided ID", 400);
    }

    const userBalance = await getBalance(userId, userTimeZone, connection);
    await connection.commit();

    return {
      spending: {
        id: spendingId,
        ...spendingObj,
      },
      userBalance,
    };
  } catch (err) {
    await connection.rollback();
    if (err instanceof ErrorApi) throw err;

    throw new ErrorApi("Failed to update spending record", 500);
  } finally {
    connection.release();
  }
}

export { getSpendings, uploadSpending, deleteSpending, updateSpending };
