"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { CardHead } from "@/components/ui";
import { demoId } from "@/lib/demo-store";
import { tr } from "@/lib/i18n";
import { addTemplate, MAX_TEMPLATES, plainL, removeTemplate, setDefaultTemplate, updateTemplate, type TemplateError, type WorkOffTemplate } from "@/lib/staff/workoffs";
import { DemoNote, Pill, Switch } from "./bits";
import { useTeacherSettings, useTemplates, type TeacherSettings } from "./store";

// Настройки учителя (демо — в браузере): уведомления, публичные контакты, шаблоны отработок.

export function TeacherNotify() {
  const t = useT();
  const { value, set, ready } = useTeacherSettings();
  const toggle = (k: keyof TeacherSettings["notify"], v: boolean) => set({ ...value, notify: { ...value.notify, [k]: v } });
  return (
    <section className="card card-pad">
      <CardHead icon={I.Bell} title={t({ ru: "Уведомления", uz: "Bildirishnomalar" })} />
      <div className="grid divide-y divide-line">
        <Switch disabled={!ready} on={value.notify.attendance} onChange={(v) => toggle("attendance", v)} label={t({ ru: "Напоминать отметить посещаемость", uz: "Davomatni belgilashni eslatish" })} hint={t({ ru: "Через 10 минут после начала урока, если отметок нет", uz: "Dars boshlanganidan 10 daqiqa o'tib, belgilar bo'lmasa" })} />
        <Switch disabled={!ready} on={value.notify.digest} onChange={(v) => toggle("digest", v)} label={t({ ru: "Сводка пропусков класса", uz: "Sinf davomati xulosasi" })} hint={t({ ru: "Каждый учебный день в 16:00 — кто отсутствовал без причины", uz: "Har o'quv kuni 16:00 da — kim sababsiz kelmagan" })} />
        <Switch disabled={!ready} on={value.notify.excuses} onChange={(v) => toggle("excuses", v)} label={t({ ru: "Новые справки", uz: "Yangi arizalar" })} hint={t({ ru: "Когда ученик или родитель подаёт справку", uz: "O'quvchi yoki ota-ona ariza yuborganda" })} />
        <Switch disabled={!ready} on={value.notify.submissions} onChange={(v) => toggle("submissions", v)} label={t({ ru: "Сданные работы", uz: "Topshirilgan ishlar" })} hint={t({ ru: "Одно сообщение в день: сколько работ ждут проверки", uz: "Kuniga bitta xabar: nechta ish tekshirishni kutmoqda" })} />
      </div>
    </section>
  );
}

export function TeacherContacts({ defaultPhone }: { defaultPhone: string }) {
  const t = useT();
  const { value, set, ready } = useTeacherSettings();
  const [draft, setDraft] = useState<TeacherSettings["contacts"] | null>(null);
  const [saved, setSaved] = useState(false);
  const c = draft ?? { ...value.contacts, phone: value.contacts.phone || defaultPhone };
  const edit = (p: Partial<TeacherSettings["contacts"]>) => {
    setDraft({ ...c, ...p });
    setSaved(false);
  };
  const emailBad = c.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim());
  const label = "grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted";
  const field = "field text-[15px] font-semibold normal-case tracking-normal text-ink";
  return (
    <form
      className="card card-pad grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (emailBad) return;
        set({ ...value, contacts: { phone: c.phone.trim().slice(0, 40), showPhone: c.showPhone, email: c.email.trim().slice(0, 120), hours: c.hours.trim().slice(0, 200) } });
        setDraft(null);
        setSaved(true);
      }}
    >
      <div>
        <CardHead icon={I.Phone} title={t({ ru: "Контакты для учеников и родителей", uz: "O'quvchilar va ota-onalar uchun kontaktlar" })} />
        <p className="-mt-1 text-[13.5px] text-muted">{t({ ru: "Видны в карточке учителя у учеников и родителей ваших классов.", uz: "Sinflaringiz o'quvchilari va ota-onalariga o'qituvchi kartochkasida ko'rinadi." })}</p>
      </div>
      <label className={label}>
        {t({ ru: "Телефон", uz: "Telefon" })}
        <input className={field} type="tel" value={c.phone} maxLength={40} onChange={(e) => edit({ phone: e.target.value })} disabled={!ready} />
      </label>
      <div className="rounded-btn border border-line px-3">
        <Switch on={c.showPhone} onChange={(v) => edit({ showPhone: v })} label={t({ ru: "Показывать телефон", uz: "Telefonni ko'rsatish" })} hint={t({ ru: "Иначе — только почта школы и сообщения", uz: "Aks holda — faqat maktab pochtasi va xabarlar" })} disabled={!ready} />
      </div>
      <label className={label}>
        {t({ ru: "Эл. почта", uz: "Elektron pochta" })}
        <input className={field} type="email" value={c.email} maxLength={120} onChange={(e) => edit({ email: e.target.value })} placeholder="name@school.uz" disabled={!ready} />
      </label>
      {emailBad && <p className="text-[13px] font-semibold text-bad">{t({ ru: "Проверьте адрес почты", uz: "Pochta manzilini tekshiring" })}</p>}
      <label className={label}>
        {t({ ru: "Когда можно связаться", uz: "Qachon bog'lanish mumkin" })}
        <input className={field} value={c.hours} maxLength={200} onChange={(e) => edit({ hours: e.target.value })} placeholder={t({ ru: "Например: пн–пт, 14:00–16:00, каб. 205", uz: "Masalan: du–ju, 14:00–16:00, 205-xona" })} disabled={!ready} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-pri" disabled={!draft}>
          <I.Check size={17} />
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        {saved && (
          <span role="status" className="text-[14px] font-semibold text-good">
            {t({ ru: "Сохранено", uz: "Saqlandi" })}
          </span>
        )}
      </div>
    </form>
  );
}

