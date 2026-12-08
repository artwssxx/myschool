import { redirect } from "next/navigation";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Временная главная кабинета учителя: ведёт в журнал, пока нет экрана «Сегодня».
export default async function StaffHome({ params }: { params: SchoolParams }) {
  const { base } = await schoolCtx(params);
  redirect(`${base}/staff/journal`);
}
