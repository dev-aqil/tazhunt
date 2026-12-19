export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface TextLine {
  text: string;
  box: Box;
}

const BANK_NAME = /\b(?:bank|maybank|cimb|bimb|bsn|rhb|ambank|affin|muamalat|mbsb|agrobank|agro|ocbc|hsbc|uob|hong leong|al[ -]?rajhi|duit\s?now|touch\s?'?n'?\s?go|tng)\b/i;
const ACCOUNT_LABEL = /\b(?:(?:no|nombor|number)\b[\s.:]*(?:akaun|account|acct?|a\/c)|(?:akaun|account|acct?|a\/c)\b[\s.:]*(?:no|num|number|bank)|bank account|akaun|account)\b/i;
/** A label that only appears with bank details, so the line is hidden even if its number was not readable. */
const NUMBERED_LABEL = /\b(?:(?:no|nombor)\b[\s.:]*(?:akaun|account|acct?|a\/c)|(?:account|acct?|a\/c)\b[\s.:]*(?:no|num|number))\b/i;
const DUITNOW = /\bduit\s?now\b/i;
const MALAYSIAN_PHONE = /^(?:60|0)(?:1\d{8,9}|[3-9]\d{7,8})$/;

const MIN_ACCOUNT_DIGITS = 9;
const MAX_ACCOUNT_DIGITS = 17;
/** How far above or below a number its bank name can be, in line heights. */
const CUE_DISTANCE = 4;

const isBankCue = (text: string) => BANK_NAME.test(text) || ACCOUNT_LABEL.test(text);

/** Letters that text recognition often confuses with digits. */
const toDigits = (text: string) =>
  text.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1").replace(/S/g, "5").replace(/B/g, "8").replace(/\D/g, "");

/** Finds numbers of bank-account length. Spaces and dashes join a number; dots and slashes (dates, times) do not. */
export function accountLikeNumbers(text: string): string[] {
  const runs = text.match(/(?<![\p{L}\d])\+?[\dOoIl|SB]*\d[\dOoIl|SB]*(?:[\s\-–]+[\dOoIl|SB]*\d[\dOoIl|SB]*)*(?![\p{L}\d])/gu) ?? [];
  return runs.map(toDigits).filter((digits) => digits.length >= MIN_ACCOUNT_DIGITS && digits.length <= MAX_ACCOUNT_DIGITS);
}

const union = (a: Box, b: Box): Box => ({
  x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1),
});

const height = (box: Box) => box.y1 - box.y0;
const verticalGap = (a: Box, b: Box) => Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
const overlapsSideways = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1;

/**
 * Finds the areas of a poster that show bank details: account numbers, with any bank name or label beside them.
 * Contact phone numbers stay visible unless they are given as a payment number.
 */
export function findBankDetails(lines: TextLine[]): Box[] {
  return lines.flatMap((line) => {
    const numbers = accountLikeNumbers(line.text);
    const nearby = lines.filter((other) => other !== line
      && overlapsSideways(other.box, line.box)
      && verticalGap(other.box, line.box) <= CUE_DISTANCE * height(line.box));

    const hasAccount = numbers.some((number) => !MALAYSIAN_PHONE.test(number));
    const isPaymentPhone = numbers.length > 0 && (isBankCue(line.text)
      || nearby.some((other) => DUITNOW.test(other.text) && verticalGap(other.box, line.box) <= height(line.box)));

    if (hasAccount) {
      return [nearby.filter((other) => isBankCue(other.text)).reduce((area, other) => union(area, other.box), line.box)];
    }
    return isPaymentPhone || NUMBERED_LABEL.test(line.text) ? [line.box] : [];
  });
}
