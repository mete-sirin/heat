const SIZE = 256;

/**
 * Crops an image file to a centred square and shrinks it to 256x256.
 * Drawing it again also drops hidden data, such as the GPS location of a photo.
 *
 * @param {File} file - Any image the browser can open.
 * @returns {Promise<Blob>} A JPEG of about 20 KB.
 */
export async function resizePicture(file) {
  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error("This file can't be opened as a picture. Try a JPEG or PNG.");
  }

  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;

  const context = canvas.getContext("2d");
  // JPEG has no transparency, so see-through parts would turn black
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  image.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the picture."))),
      "image/jpeg",
      0.85,
    );
  });
}
