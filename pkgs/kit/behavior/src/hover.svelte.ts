/**
 * Whether the pointer can hover, a mouse or a trackpad rather than a touch, followed as it changes,
 * since a tablet gains and loses a trackpad in place. See spec/kit/behavior.md.
 */
import { MediaQuery } from 'svelte/reactivity';

/** What a pointer that can rest over a thing answers, a fine one that hovers. */
export const HOVERS = '(hover: hover) and (pointer: fine)';

/** Whether the pointer can hover, `current` false on the server and until the browser answers. */
export const hoverable = new MediaQuery(HOVERS, false);
