import { expect, test } from "vitest";
import type { SpecialDay } from "@/data/types";
import { occursOn, upcoming } from "@/lib/special-days";

const T = "2026-12-29";
const special = (patch: Partial<SpecialDay>): SpecialDay => ({ id: "s", title: "Gün", day: T, isYearly: false, ...patch });

test("en yakın günler kalan günle birlikte gelir, geçmiş olan gelmez", () => {
  const list = [
    special({ id: "tyt", day: "2027-06-19" }), special({ id: "gecmis", day: "2026-12-28" }),
    special({ id: "dogum", day: "2005-01-04", isYearly: true }), special({ id: "bugun" }),
  ];
  expect(upcoming(list, T).map((u) => [u.special.id, u.day, u.daysLeft])).toEqual([
    ["bugun", T, 0], ["dogum", "2027-01-04", 6], ["tyt", "2027-06-19", 172],
  ]);
});

test("29 Şubat artık olmayan yılda 28 Şubat'ta görünür", () => {
  const leap = special({ day: "2008-02-29", isYearly: true });
  expect(occursOn(leap, "2027-02-28")).toBe(true);
  expect(occursOn(leap, "2028-02-28")).toBe(false);
  expect(occursOn(leap, "2028-02-29")).toBe(true);
});

test("tek seferlik gün yalnız kendi yılında görünür", () => {
  expect(occursOn(special({}), T)).toBe(true);
  expect(occursOn(special({}), "2027-12-29")).toBe(false);
});
