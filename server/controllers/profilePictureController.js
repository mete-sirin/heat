import * as userModel from "../models/userModel.js";
import { isJpeg, removePicture, savePicture } from "../services/pictureStorage.js";
import { config } from "../utils/config.js";
import ErrorApi from "../utils/ErrorApi.js";

function getPicture(req, res, next) {
  const fileName = req.user.profile_picture;
  if (!fileName) {
    return next(new ErrorApi("No profile picture was found.", 404));
  }
  const options = {
    root: config.profilePictureDir,
    cacheControl: false,
    headers: { "Cache-Control": "private, max-age=31536000, immutable" },
  };
  res.sendFile(fileName, options, (err) => {
    if (!err || res.headersSent) return;
    res.removeHeader("Cache-Control");
    next(err.code === "ENOENT" ? new ErrorApi("No profile picture was found.", 404) : err);
  });
}

async function uploadPicture(req, res, next) {
  if (!isJpeg(req.body)) {
    return next(new ErrorApi("The picture must be a JPEG image.", 400));
  }
  const fileName = await savePicture(req.body);
  try {
    const oldFileName = await userModel.updateProfilePicture(req.user.id, fileName);
    await removePicture(oldFileName);
  } catch (err) {
    await removePicture(fileName);
    throw err;
  }

  res.status(200).json({
    status: "success",
    message: "Profile picture successfully updated",
    data: {
      profilePicture: fileName,
    },
  });
}

async function deletePicture(req, res, next) {
  const oldFileName = await userModel.updateProfilePicture(req.user.id, null);
  await removePicture(oldFileName);

  res.status(200).json({
    status: "success",
    message: "Profile picture successfully removed",
    data: {
      profilePicture: null,
    },
  });
}

export { getPicture, uploadPicture, deletePicture };
