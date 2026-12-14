import { TEAMS_MY_PATH, MAX_STRATEGY_LENGTH } from '@shared/constants/teams.constants';
import {
  insertLink,
  insertText,
  TextEdit,
  toggleLinePrefix,
  wrapSelection,
} from '@shared/utils/text-edit.util';

import { AuthService } from '@core/services/auth.service';
import { TeamBuilderSaveService } from '@core/services/team-builder-save.service';
import { TeamBuilderStateService } from '@core/services/team-builder-state.service';

import { Markdown } from '@shared/components/markdown/markdown';
import { BuilderToolbar } from '@features/team-builder/components/builder-toolbar/builder-toolbar';
import {
  StrategyRoster,
  StrategySnippet,
} from '@features/team-builder/components/strategy-roster/strategy-roster';
import { StrategyWeakSpots } from '@features/team-builder/components/strategy-weak-spots/strategy-weak-spots';

import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  inject,
  signal,
  computed,
  viewChild,
  Component,
  DestroyRef,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';

type EditorMode = 'write' | 'preview';
type Format = 'bold' | 'italic' | 'heading' | 'list' | 'quote' | 'link';

const TEMPLATE_HEADINGS = [
  'Game plan',
  'Leads',
  'Threats & matchups',
  'Sets & EV spreads',
  'Replays',
];

/** Each heading gets an empty line to write on, with a blank line either side. */
const TEMPLATE = TEMPLATE_HEADINGS.map((heading) => `## ${heading}\n\n`).join('\n\n');

const TIPS = [
  { title: 'Game plan', text: 'How the team wins, and its mode: Trick Room, Tailwind, weather…' },
  { title: 'Leads', text: 'Your usual openers, and what you lead into specific teams.' },
  { title: 'Threats', text: 'What beats you and how you play around it.' },
  { title: 'Sets', text: 'Why each item and spread: speed benchmarks, the hits it survives.' },
  { title: 'Replays', text: 'Links to Showdown replays or videos of the team in action.' },
] as const;

/** Where the cursor lands after inserting the template: the writing line under the first heading. */
const TEMPLATE_CURSOR = `## ${TEMPLATE_HEADINGS[0]}\n\n`.length;

@Component({
  imports: [BuilderToolbar, Markdown, RouterLink, DecimalPipe, StrategyRoster, StrategyWeakSpots],
  selector: 'app-strategy-tab',
  styleUrl: './strategy-tab.css',
  templateUrl: './strategy-tab.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StrategyTab {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly saver = inject(TeamBuilderSaveService);
  protected readonly state = inject(TeamBuilderStateService);

  private readonly editor = viewChild<ElementRef<HTMLTextAreaElement>>('editor');

  protected readonly mode = signal<EditorMode>('write');

  protected readonly maxLength = MAX_STRATEGY_LENGTH;
  protected readonly tips = TIPS;
  protected readonly teamsMyPath = TEAMS_MY_PATH;

  protected readonly isAuthenticated = this.authService.isAuthenticated;
  protected readonly saving = this.saver.saving;
  protected readonly saveError = this.saver.error;
  protected readonly saveConflict = this.saver.conflict;
  protected readonly savedTeamId = this.saver.savedTeamId;
  protected readonly saveBlocker = this.saver.blocker;
  protected readonly canSave = this.saver.canSave;

  protected readonly length = computed(() => this.state.strategy().length);
  protected readonly overLimit = computed(() => this.length() > MAX_STRATEGY_LENGTH);
  protected readonly isEmpty = computed(() => this.state.strategy().trim() === '');
  protected readonly teamName = computed(() => this.state.teamName().trim() || 'Untitled team');

  constructor() {
    this.destroyRef.onDestroy(() => this.saver.clearOutcome());
  }

  protected setMode(mode: EditorMode): void {
    this.mode.set(mode);
    if (mode === 'write') {
      queueMicrotask(() => this.editor()?.nativeElement.focus());
    }
  }

  protected useTemplate(): void {
    this.state.setStrategy(TEMPLATE);
    const textarea = this.editor()?.nativeElement;
    if (textarea) {
      textarea.value = TEMPLATE;
      textarea.focus();
      textarea.setSelectionRange(TEMPLATE_CURSOR, TEMPLATE_CURSOR);
    }
  }

  protected format(kind: Format): void {
    const textarea = this.editor()?.nativeElement;
    if (!textarea) {
      return;
    }

    const { value, selectionStart: start, selectionEnd: end } = textarea;
    this.apply(textarea, editFor(kind, value, start, end));
  }

  /** Quotes the team from the side panel, switching back to writing if the preview is open. */
  protected insertSnippet({ text, block }: StrategySnippet): void {
    this.mode.set('write');
    queueMicrotask(() => {
      const textarea = this.editor()?.nativeElement;
      if (!textarea) {
        return;
      }
      const { value, selectionStart: start, selectionEnd: end } = textarea;
      this.apply(textarea, insertText(value, start, end, text, { block }));
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
      return;
    }
    const kind = SHORTCUTS[event.key.toLowerCase()];
    if (kind) {
      event.preventDefault();
      this.format(kind);
    }
  }

  protected save(): void {
    this.saver.saveDraft();
  }

  protected saveAsNewTeam(): void {
    this.state.detachFromSource();
    this.saver.saveDraft();
  }

  /**
   * Goes through the browser's own editing, so Ctrl+Z undoes a formatting click like typing.
   * Browsers without `insertText` get the change without an undo step.
   */
  private apply(textarea: HTMLTextAreaElement, edit: TextEdit): void {
    textarea.focus();
    textarea.setSelectionRange(edit.from, edit.to);
    const inserted = document.execCommand?.('insertText', false, edit.text) ?? false;
    if (!inserted) {
      textarea.setRangeText(edit.text, edit.from, edit.to);
    }
    textarea.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    this.state.setStrategy(textarea.value);
  }
}

const SHORTCUTS: Partial<Record<string, Format>> = { b: 'bold', i: 'italic', k: 'link' };

function editFor(kind: Format, value: string, start: number, end: number): TextEdit {
  switch (kind) {
    case 'bold':
      return wrapSelection(value, start, end, '**', '**', 'bold text');
    case 'italic':
      return wrapSelection(value, start, end, '_', '_', 'italic text');
    case 'heading':
      return toggleLinePrefix(value, start, end, '## ');
    case 'list':
      return toggleLinePrefix(value, start, end, '- ');
    case 'quote':
      return toggleLinePrefix(value, start, end, '> ');
    case 'link':
      return insertLink(value, start, end);
  }
}
