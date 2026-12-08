import { describe, expect, it } from "vitest";
import { detectDelimiter, normClass, normDate, normPhone, parseCsv, previewImport, sampleCsv, toCsv } from "./csv";

describe("CSV", () => {
  it("разделитель определяется по первой строке", () => {
    expect(detectDelimiter("a;b;c")).toBe(";");
    expect(detectDelimiter("a,b,c")).toBe(",");
    expect(detectDelimiter("a\tb")).toBe("\t");
    expect(detectDelimiter('"a;b",c')).toBe(",");
  });

  it("кавычки, переносы строк, BOM, пустые строки", () => {
    const rows = parseCsv('\uFEFFФамилия;Имя\r\n"Ali; ""Big""";Vali\n\n"многострочное\nзначение";x\n');
    expect(rows).toEqual([
      ["Фамилия", "Имя"],
      ['Ali; "Big"', "Vali"],
      ["многострочное\nзначение", "x"],
    ]);
  });

  it("выгрузка и обратный разбор совпадают", () => {
    const data = [["a", 'b "q"', "c;d"], ["1", "", "x\ny"]];
    expect(parseCsv(toCsv(data))).toEqual(data.map((r) => r.map((c) => c.trim())).map((r) => r));
  });

  it("нормализация класса, телефона, даты", () => {
    expect(normClass("10-А")).toBe("10A");
    expect(normClass("10 b")).toBe("10B");
    expect(normClass("5-В")).toBe("5V");
    expect(normPhone("90 123 45 67")).toBe("+998 90 123 45 67");
    expect(normPhone("+998901234567")).toBe("+998 90 123 45 67");
    expect(normPhone("12345")).toBeNull();
    expect(normDate("14.09.2014")).toBe("2014-09-14");
    expect(normDate("2015-02-30")).toBeNull();
  });
});

describe("предпросмотр импорта учеников", () => {
  const classes = [
    { id: "5A", name: { ru: "5-А", uz: "5-A" } },
    { id: "5B", name: { ru: "5-Б", uz: "5-B" } },
  ];
  const existing = [
    { id: "5A-s1", firstName: "Aziz", lastName: "Karimov", classId: "5A", parentPhone: "+998 90 111 22 33" },
    { id: "5A-s2", firstName: "Malika", lastName: "Saidova", classId: "5A" },
    { id: "5B-s1", firstName: "Timur", lastName: "Kim", classId: "5B" },
    { id: "5B-s2", firstName: "Timur", lastName: "Kim", classId: "5A" },
  ];

  it("новые, изменившиеся, без изменений и ошибки", () => {
    const csv = [
      "Фамилия;Имя;Класс;Телефон родителя;Дата рождения",
      "Karimov;Aziz;5-Б;90 111 22 33;", // перевод в 5-Б
      "Saidova;Malika;5-A;;", // без изменений
      "Nazarov;Bobur;5-Б;+998 93 555 12 34;14.09.2014", // новый
      "Ali;;5-A;;", // нет имени
      "Yusupov;Jasur;7-Г;;", // нет класса
      "Rahimov;Sardor;5-A;123;", // плохой телефон
      "Nazarov;Bobur;5-Б;;", // дубль в файле
      "Kim;Timur;5-Б;;", // тёзки: нашёлся по классу, без изменений
      "Pak;Anna;5А;;2015-13-01", // плохая дата
    ].join("\n");
    const p = previewImport(csv, existing, classes);
    expect(p.added.map((r) => `${r.lastName} ${r.firstName} ${r.classId}`)).toEqual(["Nazarov Bobur 5B"]);
    expect(p.added[0]).toMatchObject({ parentPhone: "+998 93 555 12 34", birthDate: "2014-09-14" });
    expect(p.changed).toHaveLength(1);
    expect(p.changed[0].existing.id).toBe("5A-s1");
    expect(p.changed[0].changes).toEqual([{ field: "classId", from: "5A", to: "5B" }]);
    expect(p.unchanged).toBe(2);
    expect(p.errors.map((e) => e.line)).toEqual([5, 6, 7, 8, 10]);
  });

  it("без обязательных столбцов — одна понятная ошибка", () => {
    const p = previewImport("name,phone\nA,1", existing, classes);
    expect(p.errors).toHaveLength(1);
    expect(p.errors[0].message.ru).toMatch(/обязательных/);
  });

  it("английские и узбекские заголовки, столбец id", () => {
    const p = previewImport("id,familiya,ism,sinf\n5A-s2,Saidova,Malika,5-B\n,Ergashev,Akmal,5-A", existing, classes);
    expect(p.changed[0].changes[0]).toEqual({ field: "classId", from: "5A", to: "5B" });
    expect(p.added).toHaveLength(1);
  });

  it("пример файла читается импортом", () => {
    const csv = sampleCsv(["5-А", "5-Б"], [{ lastName: "Karimov", firstName: "Aziz", moveTo: "5-Б" }]);
    const p = previewImport(csv, existing, classes);
    expect(p.added).toHaveLength(2);
    expect(p.changed).toHaveLength(1);
    expect(p.errors).toHaveLength(1);
  });
});
