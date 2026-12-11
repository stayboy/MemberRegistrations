import { render, screen, waitFor } from '@testing-library/react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { describe, expect, it } from 'vitest';
import { emailEditorExtensions, isAllowedNotificationLink } from './email-editor';

/**
 * The email editor's closed set (N-7, FR-70).
 *
 * The editor is the only place a notification body is written, so the tests
 * here pin what it can produce: the server's node and mark set and nothing
 * else, headings of level 2 and 3 only, a typed `{{name}}` kept as the literal
 * text the server substitutes, and a stored `image` node that still round-trips
 * for a row saved before the flier carried the poster.
 */

const SERVER_NODES = [
  'doc',
  'paragraph',
  'heading',
  'text',
  'hardBreak',
  'bulletList',
  'orderedList',
  'listItem',
  'image',
];

const SERVER_MARKS = ['bold', 'italic', 'underline', 'strike', 'link'];

const EMPTY_DOCUMENT = { type: 'doc', content: [{ type: 'paragraph' }] };

let captured: Editor | null = null;

function Harness({ content }: { readonly content?: unknown }) {
  const editor = useEditor({
    extensions: emailEditorExtensions({ chipClassName: 'chip' }),
    content: content ?? EMPTY_DOCUMENT,
    onCreate: ({ editor: created }) => {
      captured = created;
    },
  });
  return <EditorContent editor={editor} className="surface" />;
}

async function mountEditor(content?: unknown): Promise<Editor> {
  captured = null;
  render(<Harness content={content} />);
  await waitFor(() => expect(captured).not.toBeNull());
  return captured as unknown as Editor;
}

describe('the email editor', () => {
  it('keeps its schema inside the server closed set', async () => {
    const editor = await mountEditor();

    expect(Object.keys(editor.schema.nodes).sort()).toEqual([...SERVER_NODES].sort());
    expect(Object.keys(editor.schema.marks).sort()).toEqual([...SERVER_MARKS].sort());
  });

  it('offers heading levels 2 and 3 only', async () => {
    const editor = await mountEditor({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sunday service' }] }],
    });

    editor.commands.toggleHeading({ level: 1 });
    expect(editor.getJSON().content?.[0]?.type).toBe('paragraph');

    editor.commands.toggleHeading({ level: 4 });
    expect(editor.getJSON().content?.[0]?.type).toBe('paragraph');

    editor.commands.toggleHeading({ level: 2 });
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: 'heading',
      attrs: { level: 2 },
    });

    editor.commands.toggleHeading({ level: 3 });
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: 'heading',
      attrs: { level: 3 },
    });
  });

  it('keeps a typed variable as the literal text and draws it as a chip', async () => {
    const editor = await mountEditor({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello {{eventName}}' }] }],
    });

    // The stored form is the literal text, never an atom the server resolves.
    const json = editor.getJSON();
    const paragraph = json.content?.[0] as { content?: Array<{ text?: string }> } | undefined;
    expect(paragraph?.content?.[0]?.text).toBe('Hello {{eventName}}');

    // The chip is presentational: it is drawn over the text and stores nothing.
    const chip = document.querySelector('.chip');
    expect(chip?.textContent).toBe('{{eventName}}');
    expect(JSON.stringify(json)).not.toContain('chip');
  });

  it('round-trips a stored image node', async () => {
    const editor = await mountEditor({
      type: 'doc',
      content: [{ type: 'image', attrs: { src: 'https://example.org/poster.png' } }],
    });

    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: 'image',
      attrs: { src: 'https://example.org/poster.png' },
    });
  });

  it('accepts an https or a mailto link and refuses the rest', async () => {
    expect(isAllowedNotificationLink('https://example.org/church')).toBe(true);
    expect(isAllowedNotificationLink('mailto:church@example.org')).toBe(true);
    expect(isAllowedNotificationLink('http://example.org/church')).toBe(false);
    expect(isAllowedNotificationLink('/relative/path')).toBe(false);
    expect(isAllowedNotificationLink('javascript:alert(1)')).toBe(false);

    // The editor's own link rule is the same one, so a pasted or auto-linked
    // address cannot slip past the pane's check.
    const editor = await mountEditor();
    const link = editor.extensionManager.extensions.find((extension) => extension.name === 'link');
    expect(link?.options.isAllowedUri?.('https://example.org')).toBe(true);
    expect(link?.options.isAllowedUri?.('mailto:church@example.org')).toBe(true);
    expect(link?.options.isAllowedUri?.('http://example.org')).toBe(false);
  });

  it('renders the body the pane mounts', async () => {
    await mountEditor({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Join us at 09:00.' }] }],
    });

    expect(await screen.findByText('Join us at 09:00.')).toBeVisible();
  });
});
