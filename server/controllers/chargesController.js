import * as chargesModel from "../models/chargesModel.js";
import { checkChargeIDSchema, getChargesQuerySchema } from "../schemas/chargesSchema.js";

async function getCharges(req, res, next) {
  const queryObj = getChargesQuerySchema.parse(req.query);
  const { data, pagination } = await chargesModel.getCharges(
    req.user.id,
    queryObj,
    req.user.time_zone,
  );

  res.status(200).json({
    status: "success",
    data: {
      charges: data,
    },
    pagination,
  });
}

async function deleteCharge(req, res, next) {
  const chargeId = checkChargeIDSchema.parse(req.params.id);
  const { userBalance } = await chargesModel.deleteCharge(
    chargeId,
    req.user.id,
    req.user.time_zone,
  );

  res.status(200).json({
    status: "success",
    message: "Charge successfully deleted",
    data: {
      chargeId,
      userBalance,
    },
  });
}

export { getCharges, deleteCharge };
