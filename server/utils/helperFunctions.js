import ErrorApi from "./ErrorApi.js";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { DateTime } from "luxon";

function decodeJWTFromReq(req) {
  const token = req.cookies?.access_token;
  if (!token) {
    throw new ErrorApi("No JWT provided.", 401);
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return decoded;
  } catch {
    throw new ErrorApi("Invalid or expired JWT.", 401);
  }
}

function formatToUnixSeconds(timeObj) {
  return Math.floor(new Date(timeObj).getTime() / 1000);
}

function sanitizeSpendingInput(spendingObject, spendingId, userId) {
  const fieldsTable = {
    spendingName: "spending_name",
    spendingCategory: "spending_category",
    amount: "amount",
    paymentMethod: "payment_method",
  };
  const fields = new Map();
  for (const [keys, values] of Object.entries(spendingObject)) {
    if (fieldsTable[keys]) {
      fields.set(fieldsTable[keys], values);
    }
  }

  const values = [...fields.values(), spendingId, userId];
  const setClause = [...fields.keys()].map((key) => `${key} = ?`).join(", ");
  const updateSpendingQuery = `update spendings set ${setClause} where id = ? and user_id = ?`;

  return { updateSpendingQuery, values };
}

function sanitizeSubscriptionInput(object, subscriptionId, userId) {
  const fieldsTable = {
    subscriptionName: "subscription_name",
    subscriptionCategory: "subscription_category",
    amount: "amount",
    length: "length",
    startDate: "start_date",
  };
  const fields = new Map();

  for (const [keys, values] of Object.entries(object)) {
    if (fieldsTable[keys]) {
      fields.set(fieldsTable[keys], values);
    }
  }

  const values = [...fields.values(), subscriptionId, userId];
  const setClause = [...fields.keys()].map((key) => `${key} = ?`).join(", ");
  const query = `update subscriptions set ${setClause} where id = ? and user_id = ?`;

  return { query, values };
}

//JSDOC
/**
 * Builds SQL queries for filtering, sorting, and paginating records.
 *
 * @param {Object} options
 * @param {string} options.table -  Name of the database table to query.
 * @param {number} options.userId - User ID used to filter records.
 * @param {Object} options.queryObj - Query parameters containing filters and pagination.
 * @param {Object} options.filterRules - Rules for converting query parameters into SQL conditions.
 * @returns {Object} SQL queries and their parameter values.
 */
function buildSelectQuery({ table, userId, queryObj, filterRules, userTimezone }) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  //need this because spendings and subscriptions are stored as utc
  //and when the client wants to filter by date they will send local tz
  //this converts local tz to utc if exist if not nothing happens

  const zone = userTimezone || "UTC";

  if (queryObj.start_date) {
    queryObj.start_date = DateTime.fromISO(queryObj.start_date, { zone })
      .startOf("day")
      .toUTC()
      .toFormat("yyyy-MM-dd HH:mm:ss");
  }

  if (queryObj.end_date) {
    queryObj.end_date = DateTime.fromISO(queryObj.end_date, { zone })
      .endOf("day")
      .toUTC()
      .toFormat("yyyy-MM-dd HH:mm:ss");
  }

  for (const [key, value] of Object.entries(queryObj)) {
    if (filterRules[key] && value !== undefined) {
      conditions.push(`${filterRules[key].column} ${filterRules[key].op} ?`);
      values.push(value);
    }
  }
  const recordQuery = `select * from ${table} where ${conditions.join(" and ")} order by ${queryObj.sort} ${queryObj.sort_order}, id ${queryObj.sort_order} limit ? offset ?`;
  const metaDataQuery = `select count(*) as total from ${table} where ${conditions.join(" and ")}`;
  const offset = (queryObj.page - 1) * queryObj.limit;
  const valuesForMetaData = [...values];
  values.push(queryObj.limit, offset);

  return {
    recordQuery,
    metaDataQuery,
    valuesForRecords: values,
    valuesForMetaData,
  };
}

/**
 * Finds where the user's current month starts and ends.
 * Use start and end (UTC) for DATETIME columns, firstDay and nextFirstDay for DATE columns.
 * Both ends are exclusive.
 */
function getCurrentMonthRange(userTimezone) {
  //every spending and subcription will be stored using utc so we need to account for the time difference between the user and the utc
  const nowInUserTz = DateTime.now().setZone(userTimezone);
  const start = nowInUserTz.startOf("month");
  const end = nowInUserTz.plus({ months: 1 }).startOf("month");
  const format = (dt) => dt.toUTC().toFormat("yyyy-MM-dd HH:mm:ss");
  return {
    start: format(start),
    end: format(end),
    firstDay: start.toISODate(),
    nextFirstDay: end.toISODate(),
  };
}

