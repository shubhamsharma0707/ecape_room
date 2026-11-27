import { randomInt } from "node:crypto";
import { BOOKING_CODE } from "./config";

export function generateBookingCode(): string {
  const { alphabet, length } = BOOKING_CODE;
  let code = "";
  for (let i = 0; i < length; i++) {
    code += alphabet[randomInt(0, alphabet.length)];
  }
  return code;
}