const TPL_ERR: Record<TemplateError, { ru: string; uz: string }> = {
  limit: { ru: `Не больше ${MAX_TEMPLATES} шаблонов`, uz: `${MAX_TEMPLATES} tadan ko'p shablon bo'lmaydi` },
  empty: { ru: "Заполните название и текст", uz: "Nomi va matnini to'ldiring" },
};

export function TemplatesEditor() {
  const { lang } = useSchool();
  const t = useT();
  const tpl = useTemplates();
  const [edit, setEdit] = useState<string | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const open = (x: WorkOffTemplate | null) => {
    setEdit(x ? x.id : "new");
    setTitle(x ? tr(lang, x.title) : "");
    setText(x ? tr(lang, x.text) : "");
    setErr(null);
  };
  const save = () => {
    const cur = tpl.list.find((x) => x.id === edit);
    // Текст учителя одинаков на обоих языках; неизменённый шаблон сохраняет перевод.
    const titleL = cur && title.trim() === tr(lang, cur.title) ? cur.title : plainL(title.slice(0, 80));
    const textL = cur && text.trim() === tr(lang, cur.text) ? cur.text : plainL(text.slice(0, 600));
    const next = edit === "new" ? addTemplate(tpl.list, { id: demoId("tpl"), title: titleL, text: textL }) : updateTemplate(tpl.list, edit!, { title: titleL, text: textL });
    if (typeof next === "string") return setErr(t(TPL_ERR[next]));
    tpl.set(next);
    setEdit(null);
  };

  const form = (
    <div className="grid gap-2 rounded-btn border border-pri p-3">
      <input className="field min-h-10 py-2 text-[14.5px] font-semibold" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder={t({ ru: "Название", uz: "Nomi" })} aria-label={t({ ru: "Название", uz: "Nomi" })} autoFocus />
      <textarea className="field min-h-[72px] py-2 text-[14px]" value={text} maxLength={600} onChange={(e) => setText(e.target.value)} placeholder={t({ ru: "Текст задания для ученика", uz: "O'quvchi uchun topshiriq matni" })} aria-label={t({ ru: "Текст задания", uz: "Topshiriq matni" })} />
      {err && <p className="text-[13px] font-semibold text-bad">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-pri" onClick={save}>
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </div>
  );

  return (
    <section id="templates" className="card card-pad scroll-mt-20">
      <CardHead icon={I.Repeat} title={t({ ru: "Шаблоны отработок", uz: "Qayta topshirish shablonlari" })} />
      <p className="-mt-1 mb-3 text-[13.5px] text-muted">
        {t({ ru: `Задание для отсутствовавших подставляется из шаблона по умолчанию. До ${MAX_TEMPLATES} шаблонов.`, uz: `Kelmaganlar uchun topshiriq standart shablondan olinadi. ${MAX_TEMPLATES} tagacha shablon.` })}
      </p>
      <ul className="grid gap-2">
        {tpl.list.map((x) =>
          edit === x.id ? (
            <li key={x.id}>{form}</li>
          ) : (
            <li key={x.id} className="rounded-btn border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[15px] font-bold">{tr(lang, x.title)}</span>
                {x.isDefault && <Pill tone="pri" icon={I.Star}>{t({ ru: "по умолчанию", uz: "standart" })}</Pill>}
              </div>
              <p className="mt-1 text-[14px] text-ink-2">{tr(lang, x.text)}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" className="btn btn-ghost" onClick={() => open(x)}>
                  <I.Pencil size={16} />
                  {t({ ru: "Изменить", uz: "O'zgartirish" })}
                </button>
                {!x.isDefault && (
                  <button type="button" className="btn btn-ghost" onClick={() => tpl.set(setDefaultTemplate(tpl.list, x.id))}>
                    <I.Star size={16} />
                    {t({ ru: "Сделать основным", uz: "Asosiy qilish" })}
                  </button>
                )}
                {tpl.list.length > 1 && (
                  <button type="button" className="btn btn-ghost text-bad" onClick={() => tpl.set(removeTemplate(tpl.list, x.id))} aria-label={`${t({ ru: "Удалить", uz: "O'chirish" })}: ${tr(lang, x.title)}`}>
                    <I.Trash size={16} />
                  </button>
                )}
              </div>
            </li>
          ),
        )}
        {edit === "new" && <li>{form}</li>}
      </ul>
      {edit === null && (
        <button type="button" className="btn btn-sec mt-3" onClick={() => open(null)} disabled={tpl.list.length >= MAX_TEMPLATES}>
          <I.Plus size={17} />
          {t({ ru: "Новый шаблон", uz: "Yangi shablon" })}
        </button>
      )}
      <div className="mt-3">
        <DemoNote lang={lang} />
      </div>
    </section>
  );
}
