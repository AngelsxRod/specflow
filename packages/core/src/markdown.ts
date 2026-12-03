export interface Checkbox {
  /** 1-based position among the checkboxes that were parsed together. */
  index: number;
  /** 0-based line in the parsed document. */
  line: number;
  done: boolean;
  text: string;
}

export interface Criterion extends Checkbox {
  id: string;
}

export interface Range {
  start: number;
  end: number;
}

const CHECKBOX = /^\s*[-*] \[( |x|X)\] (.*)$/;
const CRITERION = /^\*\*([A-Z]{2,4}-\d+)\*\*\s*(.*)$/;

/** Line range of the body of `## heading` (heading excluded), or undefined. */
export function sectionRange(markdown: string, heading: string): Range | undefined {
  const lines = markdown.split("\n");
  const wanted = `## ${heading}`.toLowerCase();
  const start = lines.findIndex((l) => l.trim().toLowerCase() === wanted);
  if (start === -1) return undefined;
  const next = lines.findIndex((l, i) => i > start && /^#{1,2} /.test(l));
  return { start: start + 1, end: next === -1 ? lines.length : next };
}

export function headings(markdown: string): string[] {
  return markdown
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => l.slice(3).trim());
}

export function parseCheckboxes(markdown: string, range?: Range): Checkbox[] {
  const lines = markdown.split("\n");
  const from = range?.start ?? 0;
  const to = range?.end ?? lines.length;
  const boxes: Checkbox[] = [];
  for (let line = from; line < to; line++) {
    const match = CHECKBOX.exec(lines[line] ?? "");
    if (!match) continue;
    boxes.push({
      index: boxes.length + 1,
      line,
      done: match[1] !== " ",
      text: (match[2] ?? "").trim(),
    });
  }
  return boxes;
}

export function parseCriteria(markdown: string, range?: Range): Criterion[] {
  return parseCheckboxes(markdown, range).flatMap((box) => {
    const match = CRITERION.exec(box.text);
    return match ? [{ ...box, id: match[1] as string, text: (match[2] ?? "").trim() }] : [];
  });
}

/** Sets the checkbox on `line` (0-based) of `markdown`. */
export function setCheckbox(markdown: string, line: number, done: boolean): string {
  const lines = markdown.split("\n");
  const current = lines[line];
  if (current === undefined || !CHECKBOX.test(current)) {
    throw new Error(`La línea ${line + 1} no es una casilla.`);
  }
  lines[line] = current.replace(/\[( |x|X)\]/, done ? "[x]" : "[ ]");
  return lines.join("\n");
}
