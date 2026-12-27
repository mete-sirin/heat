import express from "express";
import * as authController from "../controllers/authController.js";
import * as profilePictureController from "../controllers/profilePictureController.js";
import { authLimiter, mailLimiter } from "../middleware/rateLimiters.js";
const authRouter = express.Router();

// The client shrinks pictures to about 20 KB before sending them
const parsePicture = express.raw({ type: "image/jpeg", limit: "200kb" });

authRouter.post("/login", authLimiter, authController.login);
authRouter.post("/signup", authLimiter, authController.signup);
authRouter.post("/signout", authController.logout);
authRouter.post("/changepassword", authLimiter, authController.protect, authController.changePassword);
authRouter.get("/me", authController.protect, authController.refreshUser);
authRouter.delete("/me", authLimiter, authController.protect, authController.deleteAccount);
authRouter.get("/me/picture", authController.protect, profilePictureController.getPicture);
authRouter.put("/me/picture", authController.protect, parsePicture, profilePictureController.uploadPicture);
authRouter.delete("/me/picture", authController.protect, profilePictureController.deletePicture);
authRouter.patch("/updateuser", authController.protect, authController.updateUserInformation);
authRouter.get("/verifymail", authLimiter, authController.verifyMail);
authRouter.post("/resendmail", mailLimiter, authController.resendMail);
authRouter.post("/resetpassword", mailLimiter, authController.sendResetPasswordMail);
authRouter.patch("/resetpassword", authLimiter, authController.resetPassword);
export default authRouter;
