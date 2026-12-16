import {
  Button,
  Field,
  Input,
  Popover,
  PopoverSurface,
  Text,
  Textarea,
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  ToolbarToggleButton,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import {
  ArrowRedoRegular,
  ArrowUndoRegular,
  LinkRegular,
  TextBoldRegular,
  TextBulletListLtrRegular,
  TextHeader2Regular,
  TextHeader3Regular,
  TextItalicRegular,
  TextNumberListLtrRegular,
  TextStrikethroughRegular,
  TextUnderlineRegular,
} from '@fluentui/react-icons';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { useEffect, useMemo, useRef, useState, type ReactElement, type Ref } from 'react';
import type { EmailBody } from '../format/notification-payloads';
import { emailEditorExtensions, emailEditorProps, isAllowedNotificationLink } from './email-editor';

/**
 * The email pane's own styles, carried with the shared component.
 *
 * These values are copied verbatim from the templates editor's page-local
 * `templates-styles.ts` (the pane and editor block). A shared component must not
 * import a page's style hook, so the copies live here; the page styles keep
 * their own for the remaining panes. If the two ever drift, this copy is the one
 * future email surfaces use.
 */
const useEmailContentPaneStyles = makeStyles({
  // A pane's fields.
  paneFields: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
  },
  paneLabel: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
  },
  paneActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  // The email editor's surface: a toolbar over a bordered writing area.
  editorBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  editorToolbar: {
    flexWrap: 'wrap',
    rowGap: tokens.spacingVerticalXXS,
  },
  editorSurface: {
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  editorContent: {
    padding: tokens.spacingVerticalM,
    minHeight: '160px',
    maxHeight: '320px',
    overflowY: 'auto',
    '& p': {
      margin: '0 0 8px',
    },
    '& h2': {
      fontSize: tokens.fontSizeBase500,
      fontWeight: tokens.fontWeightSemibold,
    },
    '& h3': {
      fontSize: tokens.fontSizeBase400,
      fontWeight: tokens.fontWeightSemibold,
    },
    '& ul, & ol': {
      paddingInlineStart: tokens.spacingHorizontalL,
    },
    '& a': {
      color: tokens.colorBrandForeground1,
    },
  },
  // The chip drawn over a typed `{{name}}`: presentational only, the stored
  // document keeps the literal text.
  variableChip: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    borderRadius: tokens.borderRadiusSmall,
    paddingInline: '2px',
    fontFamily: tokens.fontFamilyMonospace,
  },
  linkPopover: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalL,
    minWidth: '280px',
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
});

/**
 * The **Email** pane of the slot wizard's Content step (FR-61, FR-68, N-7).
 *
 * The body is a TipTap document configured down to the server's closed set:
 * paragraphs, headings of level 2 and 3, the two lists, hard breaks and the
 * five marks. A variable is the **literal text** `{{name}}`, drawn with a
 * presentational chip over it - the stored document keeps the text exactly as
 * typed, and nothing here inserts a variable for the officer.
 *
 * The plain-text alternative is the server's: it is written from the body
 * unless the officer edits it, and **Regenerate** gives the generation back
 * (FR-61, AC-72).
 */
export interface EmailContentPaneProps {
  /** The email payload the draft carries, or null when it carries none. */
  readonly body: EmailBody | null;
  /** The pane is read-only while the slot inherits the kind's message. */
  readonly readOnly: boolean;
  readonly onChange: (body: EmailBody) => void;
}

/** An empty TipTap document: one empty paragraph. */
const EMPTY_DOCUMENT = { type: 'doc', content: [{ type: 'paragraph' }] };

/** The email a fresh draft starts from: an empty subject, an empty document. */
function emptyEmail(): EmailBody {
  return { subject: '', body: EMPTY_DOCUMENT, bodyText: '', bodyTextGenerated: true };
}

/** The toolbar's one checked group: every formatting control shares it. */
const FORMAT_GROUP = 'format';

/** What the toolbar reads: the marks at the caret and whether history can move. */
interface EditorFormatState {
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly strike: boolean;
  readonly heading2: boolean;
  readonly heading3: boolean;
  readonly bulletList: boolean;
  readonly orderedList: boolean;
  readonly link: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

/** There is no editor to read: nothing is active and the history cannot move. */
const NO_EDITOR_FORMAT: EditorFormatState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  heading2: false,
  heading3: false,
  bulletList: false,
  orderedList: false,
  link: false,
  canUndo: false,
  canRedo: false,
};

/**
 * The toolbar's state, read from the editor.
 *
 * There is not always an editor to read. `useEditor` has no instance before one
 * is created (and its SSR snapshot is `null`), and a torn-down instance is not
 * an absent one: `destroy()` nulls the command manager, so `commands` throws
 * and `can()` answers from a fallback. Both mean "no editor", which is the empty
 * state here - never a formatting fact about a document nobody is editing.
 */
