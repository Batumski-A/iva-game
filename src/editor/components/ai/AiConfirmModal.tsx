import { Button, Code, Group, Modal, ScrollArea, Stack, Text } from '@mantine/core'

export function AiConfirmModal(props: {
  opened: boolean
  title: string
  promptText: string
  estimatedCostText?: string
  onCancel: () => void
  onConfirm: () => void
  confirmLabel?: string
}) {
  return (
    <Modal opened={props.opened} onClose={props.onCancel} title={props.title} size="lg">
      <Stack gap="xs">
        <Text size="sm">
          Send prompt to AI to generate assets?{' '}
          <Text span c="dimmed">
            Estimated cost: {props.estimatedCostText ?? 'N/A'}
          </Text>
        </Text>

        <ScrollArea h={260} type="auto">
          <Code block style={{ whiteSpace: 'pre-wrap' }}>
            {props.promptText}
          </Code>
        </ScrollArea>

        <Group justify="flex-end">
          <Button variant="default" onClick={props.onCancel}>
            Cancel
          </Button>
          <Button onClick={props.onConfirm}>{props.confirmLabel ?? 'Confirm & Generate'}</Button>
        </Group>
      </Stack>
    </Modal>
  )
}


