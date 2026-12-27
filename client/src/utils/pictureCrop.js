const OUTPUT_SIZE = 256;
export const MAX_ZOOM = 4;

/*
 * A crop is the square of the picture that will be kept: { x, y, zoom }.
 * x and y are its centre in picture pixels. At zoom 1 it is as large as the picture allows.
 */

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function getCropSide(image, zoom) {
  return Math.min(image.naturalWidth, image.naturalHeight) / zoom;
}

export function getInitialCrop(image) {
  return { x: image.naturalWidth / 2, y: image.naturalHeight / 2, zoom: 1 };
}

/**
 * Moves and zooms a crop, and keeps it inside the picture.
 *
 * @param {HTMLImageElement} image
 * @param {{x: number, y: number, zoom: number}} crop
 * @param {object} change - Distances are in screen pixels.
 * @param {number} change.frameSize - Width of the square the crop is shown in.
 * @param {number} [change.zoom]
 * @param {number} [change.dx] - How far the picture was dragged.
 * @param {number} [change.dy]
 * @param {number} [change.focusX] - The point that stays in place while zooming, from the centre.
 * @param {number} [change.focusY]
 */
export function adjustCrop(
  image,
  crop,
  { frameSize, zoom = crop.zoom, dx = 0, dy = 0, focusX = 0, focusY = 0 },
) {
  const nextZoom = clamp(zoom, 1, MAX_ZOOM);
  const oldScale = getCropSide(image, crop.zoom) / frameSize;
  const newScale = getCropSide(image, nextZoom) / frameSize;
  const half = getCropSide(image, nextZoom) / 2;
  const x = crop.x + focusX * oldScale - (focusX + dx) * newScale;
  const y = crop.y + focusY * oldScale - (focusY + dy) * newScale;

  return {
    x: clamp(x, half, image.naturalWidth - half),
    y: clamp(y, half, image.naturalHeight - half),
    zoom: nextZoom,
  };
}

/** Opens an image file. The caller has to revoke the object URL in `src` afterwards. */
export async function openPicture(file) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    if (!image.naturalWidth) throw new Error("The picture has no size.");
    return image;
  } catch {
    URL.revokeObjectURL(image.src);
    throw new Error("This file can't be opened as a picture. Try a JPEG or PNG.");
  }
}

/**
 * Cuts the crop out of the picture and shrinks it to 256x256.
 * Drawing it again also drops hidden data, such as the GPS location of a photo.
 *
 * @returns {Promise<Blob>} A JPEG of about 20 KB.
 */
export function cropPicture(image, crop) {
  const side = getCropSide(image, crop.zoom);
  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;

  const context = canvas.getContext("2d");
  // JPEG has no transparency, so see-through parts would turn black
  context.fillStyle = "#fff";
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    crop.x - side / 2,
    crop.y - side / 2,
    side,
    side,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the picture."))),
      "image/jpeg",
      0.85,
    );
  });
}
