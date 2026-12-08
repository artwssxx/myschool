import QR from "qrcode";

/**
 * QR-код как SVG (серверный компонент): билеты, студенческая карта, сертификаты, вход в бота.
 * Цвет — текущий цвет текста, фон прозрачный: работает в светлой и тёмной теме школы.
 */
export default async function QrCode({ value, size = 160, label }: { value: string; size?: number; label?: string }) {
  const svg = await QR.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#0000" } });
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/stroke="#000000"/g, 'stroke="currentColor"').replace(/fill="#000000"/g, 'fill="currentColor"');
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 33 33";
  return (
    <svg width={size} height={size} viewBox={viewBox} role="img" aria-label={label ?? value} shapeRendering="crispEdges" dangerouslySetInnerHTML={{ __html: inner }} />
  );
}
