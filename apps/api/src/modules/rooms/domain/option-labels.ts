// Labels are stored trimmed, with inner whitespace collapsed to single spaces.
export function cleanOptionLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ");
}

// Two labels that differ only in case or spacing name the same slot.
export function optionLabelKey(label: string): string {
  return cleanOptionLabel(label).toLocaleLowerCase();
}

// Keeps the first spelling of each label; repeats differing only in case or spacing are dropped.
export function uniqueOptionLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const label of labels) {
    const clean = cleanOptionLabel(label);
    const key = optionLabelKey(clean);
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    unique.push(clean);
  }
  return unique;
}
