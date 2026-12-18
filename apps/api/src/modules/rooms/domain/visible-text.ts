// Characters that take no room on screen.
// Default_Ignorable_Code_Point covers zero-width characters, joiners, direction marks, soft
// hyphens, variation selectors and Hangul fillers; U+2800 is the blank Braille pattern.
const INVISIBLE_CHARACTERS = /[\s\p{Default_Ignorable_Code_Point}\u2800]/gu;

// A name, title or slot made only of invisible characters looks empty to everyone else.
export function hasVisibleText(value: string): boolean {
  return value.replace(INVISIBLE_CHARACTERS, "") !== "";
}

// Titles, names and slots are one line, so a pasted line break becomes a space.
export function flattenLineBreaks(value: string): string {
  return value.replace(/[\r\n\t\v\f\u2028\u2029]+/g, " ");
}
