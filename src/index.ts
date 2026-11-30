import { VocalTract } from "./model";

export { VocalTract };
export { CONTACT, DEFAULTS } from "./params";
export type { Place, Point, VocalTractParams } from "./params";

/** Shorthand for `new VocalTract(host)`. */
export const create = (host: HTMLElement): VocalTract => new VocalTract(host);
