import { Text } from '@mantine/core'
import { useEffect, useRef } from 'react'

export type ContextMenuAction = {
  label: string
  shortcut?: string
  onClick: () => void
  disabled?: boolean
  divider?: boolean
}

type ContextMenuProps = {
  opened: boolean
  onClose: () => void
  position: { x: number; y: number }
  actions: ContextMenuAction[]
}

export function ContextMenu({ opened, onClose, position, actions }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!opened) return

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [opened, onClose])

  if (!opened || actions.length === 0) return null

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 10000,
        backgroundColor: 'var(--mantine-color-dark-7)',
        border: '1px solid var(--mantine-color-dark-4)',
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        minWidth: '180px',
        padding: '4px',
      }}
    >
      {actions.map((action, idx) => {
        const showDivider = action.divider && idx > 0
        return (
          <div key={`action-${idx}`}>
            {showDivider && (
              <div
                style={{
                  height: '1px',
                  backgroundColor: 'var(--mantine-color-dark-4)',
                  margin: '4px 0',
                }}
              />
            )}
            <button
              onClick={() => {
                if (!action.disabled) {
                  action.onClick()
                  onClose()
                }
              }}
              disabled={action.disabled}
              style={{
                width: '100%',
                padding: '8px 12px',
                textAlign: 'left',
                backgroundColor: 'transparent',
                border: 'none',
                color: action.disabled ? 'var(--mantine-color-dark-3)' : 'var(--mantine-color-gray-0)',
                cursor: action.disabled ? 'not-allowed' : 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px',
                fontSize: '14px',
              }}
              onMouseEnter={(e) => {
                if (!action.disabled) {
                  e.currentTarget.style.backgroundColor = 'var(--mantine-color-dark-6)'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              <Text size="sm">{action.label}</Text>
              {action.shortcut && (
                <Text size="xs" c="dimmed" style={{ fontFamily: 'monospace' }}>
                  {action.shortcut}
                </Text>
              )}
            </button>
          </div>
        )
      })}
    </div>
  )
}

