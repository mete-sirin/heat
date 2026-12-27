import { DateTime } from "luxon";
import db from "../db.js";
import { getBalance } from "./balanceModel.js";
import { formatCreatedAtForUser, getCurrentMonthRange } from "../utils/helperFunctions.js";

async function getSummary(userId, userTimeZone) {
  const lastSpendingsQuery = `select * from spendings where user_id = ? and created_at >= ? and created_at < ? order by created_at desc limit 6`;
  const subcriptioninfoQuery = `select * from subscriptions where user_id = ? order by amount desc limit 5`;
  const userinfoQuery = `select full_name, budget from users where id = ?`;
  const countQuery = `select count(*) as count from spendings where user_id = ? and created_at >= ? and created_at < ?`;
  const { start, end } = getCurrentMonthRange(userTimeZone);
  const values = [userId, start, end];

  const [[spendings], [subscriptions], [user], [countResult], balance] = await Promise.all([
    db.execute(lastSpendingsQuery, values),
    db.execute(subcriptioninfoQuery, [userId]),
    db.execute(userinfoQuery, [userId]),
    db.execute(countQuery, values),
    getBalance(userId, userTimeZone),
  ]);

  spendings.forEach((el) => {
    el.created_at = formatCreatedAtForUser(el.created_at, userTimeZone);
  });

  subscriptions.forEach((el) => {
    el.created_at = formatCreatedAtForUser(el.created_at, userTimeZone);
  });

  return {
    user: { ...user[0], balance },
    spendings,
    subscriptions,
    spendingCount: Number(countResult[0]?.count ?? spendings.length),
  };
}

async function getBreakdown(userId, userTimeZone, { startDate, endDate }) {
  const zone = userTimeZone || "UTC";
  const nowInUserTz = DateTime.now().setZone(zone);

  const firstDay = startDate ?? nowInUserTz.startOf("month").toISODate();
  const lastDay = endDate ?? nowInUserTz.toISODate();

  // Spendings are saved with a UTC time, charges with a plain date
  const startUtc = DateTime.fromISO(firstDay, { zone })
    .startOf("day")
    .toUTC()
    .toFormat("yyyy-MM-dd HH:mm:ss");
  const endUtc = DateTime.fromISO(lastDay, { zone })
    .endOf("day")
    .toUTC()
    .toFormat("yyyy-MM-dd HH:mm:ss");

  const categoryQuery = `
    select spending_category, sum(amount) as total, count(*) as count 
    from spendings 
    where user_id = ? and created_at >= ? and created_at <= ? 
    group by spending_category 
    order by total desc
  `;
  const paymentQuery = `
    select payment_method, sum(amount) as total, count(*) as count 
    from spendings 
    where user_id = ? and created_at >= ? and created_at <= ? 
    group by payment_method 
    order by total desc
  `;
  const chargesQuery = `
    select subscription_category, sum(amount) as total, count(*) as count 
    from subscription_charges 
    where user_id = ? and billing_date >= ? and billing_date <= ? 
    group by subscription_category 
    order by total desc
  `;

  const [[categories], [paymentMethods], [subscriptionCategories]] = await Promise.all([
    db.execute(categoryQuery, [userId, startUtc, endUtc]),
    db.execute(paymentQuery, [userId, startUtc, endUtc]),
    db.execute(chargesQuery, [userId, firstDay, lastDay]),
  ]);

  return {
    categories,
    paymentMethods,
    subscriptionCategories,
  };
}

export { getSummary, getBreakdown };