function readFormatState(editor: Editor | null): EditorFormatState {
  if (!editor || editor.isDestroyed) return NO_EDITOR_FORMAT;

  return {
    bold: editor.isActive('bold'),
    italic: editor.isActive('italic'),
    underline: editor.isActive('underline'),
    strike: editor.isActive('strike'),
    heading2: editor.isActive('heading', { level: 2 }),
    heading3: editor.isActive('heading', { level: 3 }),
    bulletList: editor.isActive('bulletList'),
    orderedList: editor.isActive('orderedList'),
    link: editor.isActive('link'),
    canUndo: editor.can().undo() ?? false,
    canRedo: editor.can().redo() ?? false,
  };
}

/** One formatting control on the toolbar: a toggle that shows its own state. */
function FormatToggle({
  label,
  value,
  icon,
  disabled,
  onToggle,
  buttonRef,
}: {
  readonly label: string;
  readonly value: string;
  readonly icon: ReactElement;
  readonly disabled: boolean;
  readonly onToggle: () => void;
  readonly buttonRef?: Ref<HTMLAnchorElement | HTMLButtonElement>;
}) {
  return (
    <ToolbarToggleButton
      ref={buttonRef}
      name={FORMAT_GROUP}
      value={value}
      icon={icon}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
    />
  );
}

