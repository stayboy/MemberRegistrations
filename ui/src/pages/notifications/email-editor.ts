import { Extension, Node, mergeAttributes } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/**
 * The email editor's extension set, configured down to the **closed set** the
 * server's validator accepts (N-7, FR-70):
 *
 * - nodes `doc`, `paragraph`, `heading`, `text`, `hardBreak`, `bulletList`,
 *   `orderedList`, `listItem` - nothing else;
 * - marks `bold`, `italic`, `underline`, `strike`, `link`;
 * - heading levels 2 and 3 only;
 * - link targets `https:` and `mailto:` only.
 *
 * `code`, `codeBlock`, `blockquote` and `horizontalRule` ship with StarterKit
 * and are switched off here, because the server refuses every one of them.
 */

/** The link targets the editor may produce (N-7): `https:` and `mailto:` only. */
export function isAllowedNotificationLink(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed);
}

/**
 * A stored `image` node, kept so a body saved before the flier carried the
 * poster still round-trips (the server's validator still accepts `image` for
 * stored content until the census runs).
 *
 * It is **preservation only**: no command inserts it, its HTML rule is empty so
 * a pasted image cannot create one, and the drop handler refuses an image
 * file. The officer's way to put a picture in an email is the flier.
 */
const StoredImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: false,
  addAttributes() {
    return { src: { default: null } };
  },
  // No HTML rule: a pasted or dropped image never becomes a node.
  parseHTML() {
    return [];
  },
  renderHTML({ node }) {
    return ['img', mergeAttributes({ src: node.attrs.src ?? '' })];
  },
});

/** The literal `{{name}}` text an officer types (N-7). */
const VARIABLE_TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*\}\}/g;

/**
 * The presentational chip over a typed `{{name}}`.
 *
 * It is a **decoration**, never a node or a mark, so the stored document keeps
 * the literal text and the server reads exactly what the officer typed
 * (N-7: "the stored form is the literal `{{name}}` text").
 */
const VariableChip = Extension.create({
  name: 'notificationVariableChip',
  addOptions() {
    return { className: '' };
  },
  addProseMirrorPlugins() {
    const className = this.options.className;
    return [
      new Plugin({
        key: new PluginKey('notificationVariableChip'),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;
              const text = node.text;
              VARIABLE_TOKEN.lastIndex = 0;
              let match = VARIABLE_TOKEN.exec(text);
              while (match !== null) {
                const from = pos + match.index;
                decorations.push(
                  Decoration.inline(from, from + match[0].length, {
                    class: className,
                    'data-notification-variable': match[1] ?? '',
                  }),
                );
                match = VARIABLE_TOKEN.exec(text);
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});

export interface EmailEditorExtensionOptions {
  /** The chip's class name, from the editor's styles. */
  readonly chipClassName: string;
}

/** Whether a transfer carries an image file. */
function carriesImage(files: FileList | null | undefined): boolean {
  if (!files) return false;
  for (const file of Array.from(files)) {
    if (file.type.startsWith('image/')) return true;
  }
  return false;
}

/**
 * The editor's own props, refusing an image outright (N-7).
 *
 * The closed set has no image node, so a pasted or dropped picture would
 * either vanish silently or break the document. Refusing it is the honest
 * answer, and the flier is the officer's way to put a picture in a message.
 */
export const emailEditorProps = {
  /** Refuse a paste that carries an image. */
  handlePaste: (_view: unknown, event: ClipboardEvent): boolean =>
    carriesImage(event.clipboardData?.files),
  /** Refuse a drop that carries an image. */
  handleDrop: (_view: unknown, event: DragEvent): boolean =>
    carriesImage(event.dataTransfer?.files),
};

/** The extension set the email pane mounts. */
export function emailEditorExtensions({ chipClassName }: EmailEditorExtensionOptions) {
  return [
    StarterKit.configure({
      // The server refuses every one of these (N-7).
      code: false,
      codeBlock: false,
      blockquote: false,
      horizontalRule: false,
      // Only the levels the server accepts.
      heading: { levels: [2, 3] },
      link: {
        openOnClick: false,
        autolink: false,
        linkOnPaste: false,
        isAllowedUri: (url: string) => isAllowedNotificationLink(url),
        shouldAutoLink: (url: string) => isAllowedNotificationLink(url),
        HTMLAttributes: { rel: 'noopener noreferrer' },
      },
    }),
    StoredImage,
    VariableChip.configure({ className: chipClassName }),
  ];
}
