/** Replace `from`..`to` with `text`, then select `selectionStart`..`selectionEnd`. */
export interface TextEdit {
  readonly from: number;
  readonly to: number;
  readonly text: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
}

/** Wraps the selection in `before` and `after`, using `placeholder` when nothing is selected. */
export function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder: string,
): TextEdit {
  const inner = value.slice(start, end) || placeholder;
  const innerStart = start + before.length;
  return {
    from: start,
    to: end,
    text: before + inner + after,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

/** Adds `prefix` to every line the selection touches, or removes it when all of them have it. */
export function toggleLinePrefix(
  value: string,
  start: number,
  end: number,
  prefix: string,
): TextEdit {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = value.indexOf('\n', end);
  const to = lineEnd === -1 ? value.length : lineEnd;
  const lines = value.slice(from, to).split('\n');
  const remove = lines.every((line) => line.startsWith(prefix));
  const text = lines.map((line) => (remove ? line.slice(prefix.length) : prefix + line)).join('\n');
  return { from, to, text, selectionStart: from, selectionEnd: from + text.length };
}

/** Turns the selection into a link and selects the URL part, ready to paste over. */
export function insertLink(value: string, start: number, end: number): TextEdit {
  const label = value.slice(start, end) || 'link text';
  const url = 'https://';
  const urlStart = start + label.length + 3;
  return {
    from: start,
    to: end,
    text: `[${label}](${url})`,
    selectionStart: urlStart,
    selectionEnd: urlStart + url.length,
  };
}
