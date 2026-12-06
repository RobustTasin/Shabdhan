import { randomInt } from "node:crypto";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const alphaNumeric = `${letters}0123456789`;

function generateFrom(alphabet: string, length: number) {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export function generateMembershipOtp() {
  return generateFrom(alphaNumeric, 6);
}

export function generatePasswordResetOtp() {
  return generateFrom(letters, 6);
}
