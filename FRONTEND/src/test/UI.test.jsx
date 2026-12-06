import { fireEvent, render, screen, waitFor, waitForElementToBeRemoved, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import DataTable from '../components/admin/DataTable.jsx'
import { Button, Drawer, DropdownMenu, Input, MenuItem, Tabs } from '../components/ui/UI.jsx'

describe('shared design-system controls', () => {
  it('associates labels, hints, and validation errors with form controls', () => {
    render(<Input label="Email" hint="Use your work address" error="Email is required" />)

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const describedIds = input.getAttribute('aria-describedby').split(' ')
    expect(describedIds).toHaveLength(2)
    describedIds.forEach((id) => expect(document.getElementById(id)).toBeInTheDocument())
  })

  it('forwards refs for form-library registration', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    function RegisteredInput() {
      const { register, handleSubmit } = useForm()
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Input label="Email" {...register('email')} />
          <Button type="submit">Submit</Button>
        </form>
      )
    }

    render(<RegisteredInput />)
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'person@example.com')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ email: 'person@example.com' }, expect.anything()))
  })

  it('uses safe button defaults and exposes loading state', () => {
    render(<Button loading>Save</Button>)

    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
  })

  it('supports arrow-key navigation and Escape in dropdown menus', async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu label="Account actions" trigger={<span>Account</span>}>
        <MenuItem>Profile</MenuItem>
        <MenuItem>Sign out</MenuItem>
      </DropdownMenu>,
    )

    const trigger = screen.getByRole('button', { name: 'Account actions' })
    await user.click(trigger)
    const items = screen.getAllByRole('menuitem')
    expect(items[0]).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(items[1]).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('traps and restores focus for the mobile drawer', async () => {
    const user = userEvent.setup()
    function DrawerHarness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open navigation</button>
          <Drawer open={open} title="Navigation" onClose={() => setOpen(false)}>
            <a href="#projects">Projects</a>
          </Drawer>
        </>
      )
    }

    render(<DrawerHarness />)
    const trigger = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument()
    expect(document.body).toHaveStyle({ overflow: 'hidden' })
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveFocus()
    await user.keyboard('{Escape}')
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body).not.toHaveStyle({ overflow: 'hidden' })
    expect(trigger).toHaveFocus()
  })

  it('renders labeled tables and supports arrow keys in tabs', () => {
    const onChange = vi.fn()
    render(
      <>
        <DataTable label="Projects" columns={[{ key: 'name', header: 'Name' }]} rows={[{ id: 'one', name: 'Sample' }]} />
        <Tabs items={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]} active="one" onChange={onChange} />
      </>,
    )

    const table = screen.getByRole('table', { name: 'Projects' })
    expect(within(table).getByRole('columnheader', { name: 'Name' })).toHaveAttribute('scope', 'col')
    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith('two')
  })
})
