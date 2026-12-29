/** Kullanıcının kategorisinin adı. Dersler de birer kategoridir. */
export type Subject = string;

/** Silinemeyen kategori; silinenlerin görevleri buraya geçer. */
export const DEFAULT_SUBJECT = "Kişisel";

/** Yeni kullanıcıya hazır gelenler. Kaynak: supabase/migrations/0002. */
export const DEFAULT_SUBJECTS: readonly Subject[] = [
  DEFAULT_SUBJECT, "Spor", "Ev", "Alışveriş", "Sosyal", "İzle",
  "Matematik", "Geometri", "Fizik", "Kimya", "Biyoloji", "Türkçe",
];

export const COLORS = [
  "gray", "red", "orange", "yellow", "lime", "green", "teal", "sky", "blue", "indigo", "purple", "pink",
] as const;
export type Color = (typeof COLORS)[number];

export const COLOR_NAMES: Record<Color, string> = {
  gray: "Gri", red: "Kırmızı", orange: "Turuncu", yellow: "Sarı", lime: "Fıstık yeşili", green: "Yeşil",
  teal: "Turkuaz", sky: "Açık mavi", blue: "Mavi", indigo: "Çivit", purple: "Mor", pink: "Pembe",
};

export function isColor(value: string | null): value is Color {
  return (COLORS as readonly (string | null)[]).includes(value);
}

/** Dersler önce gelir: "Fizik videosu izle" bir fizik görevidir. */
const KEYWORDS: readonly (readonly [RegExp, Subject])[] = [
  [/fizik|optik|elektrik|manyetizma/, "Fizik"],
  [/kimya/, "Kimya"],
  [/biyoloji/, "Biyoloji"],
  [/geometri|üçgen|çember/, "Geometri"],
  [/paragraf|türkçe|edebiyat|dil bilgisi/, "Türkçe"],
  [/matematik|problem|sayılar|türev|integral|limit|(^|\s)mat(\s|$)/, "Matematik"],
  [/antrenman|(^|\s)spor|koşu|yüzme|fitness|şınav|mekik|yürüyüş/, "Spor"],
  [/(^|\s)market|alışveriş|satın al|sipariş/, "Alışveriş"],
  [/(^|\s)(izle|film|dizi)(\s|$)|belgesel|(^|\s)anime/, "İzle"],
  [/temizlik|temizle|çamaşır|bulaşık|(^|\s)(ütü|odamı|odayı|fatura|kira)(\s|$)/, "Ev"],
  [/doğum günü|buluş|arkadaş|misafir/, "Sosyal"],
];

const lower = (text: string): string => text.toLocaleLowerCase("tr");

/** Başlıktan kategori tahmini. Yalnız `subjects` içindekilerden birini döndürür. */
export function guessSubject(text: string, subjects: readonly Subject[]): Subject {
  const words = ` ${lower(text)} `;
  const own = subjects.find((name) => !DEFAULT_SUBJECTS.includes(name) && words.includes(` ${lower(name)} `));
  if (own) return own;
  return KEYWORDS.find(([pattern, name]) => subjects.includes(name) && pattern.test(words))?.[1] ?? DEFAULT_SUBJECT;
}
