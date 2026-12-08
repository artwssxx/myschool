"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { norm } from "@/lib/admin/format";
import { ROLE_LABEL } from "@/lib/admin/labels";
import type { StaffStats } from "@/lib/admin/school";
import type { StaffRole } from "@/lib/data/helpers";
import { demoId, useDemoCollection } from "@/lib/demo-store";
import { CsvButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import type { AdminStaff } from "./store";
import { Avatar, Badge, EmptyRow, TD, TDN, TH } from "./ui";

// Сотрудники: поиск, фильтр по роли и статусу, добавление с проверкой дубля, приглашение по ссылке.

type Filters = { q: string; role: string; status: string };

export function staffStatus(s: AdminStaff): "active" | "inactive" | "blocked" {
  return s.active === false ? "inactive" : s.blocked ? "blocked" : "active";
}

export const STATUS_LABEL = {
  active: { ru: "Работает", uz: "Ishlamoqda" },
  inactive: { ru: "Деактивирован", uz: "Faolsizlantirilgan" },
  blocked: { ru: "Заблокирован", uz: "Bloklangan" },
};

/** Форма сотрудника: имя, роли, предметы, контакты. Общая для добавления и правки. */
export function StaffForm({ value, onChange, dir }: { value: AdminStaff; onChange: (v: AdminStaff) => void; dir: Dir }) {
  const t = useT();
  const roles: StaffRole[] = ["teacher", "curator", "deputy", "admin", "librarian", "psychologist", "course_author"];
  const toggle = <K extends "roles" | "subjectIds">(k: K, v: AdminStaff[K][number]) => {
    const cur = value[k] as string[];
    onChange({ ...value, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };
  return (
    <div className="grid gap-4">
      <Field label={t({ ru: "Имя и фамилия", uz: "Ism va familiya" })}>
        <input className="field" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} placeholder="Nodira Karimova" autoComplete="off" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t({ ru: "Телефон", uz: "Telefon" })}>
          <input className="field" value={value.phone} onChange={(e) => onChange({ ...value, phone: e.target.value })} placeholder="+998 90 123 45 67" inputMode="tel" />
        </Field>
        <Field label="Email">
          <input className="field" value={value.email ?? ""} onChange={(e) => onChange({ ...value, email: e.target.value })} placeholder="name@school.uz" inputMode="email" />
        </Field>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Роли", uz: "Rollar" })}</legend>
        <div className="flex flex-wrap gap-2">
          {roles.map((r) => (
            <label key={r} className={`chip cursor-pointer border px-3 py-1.5 text-[13px] ${value.roles.includes(r) ? "border-transparent bg-pri text-pri-ink" : "border-line-2 text-ink-2"}`}>
              <input type="checkbox" className="sr-only" checked={value.roles.includes(r)} onChange={() => toggle("roles", r)} />
              {t(ROLE_LABEL[r])}
            </label>
          ))}
        </div>
      </fieldset>
      {value.roles.includes("teacher") && (
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Предметы", uz: "Fanlar" })}</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(dir.subjects).map(([id, s]) => (
              <label key={id} className={`chip cursor-pointer border px-3 py-1.5 text-[13px] ${value.subjectIds.includes(id) ? "border-transparent bg-pri-soft text-pri-text" : "border-line-2 text-ink-2"}`}>
                <input type="checkbox" className="sr-only" checked={value.subjectIds.includes(id)} onChange={() => toggle("subjectIds", id)} />
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                {t(s.name)}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export default function StaffBrowser({ seed, stats, dir, root, initial }: { seed: AdminStaff[]; stats: Record<string, StaffStats>; dir: Dir; root: string; initial: Filters }) {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useUrlState<Filters>(initial);
  const { items, add } = useDemoCollection<AdminStaff>(ADMIN_KEYS.staff, seed);
  const { write } = useAudit();
  const [flash] = useFlash();
  const blank: AdminStaff = { id: "", name: "", roles: ["teacher"], subjectIds: [], classIds: [], phone: "", telegram: false, email: "" };
  const [draft, setDraft] = useState<AdminStaff | null>(null);
  const [force, setForce] = useState(false);

  const list = useMemo(() => {
    const q = norm(f.q);
    return items
      .filter((s) => !f.role || s.roles.includes(f.role as StaffRole))
      .filter((s) => !f.status || staffStatus(s) === f.status)
      .filter((s) => !q || norm(`${s.name} ${stats[s.id]?.login ?? ""}`).includes(q))
      .sort((a, b) => Number(a.active === false) - Number(b.active === false) || a.name.localeCompare(b.name));
  }, [items, f, stats]);

  const dup = draft && draft.name.trim().length > 3 ? items.find((s) => norm(s.name) === norm(draft.name)) : undefined;
  const canSave = !!draft && draft.name.trim().split(/\s+/).length >= 2 && draft.roles.length > 0 && (!dup || force);

  const create = () => {
    if (!draft || !canSave) return;
    const id = demoId("st");
    const token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
    add({ ...draft, id, name: draft.name.trim(), active: true });
    write("people", { ru: `Добавлен сотрудник: ${draft.name.trim()}`, uz: `Xodim qo'shildi: ${draft.name.trim()}` });
    setDraft(null);
    router.push(`${root}/staff/invite?id=${id}&name=${encodeURIComponent(draft.name.trim())}&token=${token}`);
  };

  const roleOptions: StaffRole[] = ["teacher", "curator", "director", "deputy", "admin", "librarian", "psychologist", "course_author"];
  const csv = () => [
    [t({ ru: "Сотрудник", uz: "Xodim" }), t({ ru: "Роли", uz: "Rollar" }), t({ ru: "Часов в неделю", uz: "Haftalik soat" }), t({ ru: "Классы", uz: "Sinflar" }), t({ ru: "Телефон", uz: "Telefon" }), t({ ru: "Статус", uz: "Holat" })],
    ...list.map((s) => [s.name, s.roles.map((r) => t(ROLE_LABEL[r])).join(", "), stats[s.id]?.hours ?? 0, (stats[s.id]?.classIds ?? []).map((c) => t(dir.classes[c]?.name ?? { ru: c, uz: c })).join(" "), s.phone, t(STATUS_LABEL[staffStatus(s)])]),
  ];

  return (
    <>
      <div className="card card-pad mb-4 grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="relative block">
          <span className="sr-only">{t({ ru: "Поиск", uz: "Qidiruv" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input className="field pl-10" type="search" value={f.q} onChange={(e) => setF({ q: e.target.value })} placeholder={t({ ru: "Имя или логин", uz: "Ism yoki login" })} />
        </label>
        <Select value={f.role} onChange={(v) => setF({ role: v })} ariaLabel={t({ ru: "Роль", uz: "Rol" })}>
          <option value="">{t({ ru: "Все роли", uz: "Barcha rollar" })}</option>
          {roleOptions.map((r) => (
            <option key={r} value={r}>
              {t(ROLE_LABEL[r])}
            </option>
          ))}
        </Select>
        <Select value={f.status} onChange={(v) => setF({ status: v })} ariaLabel={t({ ru: "Статус", uz: "Holat" })}>
          <option value="">{t({ ru: "Любой статус", uz: "Har qanday holat" })}</option>
          {(["active", "inactive", "blocked"] as const).map((s) => (
            <option key={s} value={s}>
              {t(STATUS_LABEL[s])}
            </option>
          ))}
        </Select>
        <button className="btn btn-pri" onClick={() => (setDraft({ ...blank }), setForce(false))}>
          <I.Plus size={18} />
          {t({ ru: "Добавить", uz: "Qo'shish" })}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] text-muted">{t({ ru: `Сотрудников: ${list.length}`, uz: `Xodimlar: ${list.length}` })}</div>
        <CsvButton filename="staff.csv" rows={csv} label={t({ ru: "Скачать CSV", uz: "CSV yuklab olish" })} />
      </div>

      {!list.length ? (
        <EmptyRow icon={I.Search}>{t({ ru: "Никого не нашли.", uz: "Hech kim topilmadi." })}</EmptyRow>
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  <th className={TH}>{t({ ru: "Сотрудник", uz: "Xodim" })}</th>
                  <th className={TH}>{t({ ru: "Роли", uz: "Rollar" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Часов/нед.", uz: "Soat/hafta" })}</th>
                  <th className={TH}>{t({ ru: "Классы", uz: "Sinflar" })}</th>
                  <th className={TH}>{t({ ru: "Статус", uz: "Holat" })}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => {
                  const st = stats[s.id];
                  const status = staffStatus(s);
                  return (
                    <tr key={s.id} className={`hover:bg-surface-2 ${status === "inactive" ? "opacity-60" : ""}`}>
                      <td className={TD}>
                        <Link href={`${root}/staff/${s.id}`} className="flex items-center gap-3">
                          <Avatar name={s.name} size={32} />
                          <span className="min-w-0">
                            <span className="block font-semibold text-ink hover:underline">{s.name}</span>
                            <span className="block text-[12.5px] text-muted">{s.subjectIds.map((x) => t(dir.subjects[x]?.name ?? { ru: x, uz: x })).join(", ") || st?.login}</span>
                          </span>
                        </Link>
                      </td>
                      <td className={TD}>
                        <span className="flex flex-wrap gap-1">
                          {s.roles.map((r) => (
                            <Badge key={r} tone={r === "teacher" ? "muted" : "pri"}>
                              {t(ROLE_LABEL[r])}
                            </Badge>
                          ))}
                        </span>
                      </td>
                      <td className={TDN}>{st?.hours ?? 0}</td>
                      <td className={`${TD} max-w-[220px] text-[13px] text-ink-2`}>
                        <span className="line-clamp-2">{(st?.classIds ?? []).map((c) => t(dir.classes[c]?.name ?? { ru: c, uz: c })).join(", ") || "—"}</span>
                      </td>
                      <td className={TD}>
                        <Badge tone={status === "active" ? "good" : status === "blocked" ? "bad" : "muted"}>{t(STATUS_LABEL[status])}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0 md:hidden">
            {list.map((s) => {
              const st = stats[s.id];
              const status = staffStatus(s);
              return (
                <li key={s.id}>
                  <Link href={`${root}/staff/${s.id}`} className={`card flex items-start gap-3 p-3.5 ${status === "inactive" ? "opacity-60" : ""}`}>
                    <Avatar name={s.name} size={38} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{s.name}</span>
                      <span className="block text-[13px] text-muted">
                        {s.roles.map((r) => t(ROLE_LABEL[r])).join(", ")}
                        {st?.hours ? ` · ${st.hours} ${t({ ru: "ч/нед.", uz: "soat/hafta" })}` : ""}
                      </span>
                      {status !== "active" && <Badge tone={status === "blocked" ? "bad" : "muted"} className="mt-1.5">{t(STATUS_LABEL[status])}</Badge>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Dialog
        open={!!draft}
        onClose={() => setDraft(null)}
        title={t({ ru: "Новый сотрудник", uz: "Yangi xodim" })}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDraft(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button className="btn btn-pri" disabled={!canSave} onClick={create}>
              {dup ? t({ ru: "Всё равно создать", uz: "Baribir yaratish" }) : t({ ru: "Создать и получить ссылку", uz: "Yaratish va havola olish" })}
            </button>
          </>
        }
      >
        {draft && (
          <>
            <StaffForm value={draft} onChange={setDraft} dir={dir} />
            {dup && (
              <div className="mt-4 rounded-field bg-warn-soft px-3.5 py-3 text-[14px] text-warn">
                <div className="font-bold">{t({ ru: "Сотрудник с таким именем уже есть", uz: "Bunday ismli xodim allaqachon bor" })}</div>
                <div className="mt-1 text-ink-2">
                  <Link href={`${root}/staff/${dup.id}`} className="font-semibold underline">
                    {dup.name}
                  </Link>{" "}
                  — {dup.roles.map((r) => t(ROLE_LABEL[r])).join(", ")}. {t({ ru: "Создавайте второго, только если это другой человек.", uz: "Faqat boshqa odam bo'lsa, ikkinchisini yarating." })}
                </div>
                <label className="mt-2 flex items-center gap-2 font-semibold text-ink">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={force} onChange={(e) => setForce(e.target.checked)} />
                  {t({ ru: "Это другой человек", uz: "Bu boshqa odam" })}
                </label>
              </div>
            )}
            <p className="mt-4 text-[13px] text-muted">{t({ ru: "После создания вы получите одноразовую ссылку-приглашение и QR-код: сотрудник откроет его и сам войдёт.", uz: "Yaratilgandan keyin bir martalik taklif havolasi va QR-kod olasiz: xodim uni ochib, o'zi kiradi." })}</p>
          </>
        )}
      </Dialog>
      <Flash msg={flash} />
    </>
  );
}
