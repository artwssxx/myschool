import { SUBJECT_SETS } from "@/lib/data/catalog";
import { addDays } from "@/lib/data/calendar";
import type { SchoolData } from "@/lib/data/types";
import type { L } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { studentCardCode } from "@/lib/student/card";
import { daysUntil, dueDateFor, expandCopies, isbn13, isOpen, isOpenDay, lastMonths, monthOf, reserveUntil } from "./logic";
import { ELECTRONIC, FICTION, MANUALS, PUBLISHERS, REFERENCE, TEXTBOOK, type PoolItem } from "./pool";
import { allBlocks } from "./text-format";
import { getText } from "./texts";
import type {
  BookLang,
  Collection,
  Copy,
  Edition,
  Highlight,
  Hold,
  Loan,
  ProgressMap,
  Reader,
  ReadingList,
  SearchMiss,
  ShelfMap,
  StatsSeed,
  Suggestion,
} from "./types";

// Демо-фонд школы: издания, экземпляры, читатели, выдачи, брони, списки чтения, предложения
// и свёрнутая статистика. Детерминированно от школы и даты (свой генератор случайных чисел).

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Простой детерминированный генератор (mulberry32). */
export function libRng(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COVERS = ["#1f3a6d", "#7c2d12", "#14532d", "#4c1d95", "#831843", "#0c4a6e", "#713f12", "#134e4a", "#3f3f46", "#9a3412", "#1e3a8a", "#365314", "#701a75", "#164e63", "#7f1d1d", "#4a044e"];

const SURNAMES = ["Karimova", "Aliyev", "Saidova", "Nazarov", "Tursunov", "Yusupova", "Rashidov", "Mirzayeva", "Ergashev", "Islomova", "Qodirov", "Usmonova", "Sobirov", "Xolmatova"];
const INITIALS = ["A.", "B.", "D.", "F.", "G.", "M.", "N.", "R.", "S.", "Sh.", "U.", "Z."];

export const COLLECTIONS: Collection[] = [
  { id: "uz-classics", title: { ru: "Узбекская классика", uz: "O'zbek mumtoz adabiyoti" }, about: { ru: "Кодири, Чулпан, Навои, Бабур и другие", uz: "Qodiriy, Cho'lpon, Navoiy, Bobur va boshqalar" } },
  { id: "exam-prep", title: { ru: "IELTS и SAT", uz: "IELTS va SAT" }, about: { ru: "Пособия и тесты для подготовки к экзаменам", uz: "Imtihonlarga tayyorlanish uchun qo'llanma va testlar" } },
  { id: "school-materials", title: { ru: "Материалы учителей школы", uz: "Maktab o'qituvchilari materiallari" }, about: { ru: "Конспекты и пособия — читать онлайн", uz: "Konspekt va qo'llanmalar — onlayn o'qish" } },
  { id: "winter", title: { ru: "На зимние каникулы", uz: "Qishki ta'til uchun" }, about: { ru: "Подборка библиотекаря: читается легко и с интересом", uz: "Kutubxonachi tanlovi: oson va qiziqarli o'qiladi" } },
  { id: "world-classics", title: { ru: "Мировая классика", uz: "Jahon adabiyoti" }, about: { ru: "Русская и зарубежная литература", uz: "Rus va xorijiy adabiyot" } },
  { id: "tales", title: { ru: "Сказки", uz: "Ertaklar" }, about: { ru: "Народные и авторские сказки", uz: "Xalq va mualliflik ertaklari" } },
  { id: "first-english", title: { ru: "Первые книги на английском", uz: "Ingliz tilidagi ilk kitoblar" }, about: { ru: "Картинки, рифмы и простые истории", uz: "Rasmlar, she'rlar va oddiy hikoyalar" } },
];

export interface LibraryWorld {
  /** Префикс инвентарных номеров и читательских билетов: «CH». */
  prefix: string;
  editions: Edition[];
  collections: Collection[];
  readers: Reader[];
  /** Открытые выдачи всей школы + возвращённые за последние недели + история демо-ученика. */
  loans: Loan[];
  holds: Hold[];
  lists: ReadingList[];
  suggestions: Suggestion[];
  searches: SearchMiss[];
  stats: StatsSeed;
  me: { readerId: string; classId: string; grade: number; card: string; name: string };
  /** Начальное состояние чтения демо-ученика. */
  reading: { progress: ProgressMap; notes: Highlight[]; shelf: ShelfMap };
}

const cache = new Map<string, LibraryWorld>();

/** Фонд и выдачи школы (кэшируется по школе и дате). */
export function getLibrary(school: SchoolConfig, data: SchoolData): LibraryWorld {
  const key = `${school.slug}:${data.today}`;
  let w = cache.get(key);
  if (!w) {
    w = buildLibrary(school, data);
    if (cache.size > 20) cache.clear();
    cache.set(key, w);
  }
  return w;
}

function prevOpenDay(iso: string): string {
  let d = iso;
  for (let i = 0; i < 14 && !isOpenDay(d); i++) d = addDays(d, -1);
  return d;
}

export function buildLibrary(school: SchoolConfig, data: SchoolData): LibraryWorld {
  const today = data.today;
  const prefix = school.slug.slice(0, 2).toUpperCase();
  const subjects = new Set(data.subjects.map((s) => s.id));
  const grades = school.grades;
  const myGrade = data.classGroup.grade;
  const overlaps = (g: [number, number]) => grades.some((x) => x >= g[0] && x <= g[1]);
  const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];

  // ── Издания ────────────────────────────────────────────────────────────────
  const editions: Edition[] = [];
  let inv = 1;
  const shelfNo: Record<string, number> = {};
  const shelfFor = (section: string) => `${section}-${String((shelfNo[section] = (shelfNo[section] ?? 0) + 1)).padStart(2, "0")}`;
  const addedDate = (k: string, year: number, fresh?: number) => {
    if (fresh) return addDays(today, -fresh);
    const r = libRng(`${school.slug}:added:${k}`);
    const y = Math.max(Math.min(year, 2025), 2017) + Math.floor(r() * 2);
    const yy = Math.min(y, Number(today.slice(0, 4)) - 1);
    return `${yy}-${String(8 + Math.floor(r() * 2)).padStart(2, "0")}-${String(10 + Math.floor(r() * 18)).padStart(2, "0")}`;
  };
  const isbnFor = (k: string) => isbn13(`97899439${String(hash(`${school.slug}:${k}`) % 10000).padStart(4, "0")}`);
  const copiesSpec = (k: string, n: number, acquired: number) => {
    if (!n) return undefined;
    const r = libRng(`${school.slug}:copies:${k}`);
    const spec: NonNullable<Edition["inv"]> = { from: inv, n, acquired };
    if (n >= 4 && r() < 0.2) spec.lost = [n - 1];
    if (n >= 5 && r() < 0.15) spec.off = [n - 2];
    inv += n;
    return spec;
  };

  // Учебники: по каждому предмету — для класса демо-ученика и ещё одного класса.
  const tbSubjects = data.subjects.filter((s) => TEXTBOOK[s.id]);
  const seeds = Object.values(SUBJECT_SETS).flat();
  tbSubjects.forEach((s, i) => {
    const name = TEXTBOOK[s.id];
    let gs: number[];
    if (school.kind === "primary") gs = [myGrade, myGrade - 1, myGrade + 1].filter((g) => grades.includes(g));
    else {
      gs = [myGrade];
      if (i % 2 === 0) {
        let other = grades[(i * 2 + 1) % grades.length];
        if (other === myGrade) other = grades[(grades.indexOf(myGrade) + 1) % grades.length];
        if (other !== myGrade) gs.push(other);
      }
    }
    gs.forEach((g, gi) => {
      let lang: BookLang;
      if (name.en && (s.id === "english" || s.id === "p_english")) lang = "en";
      else if (s.id === "russian") lang = "ru";
      else if (gi === 0) lang = i % 2 === 0 ? "uz" : "ru";
      else lang = name.cyrl && i % 4 === 0 ? "uz_cyrl" : i % 2 === 0 ? "ru" : "uz";
      const title =
        lang === "en" ? `${name.en}. Grade ${g}` : lang === "ru" ? `${name.ru}. ${g} класс` : lang === "uz_cyrl" ? `${name.cyrl}. ${g}-синф` : `${name.uz}. ${g}-sinf`;
      const k = `tb-${s.id}-${g}-${lang}`;
      const r = libRng(`${school.slug}:${k}`);
      const year = 2020 + Math.floor(r() * 6);
      const authors = [`${pick(r, INITIALS)} ${pick(r, SURNAMES)}`, `${pick(r, INITIALS)} ${pick(r, SURNAMES)}`].filter((v, idx, a) => a.indexOf(v) === idx);
      const seed = seeds.find((x) => x.id === s.id);
      const copies = 9 + Math.floor(r() * 10);
      editions.push({
        id: k,
        title,
        authors,
        year,
        publisher: pick(r, PUBLISHERS.slice(0, 5)),
        isbn: isbnFor(k),
        isbnDemo: true,
        lang,
        type: "textbook",
        subjectIds: [s.id],
        grades: [g],
        topics: (seed?.topics ?? []).flatMap((t) => [t.ru, t.uz]),
        about: {
          ru: `Учебник по предмету «${s.name.ru}» для ${g} класса. Резервный фонд библиотеки: выдаётся новым ученикам и взамен испорченных.`,
          uz: `${g}-sinf uchun «${s.name.uz}» fanidan darslik. Kutubxonaning zaxira fondi: yangi o'quvchilarga va yaroqsiz bo'lganlar o'rniga beriladi.`,
        },
        pages: 160 + Math.floor(r() * 160),
        shelf: shelfFor("A"),
        cover: COVERS[hash(k) % COVERS.length],
        added: addedDate(k, year),
        inv: copiesSpec(k, copies, year),
      });
    });
  });

  const fromPool = (p: PoolItem, section: string) => {
    const k = p.key;
    const r = libRng(`${school.slug}:${k}`);
    const own = p.publisher === "school";
    editions.push({
      id: `e-${k}`,
      title: p.title,
      authors: p.authors,
      year: p.year,
      publisher: own ? school.shortName : p.publisher ?? pick(r, PUBLISHERS),
      isbn: own ? "" : isbnFor(k),
      isbnDemo: !own,
      lang: p.lang,
      type: p.type,
      subjectIds: p.subj.filter((s) => subjects.has(s)),
      grades: (() => {
        const gs: number[] = [];
        for (let g = p.g[0]; g <= p.g[1]; g++) if (grades.includes(g)) gs.push(g);
        return gs.length === grades.length ? [] : gs;
      })(),
      topics: p.topics ?? [],
      about: p.about,
      pages: p.pages,
      shelf: p.copies ? shelfFor(section) : "",
      cover: COVERS[hash(k) % COVERS.length],
      added: addedDate(k, p.year, p.fresh),
      textId: p.text,
      readingRoom: p.readingRoom,
      collections: p.col,
      inv: copiesSpec(k, p.copies, p.fresh ? Number(today.slice(0, 4)) : Math.max(2017, Math.min(p.year, 2025))),
    });
  };
  const fits = (p: PoolItem) => overlaps(p.g) && p.subj.some((s) => subjects.has(s));
  for (const p of FICTION.filter(fits)) fromPool(p, p.lang === "ru" ? "C" : p.lang === "en" ? "D" : "B");
  for (const p of REFERENCE.filter(fits)) fromPool(p, "E");
  for (const p of MANUALS.filter(fits)) fromPool(p, "F");
  for (const p of ELECTRONIC.filter(fits)) fromPool(p, "G");

  const byId = new Map(editions.map((e) => [e.id, e]));
  const copies: Copy[] = editions.flatMap((e) => expandCopies(e, prefix));
  const collections = COLLECTIONS.filter((c) => editions.filter((e) => e.collections?.includes(c.id)).length >= 3);

  // ── Читатели ───────────────────────────────────────────────────────────────
  const readers: Reader[] = [];
  const tr = libRng(`${school.slug}:readers`);
  for (const c of [...data.classes].sort((a, b) => a.grade - b.grade || a.id.localeCompare(b.id))) {
    const rate = c.students.length ? c.linkedTelegram / c.students.length : 0.7;
    for (const st of c.students) {
      readers.push({
        id: st.id,
        name: `${st.lastName} ${st.firstName}`,
        classId: c.id,
        className: c.name,
        grade: c.grade,
        // Один билет на всё (вход, библиотека, столовая) — код ученического билета.
        card: studentCardCode(school.slug, st.id),
        telegram: st.id === data.me.id ? true : tr() < rate,
      });
    }
  }
  const meReader = readers.find((r) => r.id === data.me.id)!;

  // ── Выдачи ─────────────────────────────────────────────────────────────────
  const lr = libRng(`${school.slug}:loans:${today}`);
  const loanable = editions.filter((e) => e.type !== "textbook" && !e.readingRoom && e.inv);
  const freeCopies = new Map<string, string[]>();
  for (const e of loanable) freeCopies.set(e.id, copies.filter((c) => c.editionId === e.id && c.status === "ok").map((c) => c.id));
  const loans: Loan[] = [];
  let loanNo = 1;
  const take = (eid: string): string | null => {
    const list = freeCopies.get(eid);
    if (!list?.length) return null;
    return list.shift()!;
  };
  const eligible = (grade: number) => loanable.filter((e) => !e.grades.length || e.grades.includes(grade));
  const popOf = new Map(FICTION.concat(MANUALS, REFERENCE, ELECTRONIC).map((p) => [`e-${p.key}`, p.pop]));
  const weighted = (r: () => number, list: Edition[]) => {
    const w = list.map((e) => (popOf.get(e.id) ?? 2) ** 1.6);
    let x = r() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i];
    return list[list.length - 1];
  };
  const openLoan = (eid: string, readerId: string, issued: string, due?: string, extra: Partial<Loan> = {}): Loan | null => {
    const copyId = take(eid);
    if (!copyId) return null;
    const e = byId.get(eid)!;
    const l: Loan = { id: `ln-${loanNo++}`, copyId, editionId: eid, readerId, issued, due: due ?? dueDateFor(e.type, issued, e.readingRoom), renewals: 0, ...extra };
    loans.push(l);
    return l;
  };

  // Демо-ученик: две книги на руках (одна — через 2 дня, как в уведомлении) и история.
  const myPool = eligible(meReader.grade);
  const prefer = (keys: string[]) => keys.map((k) => myPool.find((e) => e.id === `e-${k}`)).filter((e): e is Edition => !!e);
  const myFirst = prefer(["malenkiy-prints", "sariq-dev"])[0];
  const mySecond = prefer(["animal-farm", "deniska", "shum-bola", "old-man-sea", "vinni"]).find((e) => e !== myFirst);
  if (myFirst) openLoan(myFirst.id, meReader.id, addDays(today, -12), addDays(today, 2));
  if (mySecond) openLoan(mySecond.id, meReader.id, prevOpenDay(addDays(today, -5)), addDays(today, 9));
  const myHistory = prefer(["kapitanskaya-dochka", "ertaklar", "shum-bola", "hobbit", "otkan-kunlar", "matilda", "skazki-pushkina", "old-man-sea", "wonder", "chipollino"])
    .filter((e) => e !== myFirst && e !== mySecond)
    .slice(0, 5);
  myHistory.forEach((e, i) => {
    const issued = prevOpenDay(addDays(today, -95 + i * 17));
    const returned = prevOpenDay(addDays(issued, 9 + (i % 3) * 3));
    loans.push({ id: `ln-${loanNo++}`, copyId: copies.find((c) => c.editionId === e.id)?.id ?? "", editionId: e.id, readerId: meReader.id, issued, due: dueDateFor(e.type, issued), returned, renewals: i === 1 ? 1 : 0 });
  });

  // Популярная книга, которую разобрали целиком, — на неё очередь (демо-ученик второй).
  const soldOut = prefer(["hobbit", "wonder", "deniska", "hottabych", "chipollino", "martian"]).find((e) => e !== myFirst && e !== mySecond && !myHistory.includes(e));
  const others = readers.filter((r) => r.id !== meReader.id);
  if (soldOut) {
    let guard = 0;
    while (freeCopies.get(soldOut.id)?.length && guard++ < 20) {
      const rd = pick(lr, others.filter((r) => !soldOut.grades.length || soldOut.grades.includes(r.grade)));
      openLoan(soldOut.id, rd.id, prevOpenDay(addDays(today, -(2 + Math.floor(lr() * 10)))));
    }
  }

  // Книга, отложенная для демо-ученика (бронь «ждёт на выдаче»).
  const myReady = prefer(["dunyoning-ishlari", "ielts-tests", "hottabych", "vinni", "chocolate", "kecha-va-kunduz", "chipollino"]).find(
    (e) => (freeCopies.get(e.id)?.length ?? 0) > 1 && e !== myFirst && e !== mySecond && e !== soldOut && !myHistory.includes(e),
  );
  const myReadyFrom = prevOpenDay(addDays(today, -1));
  if (myReady) freeCopies.get(myReady.id)!.shift();

  // Остальная школа: открытые выдачи (часть просрочена) и возвраты за последние недели.
  const todayOpen = isOpenDay(today);
  for (const rd of others) {
    const roll = lr();
    if (roll < 0.17) {
      const n = roll < 0.03 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        // Последний экземпляр обычно остаётся на полке — чтобы фонд не выглядел пустым.
        const pool = eligible(rd.grade).filter((x) => (freeCopies.get(x.id)?.length ?? 0) > 1 || lr() < 0.15);
        if (!pool.length) continue;
        const e = weighted(lr, pool);
        const overdue = lr() < 0.16;
        const back = overdue ? 16 + Math.floor(lr() * 40) : todayOpen && lr() < 0.03 ? 0 : 1 + Math.floor(lr() * 14);
        const issued = back === 0 ? today : prevOpenDay(addDays(today, -back));
        const l = openLoan(e.id, rd.id, issued);
        if (l && overdue && lr() < 0.35) {
          l.reminded = prevOpenDay(addDays(today, -Math.floor(1 + lr() * 6)));
          l.remindedVia = rd.telegram ? "telegram" : "curator";
        }
        if (l && !overdue && back > 10 && lr() < 0.3) {
          l.renewals = 1;
          l.due = dueDateFor(e.type, addDays(l.due, -1));
        }
      }
    }
    if (lr() < 0.33) {
      const e = weighted(lr, eligible(rd.grade));
      const issued = prevOpenDay(addDays(today, -(6 + Math.floor(lr() * 48))));
      let returned = prevOpenDay(addDays(issued, 3 + Math.floor(lr() * 14)));
      if (returned >= today) returned = todayOpen && lr() < 0.4 ? today : prevOpenDay(addDays(today, -1));
      const copyId = copies.find((c) => c.editionId === e.id)?.id;
      if (copyId) loans.push({ id: `ln-${loanNo++}`, copyId, editionId: e.id, readerId: rd.id, issued, due: dueDateFor(e.type, issued), returned, renewals: 0 });
    }
  }

  // ── Брони ──────────────────────────────────────────────────────────────────
  const holds: Hold[] = [];
  let holdNo = 1;
  let seq = 1;
  if (myReady) holds.push({ id: `hd-${holdNo++}`, editionId: myReady.id, readerId: meReader.id, created: myReadyFrom, seq: seq++, status: "ready", readyUntil: reserveUntil(myReadyFrom) });
  if (soldOut) {
    const q = others.filter((r) => !soldOut.grades.length || soldOut.grades.includes(r.grade));
    holds.push({ id: `hd-${holdNo++}`, editionId: soldOut.id, readerId: pick(lr, q).id, created: prevOpenDay(addDays(today, -6)), seq: seq++, status: "waiting" });
    holds.push({ id: `hd-${holdNo++}`, editionId: soldOut.id, readerId: meReader.id, created: prevOpenDay(addDays(today, -3)), seq: seq++, status: "waiting" });
    holds.push({ id: `hd-${holdNo++}`, editionId: soldOut.id, readerId: pick(lr, q).id, created: prevOpenDay(addDays(today, -1)), seq: seq++, status: "waiting" });
  }
  // Отложенные книги ждут читателей.
  const withFree = loanable.filter((e) => (freeCopies.get(e.id)?.length ?? 0) > 1 && e.id !== soldOut?.id);
  for (let i = 0; i < 5 && withFree.length; i++) {
    const e = pick(lr, withFree);
    const rd = pick(lr, others.filter((r) => !e.grades.length || e.grades.includes(r.grade)));
    if (!rd || holds.some((h) => h.editionId === e.id && h.readerId === rd.id) || !freeCopies.get(e.id)?.length) continue;
    const created = prevOpenDay(addDays(today, -Math.floor(lr() * 3)));
    holds.push({ id: `hd-${holdNo++}`, editionId: e.id, readerId: rd.id, created, seq: seq++, status: "ready", readyUntil: reserveUntil(created) });
    freeCopies.get(e.id)!.shift();
  }
  // Пара закрытых броней для истории.
  holds.push({ id: `hd-${holdNo++}`, editionId: loanable[0]?.id ?? "", readerId: pick(lr, others).id, created: addDays(today, -20), seq: seq++, status: "fulfilled", closed: addDays(today, -18) });

  // ── Списки чтения ──────────────────────────────────────────────────────────
  const teacherOf = (subjectId: string, classId: string) =>
    data.staff.find((s) => s.subjectIds.includes(subjectId) && s.classIds.includes(classId)) ?? data.staff.find((s) => s.subjectIds.includes(subjectId));
  const librarian = data.staff.find((s) => s.id === data.people.librarianId)!;
  const q = data.quarters.find((x) => x.n === data.currentQuarter) ?? data.quarters[0];
  const qEnd = q.end < today ? addDays(today, 20) : q.end;
  const lists: ReadingList[] = [];
  const makeList = (id: string, subjectId: string | undefined, classIds: string[], title: L, items: [string, "required" | "extra", number?][], note?: string, created = addDays(today, -14)) => {
    const its = items
      .filter(([k]) => byId.has(k))
      .map(([k, importance, dueIn]) => ({ editionId: k, importance, due: dueIn !== undefined ? addDays(today, dueIn) : undefined }));
    if (its.length < 2) return;
    const t = subjectId ? teacherOf(subjectId, classIds[0]) : undefined;
    lists.push({ id, title, authorId: t?.id ?? librarian.id, authorName: t?.name ?? librarian.name, subjectId: subjectId && subjects.has(subjectId) ? subjectId : undefined, classIds, quarter: q.n, created, note, items: its });
  };
  const myClass = data.classGroup.id;
  const sameGrade = data.classes.filter((c) => c.grade === myGrade).map((c) => c.id);
  if (school.kind === "primary") {
    makeList("rl-1", "p_reading", sameGrade, { ru: "Чтение на зимние каникулы", uz: "Qishki ta'til uchun o'qish" }, [["e-zumrad", "required", 25], ["e-ertaklar", "required", 25], ["e-kids-stories", "required"], ["e-deniska", "extra"], ["e-reading-diary", "extra"]], "Har bir kitob haqida o'qish kundaligiga yozing.");
    makeList("rl-2", "p_english", [myClass], { ru: "Английский: первые слова", uz: "Ingliz tili: ilk so'zlar" }, [["e-first-words", "required", 10], ["e-caterpillar", "extra"], ["e-gruffalo", "extra"]]);
    makeList("rl-3", "p_reading", data.classes.filter((c) => c.grade === 1).map((c) => c.id), { ru: "Первые книги", uz: "Ilk kitoblar" }, [["e-ur-toqmoq", "required"], ["e-moydodyr", "required"], ["e-bolalar-sherlari", "extra"]]);
  } else {
    makeList("rl-1", "literature", [myClass], { ru: "Литература: 2-я четверть", uz: "Adabiyot: 2-chorak" }, [["e-otkan-kunlar", "required", 18], ["e-kapitanskaya-dochka", "required", 10], ["e-essay-guide", "required", 4], ["e-kecha-va-kunduz", "extra"], ["e-dunyoning-ishlari", "extra"]], "Esse uchun kamida ikkita asardan misol keltiring.");
    makeList("rl-2", "english", sameGrade, { ru: "English reading: Term 2", uz: "English reading: Term 2" }, [["e-animal-farm", "required", 16], ["e-ielts-writing", "required", 6], ["e-old-man-sea", "extra"], ["e-martian", "extra"]]);
    makeList("rl-3", "physics", [myClass], { ru: "Физика: к контрольной по механике", uz: "Fizika: mexanika nazorat ishiga" }, [["e-newton", "required", 5], ["e-physics-problems", "extra"], ["e-physics-tables", "extra"]], undefined, addDays(today, -6));
    const other = grades.find((g) => g !== myGrade && g <= 9) ?? grades[0];
    makeList("rl-4", "literature", data.classes.filter((c) => c.grade === other).map((c) => c.id), { ru: `Чтение для ${other} классов`, uz: `${other}-sinflar uchun o'qish` }, [["e-shum-bola", "required"], ["e-alpomish", "required"], ["e-wonder", "extra"], ["e-sariq-dev", "extra"]], undefined, addDays(today, -30));
  }

  // ── Предложения учеников и материалы учителей ──────────────────────────────
  const sr = libRng(`${school.slug}:suggest`);
  const someone = () => pick(sr, others);
  const teacher = (sid: string) => data.staff.find((s) => s.subjectIds.includes(sid)) ?? librarian;
  const sug: Suggestion[] = [];
  const addS = (s: Omit<Suggestion, "id">) => sug.push({ id: `sg-${sug.length + 1}`, ...s });
  const st1 = someone();
  const st2 = someone();
  const primary = school.kind === "primary";
  addS({ kind: "suggest", fromId: st1.id, fromName: st1.name, fromRole: "student", classId: st1.classId, title: primary ? "Незнайка и его друзья" : "Гарри Поттер и философский камень", author: primary ? "Н. Носов" : "Дж. К. Роулинг", note: primary ? "Мы читали отрывок на уроке, хочется дочитать." : "Очень многие в классе спрашивают, в библиотеке нет ни одного экземпляра.", created: addDays(today, -2), status: "pending" });
  addS({ kind: "suggest", fromId: st2.id, fromName: st2.name, fromRole: "student", classId: st2.classId, title: primary ? "Peppa Pig: My First Storybook" : "Atomic Habits", author: primary ? "" : "James Clear", lang: "en", note: primary ? "Kitob ingliz tilini o'rganishga yordam beradi." : "Ingliz tilida, IELTS reading uchun ham foydali bo'ladi.", created: addDays(today, -4), status: "pending" });
  const t1 = teacher(primary ? "p_math" : data.subjects.find((s) => s.id === "chemistry") ? "chemistry" : "algebra");
  addS({ kind: "upload", fromId: t1.id, fromName: t1.name, fromRole: "teacher", title: primary ? "Ko'paytirish jadvali: o'yin-kartochkalar" : subjects.has("chemistry") ? "Oksidlanish-qaytarilish reaksiyalari: konspekt" : "Tengsizliklar: konspekt", fileName: primary ? "kopaytirish-kartochkalar.pdf" : "konspekt-8-mavzu.pdf", subjectId: primary ? "p_math" : subjects.has("chemistry") ? "chemistry" : "algebra", lang: "uz", note: "Darsda ishlatgan materialim, o'quvchilar uyda takrorlashi uchun.", created: addDays(today, -1), status: "pending" });
  const t2 = teacher(primary ? "p_english" : "english");
  addS({ kind: "upload", fromId: t2.id, fromName: t2.name, fromRole: "teacher", title: primary ? "Colours and toys: worksheet" : "Present Perfect: worksheet with answers", fileName: primary ? "colours-worksheet.pdf" : "present-perfect.pdf", subjectId: primary ? "p_english" : "english", lang: "en", note: "Worksheet for self-study, answers on the last page.", created: addDays(today, -3), status: "pending" });
  addS({ kind: "upload", fromId: t2.id, fromName: t2.name, fromRole: "teacher", title: "Scanned textbook chapters", fileName: "textbook-scan.pdf", subjectId: primary ? "p_english" : "english", lang: "en", note: "Chapters 3–5 for students who forgot their books.", created: addDays(today, -12), status: "rejected", comment: "Скан учебника издательства публиковать нельзя (авторские права). Учебники есть в фонде — выдадим по запросу.", decided: addDays(today, -11) });
  addS({ kind: "suggest", fromId: meReader.id, fromName: meReader.name, fromRole: "student", classId: meReader.classId, title: primary ? "Sehrli qalpoqcha" : "Sapiens: A Brief History of Humankind", author: primary ? "" : "Yuval Noah Harari", note: primary ? "Do'stim aytib berdi, juda qiziq ekan." : "Хочу прочитать на английском, говорят, очень интересно.", created: addDays(today, -16), status: "approved", comment: "Отличная идея! Включили в заявку на январь — сообщим, когда книга придёт.", decided: addDays(today, -13) });

  // ── Поиски без результата ──────────────────────────────────────────────────
  const searches: SearchMiss[] = (primary
    ? [["Незнайка", 6], ["Peppa Pig", 5], ["Fixiki", 3], ["Sehrli qalpoqcha", 4], ["Энциклопедия динозавров", 3]]
    : [["Гарри Поттер", 14], ["Harry Potter", 9], ["Atomic Habits", 7], ["Шерлок Холмс", 6], ["Robinzon Kruzo", 5], ["Dune", 4], ["Abdulla Oripov she'rlari", 3], ["Cambridge IELTS 19", 3]]
  ).map(([qq, n], i) => ({ q: qq as string, n: n as number, last: addDays(today, -(i % 5) - 1) }));

  // ── Статистика за прошлые месяцы ───────────────────────────────────────────
  const stR = libRng(`${school.slug}:stats`);
  const students = readers.length;
  const RATE: Record<string, number> = { "01": 0.34, "02": 0.42, "03": 0.36, "04": 0.44, "05": 0.3, "06": 0.07, "07": 0.02, "08": 0.05, "09": 0.47, "10": 0.52, "11": 0.49, "12": 0.4 };
  const curMonth = monthOf(today);
  const months = lastMonths(today, 12).map((m) => {
    if (m === curMonth) return { month: m, issued: loans.filter((l) => monthOf(l.issued) === m).length };
    return { month: m, issued: Math.round(students * RATE[m.slice(5)] * (0.9 + stR() * 0.2)) };
  });
  const yearStart = `${Number(today.slice(5, 7)) >= 9 ? today.slice(0, 4) : Number(today.slice(0, 4)) - 1}-09-01`;
  const top = loanable
    .map((e) => {
      const p = popOf.get(e.id) ?? 2;
      return { editionId: e.id, n: loans.filter((l) => l.editionId === e.id && l.issued >= yearStart).length + Math.round(p * p * (1 + stR() * 2) * (e.inv?.n ?? 1) * 0.4) };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 12);
  const byClass = data.classes.map((c) => {
    const rate = 0.3 + stR() * 0.55;
    const rd = Math.round(c.students.length * rate);
    return { classId: c.id, readers: rd, students: c.students.length, loans: Math.round(rd * (1.4 + stR() * 1.6)) };
  });
  const eOpens = editions.filter((e) => e.textId).map((e) => ({ editionId: e.id, readers: 12 + Math.floor(stR() * 90), minutes: 60 + Math.floor(stR() * 900) }));

  // ── Чтение демо-ученика ────────────────────────────────────────────────────
  const progress: ProgressMap = {};
  const notes: Highlight[] = [];
  const shelf: ShelfMap = {};
  const texts = editions.filter((e) => e.textId && (!e.grades.length || e.grades.includes(myGrade)));
  const setProgress = (e: Edition | undefined, pct: number, minutes: number, startedAgo: number, lastAgo: number) => {
    if (!e?.textId) return;
    const t = getText(e.textId);
    if (!t) return;
    const blocks = allBlocks(t);
    const pos = blocks[Math.min(blocks.length - 1, Math.floor((pct / 100) * blocks.length))].id;
    progress[e.id] = { pos, pct, seconds: minutes * 60, started: addDays(today, -startedAgo), last: addDays(today, -lastAgo) };
  };
  const tById = (k: string) => texts.find((e) => e.id === `e-${k}`);
  const reading = tById("essay-guide") ?? tById("zumrad") ?? texts[0];
  setProgress(reading, 38, 26, 9, 1);
  const done = tById("newton") ?? tById("kids-stories") ?? texts.find((e) => e !== reading);
  setProgress(done, 100, 34, 20, 6);
  const third = tById("quadratic") ?? tById("first-words");
  if (third && third !== reading && third !== done) setProgress(third, 64, 18, 12, 3);
  if (reading?.textId) {
    const t = getText(reading.textId)!;
    const bl = allBlocks(t).filter((b) => b.kind === "p" && b.text.length > 60);
    const mk = (b: (typeof bl)[number] | undefined, color: Highlight["color"], note?: string) => {
      if (!b) return;
      // Короткий абзац — целиком, длинный — до конца первого предложения (или до границы слова).
      const sentence = /[.!?»](?=\s+[А-ЯЁA-ZЎҚҒҲ«])/.exec(b.text);
      let end = b.text.length <= 160 ? b.text.length : sentence && sentence.index < 220 ? sentence.index + 1 : b.text.lastIndexOf(" ", 120);
      if (end < 20) end = Math.min(b.text.length, 120);
      notes.push({ id: `hl-seed-${notes.length + 1}`, editionId: reading.id, pid: b.id, start: 0, end, text: b.text.slice(0, end), color, note, created: addDays(today, -(5 - notes.length)) });
    };
    mk(bl[1], "yellow", primary ? "Zumrad hech qachon dangasalik qilmaydi." : "Проверить свой тезис по этим двум предложениям.");
    mk(bl[3], "green");
    mk(bl[6], "blue", primary ? "Kampirning sinovi." : "Использовать в эссе по «Капитанской дочке».");
  }
  if (reading) shelf[reading.id] = { state: "reading", at: addDays(today, -9) };
  if (done) shelf[done.id] = { state: "done", at: addDays(today, -6) };
  for (const e of myHistory.slice(0, 2)) shelf[e.id] = { state: "done", at: addDays(today, -40) };
  for (const k of ["master", "mockingbird", "martian", "chipollino", "hottabych", "gruffalo"]) {
    const e = byId.get(`e-${k}`);
    if (e && Object.keys(shelf).filter((x) => shelf[x].state === "want").length < 2 && (!e.grades.length || e.grades.includes(myGrade))) shelf[e.id] = { state: "want", at: addDays(today, -3) };
  }

  return {
    prefix,
    editions,
    collections,
    readers,
    loans: loans.filter((l) => isOpen(l) || l.readerId === meReader.id || daysUntil(l.returned!, today) <= 45),
    holds,
    lists,
    suggestions: sug,
    searches,
    stats: { months, top, byClass, eOpens },
    me: { readerId: meReader.id, classId: meReader.classId, grade: meReader.grade, card: meReader.card, name: meReader.name },
    reading: { progress, notes, shelf },
  };
}
