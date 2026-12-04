import type { Key } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { styleText } from "node:util";
import { type State as ClackState, Prompt } from "@clack/core";
import { AGENT_TABLE, type AgentDef, type AgentGroup } from "@specflow/adapters";
import type { Agent, Scope } from "@specflow/core";

export interface PickerItem {
  id: Agent;
  label: string;
  group: AgentGroup;
  location: string;
  /** Universal agents are always included and cannot be unselected. */
  locked: boolean;
  /** Already installed in the other scope: shown, not selectable. */
  disabled: boolean;
}

/** Selector rows for `scope`, straight from the agent table. */
export function pickerItems(
  scope: Scope,
  taken: Agent[] = [],
  table: AgentDef[] = AGENT_TABLE,
): PickerItem[] {
  return table.map((agent) => ({
    id: agent.id,
    label: agent.label,
    group: agent.group,
    location: agent.location[scope],
    locked: agent.group === "universal" && !taken.includes(agent.id),
    disabled: taken.includes(agent.id),
  }));
}

/** State of the agent selector, without any terminal I/O. */
export class AgentPicker {
  query = "";
  cursor = 0;
  readonly selected: Set<Agent>;

  constructor(readonly items: PickerItem[]) {
    this.selected = new Set(items.filter((i) => i.locked).map((i) => i.id));
  }

  /** Rows matching the search, by name, id or folder. */
  get visible(): PickerItem[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.items;
    return this.items.filter((i) =>
      [i.label, i.id, i.location].some((text) => text.toLowerCase().includes(q)),
    );
  }

  /** Rows the cursor moves over: visible, not universal and not disabled. */
  get choices(): PickerItem[] {
    return this.visible.filter((i) => !i.locked && !i.disabled);
  }

  get focused(): PickerItem | undefined {
    return this.choices[this.cursor];
  }

  setQuery(query: string): void {
    if (query === this.query) return;
    this.query = query;
    this.cursor = 0;
  }

  move(delta: number): void {
    const count = this.choices.length;
    if (count > 0) this.cursor = (this.cursor + delta + count) % count;
  }

  toggle(): void {
    const item = this.focused;
    if (!item) return;
    if (this.selected.has(item.id)) this.selected.delete(item.id);
    else this.selected.add(item.id);
  }

  /** ctrl+a: selects every visible choice, or unselects them if all were selected. */
  toggleAll(): void {
    const ids = this.choices.map((i) => i.id);
    const all = ids.length > 0 && ids.every((id) => this.selected.has(id));
    for (const id of ids) {
      if (all) this.selected.delete(id);
      else this.selected.add(id);
    }
  }

  /** Selected agents, in table order. */
  get value(): Agent[] {
    return this.items.filter((i) => this.selected.has(i.id)).map((i) => i.id);
  }

  summary(): string {
    const labels = this.items.filter((i) => this.selected.has(i.id)).map((i) => i.label);
    return `Seleccionados: ${labels.join(", ") || "ninguno"}`;
  }
}

const dim = (text: string) => styleText("dim", text);
const BAR = styleText("gray", "│");
export const PICKER_HELP =
  "↑↓ mover · espacio seleccionar · ctrl+a seleccionar todo · enter confirmar";

function itemLine(picker: AgentPicker, item: PickerItem): string {
  const focused = picker.focused?.id === item.id;
  const checked = picker.selected.has(item.id);
  const box = item.disabled ? dim("◻") : checked ? styleText("green", "◼") : "◻";
  const name =
    item.group === "manual"
      ? `${item.label} ${dim(`— skill en ${item.location}, MCP a mano`)}`
      : item.group === "universal"
        ? item.label
        : `${item.label} ${dim(`(${item.location})`)}`;
  const taken = item.disabled ? dim(" · ya instalado en el otro alcance") : "";
  const pointer = focused ? styleText("cyan", "›") : " ";
  return `${BAR}  ${pointer} ${box} ${focused ? styleText("cyan", name) : name}${taken}`;
}

/** Text of the selector for a prompt state (pure: easy to test). */
export function renderPicker(picker: AgentPicker, state: ClackState, message: string): string {
  if (state === "submit") {
    return `${styleText("green", "◇")}  ${message}\n${BAR}  ${dim(picker.summary())}`;
  }
  if (state === "cancel") {
    return `${styleText("red", "■")}  ${message}\n${BAR}  ${dim("Cancelado")}`;
  }
  const visible = picker.visible;
  const universal = visible.filter((i) => i.group === "universal");
  const others = visible.filter((i) => i.group !== "universal");
  const universalFolder =
    picker.items.find((i) => i.group === "universal")?.location ?? ".agents/skills";
  const lines = [
    `${styleText("cyan", "◆")}  ${message}`,
    `${BAR}  Buscar: ${picker.query}${styleText("inverse", " ")}`,
    BAR,
  ];
  if (visible.length === 0) {
    lines.push(`${BAR}  ${dim(`Ningún agente coincide con «${picker.query}»`)}`);
  }
  if (universal.length > 0) {
    lines.push(`${BAR}  Universal (${universalFolder}) ${dim("· siempre incluidos")}`);
    lines.push(...universal.map((i) => itemLine(picker, i)));
  }
  if (universal.length > 0 && others.length > 0) lines.push(BAR);
  if (others.length > 0) {
    lines.push(`${BAR}  Agentes adicionales`);
    lines.push(...others.map((i) => itemLine(picker, i)));
  }
  lines.push(BAR, `${styleText("gray", "└")}  ${dim(PICKER_HELP)}`);
  return lines.join("\n");
}

class AgentPrompt extends Prompt<Agent[]> {
  constructor(
    picker: AgentPicker,
    options: { message: string; input?: Readable; output?: Writable },
  ) {
    super(
      {
        render() {
          return renderPicker(picker, this.state, options.message);
        },
        initialValue: picker.value,
        input: options.input,
        output: options.output,
      },
      true,
    );
    this.on("userInput", (text) => picker.setQuery(text));
    this.on("key", (_char, key) => {
      if (key.ctrl && key.name === "a") picker.toggleAll();
      else if (key.name === "up") picker.move(-1);
      else if (key.name === "down") picker.move(1);
      else if (key.name === "space" || key.name === "tab") picker.toggle();
      this.value = picker.value;
    });
  }

  /** Space and tab select instead of being typed into the search. */
  protected override _isActionKey(char: string | undefined, key: Key): boolean {
    return (key.name === "space" || key.name === "tab") && char !== undefined && char !== "";
  }
}

export interface PickAgentsOptions {
  scope: Scope;
  /** Agents installed in the other scope. */
  taken?: Agent[];
  table?: AgentDef[];
  input?: Readable;
  output?: Writable;
}

/** Agent multiselect with groups and search. Returns the cancel symbol if the user cancels. */
export function pickAgents(options: PickAgentsOptions): Promise<Agent[] | symbol | undefined> {
  const picker = new AgentPicker(pickerItems(options.scope, options.taken, options.table));
  return new AgentPrompt(picker, {
    message: "¿Con qué agentes vas a trabajar?",
    input: options.input,
    output: options.output,
  }).prompt();
}
