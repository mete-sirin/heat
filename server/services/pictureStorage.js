import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../utils/config.js";

const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

function isJpeg(content) {
  return Buffer.isBuffer(content) && content.subarray(0, 3).equals(JPEG_SIGNATURE);
}

// The name is random and never comes from the user, so an upload can't replace another file.
// Every picture gets a new name, which lets browsers cache it for good.
async function savePicture(content) {
  const fileName = `${crypto.randomUUID()}.jpg`;
  await fs.mkdir(config.profilePictureDir, { recursive: true });
  await fs.writeFile(path.join(config.profilePictureDir, fileName), content);
  return fileName;
}

// A leftover file is not worth failing the request for, so problems are only logged
async function removePicture(fileName) {
  if (!fileName) return;
  try {
    await fs.rm(path.join(config.profilePictureDir, fileName), { force: true });
  } catch (err) {
    console.error(`Failed to remove profile picture ${fileName} :: ${err}`);
  }
}

export { isJpeg, savePicture, removePicture };
