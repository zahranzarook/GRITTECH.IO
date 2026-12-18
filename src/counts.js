// Counts shown in product copy, computed from the data they describe so they update by themselves.
// Add or remove an element in src/elements/ and every "N+ elements" line on the site follows.
import { ELEMENTS } from './elements/batch1.js';
import { ELEMENTS2 } from './elements/batch2.js';
import { ELEMENTS3 } from './elements/batch3.js';
import { ELEMENTS4 } from './elements/batch4.js';

export const UI_ELEMENT_COUNT = ELEMENTS.length + ELEMENTS2.length + ELEMENTS3.length + ELEMENTS4.length;
