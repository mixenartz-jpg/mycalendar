import { describe, expect, test } from "vitest";
import { normalizeTitle, parseList, parseTask, splitTitle } from "@/lib/parse-task";

const T = "2026-12-29";
const parse = (line: string, openDay = T) => parseTask(line, openDay, T);

describe("parseTask", () => {
  test.each([
    ["günlük yaz", { title: "Günlük yaz", day: T, startMinute: null, durationMinutes: null, subject: "Kişisel", isRoutine: false }],
    ["ayt fizik 2 saat 17:00", { title: "AYT fizik", startMinute: 1020, durationMinutes: 120, subject: "Fizik" }],
    ["ayt fizik saat 17:00", { title: "AYT fizik", startMinute: 1020, durationMinutes: null }],
    ["fizik 17.00", { title: "Fizik", startMinute: 1020, durationMinutes: null }],
    ["yarın paragraf 30 dk", { title: "Paragraf", day: "2026-12-30", durationMinutes: 30, subject: "Türkçe" }],
    ["TYT Mat 1,5 saat", { title: "TYT Mat", durationMinutes: 90, startMinute: null, subject: "Matematik" }],
    ["TYT Mat 1.5 saat", { title: "TYT Mat", durationMinutes: 90, startMinute: null }],
    ["2 saat", { title: "2 saat", durationMinutes: null }],
    ["Rutin | Paragraf Çözümü", { title: "Rutin | Paragraf Çözümü", isRoutine: true }],
    ["istatistik tekrarı", { title: "İstatistik tekrarı" }],
  ])("%s", (line, expected) => {
    expect(parse(line)).toMatchObject(expected);
  });

  test("koçun kalıbı olduğu gibi kalır", () => {
    const title = "345 AYT Fizik | Atom Fiziğine Giriş | 339 - 351 | Çöz";
    expect(parse(title)).toMatchObject({ title, startMinute: null, durationMinutes: null, subject: "Fizik" });
  });

  test("yarın, açık güne göre değil bugüne göre hesaplanır", () => {
    expect(parse("yarın paragraf", "2027-01-05")?.day).toBe("2026-12-30");
    expect(parse("paragraf", "2027-01-05")?.day).toBe("2027-01-05");
  });

  test("boş yazı görev olmaz, çok uzun başlık kısalır", () => {
    expect(parse("   ")).toBeNull();
    expect(parse("a".repeat(500))?.title).toHaveLength(300);
  });

  test("aşırı süre güne sığdırılır", () => {
    expect(parse("okuma 90 saat")?.durationMinutes).toBe(1440);
    expect(parse("okuma 0 dk")?.durationMinutes).toBeNull();
  });
});

describe("parseList", () => {
  test("ayrı satırdaki süre önceki göreve eklenir", () => {
    const text = "345 AYT Kimya | Gazlar | 112 - 124 | Çöz\r\n1.5 saat\r\n\r\nYapay Zeka\u00a0ve PDF\t45 dak";
    const list = parseList(text, T, T);
    expect(list.map((d) => [d.title, d.durationMinutes])).toEqual([
      ["345 AYT Kimya | Gazlar | 112 - 124 | Çöz", 90],
      ["Yapay Zeka ve PDF", 45],
    ]);
  });

  test("satır başındaki madde işareti silinir, sıra sayısı kalır", () => {
    const list = parseList("- Kimya 1 saat\n• Fizik\n1. Ünite tekrar", T, T);
    expect(list.map((d) => d.title)).toEqual(["Kimya", "Fizik", "1. Ünite tekrar"]);
  });

  test("önünde görev olmayan süre satırı atılmaz", () => {
    expect(parseList("2 saat\nFizik", T, T).map((d) => d.title)).toEqual(["2 saat", "Fizik"]);
  });
});

test("başlık ad ve ayrıntıya ayrılır", () => {
  expect(splitTitle("Rutin | Sayılar Denemesi | Çöz + Analiz")).toEqual({ main: "Sayılar Denemesi", rest: "Çöz + Analiz" });
  expect(splitTitle("Günlük yaz")).toEqual({ main: "Günlük yaz", rest: "" });
});

test("tekrar kontrolü harf ve boşluk farkına takılmaz", () => {
  expect(normalizeTitle("RUTİN |  Paragraf  Çözümü")).toBe(normalizeTitle("paragraf çözümü"));
});
