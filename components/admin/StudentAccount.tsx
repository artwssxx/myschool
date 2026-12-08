"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { rand01 } from "@/lib/admin/rng";
import type { L } from "@/lib/i18n";
import { ConfirmButton, CopyButton, Dialog, Field, Flash, Select, useAudit, useFlash } from "./client";
import { useStudentPatches } from "./store";
import { Badge } from "./ui";

// Вкладка «Аккаунт» карточки ученика: перевод в другой класс, сброс доступа, Telegram, блокировка.

export interface AccountStudent {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  login: string;
  telegram: boolean;
}

export default function StudentAccount({ st, classes, invite, qr, root }: { st: AccountStudent; classes: { id: string; name: L; grade: number }[]; invite: string; qr: React.ReactNode; root: string }) {
  const t = useT();
  const [patches, setPatches] = useStudentPatches();
  const { write } = useAudit();
  const [flash, show] = useFlash();
  const p = patches[st.id] ?? { id: st.id };
  const classId = p.classId ?? st.classId;
  const telegram = p.telegram ?? st.telegram;
  const [target, setTarget] = useState(classId);
  const [code, setCode] = useState<string | null>(null);
  const name = `${st.lastName} ${st.firstName}`;
  const cname = (id: string) => t(classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });
  const patch = (x: Partial<typeof p>) => setPatches((prev) => ({ ...prev, [st.id]: { ...(prev[st.id] ?? { id: st.id }), ...x } }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card card-pad">
        <h2 className="h-display mb-1 text-[19px]">{t({ ru: "Класс", uz: "Sinf" })}</h2>
        <p className="mb-4 text-[14px] text-muted">
          {t({ ru: "Сейчас:", uz: "Hozir:" })} <b className="text-ink">{cname(classId)}</b>
          {classId !== st.classId && <> · {t({ ru: `переведён из ${cname(st.classId)} (демо)`, uz: `${cname(st.classId)} dan o'tkazildi (demo)` })}</>}
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t({ ru: "Перевести в класс", uz: "Sinfga o'tkazish" })} className="min-w-[12rem] flex-1">
            <Select value={target} onChange={setTarget}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </Select>
          </Field>
          <ConfirmButton
            className="btn btn-pri"
            disabled={target === classId}
            title={t({ ru: `Перевести ${name}?`, uz: `${name}ni o'tkazasizmi?` })}
            text={t({
              ru: `Из ${cname(classId)} в ${cname(target)}. Расписание, журнал и классный руководитель сменятся с завтрашнего дня; оценки остаются у ученика.`,
              uz: `${cname(classId)} dan ${cname(target)} ga. Jadval, jurnal va sinf rahbari ertadan o'zgaradi; baholar o'quvchida qoladi.`,
            })}
            confirm={t({ ru: "Перевести", uz: "O'tkazish" })}
            onConfirm={() => {
              patch({ classId: target === st.classId ? undefined : target });
              write("people", { ru: `${name}: перевод из ${cname(classId)} в ${cname(target)}`, uz: `${name}: ${cname(classId)} dan ${cname(target)} ga o'tkazildi` });
              show(t({ ru: "Ученик переведён", uz: "O'quvchi o'tkazildi" }));
            }}
          >
            <I.Swap size={17} />
            {t({ ru: "Перевести", uz: "O'tkazish" })}
          </ConfirmButton>
        </div>
      </section>

      <section className="card card-pad">
        <h2 className="h-display mb-1 text-[19px]">{t({ ru: "Вход", uz: "Kirish" })}</h2>
        <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
          <dt className="text-muted">{t({ ru: "Логин", uz: "Login" })}</dt>
          <dd className="m-0 font-mono font-semibold">{st.login}</dd>
          <dt className="text-muted">{t({ ru: "Статус", uz: "Holat" })}</dt>
          <dd className="m-0">{p.blocked ? <Badge tone="bad">{t({ ru: "Заблокирован", uz: "Bloklangan" })}</Badge> : <Badge tone="good">{t({ ru: "Активен", uz: "Faol" })}</Badge>}</dd>
          {p.resetAt && (
            <>
              <dt className="text-muted">{t({ ru: "Доступ сброшен", uz: "Kirish tiklandi" })}</dt>
              <dd className="m-0">{p.resetAt.replace("T", " ")}</dd>
            </>
          )}
        </dl>
        <div className="flex flex-wrap gap-2">
          <ConfirmButton
            title={t({ ru: `Сбросить доступ ${name}?`, uz: `${name} uchun kirishni tiklaysizmi?` })}
            text={t({ ru: "Все входы на других устройствах завершатся. Ученик получит одноразовый код для нового входа.", uz: "Boshqa qurilmalardagi barcha kirishlar tugaydi. O'quvchi yangi kirish uchun bir martalik kod oladi." })}
            confirm={t({ ru: "Сбросить", uz: "Tiklash" })}
            onConfirm={() => {
              const now = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 16);
              patch({ resetAt: now });
              const n = Math.floor(rand01(`${st.id}:${now}`) * 1e8);
              setCode(`${String(n).padStart(8, "0").slice(0, 4)}-${String(n).padStart(8, "0").slice(4)}`);
              write("people", { ru: `${name}: сброшен доступ`, uz: `${name}: kirish tiklandi` });
            }}
          >
            <I.Repeat size={17} />
            {t({ ru: "Сбросить доступ", uz: "Kirishni tiklash" })}
          </ConfirmButton>
          <ConfirmButton
            danger={!p.blocked}
            title={p.blocked ? t({ ru: `Разблокировать ${name}?`, uz: `${name}ni blokdan chiqarasizmi?` }) : t({ ru: `Заблокировать ${name}?`, uz: `${name}ni bloklaysizmi?` })}
            text={p.blocked ? t({ ru: "Ученик снова сможет войти в кабинет и в бота.", uz: "O'quvchi yana kabinet va botga kira oladi." }) : t({ ru: "Ученик не сможет войти ни в кабинет, ни в бота, пока вы не снимете блокировку. Данные сохранятся.", uz: "Blok olinmaguncha o'quvchi kabinetga ham, botga ham kira olmaydi. Ma'lumotlar saqlanadi." })}
            confirm={p.blocked ? t({ ru: "Разблокировать", uz: "Blokdan chiqarish" }) : t({ ru: "Заблокировать", uz: "Bloklash" })}
            onConfirm={() => {
              patch({ blocked: !p.blocked });
              write("people", p.blocked ? { ru: `${name}: разблокирован`, uz: `${name}: blokdan chiqarildi` } : { ru: `${name}: заблокирован`, uz: `${name}: bloklandi` });
            }}
          >
            <I.Lock size={17} />
            {p.blocked ? t({ ru: "Разблокировать", uz: "Blokdan chiqarish" }) : t({ ru: "Заблокировать", uz: "Bloklash" })}
          </ConfirmButton>
        </div>
      </section>

      <section className="card card-pad lg:col-span-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="h-display text-[19px]">Telegram</h2>
          {telegram ? <Badge tone="good">{t({ ru: "Привязан", uz: "Ulangan" })}</Badge> : <Badge>{t({ ru: "Не привязан", uz: "Ulanmagan" })}</Badge>}
        </div>
        {telegram ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 max-w-[560px] text-[14.5px] text-ink-2">
              {t({ ru: "Ученик получает в боте расписание, оценки и напоминания. Если телефон потерян или аккаунт чужой — отвяжите Telegram, ученик привяжет его заново.", uz: "O'quvchi botda jadval, baholar va eslatmalarni oladi. Telefon yo'qolgan yoki akkaunt begona bo'lsa — Telegramni uzing, o'quvchi uni qayta ulaydi." })}
            </p>
            <ConfirmButton
              title={t({ ru: "Отвязать Telegram?", uz: "Telegramni uzasizmi?" })}
              text={t({ ru: "Бот перестанет присылать ученику уведомления, пока он не привяжет Telegram заново.", uz: "O'quvchi Telegramni qayta ulamaguncha bot bildirishnoma yubormaydi." })}
              confirm={t({ ru: "Отвязать", uz: "Uzish" })}
              onConfirm={() => {
                patch({ telegram: false });
                write("people", { ru: `${name}: Telegram отвязан`, uz: `${name}: Telegram uzildi` });
              }}
            >
              <I.Close size={17} />
              {t({ ru: "Отвязать", uz: "Uzish" })}
            </ConfirmButton>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-5">
            <div className="rounded-field bg-surface p-2 text-ink ring-1 ring-line">{qr}</div>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[14.5px] text-ink-2">
                {t({ ru: "Дайте ученику (или родителю) отсканировать код телефоном — бот привяжет аккаунт. Ссылка одноразовая.", uz: "O'quvchiga (yoki ota-onaga) kodni telefon bilan skanerlashni bering — bot akkauntni ulaydi. Havola bir martalik." })}
              </p>
              <div className="mt-2 break-all rounded-field bg-surface-2 px-3 py-2 font-mono text-[12.5px] text-ink-2">{invite}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={invite} label={t({ ru: "Скопировать ссылку", uz: "Havolani nusxalash" })} />
                <button className="btn btn-ghost" onClick={() => (patch({ telegram: true }), show(t({ ru: "Отмечено: Telegram привязан (демо)", uz: "Belgilandi: Telegram ulangan (demo)" })))}>
                  <I.Check size={17} />
                  {t({ ru: "Ученик привязал (демо)", uz: "O'quvchi uladi (demo)" })}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <p className="text-[12.5px] text-muted lg:col-span-2">
        {t({ ru: "Демо: изменения сохраняются только в этом браузере. Все действия — в ", uz: "Demo: o'zgarishlar faqat shu brauzerda saqlanadi. Barcha harakatlar — " })}
        <Link href={`${root}/audit`} className="font-semibold text-pri-text hover:underline">
          {t({ ru: "журнале действий", uz: "harakatlar jurnalida" })}
        </Link>
        .
      </p>

      <Dialog
        open={!!code}
        onClose={() => setCode(null)}
        title={t({ ru: "Одноразовый код входа", uz: "Bir martalik kirish kodi" })}
        footer={
          <button className="btn btn-pri" onClick={() => setCode(null)}>
            {t({ ru: "Готово", uz: "Tayyor" })}
          </button>
        }
      >
        <p className="text-[14.5px] text-ink-2">{t({ ru: "Передайте код ученику. Он действует 24 часа и показывается только один раз.", uz: "Kodni o'quvchiga bering. U 24 soat amal qiladi va faqat bir marta ko'rsatiladi." })}</p>
        <div className="h-display my-4 text-center text-[34px] tabular-nums tracking-widest">{code}</div>
        {code && <CopyButton text={code} />}
      </Dialog>
      <Flash msg={flash} />
    </div>
  );
}
