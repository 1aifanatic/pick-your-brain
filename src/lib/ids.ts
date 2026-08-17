import { customAlphabet } from "nanoid";

// Unambiguous alphabet (no I, O, 0, 1) so a 6-char code reads cleanly on a
// projector and survives voice-dictation ("is that a zero or an O?").
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const newRoomCode = customAlphabet(CODE_ALPHABET, 6);
export const newId = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 16);
export const newToken = customAlphabet(
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789",
  24,
);
