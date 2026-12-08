"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { ROLE_LABEL } from "@/lib/admin/labels";
import { useDemoCollection } from "@/lib/demo-store";
import { ConfirmButton, Dialog, Flash, useAudit, useFlash } from "./client";
import { ADMIN_KEYS } from "./keys";
import { STATUS_LABEL, StaffForm, staffStatus } from "./StaffBrowser";
import type { AdminStaff } from "./store";
import { Avatar, Badge, EmptyRow } from "./ui";

// Шапка карточки сотрудника с действиями: изменить, деактивировать (будущие уроки — «нужна замена»).

export default function StaffActions({ id, base, dir, root, weekly, fallback = false }: { id: string; base: AdminStaff | null; dir: Dir; root: string; weekly: number; fallback?: boolean }) {
  const t = useT();
  const seed = useMemo(() => (base ? [base] : []), [base]);
  const { items, update, ready } = useDemoCollection<AdminStaff>(ADMIN_KEYS.staff, seed);
  const { write } = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useState<AdminStaff | null>(null);
  const s = items.find((x) => x.id === id);

  if (!s) {
    if (fallback && !ready) return null;
    return <EmptyRow icon={I.Search}>{t({ ru: "Такого сотрудника нет. Возможно, демо-правки были сброшены.", uz: "Bunday xodim yo'q. Ehtimol, demo o'zgarishlar tozalangan." })}</EmptyRow>;
  }
  const status = staffStatus(s);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={s.name} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="h-display text-[26px] sm:text-[32px]">{s.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {s.roles.map((r) => (
              <Badge key={r} tone={r === "teacher" ? "muted" : "pri"}>
                {t(ROLE_LABEL[r])}
              </Badge>
            ))}
            <Badge tone={status === "active" ? "good" : status === "blocked" ? "bad" : "muted"}>{t(STATUS_LABEL[status])}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-sec" onClick={() => setDraft({ ...s, email: s.email ?? "" })}>
            <I.Pencil size={17} />
            {t({ ru: "Изменить", uz: "O'zgartirish" })}
          </button>
          {status === "inactive" ? (
            <ConfirmButton
              title={t({ ru: `Вернуть ${s.name}?`, uz: `${s.name}ni qaytarasizmi?` })}
              text={t({ ru: "Сотрудник снова сможет войти; его уроки по расписанию вернутся к нему.", uz: "Xodim yana kira oladi; jadvaldagi darslari unga qaytadi." })}
              confirm={t({ ru: "Вернуть", uz: "Qaytarish" })}
              onConfirm={() => {
                update(s.id, { active: true });
                write("people", { ru: `Сотрудник снова активен: ${s.name}`, uz: `Xodim yana faol: ${s.name}` });
                show(t({ ru: "Сотрудник активен", uz: "Xodim faol" }));
              }}
            >
              <I.Repeat size={17} />
              {t({ ru: "Вернуть", uz: "Qaytarish" })}
            </ConfirmButton>
          ) : (
            <ConfirmButton
              danger
              title={t({ ru: `Деактивировать ${s.name}?`, uz: `${s.name}ni faolsizlantirasizmi?` })}
              text={
                <>
                  <p className="m-0">{t({ ru: "Сотрудник выйдет со всех устройств и не сможет войти.", uz: "Xodim barcha qurilmalardan chiqadi va kira olmaydi." })}</p>
                  {weekly > 0 && (
                    <p className="mt-2 font-semibold text-bad">
                      {t({ ru: `Его будущие уроки (${weekly} в неделю) будут помечены «нужна замена» в расписании и заменах.`, uz: `Uning kelgusi darslari (haftasiga ${weekly} ta) jadval va almashtirishlarda «almashtirish kerak» deb belgilanadi.` })}
                    </p>
                  )}
                </>
              }
              confirm={t({ ru: "Деактивировать", uz: "Faolsizlantirish" })}
              onConfirm={() => {
                update(s.id, { active: false });
                write("people", { ru: `Сотрудник деактивирован: ${s.name} (${weekly} ур./нед. — нужна замена)`, uz: `Xodim faolsizlantirildi: ${s.name} (haftasiga ${weekly} dars — almashtirish kerak)` });
                show(t({ ru: "Сотрудник деактивирован", uz: "Xodim faolsizlantirildi" }));
              }}
            >
              <I.Lock size={17} />
              {t({ ru: "Деактивировать", uz: "Faolsizlantirish" })}
            </ConfirmButton>
          )}
        </div>
      </div>

      {status === "inactive" && weekly > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-card bg-bad-soft px-4 py-3 text-[14.5px] text-bad">
          <I.Alert size={19} />
          <span className="min-w-0 flex-1">{t({ ru: `Сотрудник деактивирован: ${weekly} уроков в неделю без учителя.`, uz: `Xodim faolsizlantirilgan: haftasiga ${weekly} ta dars o'qituvchisiz.` })}</span>
          <Link href={`${root}/changes?only=need`} className="btn btn-sec">
            {t({ ru: "Назначить замены", uz: "Almashtirish tayinlash" })}
          </Link>
        </div>
      )}

      <Dialog
        open={!!draft}
        onClose={() => setDraft(null)}
        title={t({ ru: "Изменить сотрудника", uz: "Xodimni o'zgartirish" })}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDraft(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              className="btn btn-pri"
              disabled={!draft || draft.name.trim().split(/\s+/).length < 2 || !draft.roles.length}
              onClick={() => {
                if (!draft) return;
                update(s.id, { name: draft.name.trim(), roles: draft.roles, subjectIds: draft.subjectIds, phone: draft.phone, email: draft.email });
                write("people", { ru: `Изменён сотрудник: ${draft.name.trim()}`, uz: `Xodim o'zgartirildi: ${draft.name.trim()}` });
                setDraft(null);
                show(t({ ru: "Сохранено", uz: "Saqlandi" }));
              }}
            >
              {t({ ru: "Сохранить", uz: "Saqlash" })}
            </button>
          </>
        }
      >
        {draft && <StaffForm value={draft} onChange={setDraft} dir={dir} />}
      </Dialog>
      <Flash msg={flash} />
    </>
  );
}
