/* Enotski testi izračunov (FZ-04, NFZ-09, NFZ-10). Stopnje so iste kot na strani (public/js/data.js). */
import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { zasluzek, izNeto, strosekPodjetja } = require("../../public/js/izracun.js");
const { STOPNJE } = require("../../server/podatki.js");

describe("zasluzek (FZ-04)", () => {
  it("TP-05: 10 €/h × 10 h → bruto 100, prispevki 15,50, neto 84,50", () => {
    expect(zasluzek(10, 10, STOPNJE)).toEqual({ bruto: 100, prispevki: 15.5, neto: 84.5 });
  });
  it("zaokroži na cent", () => {
    expect(zasluzek(7.33, 3, STOPNJE)).toEqual({ bruto: 21.99, prispevki: 3.41, neto: 18.58 });
  });
  it("0 ur → 0 €", () => {
    expect(zasluzek(9, 0, STOPNJE)).toEqual({ bruto: 0, prispevki: 0, neto: 0 });
  });
  it("zavrne negativne vrednosti in neštevila", () => {
    expect(() => zasluzek(-1, 5, STOPNJE)).toThrow(RangeError);
    expect(() => zasluzek(NaN, 5, STOPNJE)).toThrow(RangeError);
  });
});

describe("izNeto", () => {
  it("84,50 € neto → 100 € bruto", () => {
    expect(izNeto(84.5, STOPNJE)).toEqual({ bruto: 100, prispevki: 15.5, neto: 84.5 });
  });
  it("zavrne negativen znesek", () => {
    expect(() => izNeto(-5, STOPNJE)).toThrow(RangeError);
  });
});

describe("strosekPodjetja", () => {
  it("100 € bruto → 127,38 € skupaj", () => {
    expect(strosekPodjetja(100, STOPNJE)).toEqual({ bruto: 100, dajatve: 27.38, skupaj: 127.38 });
  });
  it("zavrne negativen znesek", () => {
    expect(() => strosekPodjetja(-1, STOPNJE)).toThrow(RangeError);
  });
});

describe("stopnje (NFZ-10)", () => {
  it("so na enem mestu in v pričakovanem razponu", () => {
    expect(STOPNJE.prispevkiStudent).toBe(0.155);
    expect(STOPNJE.dajatveDelodajalec).toBeGreaterThan(0);
    expect(STOPNJE.dajatveDelodajalec).toBeLessThan(1);
  });
});
