// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RejectDialog } from './ApprovalQueues'

afterEach(cleanup)

function renderDialog(overrides: Partial<Parameters<typeof RejectDialog>[0]> = {}) {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()
  render(
    <RejectDialog
      title="Reject club request"
      targetName="Debate Society"
      description="The requester will see your reason."
      pending={false}
      error={null}
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...overrides}
    />,
  )
  return { onCancel, onConfirm }
}

describe('RejectDialog', () => {
  it('collects a trimmed reason and submits it', () => {
    const { onConfirm } = renderDialog()

    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Reason (optional)'), {
      target: { value: '  Needs a faculty advisor  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))

    expect(onConfirm).toHaveBeenCalledWith('Needs a faculty advisor')
  })

  it('closes on Escape', () => {
    const { onCancel } = renderDialog()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('shows a server error and disables actions while pending', () => {
    renderDialog({ pending: true, error: 'Decision failed' })

    expect(screen.getByRole('alert').textContent).toBe('Decision failed')
    expect((screen.getByRole('button', { name: 'Rejecting…' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })
})
