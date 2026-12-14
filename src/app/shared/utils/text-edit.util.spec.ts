import { insertLink, insertText, toggleLinePrefix, wrapSelection } from './text-edit.util';

function apply(value: string, edit: ReturnType<typeof wrapSelection>) {
  const next = value.slice(0, edit.from) + edit.text + value.slice(edit.to);
  return { next, selected: next.slice(edit.selectionStart, edit.selectionEnd) };
}

describe('wrapSelection', () => {
  it('wraps the selected text and keeps it selected', () => {
    const value = 'Lead Incineroar';
    expect(apply(value, wrapSelection(value, 5, 15, '**', '**', 'bold'))).toEqual({
      next: 'Lead **Incineroar**',
      selected: 'Incineroar',
    });
  });

  it('inserts a selected placeholder when nothing is selected', () => {
    expect(apply('', wrapSelection('', 0, 0, '_', '_', 'italic'))).toEqual({
      next: '_italic_',
      selected: 'italic',
    });
  });
});

describe('toggleLinePrefix', () => {
  it('prefixes every line the selection touches', () => {
    const value = 'intro\nFake Out\nParting Shot\noutro';
    const { next } = apply(value, toggleLinePrefix(value, 8, 16, '- '));
    expect(next).toBe('intro\n- Fake Out\n- Parting Shot\noutro');
  });

  it('removes the prefix when every line already has it', () => {
    const value = '- Fake Out\n- Parting Shot';
    const { next } = apply(value, toggleLinePrefix(value, 0, value.length, '- '));
    expect(next).toBe('Fake Out\nParting Shot');
  });

  it('works on the line holding the cursor', () => {
    const value = 'one\nGame plan\nthree';
    const { next } = apply(value, toggleLinePrefix(value, 6, 6, '## '));
    expect(next).toBe('one\n## Game plan\nthree');
  });
});

describe('insertLink', () => {
  it('links the selection and selects the URL to paste over', () => {
    const value = 'See the replay';
    expect(apply(value, insertLink(value, 8, 14))).toEqual({
      next: 'See the [replay](https://)',
      selected: 'https://',
    });
  });
});

describe('insertText', () => {
  const caretAfter = (value: string, edit: ReturnType<typeof insertText>) => {
    const next = value.slice(0, edit.from) + edit.text + value.slice(edit.to);
    return {
      next,
      caret: edit.selectionStart,
      collapsed: edit.selectionStart === edit.selectionEnd,
    };
  };

  it('puts inline text at the cursor and the cursor after it', () => {
    const value = 'Lead  first.';
    expect(caretAfter(value, insertText(value, 5, 5, '**Incineroar**'))).toEqual({
      next: 'Lead **Incineroar** first.',
      caret: 19,
      collapsed: true,
    });
  });

  it('keeps a block apart from the text around it with blank lines', () => {
    const value = 'Intro.\nOutro.';
    const { next, caret } = caretAfter(value, insertText(value, 6, 6, '**Set**', { block: true }));
    expect(next).toBe('Intro.\n\n**Set**\n\nOutro.');
    expect(next.slice(0, caret)).toBe('Intro.\n\n**Set**');
  });

  it('adds no extra blank lines where they already are', () => {
    const value = '## Sets\n\n';
    const edit = insertText(value, value.length, value.length, '**Set**', { block: true });
    const { next, caret } = caretAfter(value, edit);
    expect(next).toBe('## Sets\n\n**Set**\n\n');
    expect(caret).toBe(next.length);
  });
});
