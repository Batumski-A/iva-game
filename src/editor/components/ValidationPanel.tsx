import { Badge, Button, Group, Stack, Text, Title } from '@mantine/core'
import { useMemo } from 'react'
import { validateLevel } from '../validation/levelValidation'
import { useEditorStore } from '../state/editorStore'

export function ValidationPanel() {
  const level = useEditorStore((s) => s.level)
  const setSelectedItemId = useEditorStore((s) => s.setSelectedItemId)
  const setActiveLayerId = useEditorStore((s) => s.setActiveLayerId)

  const issues = useMemo(() => validateLevel(level), [level])

  const warnings = issues.filter((i) => i.severity === 'warning')
  const errors = issues.filter((i) => i.severity === 'error')

  const total = issues.length
  const badgeColor = errors.length > 0 ? 'red' : total > 0 ? 'yellow' : 'green'

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Title order={6}>Validation</Title>
        <Badge color={badgeColor} variant="light">
          {errors.length > 0 ? `${errors.length} err` : null}
          {errors.length > 0 && warnings.length > 0 ? ' • ' : null}
          {warnings.length > 0 ? `${warnings.length} warn` : errors.length === 0 ? 'ok' : null}
        </Badge>
      </Group>

      {total === 0 ? (
        <Text size="xs" c="dimmed">
          No warnings.
        </Text>
      ) : (
        <Stack gap={6}>
          {issues.slice(0, 40).map((i) => (
            <Group key={i.id} justify="space-between" align="flex-start" wrap="nowrap">
              <Text
                size="xs"
                c={i.severity === 'error' ? 'red' : 'yellow'}
                style={{ flex: 1 }}
              >
                {i.message}
              </Text>

              {i.itemIds?.length ? (
                <Group gap={6} wrap="nowrap">
                  {i.itemIds.slice(0, 2).map((id, idx) => (
                    <Button
                      key={id}
                      size="xs"
                      variant="light"
                      onClick={() => {
                        if (i.layerId) setActiveLayerId(i.layerId)
                        setSelectedItemId(id)
                      }}
                    >
                      {idx === 0 ? 'Select A' : 'Select B'}
                    </Button>
                  ))}
                </Group>
              ) : null}
            </Group>
          ))}

          {issues.length > 40 ? (
            <Text size="xs" c="dimmed">
              Showing first 40 warnings…
            </Text>
          ) : null}
        </Stack>
      )}
    </Stack>
  )
}


