import { expect, test } from "vitest";
import { DEFAULT_SUBJECTS, guessSubject } from "@/lib/subjects";

test.each([
  ["Akşam antrenman", "Spor"], ["Marketten süt al", "Alışveriş"], ["Interstellar izle", "İzle"],
  ["Çamaşırları as", "Ev"], ["Ece ile buluş", "Sosyal"], ["Fizik videosu izle", "Fizik"],
  ["Odak çalışması", "Kişisel"], ["Sınav kaydı", "Kişisel"], ["50 şınav", "Spor"],
])("%s → %s", (title, subject) => {
  expect(guessSubject(title, DEFAULT_SUBJECTS)).toBe(subject);
});

test("kullanıcının kendi kategorisi adından bulunur", () => {
  expect(guessSubject("gitar çalış", ["Kişisel", "Gitar"])).toBe("Gitar");
});

test("silinmiş kategori hiç önerilmez", () => {
  expect(guessSubject("fizik testi", ["Kişisel"])).toBe("Kişisel");
});
