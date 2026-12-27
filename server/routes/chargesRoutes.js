import express from "express";
import * as chargesController from "../controllers/chargesController.js";

const chargesRouter = express.Router();

chargesRouter.get("/", chargesController.getCharges);
chargesRouter.delete("/:id", chargesController.deleteCharge);

export default chargesRouter;
