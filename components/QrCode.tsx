import QR from "qrcode";

/**
 * QR-код как SVG (серверный компонент): билеты, ученический билет, сертификаты, вход в бота.
 * Всегда тёмные модули на светлой подложке с отступом: так его читают сканеры и в тёмной теме
 * школы (цвета QR — исключение из правила токенов). tone="current" — цветом текста, без подложки
 * (для печатных бланков на белом).
 */
export default async function QrCode({ value, size = 160, label, tone = "print" }: { value: string; size?: number; label?: string; tone?: "print" | "current" }) {
  const svg = await QR.toString(value, { type: "svg", margin: tone === "print" ? 2 : 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: tone === "print" ? "#ffffff" : "#0000" } });
  const inner =
    tone === "print"
      ? svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/stroke="#000000"/g, 'stroke="#111111"')
      : svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/stroke="#000000"/g, 'stroke="currentColor"').replace(/fill="#000000"/g, 'fill="currentColor"');
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 33 33";
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      role="img"
      aria-label={label ?? value}
      shapeRendering="crispEdges"
      style={tone === "print" ? { borderRadius: 6 } : undefined}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
