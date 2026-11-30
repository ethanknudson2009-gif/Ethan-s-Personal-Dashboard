/**
 * Barcode numbers: is this a real product code, and the other ways the same
 * code is written, so a scan always finds the food.
 *
 * Grocery codes (EAN-8, UPC-A, EAN-13, GTIN-14) end in a check digit worked
 * out from the others, so a misread digit is caught. The same product can
 * come back as a 12-digit UPC-A or a 13-digit EAN-13 (a 0 in front), and
 * small cans use a squeezed 8-digit UPC-E that stands for a longer UPC-A.
 */

const digits = (s: string) => /^\d+$/.test(s);

/** The check digit for the digits before it (GS1 rule: weights 3,1,3,1… from the right). */
export function checkDigit(body: string): number {
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const d = Number(body[body.length - 1 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10;
}

/** True when the last digit matches the rest (8, 12, 13 or 14 digits). */
export function checkDigitOk(code: string): boolean {
  if (!digits(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  return checkDigit(code.slice(0, -1)) === Number(code[code.length - 1]);
}

/** A short UPC-E ("04963406") written out as its full UPC-A ("049000634063"), or null. */
export function expandUpcE(code: string): string | null {
  if (!digits(code) || code.length !== 8 || (code[0] !== "0" && code[0] !== "1")) return null;
  const [ns, d1, d2, d3, d4, d5, d6, check] = code.split("");
  let body: string;
  if (d6 <= "2") body = `${ns}${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  else if (d6 === "3") body = `${ns}${d1}${d2}${d3}00000${d4}${d5}`;
  else if (d6 === "4") body = `${ns}${d1}${d2}${d3}${d4}00000${d5}`;
  else body = `${ns}${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  return checkDigit(body) === Number(check) ? `${body}${check}` : null;
}

/** Is this a product code we can trust (right length and check digit)? */
export function isProductCode(code: string): boolean {
  return checkDigitOk(code) || expandUpcE(code) !== null;
}

/**
 * One way to write the code, used when saving and looking it up: EAN-13
 * when the code fits in 13 digits (UPC-A gets a 0 in front, UPC-E is
 * written out first), EAN-8 as it is.
 */
export function normalizeBarcode(code: string): string {
  const c = code.replace(/\D/g, "");
  const upcA = c.length === 8 ? expandUpcE(c) : null;
  if (upcA) return `0${upcA}`;
  if (c.length === 12) return `0${c}`;
  if (c.length === 14 && c.startsWith("0")) return c.slice(1);
  return c;
}

/** Every spelling of the same code (for finding a food saved under any of them). */
export function barcodeVariants(code: string): string[] {
  const c = code.replace(/\D/g, "");
  const out = new Set<string>([c]);
  const norm = normalizeBarcode(c);
  out.add(norm);
  if (norm.length === 13) {
    out.add(`0${norm}`);
    if (norm.startsWith("0")) out.add(norm.slice(1));
  }
  const upcA = c.length === 8 ? expandUpcE(c) : null;
  if (upcA) out.add(upcA);
  return [...out].filter((x) => x.length >= 6 && x.length <= 14);
}
