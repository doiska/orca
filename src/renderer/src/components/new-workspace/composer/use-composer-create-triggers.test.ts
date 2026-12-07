// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS,
  useComposerAutoCreate
} from './use-composer-create-triggers'

type Props = Parameters<typeof useComposerAutoCreate>[0]

function setup(initial: Partial<Props> = {}) {
  const props: Props = {
    enabled: true,
    ready: false,
    handleCreate: vi.fn(async () => {}),
    isStillOpen: () => false,
    onReveal: vi.fn(),
    ...initial
  }
  const hook = renderHook((next: Props) => useComposerAutoCreate(next), { initialProps: props })
  return { props, hook }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useComposerAutoCreate', () => {
  it('creates once when ready and stays hidden after a clean handoff', async () => {
    const { props, hook } = setup()
    expect(props.handleCreate).not.toHaveBeenCalled()
    hook.rerender({ ...props, ready: true })
    hook.rerender({ ...props, ready: true, handleCreate: props.handleCreate })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS)
    })
    expect(props.handleCreate).toHaveBeenCalledTimes(1)
    expect(props.onReveal).not.toHaveBeenCalled()
  })

  it('shows the composer when it never becomes ready', async () => {
    const { props } = setup()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS)
    })
    expect(props.handleCreate).not.toHaveBeenCalled()
    expect(props.onReveal).toHaveBeenCalledTimes(1)
  })

  it('shows the composer when the submit left it open', async () => {
    const { props } = setup({ ready: true, isStillOpen: () => true })
    await act(async () => {
      await Promise.resolve()
    })
    expect(props.handleCreate).toHaveBeenCalledTimes(1)
    expect(props.onReveal).toHaveBeenCalledTimes(1)
  })

  it('does nothing once the composer is shown', async () => {
    const { props } = setup({ enabled: false, ready: true })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS)
    })
    expect(props.handleCreate).not.toHaveBeenCalled()
    expect(props.onReveal).not.toHaveBeenCalled()
  })
})
