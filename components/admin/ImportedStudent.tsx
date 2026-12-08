"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import { ConfirmButton, Field, Select, useAudit } from "./client";
import { useStudentPatches } from "./store";
import { Avatar, Badge, EmptyRow } from "./ui";

// Карточка ученика, добавленного импортом (он есть только в демо-правках браузера).
export default function ImportedStudent({ id, classes, root }: { id: string; classes: { id: string; name: L; grade: number }[]; root: string }) {
  const t = useT();
  const router = useRouter();
  const [patches, setPatches, ready] = useStudentPatches();
  const { write } = useAudit();
  const p = patches[id];
  const back = (
    <Link href={`${root}/students`} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
      <I.ChevronLeft size={17} />
      {t({ ru: "Ученики", uz: "O'quvchilar" })}
    </Link>
  );
  if (!ready) return back;
  if (!p?.imported || !p.firstName || !p.lastName) {
    return (
      <>
        {back}
        <EmptyRow icon={I.Search}>{t({ ru: "Такого ученика нет. Возможно, демо-правки были сброшены.", uz: "Bunday o'quvchi yo'q. Ehtimol, demo o'zgarishlar tozalangan." })}</EmptyRow>
      </>
    );
  }
  const name = `${p.lastName} ${p.firstName}`;
  const set = (x: Partial<typeof p>) => setPatches((prev) => ({ ...prev, [id]: { ...prev[id], ...x } }));
  return (
    <>
      {back}
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={name} size={56} />
        <div>
          <h1 className="h-display text-[26px] sm:text-[32px]">{name}</h1>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge tone="acc">{t({ ru: "Добавлен импортом", uz: "Import orqali qo'shilgan" })}</Badge>
            <Badge>{t({ ru: "Ещё не входил", uz: "Hali kirmagan" })}</Badge>
          </div>
        </div>
      </div>
      <section className="card card-pad grid max-w-[640px] gap-4">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14.5px]">
          <dt className="text-muted">{t({ ru: "Телефон родителя", uz: "Ota-ona telefoni" })}</dt>
          <dd className="m-0">{p.parentPhone ?? "—"}</dd>
          <dt className="text-muted">{t({ ru: "Дата рождения", uz: "Tug'ilgan sana" })}</dt>
          <dd className="m-0">{p.birthDate ?? "—"}</dd>
        </dl>
        <Field label={t({ ru: "Класс", uz: "Sinf" })}>
          <Select value={p.classId ?? ""} onChange={(v) => set({ classId: v })}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {t(c.name)}
              </option>
            ))}
          </Select>
        </Field>
        <div>
          <ConfirmButton
            danger
            title={t({ ru: `Удалить ${name}?`, uz: `${name}ni o'chirasizmi?` })}
            text={t({ ru: "Ученик исчезнет из списков. Это отменяет импорт только для него.", uz: "O'quvchi ro'yxatlardan yo'qoladi. Bu faqat u uchun importni bekor qiladi." })}
            confirm={t({ ru: "Удалить", uz: "O'chirish" })}
            onConfirm={() => {
              setPatches((prev) => {
                const next = { ...prev };
                delete next[id];
                return next;
              });
              write("import", { ru: `Удалён импортированный ученик ${name}`, uz: `Import qilingan o'quvchi o'chirildi: ${name}` });
              router.push(`${root}/students`);
            }}
          >
            <I.Trash size={17} />
            {t({ ru: "Удалить ученика", uz: "O'quvchini o'chirish" })}
          </ConfirmButton>
        </div>
      </section>
    </>
  );
}
