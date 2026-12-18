// A six-armed crystal: white strokes over a faint ink outline, so it shows on the
// light paper background as well as on dark overlays.
export function drawSnowflake(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
): void {
  const strokeArms = (lineWidth: number, color: string) => {
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.beginPath();
    for (let arm = 0; arm < 6; arm += 1) {
      const angle = rotation + (arm * Math.PI) / 3;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      context.moveTo(x, y);
      context.lineTo(x + cos * radius, y + sin * radius);
      const branchX = x + cos * radius * 0.58;
      const branchY = y + sin * radius * 0.58;
      for (const offset of [-0.75, 0.75]) {
        context.moveTo(branchX, branchY);
        context.lineTo(
          branchX + Math.cos(angle + offset) * radius * 0.34,
          branchY + Math.sin(angle + offset) * radius * 0.34,
        );
      }
    }
    context.stroke();
  };
  context.lineCap = "round";
  strokeArms(3.4, "rgba(29, 33, 27, 0.3)");
  strokeArms(1.6, "#ffffff");
}
