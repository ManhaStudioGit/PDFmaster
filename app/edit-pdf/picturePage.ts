import { fitInside } from "../lib/pdf/edit.ts";

export const A4 = { width: 595, height: 842 };

/** Shows a picture on an A4 page exactly as it will be saved. */
export async function previewPicturePage(imageData: string, picture: { width: number; height: number }) {
  const image = new Image();
  image.src = imageData;
  await image.decode();
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = A4.width * scale;
  canvas.height = A4.height * scale;
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, A4.width, A4.height);
  const box = fitInside(picture, A4, 20);
  context.drawImage(image, box.x, box.y, box.width, box.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}
