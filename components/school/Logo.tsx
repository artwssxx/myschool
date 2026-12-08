import { logoSvg } from "@/lib/theme/logo";
import type { SchoolConfig } from "@/lib/schools/types";

/** Логотип школы: своя картинка или знак, нарисованный из темы. */
export default function Logo({ school, size = 36, className = "" }: { school: SchoolConfig; size?: number; className?: string }) {
  if (school.theme.logo.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={school.theme.logo.image} alt="" width={size} height={size} className={`flex-none object-contain ${className}`} />;
  }
  return (
    <span
      className={`inline-flex flex-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: logoSvg(school.theme, size) }}
    />
  );
}