function formatCreatedAtForUser(createdAtDate, userTimezone) {
  if (!createdAtDate) return null;
  const zone = userTimezone || "UTC";
  const dt = DateTime.fromJSDate(new Date(createdAtDate)).setZone(zone);
  return dt.isValid ? dt.toFormat("yyyy-MM-dd HH:mm:ss") : null;
}

function buildUpdateUserQuery(userInformationObj, userId) {
  const fieldsTable = {
    fullName: "full_name",
    budget: "budget",
    timeZone: "time_zone",
  };
  const conditions = [];
  const updateUsersQueryValues = [];
  for (const [key, value] of Object.entries(userInformationObj)) {
    if (fieldsTable[key]) {
      conditions.push(`${fieldsTable[key]} = ?`);
      updateUsersQueryValues.push(value);
    }
  }
  updateUsersQueryValues.push(userId);
  const updateUsersQuery = `update users set ${conditions.join(", ")} where id = ?`;
  return {
    updateUsersQuery,
    updateUsersQueryValues,
  };
}

// Rent is stored as a subscription with this category
function isRent(subscriptionCategory) {
  return String(subscriptionCategory ?? "").trim().toLowerCase() === "rent";
}

/**
 * Finds the first billing date after today.
 * A subscription that has not started yet is first billed on its start date.
 * Rent ignores length: it is billed every month on the day of its start date,
 * or on the last day of months that are too short.
 *
 * @param {string} startDate - Start date as YYYY-MM-DD.
 * @param {number} length - Days between two charges.
 * @param {string} today - Current date as YYYY-MM-DD.
 * @param {string} subscriptionCategory - Category, which decides between days and months.
 * @returns {string} Next billing date as YYYY-MM-DD.
 */
function getNextBillingDate(startDate, length, today, subscriptionCategory) {
  const start = DateTime.fromISO(startDate, { zone: "utc" });
  const current = DateTime.fromISO(today, { zone: "utc" });
  const daysSinceStart = current.diff(start, "days").days;
  if (daysSinceStart < 0) return startDate;

  if (isRent(subscriptionCategory)) {
    // Always count from the start date, so the 31st comes back after a short month
    let months = Math.floor(current.diff(start, "months").months);
    let next;
    do {
      months += 1;
      next = start.plus({ months });
    } while (next <= current);
    return next.toISODate();
  }

  const cycles = Math.floor(daysSinceStart / length) + 1;
  return start.plus({ days: cycles * length }).toISODate();
}

// Keeps a mistyped start date, such as the year 1026, from creating endless rows
const MAX_CHARGES = 1000;

/**
 * Lists every date a subscription was billed on, up to and including today.
 * Follows the same rules as getNextBillingDate.
 *
 * @param {string} startDate - Start date as YYYY-MM-DD.
 * @param {number} length - Days between two charges.
 * @param {string} today - Current date as YYYY-MM-DD.
 * @param {string} subscriptionCategory - Category, which decides between days and months.
 * @returns {string[]} Dates as YYYY-MM-DD, oldest first, limited to the latest MAX_CHARGES.
 */
function getChargeDates(startDate, length, today, subscriptionCategory) {
  const start = DateTime.fromISO(startDate, { zone: "utc" });
  const current = DateTime.fromISO(today, { zone: "utc" });
  if (start > current) return [];

  const unit = isRent(subscriptionCategory) ? "months" : "days";
  const step = isRent(subscriptionCategory) ? 1 : length;
  const lastCycle = Math.floor(current.diff(start, unit).as(unit) / step);

  const dates = [];
  // One cycle extra, because month lengths can make the estimate one too low
  for (let cycle = Math.max(0, lastCycle - MAX_CHARGES + 1); cycle <= lastCycle + 1; cycle++) {
    const date = start.plus({ [unit]: cycle * step });
    if (date <= current) dates.push(date.toISODate());
  }
  return dates;
}

function getTodayForUser(userTimezone) {
  return DateTime.now()
    .setZone(userTimezone || "UTC")
    .toISODate();
}

function formatUserTimeToUTc(timeValue) {
  const userTime = DateTime.fromISO(timeValue);
  const formattedTime = userTime.setZone("utc").toISODate();
  return formattedTime;
}
export {
  decodeJWTFromReq,
  formatToUnixSeconds,
  sanitizeSpendingInput,
  sanitizeSubscriptionInput,
  buildSelectQuery,
  getCurrentMonthRange,
  formatCreatedAtForUser,
  buildUpdateUserQuery,
  isRent,
  getNextBillingDate,
  getChargeDates,
  getTodayForUser,
  formatUserTimeToUTc,
};
