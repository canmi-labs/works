/**
 * The hash a call's address is made from, BLAKE3 written short, as the console names its own; kept
 * here for ./contract.ts alone until an app's other hashes take it from here too.
 */
import { blake3 } from '@noble/hashes/blake3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/** How many hex digits a short hash keeps. */
const HEX_DIGITS = 8;

/** BLAKE3 of `text`. */
export const digestOf = (text: string): Uint8Array => blake3(utf8ToBytes(text));

/** The first `HEX_DIGITS` hex digits of `bytes`, a hash written short. */
export const shortHex = (bytes: Uint8Array): string => bytesToHex(bytes).slice(0, HEX_DIGITS);
