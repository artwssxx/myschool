"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { num, pct } from "@/lib/admin/format";
import type { ClassRow } from "@/lib/admin/school";
import { demoId } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ConfirmButton, CsvButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { useClassPatches, useStudentPatches, type ClassPatch } from "./store";
import { Badge, EmptyRow, TD, TDN, TH } from "./ui";

// Классы: список с классным руководителем, размером, средним баллом и посещаемостью;
// создание, классный руководитель и староста, перевод учеников, архив.

export interface ClassesProps {
  classes: ClassRow[];
  students: { id: string; firstName: string; lastName: string; classId: string }[];
  teachers: { id: string; name: string }[];
  grades: number[];
  root: string;
  initial: { grade: string; open: string; archived: string };
}

type Cls = ClassRow & { archived?: boolean; created?: boolean };

const LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
const LAT: Record<string, string> = { А: "A", Б: "B", В: "V", Г: "G", Д: "D", Е: "E" };

export default function ClassesBoard(p: ClassesProps) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [cp, setCp] = useClassPatches();
  const [sp, setSp] = useStudentPatches();
  const [f, setF] = useUrlState(p.initial);
  const [creating, setCreating] = useState(false);

  const students = useMemo(() => {
    const out = p.students.map((s) => ({ ...s, classId: sp[s.id]?.classId ?? s.classId }));
    for (const x of Object.values(sp)) if (x.imported && x.classId && x.firstName && x.lastName) out.push({ id: x.id, firstName: x.firstName, lastName: x.lastName, classId: x.classId });
    return out;
  }, [p.students, sp]);

  const classes: Cls[] = useMemo(() => {
    const base: Cls[] = p.classes.map((c) => {
      const x = cp[c.id];
      return x ? { ...c, ...strip(x), name: x.name ?? c.name, headStudentId: x.headStudentId === undefined ? c.headStudentId : x.headStudentId } : c;
    });
    for (const x of Object.values(cp)) {
      if (!x.created || !x.name || !x.grade) continue;
      base.push({ id: x.id, name: x.name, grade: x.grade, homeroomTeacherId: x.homeroomTeacherId ?? "", headStudentId: x.headStudentId ?? null, homeRoom: "", size: 0, avg: null, attendance: 100, atRisk: 0, telegram: 0, archived: x.archived, created: true });
    }
    const size = new Map<string, number>();
    for (const s of students) size.set(s.classId, (size.get(s.classId) ?? 0) + 1);
    return base.map((c) => ({ ...c, size: size.get(c.id) ?? 0 })).sort((a, b) => a.grade - b.grade || a.name.ru.localeCompare(b.name.ru, "ru"));
  }, [p.classes, cp, students]);

  const shown = classes.filter((c) => (f.archived ? c.archived : !c.archived)).filter((c) => !f.grade || String(c.grade) === f.grade);
  const open = classes.find((c) => c.id === f.open) ?? null;
  const tname = (id: string) => p.teachers.find((x) => x.id === id)?.name ?? "";
  const curatorOf = (tid: string) => classes.filter((c) => !c.archived && c.homeroomTeacherId === tid);
  const archivedCount = classes.filter((c) => c.archived).length;

  const patch = (id: string, x: Partial<ClassPatch>) => setCp((m) => ({ ...m, [id]: { ...(m[id] ?? { id }), ...x, id } }));

  const csv = () => [
    [t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Классный руководитель", uz: "Sinf rahbari" }), t({ ru: "Учеников", uz: "O'quvchilar" }), t({ ru: "Средний балл", uz: "O'rtacha baho" }), t({ ru: "Посещаемость, %", uz: "Davomat, %" }), t({ ru: "В зоне риска", uz: "Xavf zonasida" })],
    ...shown.map((c) => [t(c.name), tname(c.homeroomTeacherId), c.size, num(c.avg), num(c.attendance, 1), c.atRisk]),
  ];

  return (
    <>
      <div className="card card-pad mb-4 flex flex-wrap items-center gap-3">
        <div className="tabs-row min-w-0 flex-1" role="tablist" aria-label={t({ ru: "Параллель", uz: "Parallel" })}>
          <button type="button" role="tab" aria-selected={!f.grade} className="tab" onClick={() => setF({ grade: "" })}>
            {t({ ru: "Все", uz: "Barchasi" })}
          </button>
          {p.grades.map((g) => (
            <button key={g} type="button" role="tab" aria-selected={f.grade === String(g)} className="tab" onClick={() => setF({ grade: String(g) })}>
              {g}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {archivedCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setF({ archived: f.archived ? "" : "1" })} aria-pressed={!!f.archived}>
              <I.Folder size={17} />
              {f.archived ? t({ ru: "Действующие", uz: "Amaldagilar" }) : t({ ru: `Архив (${archivedCount})`, uz: `Arxiv (${archivedCount})` })}
            </button>
          )}
          <CsvButton filename="classes.csv" rows={csv} />
          <button type="button" className="btn btn-pri" onClick={() => setCreating(true)}>
            <I.Plus size={17} />
            {t({ ru: "Новый класс", uz: "Yangi sinf" })}
          </button>
        </div>
      </div>

      {shown.length ? (
        <>
          <section className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr>
                    <th className={TH}>{t({ ru: "Класс", uz: "Sinf" })}</th>
                    <th className={TH}>{t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Учеников", uz: "O'quvchilar" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Средний балл", uz: "O'rtacha baho" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Посещаемость", uz: "Davomat" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Риск", uz: "Xavf" })}</th>
                    <th className={TH} />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => (
                    <tr key={c.id} className="hover:bg-surface-2">
                      <td className={`${TD} font-bold`}>
                        {t(c.name)}
                        {c.created && <span className="ml-2"><Badge tone="acc">{t({ ru: "новый", uz: "yangi" })}</Badge></span>}
                      </td>
                      <td className={TD}>{c.homeroomTeacherId ? <Link href={`${p.root}/staff/${c.homeroomTeacherId}`} className="hover:underline">{tname(c.homeroomTeacherId)}</Link> : <Badge tone="warn">{t({ ru: "не назначен", uz: "tayinlanmagan" })}</Badge>}</td>
                      <td className={TDN}>{c.size}</td>
                      <td className={TDN}>{num(c.avg)}</td>
                      <td className={TDN}>{c.size ? pct(c.attendance) : "—"}</td>
                      <td className={TDN}>{c.atRisk ? <Link href={`${p.root}/students?class=${c.id}&risk=1`} className="font-bold text-warn hover:underline">{c.atRisk}</Link> : "0"}</td>
                      <td className={`${TD} text-right`}>
                        <button type="button" className="btn btn-sec h-10 px-3 text-[13.5px]" onClick={() => setF({ open: c.id })}>
                          <I.Pencil size={15} />
                          {t({ ru: "Открыть", uz: "Ochish" })}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0 md:hidden">
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" className="card card-pad flex w-full items-center gap-3 text-left" onClick={() => setF({ open: c.id })}>
                  <span className="flex h-12 w-12 flex-none items-center justify-center rounded-field bg-pri-soft text-[17px] font-extrabold text-pri-text">{t(c.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{tname(c.homeroomTeacherId) || t({ ru: "Кл. руководитель не назначен", uz: "Sinf rahbari tayinlanmagan" })}</span>
                    <span className="block text-[13px] text-muted">
                      {t({ ru: `${c.size} уч. · балл ${num(c.avg)} · ${c.size ? pct(c.attendance) : "—"}`, uz: `${c.size} o'q. · baho ${num(c.avg)} · ${c.size ? pct(c.attendance) : "—"}` })}
                    </span>
                  </span>
                  {c.atRisk > 0 && <Badge tone="warn">{c.atRisk}</Badge>}
                  <I.ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyRow icon={I.Layers}>{t({ ru: "Классов нет.", uz: "Sinflar yo'q." })}</EmptyRow>
      )}

      {creating && (
        <CreateDialog
          grades={p.grades}
          classes={classes}
          teachers={p.teachers}
          curatorOf={curatorOf}
          onClose={() => setCreating(false)}
          onCreate={(grade, letter, teacher) => {
            const id = demoId("cls");
            const name = { ru: `${grade}-${letter}`, uz: `${grade}-${LAT[letter] ?? letter}` };
            setCp((m) => ({ ...m, [id]: { id, name, grade, homeroomTeacherId: teacher, created: true } }));
            audit.write("classes", { ru: `Создан класс ${name.ru}`, uz: `${name.uz} sinfi yaratildi` });
            show(t({ ru: `Класс ${t(name)} создан`, uz: `${t(name)} sinfi yaratildi` }));
            setCreating(false);
            setF({ open: id, grade: "" });
          }}
        />
      )}

      {open && (
        <ClassDialog
          key={open.id}
          c={open}
          classes={classes.filter((x) => !x.archived)}
          students={students.filter((s) => s.classId === open.id).sort((a, b) => a.lastName.localeCompare(b.lastName))}
          teachers={p.teachers}
          curatorOf={curatorOf}
          root={p.root}
          onClose={() => setF({ open: "" })}
          onHomeroom={(tid) => {
            patch(open.id, { homeroomTeacherId: tid });
            audit.write("classes", { ru: `Классный руководитель ${open.name.ru}: ${tname(tid)}`, uz: `${open.name.uz} sinf rahbari: ${tname(tid)}` });
            show(t({ ru: "Классный руководитель назначен", uz: "Sinf rahbari tayinlandi" }));
          }}
          onHead={(sid) => {
            patch(open.id, { headStudentId: sid || null });
            const s = students.find((x) => x.id === sid);
            audit.write("classes", { ru: `Староста ${open.name.ru}: ${s ? `${s.lastName} ${s.firstName}` : "снят"}`, uz: `${open.name.uz} sardori: ${s ? `${s.lastName} ${s.firstName}` : "olib tashlandi"}` });
            show(t({ ru: "Староста сохранён", uz: "Sinf sardori saqlandi" }));
          }}
          onMove={(ids, to) => {
            setSp((m) => {
              const next = { ...m };
              for (const id of ids) next[id] = { ...(next[id] ?? { id }), id, classId: to };
              return next;
            });
            const toName = classes.find((x) => x.id === to)?.name ?? { ru: to, uz: to };
            audit.write("classes", { ru: `Переведено учеников: ${ids.length}, ${open.name.ru} в ${toName.ru}`, uz: `${ids.length} ta o'quvchi ${open.name.uz} dan ${toName.uz} ga o'tkazildi` });
            show(t({ ru: `Переведено: ${ids.length}`, uz: `O'tkazildi: ${ids.length}` }));
          }}
          onArchive={(v) => {
            patch(open.id, { archived: v });
            audit.write("classes", v ? { ru: `Класс ${open.name.ru} отправлен в архив`, uz: `${open.name.uz} sinfi arxivga yuborildi` } : { ru: `Класс ${open.name.ru} возвращён из архива`, uz: `${open.name.uz} sinfi arxivdan qaytarildi` });
            show(v ? t({ ru: "Класс в архиве", uz: "Sinf arxivda" }) : t({ ru: "Класс возвращён", uz: "Sinf qaytarildi" }));
            setF({ open: "", archived: "" });
          }}
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function strip(x: ClassPatch): Partial<Cls> {
  const out: Partial<Cls> = {};
  if (x.homeroomTeacherId !== undefined) out.homeroomTeacherId = x.homeroomTeacherId;
  if (x.archived !== undefined) out.archived = x.archived;
  return out;
}

function TeacherOptions({ teachers, curatorOf, self }: { teachers: { id: string; name: string }[]; curatorOf: (id: string) => Cls[]; self?: string }) {
  const t = useT();
  return (
    <>
      {teachers.map((x) => {
        const busy = curatorOf(x.id).filter((c) => c.id !== self);
        return (
          <option key={x.id} value={x.id}>
            {x.name}
            {busy.length ? ` · ${t({ ru: "уже ведёт", uz: "rahbar" })} ${busy.map((c) => t(c.name)).join(", ")}` : ""}
          </option>
        );
      })}
    </>
  );
}

function CreateDialog({ grades, classes, teachers, curatorOf, onClose, onCreate }: { grades: number[]; classes: Cls[]; teachers: { id: string; name: string }[]; curatorOf: (id: string) => Cls[]; onClose: () => void; onCreate: (grade: number, letter: string, teacher: string) => void }) {
  const t = useT();
  const [grade, setGrade] = useState(grades[0]);
  const taken = new Set(classes.filter((c) => c.grade === grade).map((c) => c.name.ru.split("-")[1]));
  const free = LETTERS.filter((x) => !taken.has(x));
  const [letter, setLetter] = useState(free[0] ?? "");
  const [teacher, setTeacher] = useState("");
  useEffect(() => {
    if (!free.includes(letter)) setLetter(free[0] ?? "");
  }, [grade, free, letter]);
  const busy = teacher ? curatorOf(teacher) : [];
  return (
    <Dialog
      open
      onClose={onClose}
      title={t({ ru: "Новый класс", uz: "Yangi sinf" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={!letter} onClick={() => onCreate(grade, letter, teacher)}>
            <I.Plus size={17} />
            {t({ ru: "Создать", uz: "Yaratish" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t({ ru: "Параллель", uz: "Parallel" })}>
            <Select value={String(grade)} onChange={(v) => setGrade(Number(v))} ariaLabel={t({ ru: "Параллель", uz: "Parallel" })}>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t({ ru: "Буква", uz: "Harf" })} hint={!free.length ? t({ ru: "Все буквы заняты", uz: "Barcha harflar band" }) : undefined}>
            <Select value={letter} onChange={setLetter} ariaLabel={t({ ru: "Буква", uz: "Harf" })}>
              {free.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label={t({ ru: "Классный руководитель", uz: "Sinf rahbari" })} hint={busy.length ? t({ ru: `Уже руководит ${busy.map((c) => t(c.name)).join(", ")} — можно, но проверьте нагрузку.`, uz: `Allaqachon ${busy.map((c) => t(c.name)).join(", ")} rahbari — mumkin, lekin yuklamani tekshiring.` }) : undefined}>
          <Select value={teacher} onChange={setTeacher} ariaLabel={t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}>
            <option value="">{t({ ru: "Назначить позже", uz: "Keyinroq tayinlash" })}</option>
            <TeacherOptions teachers={teachers} curatorOf={curatorOf} />
          </Select>
        </Field>
        <p className="m-0 text-[13px] text-muted">{t({ ru: "Учеников добавьте импортом CSV или переведите из другого класса.", uz: "O'quvchilarni CSV importi orqali qo'shing yoki boshqa sinfdan o'tkazing." })}</p>
      </div>
    </Dialog>
  );
}

function ClassDialog({
  c,
  classes,
  students,
  teachers,
  curatorOf,
  root,
  onClose,
  onHomeroom,
  onHead,
  onMove,
  onArchive,
}: {
  c: Cls;
  classes: Cls[];
  students: { id: string; firstName: string; lastName: string }[];
  teachers: { id: string; name: string }[];
  curatorOf: (id: string) => Cls[];
  root: string;
  onClose: () => void;
  onHomeroom: (id: string) => void;
  onHead: (id: string) => void;
  onMove: (ids: string[], to: string) => void;
  onArchive: (v: boolean) => void;
}) {
  const t = useT();
  const [sel, setSel] = useState<string[]>([]);
  const siblings = classes.filter((x) => x.id !== c.id).sort((a, b) => Math.abs(a.grade - c.grade) - Math.abs(b.grade - c.grade) || a.grade - b.grade || a.name.ru.localeCompare(b.name.ru, "ru"));
  const [to, setTo] = useState(siblings[0]?.id ?? "");
  const toName: L = classes.find((x) => x.id === to)?.name ?? { ru: "", uz: "" };
  return (
    <Dialog open wide onClose={onClose} title={t({ ru: `Класс ${t(c.name)}`, uz: `${t(c.name)} sinfi` })}>
      <div className="grid gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}>
            <Select value={c.homeroomTeacherId} onChange={onHomeroom} ariaLabel={t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}>
              {!c.homeroomTeacherId && <option value="">{t({ ru: "Не назначен", uz: "Tayinlanmagan" })}</option>}
              <TeacherOptions teachers={teachers} curatorOf={curatorOf} self={c.id} />
            </Select>
          </Field>
          <Field label={t({ ru: "Староста", uz: "Sinf sardori" })}>
            <Select value={c.headStudentId ?? ""} onChange={onHead} ariaLabel={t({ ru: "Староста", uz: "Sinf sardori" })}>
              <option value="">{t({ ru: "Не выбран", uz: "Tanlanmagan" })}</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[15px] font-bold text-ink-2">{t({ ru: `Ученики (${students.length})`, uz: `O'quvchilar (${students.length})` })}</h3>
            {students.length > 0 && (
              <button type="button" className="btn btn-ghost h-10 px-3 text-[13.5px]" onClick={() => setSel(sel.length === students.length ? [] : students.map((s) => s.id))}>
                {sel.length === students.length ? t({ ru: "Снять выбор", uz: "Tanlovni olib tashlash" }) : t({ ru: "Выбрать всех", uz: "Hammasini tanlash" })}
              </button>
            )}
          </div>
          {students.length ? (
            <ul className="m-0 grid max-h-[16rem] list-none gap-0.5 overflow-y-auto rounded-field border border-line p-1 sm:grid-cols-2">
              {students.map((s) => (
                <li key={s.id}>
                  <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-field px-2 hover:bg-surface-2">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={sel.includes(s.id)} onChange={() => setSel((x) => (x.includes(s.id) ? x.filter((y) => y !== s.id) : [...x, s.id]))} />
                    <span className="min-w-0 flex-1 truncate text-[14px]">
                      {s.lastName} {s.firstName}
                      {c.headStudentId === s.id && <span className="ml-1.5 text-[12px] font-bold text-pri-text">{t({ ru: "староста", uz: "sardor" })}</span>}
                    </span>
                    <Link href={`${root}/students/${s.id}`} className="text-muted hover:text-ink" aria-label={t({ ru: "Карточка ученика", uz: "O'quvchi kartochkasi" })}>
                      <I.ChevronRight size={16} />
                    </Link>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow icon={I.Users}>{t({ ru: "В классе пока нет учеников.", uz: "Sinfda hali o'quvchilar yo'q." })}</EmptyRow>
          )}
          {students.length > 0 && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <Field label={t({ ru: "Перевести выбранных в", uz: "Tanlanganlarni o'tkazish" })} className="min-w-[10rem] flex-1">
                <Select value={to} onChange={setTo} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
                  {siblings.map((x) => (
                    <option key={x.id} value={x.id}>
                      {t(x.name)}
                    </option>
                  ))}
                </Select>
              </Field>
              <ConfirmButton
                className="btn btn-pri"
                disabled={!sel.length || !to}
                title={t({ ru: "Перевести учеников?", uz: "O'quvchilar o'tkazilsinmi?" })}
                text={t({ ru: `${sel.length} уч. перейдут из ${c.name.ru} в ${toName.ru}. Оценки и посещаемость сохранятся, расписание сменится.`, uz: `${sel.length} ta o'quvchi ${c.name.uz} dan ${toName.uz} ga o'tadi. Baholar va davomat saqlanadi, jadval o'zgaradi.` })}
                confirm={t({ ru: "Перевести", uz: "O'tkazish" })}
                onConfirm={() => {
                  onMove(sel, to);
                  setSel([]);
                }}
              >
                <I.Swap size={17} />
                {t({ ru: `Перевести (${sel.length})`, uz: `O'tkazish (${sel.length})` })}
              </ConfirmButton>
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="m-0 min-w-0 flex-1 text-[13px] text-muted">
            {c.archived
              ? t({ ru: "Класс в архиве: не показывается в списках и расписании.", uz: "Sinf arxivda: ro'yxat va jadvalda ko'rinmaydi." })
              : students.length
                ? t({ ru: "В архив можно отправить класс без учеников: сначала переведите их.", uz: "Faqat o'quvchisiz sinfni arxivga yuborish mumkin: avval ularni o'tkazing." })
                : t({ ru: "Класс без учеников можно отправить в архив.", uz: "O'quvchisiz sinfni arxivga yuborish mumkin." })}
          </p>
          <ConfirmButton
            className={`btn ${c.archived ? "btn-sec" : "btn-ghost text-bad"}`}
            disabled={!c.archived && students.length > 0}
            title={c.archived ? t({ ru: "Вернуть класс из архива?", uz: "Sinf arxivdan qaytarilsinmi?" }) : t({ ru: "Отправить класс в архив?", uz: "Sinf arxivga yuborilsinmi?" })}
            text={c.archived ? t({ ru: "Класс снова появится в списках.", uz: "Sinf yana ro'yxatlarda paydo bo'ladi." }) : t({ ru: "Класс исчезнет из списков, расписания и отчётов. Историю можно посмотреть в архиве.", uz: "Sinf ro'yxat, jadval va hisobotlardan yo'qoladi. Tarixni arxivda ko'rish mumkin." })}
            confirm={c.archived ? t({ ru: "Вернуть", uz: "Qaytarish" }) : t({ ru: "В архив", uz: "Arxivga" })}
            danger={!c.archived}
            onConfirm={() => onArchive(!c.archived)}
          >
            <I.Folder size={17} />
            {c.archived ? t({ ru: "Вернуть из архива", uz: "Arxivdan qaytarish" }) : t({ ru: "В архив", uz: "Arxivga" })}
          </ConfirmButton>
        </section>
      </div>
    </Dialog>
  );
}
