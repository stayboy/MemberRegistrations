import { render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { EmailBody } from '../format/notification-payloads';
import { EmailContentPane } from './EmailContentPane';

/**
 * The Email pane (FR-61, FR-68, N-7).
 *
 * This is the slot wizard's only email surface, mounted lazily inside a Suspense
 * boundary on a tab switch, and it crashed the whole route: the editor hook has
 * no instance before one exists and keeps a torn-down one after a remount, and
 * the toolbar read its formatting off that absent/destroyed editor. The tests
 * here pin the pane's own contract - what it draws, that a draft change on the
 * outside reaches the document, that it draws with no editor instance at all,
 * and that it can go away and come back without throwing.
 */

const BODY: EmailBody = {
  subject: 'Sunday service',
  body: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Join us at 09:00.' }] }],
  },
  bodyText: 'Join us at 09:00.',
  bodyTextGenerated: true,
};

const OTHER_BODY: EmailBody = {
  ...BODY,
  subject: 'Midweek study',
  body: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Wednesday at 19:00.' }] }],
  },
  bodyText: 'Wednesday at 19:00.',
};

/** A panel that owns the body, the way the wizard's draft does. */
function Harness({
  initial = BODY,
  readOnly = false,
  onChange = () => undefined,
}: {
  readonly initial?: EmailBody | null;
  readonly readOnly?: boolean;
  readonly onChange?: (body: EmailBody) => void;
}) {
  const [body, setBody] = useState<EmailBody | null>(initial);
  return (
    <>
      <EmailContentPane
        body={body}
        readOnly={readOnly}
        onChange={(next) => {
          setBody(next);
          onChange(next);
        }}
      />
      <button type="button" onClick={() => setBody(OTHER_BODY)}>
        Replace the draft body
      </button>
    </>
  );
}

/** The writing surface, which is the editor's own element, not a text box. */
function editorSurface(): HTMLElement | null {
  return document.querySelector('.ProseMirror');
}

describe('the email pane', () => {
  it('draws the body it was handed under the formatting toolbar', async () => {
    render(<Harness />);

    expect(screen.getByRole('toolbar', { name: 'Body formatting' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Sunday service');
    await waitFor(() => expect(editorSurface()).toHaveTextContent('Join us at 09:00.'));
    // The plain-text alternative is the server's while the flag says so.
    expect(screen.getByRole('textbox', { name: 'Plain-text alternative' })).toHaveAttribute(
      'readonly',
    );
  });

  it('replaces the document when the draft carries a different body', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await waitFor(() => expect(editorSurface()).toHaveTextContent('Join us at 09:00.'));

    // Mounting the pane makes the editor editable, which TipTap reports as an
    // update of the body it already holds. The document swap below must add no
    // emission of its own - the draft is already the source of the document.
    const emittedOnMount = onChange.mock.calls.length;

    screen.getByRole('button', { name: 'Replace the draft body' }).click();

    await waitFor(() => expect(editorSurface()).toHaveTextContent('Wednesday at 19:00.'));
    expect(editorSurface()).not.toHaveTextContent('Join us at 09:00.');
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Midweek study');
    expect(onChange).toHaveBeenCalledTimes(emittedOnMount);
  });

  it('draws its toolbar with no editor instance to read', () => {
    // A static render hands the toolbar hook no editor (its snapshot is `null`
    // there), which is the shape that crashed the route: the toolbar read the
    // absent instance instead of treating it as "nothing is active".
    const markup = renderToStaticMarkup(
      <EmailContentPane body={BODY} readOnly={false} onChange={() => undefined} />,
    );

    expect(markup).toContain('Body formatting');
    expect(markup).toContain('Sunday service');
  });

  it('goes away and comes back without throwing', async () => {
    const errors = vi.spyOn(console, 'error');
    const first = render(<Harness />);
    await waitFor(() => expect(editorSurface()).toHaveTextContent('Join us at 09:00.'));

    // The wizard unmounts the pane when the officer leaves the Email tab and
    // mounts a fresh one on the way back. The editor is torn down a tick after
    // that unmount, so the two cycles are allowed to overlap.
    first.unmount();
    const second = render(<Harness />);

    await waitFor(() => expect(editorSurface()).toHaveTextContent('Join us at 09:00.'));
    expect(screen.getByRole('toolbar', { name: 'Body formatting' })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();

    second.unmount();
    await waitFor(() => expect(errors).not.toHaveBeenCalled());
  });
});
