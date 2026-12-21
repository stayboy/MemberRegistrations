import { Button, makeStyles, tokens } from '@fluentui/react-components';
import { ChatRegular } from '@fluentui/react-icons';
import { useAssistant } from './AssistantProvider';

const useStyles = makeStyles({
  launcher: {
    position: 'fixed',
    right: '20px',
    bottom: '20px',
    width: '44px',
    height: '44px',
    minWidth: '44px',
    zIndex: 30,
    boxShadow: tokens.shadow8,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorBrandForeground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
});

/** The single shell launcher (Q2): one circular Fluent button, named Open Assistant. */
export function AssistantLauncher() {
  const styles = useStyles();
  const assistant = useAssistant();

  return (
    <Button
      className={styles.launcher}
      shape="circular"
      appearance="secondary"
      icon={<ChatRegular />}
      aria-label="Open Assistant"
      aria-expanded={assistant.open}
      ref={(element) => assistant.registerLauncher(element)}
      onClick={() => {
        if (assistant.open) assistant.closePanel();
        else assistant.openPanel();
      }}
    />
  );
}
