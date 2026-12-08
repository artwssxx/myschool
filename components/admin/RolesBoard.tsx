"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { norm } from "@/lib/admin/format";
import { GRANTABLE, ROLE_HINT, ROLE_LABEL } from "@/lib/admin/labels";
import type { StaffRole } from "@/lib/data/helpers";
import { useDemoCollection } from "@/lib/demo-store";
import { ConfirmButton, CsvButton, Dialog, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import type { AdminStaff } from "./store";
import { Avatar, Badge, EmptyRow, TD, TH } from "./ui";

// Роли и доступ: роли каждого сотрудника, выдача и снятие с подтверждением, блокировка, сброс входа.

const ALL_ROLES: StaffRole[] = ["director", "deputy", "admin", "teacher", "curator", "librarian", "psychologist", "course_author"];

export default function RolesBoard({ seed, logins, root, initial, meId }: { seed: AdminStaff[]; logins: Record<string, { login: string; lastLogin: string }>; root: string; initial: { q: string; role: string }; meId: string }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const col = useDemoCollection<AdminStaff>(ADMIN_KEYS.staff, seed);
  const [f, setF] = useUrlState(initial);
  const [editing, setEditing] = useState<AdminStaff | null>(null);
  const [code, setCode] = useState<{ name: string; login: string; code: string } | null>(null);

  const people = useMemo(() => {
    const q = norm(f.q);
    return col.items
      .filter((s) => s.active !== false)
      .filter((s) => !f.role || s.roles.includes(f.role as StaffRole))
      .filter((s) => !q || norm(`${s.name} ${logins[s.id]?.login ?? ""}`).includes(q))
      .sort((a, b) => ALL_ROLES.indexOf(a.roles[0]) - ALL_ROLES.indexOf(b.roles[0]) || a.name.localeCompare(b.name));
  }, [col.items, f, logins]);
  const counts = useMemo(() => {
    const m = new Map<StaffRole, number>();
    for (const s of col.items) if (s.active !== false) for (const r of s.roles) m.set(r, (m.get(r) ?? 0) + 1);
    return m;
  }, [col.items]);

  const resetLogin = (s: AdminStaff) => {
    const c = String(100000 + Math.floor(Math.random() * 900000));
    col.update(s.id, { resetAt: new Date().toISOString() });
    audit.write("roles", { ru: `Сброшен вход: ${s.name}`, uz: `Kirish tiklandi: ${s.name}` });
    setCode({ name: s.name, login: logins[s.id]?.login ?? s.id, code: c });
  };

  const csv = () => [
    [t({ ru: "Сотрудник", uz: "Xodim" }), t({ ru: "Логин", uz: "Login" }), t({ ru: "Роли", uz: "Rollar" }), t({ ru: "Доступ", uz: "Kirish" })],
    ...people.map((s) => [s.name, logins[s.id]?.login ?? "", s.roles.map((r) => t(ROLE_LABEL[r])).join(", "), s.blocked ? t({ ru: "заблокирован", uz: "bloklangan" }) : t({ ru: "активен", uz: "faol" })]),
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {ALL_ROLES.map((r) => (
          <button key={r} type="button" className={`chip min-h-10 px-3 ${f.role === r ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2 hover:text-ink"}`} onClick={() => setF({ role: f.role === r ? "" : r })} aria-pressed={f.role === r}>
            {t(ROLE_LABEL[r])}
            <span className="ml-1.5 tabular-nums opacity-70">{counts.get(r) ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="card card-pad mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input className="field pl-10" value={f.q} onChange={(e) => setF({ q: e.target.value })} placeholder={t({ ru: "Имя или логин", uz: "Ism yoki login" })} aria-label={t({ ru: "Поиск", uz: "Qidiruv" })} />
        </label>
        <Select value={f.role} onChange={(v) => setF({ role: v })} ariaLabel={t({ ru: "Роль", uz: "Rol" })} className="w-full sm:w-[15rem]">
          <option value="">{t({ ru: "Все роли", uz: "Barcha rollar" })}</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {t(ROLE_LABEL[r])}
            </option>
          ))}
        </Select>
        <CsvButton filename="roles.csv" rows={csv} />
      </div>

      {people.length ? (
        <>
          <section className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr>
                    <th className={TH}>{t({ ru: "Сотрудник", uz: "Xodim" })}</th>
                    <th className={TH}>{t({ ru: "Роли", uz: "Rollar" })}</th>
                    <th className={TH}>{t({ ru: "Вход", uz: "Kirish" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Действия", uz: "Amallar" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((s) => (
                    <tr key={s.id} className={s.blocked ? "opacity-70" : ""}>
                      <td className={TD}>
                        <span className="flex items-center gap-2.5">
                          <Avatar name={s.name} size={34} />
                          <span className="min-w-0">
                            <Link href={`${root}/staff/${s.id}`} className="block font-semibold hover:underline">
                              {s.name}
                            </Link>
                            <span className="block font-mono text-[12.5px] text-muted">{logins[s.id]?.login ?? "—"}</span>
                          </span>
                        </span>
                      </td>
                      <td className={TD}>
                        <span className="flex flex-wrap gap-1">
                          {s.roles.map((r) => (
                            <Badge key={r} tone={r === "director" || r === "deputy" || r === "admin" ? "pri" : "muted"}>
                              {t(ROLE_LABEL[r])}
                            </Badge>
                          ))}
                        </span>
                      </td>
                      <td className={TD}>
                        {s.blocked ? (
                          <Badge tone="bad">
                            <I.Lock size={13} />
                            {t({ ru: "Заблокирован", uz: "Bloklangan" })}
                          </Badge>
                        ) : s.resetAt ? (
                          <Badge tone="warn">{t({ ru: "Ждёт нового входа", uz: "Yangi kirish kutilmoqda" })}</Badge>
                        ) : (
                          <span className="text-[13px] text-muted">{logins[s.id]?.lastLogin ? t({ ru: `был ${logins[s.id].lastLogin.slice(8, 10)}.${logins[s.id].lastLogin.slice(5, 7)}`, uz: `${logins[s.id].lastLogin.slice(8, 10)}.${logins[s.id].lastLogin.slice(5, 7)} kirgan` }) : "—"}</span>
                        )}
                      </td>
                      <td className={`${TD} text-right`}>
                        <Actions s={s} me={s.id === meId} onRoles={() => setEditing(s)} onReset={() => resetLogin(s)} onBlock={(v) => { col.update(s.id, { blocked: v }); audit.write("roles", v ? { ru: `Заблокирован вход: ${s.name}`, uz: `Kirish bloklandi: ${s.name}` } : { ru: `Разблокирован вход: ${s.name}`, uz: `Kirish blokdan chiqarildi: ${s.name}` }); show(v ? t({ ru: "Вход заблокирован", uz: "Kirish bloklandi" }) : t({ ru: "Вход разблокирован", uz: "Kirish ochildi" })); }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0 md:hidden">
            {people.map((s) => (
              <li key={s.id} className={`card card-pad ${s.blocked ? "opacity-80" : ""}`}>
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <Link href={`${root}/staff/${s.id}`} className="block truncate font-semibold">
                      {s.name}
                    </Link>
                    <span className="block font-mono text-[12.5px] text-muted">{logins[s.id]?.login ?? "—"}</span>
                  </div>
                  {s.blocked && (
                    <Badge tone="bad">
                      <I.Lock size={13} />
                    </Badge>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {s.roles.map((r) => (
                    <Badge key={r} tone={r === "director" || r === "deputy" || r === "admin" ? "pri" : "muted"}>
                      {t(ROLE_LABEL[r])}
                    </Badge>
                  ))}
                </div>
                <div className="mt-3">
                  <Actions s={s} me={s.id === meId} onRoles={() => setEditing(s)} onReset={() => resetLogin(s)} onBlock={(v) => { col.update(s.id, { blocked: v }); audit.write("roles", v ? { ru: `Заблокирован вход: ${s.name}`, uz: `Kirish bloklandi: ${s.name}` } : { ru: `Разблокирован вход: ${s.name}`, uz: `Kirish blokdan chiqarildi: ${s.name}` }); }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyRow icon={I.Search}>{t({ ru: "Никого не нашли.", uz: "Hech kim topilmadi." })}</EmptyRow>
      )}

      {editing && (
        <RolesDialog
          s={editing}
          me={editing.id === meId}
          onClose={() => setEditing(null)}
          onSave={(roles) => {
            const add = roles.filter((r) => !editing.roles.includes(r));
            const del = editing.roles.filter((r) => !roles.includes(r));
            col.update(editing.id, { roles });
            for (const r of add) audit.write("roles", { ru: `Роль «${ROLE_LABEL[r].ru}» выдана: ${editing.name}`, uz: `«${ROLE_LABEL[r].uz}» roli berildi: ${editing.name}` });
            for (const r of del) audit.write("roles", { ru: `Роль «${ROLE_LABEL[r].ru}» снята: ${editing.name}`, uz: `«${ROLE_LABEL[r].uz}» roli olindi: ${editing.name}` });
            show(t({ ru: "Роли обновлены", uz: "Rollar yangilandi" }));
            setEditing(null);
          }}
        />
      )}
      <Dialog
        open={!!code}
        onClose={() => setCode(null)}
        title={t({ ru: "Вход сброшен", uz: "Kirish tiklandi" })}
        footer={
          <button type="button" className="btn btn-pri" onClick={() => setCode(null)}>
            {t({ ru: "Готово", uz: "Tayyor" })}
          </button>
        }
      >
        {code && (
          <div className="grid gap-3 text-[15px]">
            <p className="m-0">{t({ ru: `Старый пароль и сессии ${code.name} больше не действуют. Передайте одноразовый код лично — при входе нужно будет задать новый пароль.`, uz: `${code.name} ning eski paroli va seanslari endi ishlamaydi. Bir martalik kodni shaxsan bering — kirishda yangi parol o'rnatish kerak bo'ladi.` })}</p>
            <div className="grid gap-1 rounded-field bg-surface-2 p-4 text-center">
              <span className="text-[13px] text-muted">{t({ ru: "Логин", uz: "Login" })}</span>
              <span className="font-mono text-[16px] font-bold">{code.login}</span>
              <span className="mt-2 text-[13px] text-muted">{t({ ru: "Одноразовый код (24 часа)", uz: "Bir martalik kod (24 soat)" })}</span>
              <span className="font-mono text-[28px] font-extrabold tracking-[0.2em]">{code.code}</span>
            </div>
            <p className="m-0 text-[12.5px] text-muted">{t({ ru: "Демо: код не отправляется и нигде не проверяется.", uz: "Demo: kod yuborilmaydi va tekshirilmaydi." })}</p>
          </div>
        )}
      </Dialog>
      <Flash msg={flash} />
    </>
  );
}

function Actions({ s, me, onRoles, onReset, onBlock }: { s: AdminStaff; me: boolean; onRoles: () => void; onReset: () => void; onBlock: (v: boolean) => void }) {
  const t = useT();
  return (
    <span className="flex flex-wrap justify-end gap-1.5">
      <button type="button" className="btn btn-sec h-10 px-3 text-[13.5px]" onClick={onRoles}>
        <I.Shield size={15} />
        {t({ ru: "Роли", uz: "Rollar" })}
      </button>
      <ConfirmButton
        className="btn btn-ghost h-10 px-3 text-[13.5px]"
        title={t({ ru: "Сбросить вход?", uz: "Kirish tiklansinmi?" })}
        text={t({ ru: `${s.name} выйдет на всех устройствах и войдёт по одноразовому коду.`, uz: `${s.name} barcha qurilmalardan chiqadi va bir martalik kod bilan kiradi.` })}
        confirm={t({ ru: "Сбросить", uz: "Tiklash" })}
        onConfirm={onReset}
      >
        <I.Lock size={15} />
        {t({ ru: "Сбросить вход", uz: "Kirishni tiklash" })}
      </ConfirmButton>
      {!me && (
        <ConfirmButton
          className={`btn h-10 px-3 text-[13.5px] ${s.blocked ? "btn-sec" : "btn-ghost text-bad"}`}
          title={s.blocked ? t({ ru: "Разблокировать вход?", uz: "Kirish blokdan chiqarilsinmi?" }) : t({ ru: "Заблокировать вход?", uz: "Kirish bloklansinmi?" })}
          text={s.blocked ? t({ ru: `${s.name} снова сможет входить.`, uz: `${s.name} yana kira oladi.` }) : t({ ru: `${s.name} не сможет войти, пока вход не разблокируют. Данные и уроки сохранятся.`, uz: `${s.name} kirish ochilmaguncha kira olmaydi. Ma'lumotlar va darslar saqlanadi.` })}
          confirm={s.blocked ? t({ ru: "Разблокировать", uz: "Blokdan chiqarish" }) : t({ ru: "Заблокировать", uz: "Bloklash" })}
          danger={!s.blocked}
          onConfirm={() => onBlock(!s.blocked)}
        >
          <I.Close size={15} />
          {s.blocked ? t({ ru: "Разблокировать", uz: "Blokdan chiqarish" }) : t({ ru: "Блок", uz: "Blok" })}
        </ConfirmButton>
      )}
    </span>
  );
}

function RolesDialog({ s, me, onClose, onSave }: { s: AdminStaff; me: boolean; onClose: () => void; onSave: (roles: StaffRole[]) => void }) {
  const t = useT();
  const [roles, setRoles] = useState<StaffRole[]>(s.roles);
  const [confirm, setConfirm] = useState(false);
  const fixed = s.roles.filter((r) => !GRANTABLE.includes(r));
  const add = roles.filter((r) => !s.roles.includes(r));
  const del = s.roles.filter((r) => !roles.includes(r));
  const lockSelf = (r: StaffRole) => me && (r === "deputy" || r === "admin") && s.roles.includes(r);
  return (
    <Dialog
      open
      onClose={onClose}
      title={confirm ? t({ ru: "Подтвердите изменение ролей", uz: "Rollar o'zgarishini tasdiqlang" }) : `${t({ ru: "Роли", uz: "Rollar" })}: ${s.name}`}
      footer={
        confirm ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
              {t({ ru: "Назад", uz: "Orqaga" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={() => onSave(roles)}>
              <I.Check size={17} />
              {t({ ru: "Подтвердить", uz: "Tasdiqlash" })}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button type="button" className="btn btn-pri" disabled={!add.length && !del.length} onClick={() => setConfirm(true)}>
              {t({ ru: "Далее", uz: "Keyingi" })}
            </button>
          </>
        )
      }
    >
      {confirm ? (
        <div className="grid gap-3 text-[15px]">
          {add.length > 0 && (
            <div>
              <div className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-good">{t({ ru: "Выдать", uz: "Berish" })}</div>
              <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
                {add.map((r) => (
                  <li key={r}>
                    <b>{t(ROLE_LABEL[r])}</b> <span className="text-muted">— {t(ROLE_HINT[r])}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {del.length > 0 && (
            <div>
              <div className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-bad">{t({ ru: "Снять", uz: "Olish" })}</div>
              <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
                {del.map((r) => (
                  <li key={r}>
                    <b>{t(ROLE_LABEL[r])}</b> <span className="text-muted">— {t({ ru: "доступ к разделам роли закроется сразу", uz: "rol bo'limlariga kirish darhol yopiladi" })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!roles.length && <p className="m-0 font-semibold text-bad">{t({ ru: "Без ролей сотрудник не сможет войти в кабинет.", uz: "Rolsiz xodim kabinetga kira olmaydi." })}</p>}
        </div>
      ) : (
        <div className="grid gap-1.5">
          {fixed.map((r) => (
            <div key={r} className="flex min-h-12 items-center gap-3 rounded-field bg-surface-2 px-3 py-2 opacity-80">
              <I.Lock size={18} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t(ROLE_LABEL[r])}</span>
                <span className="block text-[12.5px] text-muted">{t({ ru: "Назначает учредитель — здесь не меняется", uz: "Ta'sischi tayinlaydi — bu yerda o'zgarmaydi" })}</span>
              </span>
            </div>
          ))}
          {GRANTABLE.map((r) => (
            <label key={r} className={`flex min-h-12 items-center gap-3 rounded-field px-3 py-2 ${lockSelf(r) ? "opacity-60" : "cursor-pointer hover:bg-surface-2"}`}>
              <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--pri)]" checked={roles.includes(r)} disabled={lockSelf(r)} onChange={() => setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]))} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t(ROLE_LABEL[r])}</span>
                <span className="block text-[12.5px] text-muted">{lockSelf(r) ? t({ ru: "Свою роль администрации снять нельзя", uz: "O'z ma'muriyat rolingizni olib bo'lmaydi" }) : t(ROLE_HINT[r])}</span>
              </span>
            </label>
          ))}
        </div>
      )}
    </Dialog>
  );
}
