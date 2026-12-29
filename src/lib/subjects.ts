export const SUBJECTS = [
  "Matematik", "Geometri", "Fizik", "Kimya", "Biyoloji", "Türkçe", "Kişisel",
] as const;

export type Subject = (typeof SUBJECTS)[number];

const KEYWORDS: readonly (readonly [RegExp, Subject])[] = [
  [/fizik|optik|elektrik|manyetizma/, "Fizik"],
  [/kimya/, "Kimya"],
  [/biyoloji/, "Biyoloji"],
  [/geometri|üçgen|çember/, "Geometri"],
  [/paragraf|türkçe|edebiyat|dil bilgisi/, "Türkçe"],
  [/matematik|problem|sayılar|türev|integral|limit|(^|\s)mat(\s|$)/, "Matematik"],
];

export function isSubject(value: string): value is Subject {
  return (SUBJECTS as readonly string[]).includes(value);
}

export function guessSubject(text: string): Subject {
  const lower = text.toLocaleLowerCase("tr");
  return KEYWORDS.find(([pattern]) => pattern.test(lower))?.[1] ?? "Kişisel";
}