export function EmailContentPane({ body, readOnly, onChange }: EmailContentPaneProps) {
  const styles = useEmailContentPaneStyles();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkAnchor, setLinkAnchor] = useState<HTMLAnchorElement | HTMLButtonElement | null>(null);

  // The editor is created once, so its update handler must read the **latest**
  // draft rather than the one it closed over: the officer's subject and
  // alternative arrive through props while the editor keeps its own instance.
  const latest = useRef<EmailBody | null>(body);
  useEffect(() => {
    latest.current = body;
  }, [body]);

  // The extension set is built once: a fresh array on every render would make
  // `useEditor` re-apply its options on every render of the pane.
  const extensions = useMemo(
    () => emailEditorExtensions({ chipClassName: styles.variableChip }),
    [styles.variableChip],
  );

  const editor = useEditor({
    extensions,
    content: (body?.body as Record<string, unknown> | null | undefined) ?? EMPTY_DOCUMENT,
    editable: !readOnly,
    editorProps: emailEditorProps,
    onUpdate: ({ editor: updated }) => {
      onChange({ ...(latest.current ?? emptyEmail()), body: updated.getJSON() });
    },
  });

  // A different document (a slot switch, or the officer switching between
  // Inherits and Own) replaces the editor's content through the command
  // rather than through a remount, so the caret and the undo stack survive.
  // The update is not emitted: the document is already the draft's.
  const serialized = JSON.stringify(body?.body ?? null);
  useEffect(() => {
    // A torn-down instance keeps no command manager, so `commands` throws; the
    // replacement the hook creates on the next tick starts from this same body.
    if (!editor || editor.isDestroyed) return;
    if (JSON.stringify(editor.getJSON()) === serialized) return;
    editor.commands.setContent(
      (body?.body as Record<string, unknown> | null | undefined) ?? EMPTY_DOCUMENT,
      { emitUpdate: false },
    );
  }, [editor, serialized, body?.body]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => readFormatState(current),
  });

  // The toolbar's pressed state is the editor's, not the toolbar's: the editor
  // knows which mark the caret is in, and the toolbar only shows it.
  const activeFormats = useMemo(() => {
    const active: string[] = [];
    if (state.bold) active.push('bold');
    if (state.italic) active.push('italic');
    if (state.underline) active.push('underline');
    if (state.strike) active.push('strike');
    if (state.heading2) active.push('heading2');
    if (state.heading3) active.push('heading3');
    if (state.bulletList) active.push('bulletList');
    if (state.orderedList) active.push('orderedList');
    if (state.link) active.push('link');
    return active;
  }, [state]);

  function update(patch: Partial<EmailBody>): void {
    onChange({ ...(latest.current ?? emptyEmail()), ...patch });
  }

  function openLink(): void {
    setLinkUrl((editor?.getAttributes('link').href as string | undefined) ?? '');
    setLinkError(null);
    setLinkOpen(true);
  }

  function applyLink(): void {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('A link needs an address.');
      return;
    }
    if (!isAllowedNotificationLink(trimmed)) {
      setLinkError('A link must be an https:// address or a mailto: address.');
      return;
    }
    setLinkError(null);
    editor?.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    setLinkOpen(false);
    setLinkUrl('');
  }

  function removeLink(): void {
    editor?.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkOpen(false);
    setLinkUrl('');
    setLinkError(null);
  }

  const generated = body?.bodyTextGenerated ?? true;
  const alternative = body?.bodyText ?? '';

  return (
    <div className={styles.paneFields}>
      <Field label="Subject" required>
        <Input
          value={body?.subject ?? ''}
          disabled={readOnly}
          maxLength={200}
          onChange={(_, data) => update({ subject: data.value })}
        />
      </Field>

      <div className={styles.editorBlock}>
        <Text className={styles.paneLabel}>Body</Text>
        <Toolbar
          size="small"
          aria-label="Body formatting"
          className={styles.editorToolbar}
          checkedValues={{ [FORMAT_GROUP]: activeFormats }}
        >
          <FormatToggle
            label="Bold"
            value="bold"
            icon={<TextBoldRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleBold().run()}
          />
          <FormatToggle
            label="Italic"
            value="italic"
            icon={<TextItalicRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleItalic().run()}
          />
          <FormatToggle
            label="Underline"
            value="underline"
            icon={<TextUnderlineRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleUnderline().run()}
          />
          <FormatToggle
            label="Strikethrough"
            value="strike"
            icon={<TextStrikethroughRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleStrike().run()}
          />
          <ToolbarDivider />
          <FormatToggle
            label="Heading 2"
            value="heading2"
            icon={<TextHeader2Regular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <FormatToggle
            label="Heading 3"
            value="heading3"
            icon={<TextHeader3Regular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          />
          <ToolbarDivider />
          <FormatToggle
            label="Bulleted list"
            value="bulletList"
            icon={<TextBulletListLtrRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleBulletList().run()}
          />
          <FormatToggle
            label="Numbered list"
            value="orderedList"
            icon={<TextNumberListLtrRegular />}
            disabled={readOnly}
            onToggle={() => editor?.chain().focus().toggleOrderedList().run()}
          />
          <ToolbarDivider />
          <FormatToggle
            label="Link"
            value="link"
            icon={<LinkRegular />}
            disabled={readOnly}
            onToggle={openLink}
            buttonRef={setLinkAnchor}
          />
          <ToolbarDivider />
          <ToolbarButton
            icon={<ArrowUndoRegular />}
            aria-label="Undo"
            disabled={readOnly || !state.canUndo}
            onClick={() => editor?.chain().undo().run()}
          />
          <ToolbarButton
            icon={<ArrowRedoRegular />}
            aria-label="Redo"
            disabled={readOnly || !state.canRedo}
            onClick={() => editor?.chain().redo().run()}
          />
        </Toolbar>
        <div className={styles.editorSurface}>
          <EditorContent editor={editor} className={styles.editorContent} />
        </div>
        <Text size={200} className={styles.muted}>
          A variable is typed into the body as {'{{name}}'} - the reference lists the names, and
          nothing inserts one for you. A pasted or dropped picture is refused: the flier is the
          image.
        </Text>
      </div>

      <Popover
        open={linkOpen}
        onOpenChange={(_, data) => setLinkOpen(data.open)}
        positioning={
          linkAnchor ? { target: linkAnchor, position: 'below', align: 'start' } : undefined
        }
      >
        <PopoverSurface className={styles.linkPopover}>
          <Field
            label="Link address"
            validationState={linkError ? 'error' : 'none'}
            validationMessage={linkError ?? undefined}
          >
            <Input
              value={linkUrl}
              placeholder="https://example.org"
              onChange={(_, data) => {
                setLinkUrl(data.value);
                setLinkError(null);
              }}
            />
          </Field>
          <div className={styles.paneActions}>
            <Button appearance="primary" size="small" onClick={applyLink}>
              Apply
            </Button>
            <Button appearance="secondary" size="small" onClick={removeLink}>
              Remove
            </Button>
          </div>
        </PopoverSurface>
      </Popover>

      <Field
        label="Plain-text alternative"
        hint={
          generated
            ? 'Generated from the body when you save. Edit it to write your own.'
            : 'Your own wording, saved as written.'
        }
      >
        <Textarea
          value={alternative}
          readOnly={generated}
          disabled={readOnly}
          rows={5}
          onChange={(_, data) => update({ bodyText: data.value, bodyTextGenerated: false })}
        />
      </Field>
      <div className={styles.paneActions}>
        {generated ? (
          <Button
            size="small"
            disabled={readOnly}
            onClick={() => update({ bodyTextGenerated: false })}
          >
            Edit the alternative
          </Button>
        ) : null}
        <Button
          size="small"
          disabled={readOnly}
          onClick={() => update({ bodyTextGenerated: true })}
        >
          Regenerate
        </Button>
      </div>
    </div>
  );
}
