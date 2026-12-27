export type Mark = {
  /** Words, or a picture such as a logo. */
  content: { text: string; color: string; bold: boolean } | { picture: HTMLImageElement };
  /** Width of the mark, as a share of the width of the picture. */
  size: number;
  opacity: number;
  /** Clockwise, in degrees. */
  angle: number;
  /** Where it goes, from 0 (left, top) over 1 (middle) to 2 (right, bottom). Null repeats it everywhere. */
  spot: { column: number; row: number } | null;
};

const FONT = "Helvetica, Arial, sans-serif";

/** Draws a mark on a picture. Sizes follow the picture, so it looks the same on small and large ones. */
export function drawMark(canvas: HTMLCanvasElement, { content, size, opacity, angle, spot }: Mark) {
  const context = canvas.getContext("2d")!;
  const width = canvas.width * size;
  let height: number;
  let draw: () => void;
  if ("picture" in content) {
    const { picture } = content;
    height = (width * picture.naturalHeight) / picture.naturalWidth;
    draw = () => context.drawImage(picture, -width / 2, -height / 2, width, height);
  } else {
    const { text, color, bold } = content;
    const font = (letters: number) => `${bold ? "bold " : ""}${letters}px ${FONT}`;
    context.font = font(100);
    const letters = (100 * width) / Math.max(1, context.measureText(text).width);
    height = letters;
    draw = () => {
      context.font = font(letters);
      context.fillStyle = color;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, 0, 0);
    };
  }
  const radians = (angle * Math.PI) / 180;
  const place = (x: number, y: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(radians);
    draw();
    context.restore();
  };
  context.globalAlpha = opacity;
  // The room a turned mark takes up.
  const boxWidth = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
  const boxHeight = Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians));
  if (spot) {
    const edge = Math.min(canvas.width, canvas.height) * 0.03;
    const along = (step: number, box: number, all: number) => [edge + box / 2, all / 2, all - edge - box / 2][step];
    place(along(spot.column, boxWidth, canvas.width), along(spot.row, boxHeight, canvas.height));
  } else {
    const [stepX, stepY] = [boxWidth * 1.25, boxHeight * 1.25 + canvas.height * 0.04];
    for (let y = stepY / 2, row = 0; y - stepY / 2 < canvas.height; y += stepY, row++) {
      for (let x = row % 2 ? 0 : stepX / 2; x - stepX / 2 < canvas.width; x += stepX) place(x, y);
    }
  }
  context.globalAlpha = 1;
}
