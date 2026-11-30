import { describe, expect, it } from "vitest";
import { barcodeVariants, checkDigit, checkDigitOk, expandUpcE, isProductCode, normalizeBarcode } from "./barcode";

describe("check digits", () => {
  it.each([
    ["049000028911", true], // UPC-A
    ["3017620422003", true], // EAN-13 (Nutella)
    ["96385074", true], // EAN-8
    ["00012345600012", true], // GTIN-14
    ["049000028912", false], // one digit off
    ["3017620422004", false],
    ["12345", false],
    ["abcdefghijkl", false],
  ])("%s → %s", (code, ok) => expect(checkDigitOk(code)).toBe(ok));

  it("works out the digit", () => expect(checkDigit("04900002891")).toBe(1));

  it("catches every single misread digit of a real code", () => {
    const code = "3017620422003";
    for (let i = 0; i < code.length; i++)
      for (let d = 0; d <= 9; d++) {
        if (String(d) === code[i]) continue;
        const wrong = code.slice(0, i) + d + code.slice(i + 1);
        expect(checkDigitOk(wrong), wrong).toBe(false);
      }
  });
});

describe("UPC-E (small cans) written out", () => {
  it.each([
    ["04252614", "042100005264"], // the standard example (last digit 1: ns d1 d2 d6 0000 d3 d4 d5)
    ["04963406", "049000006346"], // a 12 oz Coca-Cola can
  ])("%s → %s", (e, a) => {
    expect(expandUpcE(e)).toBe(a);
    expect(checkDigitOk(a)).toBe(true);
  });

  it("every UPC-E pattern (last digit 0-9) writes out to a valid UPC-A", () => {
    for (let d6 = 0; d6 <= 9; d6++)
      for (const middle of ["12345", "98765", "40213"]) {
        // Find the check digit that makes it a real UPC-E, then expand it.
        let found = 0;
        for (let c = 0; c <= 9; c++) {
          const upcA = expandUpcE(`0${middle}${d6}${c}`);
          if (upcA) {
            found++;
            expect(upcA).toHaveLength(12);
            expect(checkDigitOk(upcA)).toBe(true);
          }
        }
        expect(found, `0${middle}${d6}`).toBe(1);
      }
  });
  it("a wrong check digit or number system isn't UPC-E", () => {
    expect(expandUpcE("04963407")).toBeNull();
    expect(expandUpcE("24963406")).toBeNull();
    expect(expandUpcE("1234567")).toBeNull();
  });
});

describe("one spelling for saving and lookups", () => {
  it.each([
    ["049000028911", "0049000028911"],
    ["0049000028911", "0049000028911"],
    ["3017620422003", "3017620422003"],
    ["04963406", "0049000006346"],
    ["96385074", "96385074"],
    ["00012345600012", "0012345600012"],
    [" 0490-0002 8911 ", "0049000028911"],
  ])("%s → %s", (code, want) => expect(normalizeBarcode(code)).toBe(want));

  it("variants cover UPC-A, EAN-13 and GTIN-14", () => {
    expect(barcodeVariants("049000028911").sort()).toEqual(["00049000028911", "0049000028911", "049000028911"]);
    expect(barcodeVariants("04963406")).toEqual(expect.arrayContaining(["04963406", "049000006346", "0049000006346"]));
  });

  it("every variant of a code normalizes to the same thing", () => {
    for (const code of ["049000028911", "3017620422003", "04963406", "0012345600012"]) {
      const n = normalizeBarcode(code);
      for (const v of barcodeVariants(code)) if (v.length !== 8) expect(normalizeBarcode(v), v).toBe(n);
    }
  });

  it("real product codes", () => {
    expect(isProductCode("049000028911")).toBe(true);
    expect(isProductCode("04963406")).toBe(true);
    expect(isProductCode("049000028910")).toBe(false);
  });
});
