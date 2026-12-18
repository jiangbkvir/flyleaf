import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminNote, AdminNotesSnapshot } from '@/types'

const accountState = vi.hoisted(() => ({
  value: { user: null } as Record<string, unknown>,
}))

const notesApi = vi.hoisted(() => ({
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const notesCache = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
}))

const toastMocks = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
}))

vi.mock('@/store/account-store', () => ({
  useAccount: () => accountState.value,
}))
vi.mock('@/lib/api/admin-notes', () => ({
  getAdminNotes: notesApi.get,
  createAdminNote: notesApi.create,
  updateAdminNote: notesApi.update,
  deleteAdminNote: notesApi.remove,
}))
vi.mock('@/lib/storage/admin-notes-cache', () => ({
  getAdminNotesCache: notesCache.get,
  setAdminNotesCache: notesCache.set,
}))
vi.mock('@/lib/platform/runtime', () => ({
  STATIC_MODE: false,
}))
vi.mock('@/lib/api/cloud', () => ({
  ApiError: class ApiError extends Error {
    status: number
    code: string
    payload: unknown

    constructor(status: number, message: string, code = 'request_failed', payload?: unknown) {
      super(message)
      this.name = 'ApiError'
      this.status = status
      this.code = code
      this.payload = payload
    }
  },
}))
vi.mock('sonner', () => ({ toast: toastMocks }))

import { ApiError } from '@/lib/api/cloud'
import { AdminNotesEntry } from '@/features/admin-notes'

const adminUser = {
  id: 'admin-1',
  email: 'admin@example.com',
  displayName: '管理员',
  createdAt: 1,
  isAdmin: true,
}

const regularUser = {
  id: 'user-1',
  email: 'user@example.com',
  displayName: '普通用户',
  createdAt: 1,
  isAdmin: false,
}

function note(
  id: string,
  title: string,
  body = `正文 ${id}`,
  version = 1,
): AdminNote {
  return {
    id,
    title,
    body,
    version,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
  }
}

function snapshot(revision: number, notes: AdminNote[]): AdminNotesSnapshot {
  return { notes, revision }
}

function setAccount(user: unknown) {
  accountState.value = { user }
}

async function openBoard(user: unknown) {
  setAccount(user)
  const interaction = userEvent.setup()
  render(<AdminNotesEntry />)
  const entry = screen.getByRole('button', { name: '打开管理员留言板' })
  expect(entry).toHaveAttribute('aria-haspopup', 'dialog')
  await interaction.click(entry)
  await screen.findByRole('dialog', { name: '管理员留言板' })
  return interaction
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

beforeEach(() => {
  vi.clearAllMocks()
  notesCache.get.mockResolvedValue(null)
  notesCache.set.mockResolvedValue(undefined)
  notesApi.get.mockResolvedValue(snapshot(0, []))
  accountState.value = { user: null }
})

afterEach(() => {
  cleanup()
})

describe('管理员留言板界面', () => {
  it.each([
    ['匿名访客', null],
    ['普通用户', regularUser],
  ])('%s只能查看留言，不显示管理操作', async (_, user) => {
    notesApi.get.mockResolvedValue(
      snapshot(1, [note('note-1', '例行维护', '周六凌晨进行维护。')]),
    )

    await openBoard(user)

    expect(await screen.findByText('例行维护')).toBeInTheDocument()
    expect(screen.getByText('周六凌晨进行维护。')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '新建留言' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '编辑留言「例行维护」' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '删除留言「例行维护」' }),
    ).not.toBeInTheDocument()
  })

  it('管理员可以发布第一条留言', async () => {
    const created = note('note-created', '本周公告', '周五晚十点更新。')
    notesApi.create.mockResolvedValue({ note: created, revision: 1 })
    const interaction = await openBoard(adminUser)

    expect(await screen.findByText('留言板还是空白')).toBeInTheDocument()
    await interaction.click(screen.getByRole('button', { name: '新建留言' }))
    const editor = await screen.findByRole('dialog', { name: '新建留言' })
    await interaction.type(within(editor).getByLabelText('标题'), '  本周公告  ')
    await interaction.type(
      within(editor).getByLabelText('正文'),
      '周五晚十点更新。',
    )
    await interaction.click(within(editor).getByRole('button', { name: '贴到留言板' }))

    await waitFor(() => {
      expect(notesApi.create).toHaveBeenCalledWith({
        title: '本周公告',
        body: '周五晚十点更新。',
      })
    })
    expect(await screen.findByText('本周公告')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: '新建留言' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '编辑留言「本周公告」' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '删除留言「本周公告」' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(notesCache.set).toHaveBeenCalled()
    })
  })

  it('缓存内容先展示，网络刷新完成后再替换', async () => {
    const network = deferred<AdminNotesSnapshot>()
    notesCache.get.mockResolvedValue({
      schemaVersion: 1,
      notes: [note('cached', '缓存公告', '这是上次看到的内容。')],
      revision: 1,
      fetchedAt: 1_700_000_000_000,
    })
    notesApi.get.mockReturnValue(network.promise)

    await openBoard(null)

    expect(await screen.findByText('缓存公告')).toBeInTheDocument()
    expect(screen.getByText('这是上次看到的内容。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '正在刷新留言' })).toBeDisabled()
    expect(notesApi.get).toHaveBeenCalledOnce()

    network.resolve(snapshot(2, [note('latest', '最新公告', '网络内容已更新。')]))
    expect(await screen.findByText('最新公告')).toBeInTheDocument()
    expect(screen.queryByText('缓存公告')).not.toBeInTheDocument()
    expect(screen.getByText('网络内容已更新。')).toBeInTheDocument()
  })

  it('管理员编辑留言后提交最新版本', async () => {
    notesApi.get.mockResolvedValue(
      snapshot(1, [note('note-1', '维护通知', '旧正文', 1)]),
    )
    const updated = note('note-1', '更新后的标题', '更新后的正文', 2)
    notesApi.update.mockResolvedValue({ note: updated, revision: 2 })
    const interaction = await openBoard(adminUser)

    expect(await screen.findByText('维护通知')).toBeInTheDocument()
    await interaction.click(
      screen.getByRole('button', { name: '编辑留言「维护通知」' }),
    )
    const editor = await screen.findByRole('dialog', { name: '编辑留言' })
    await interaction.clear(within(editor).getByLabelText('标题'))
    await interaction.type(within(editor).getByLabelText('标题'), '更新后的标题')
    await interaction.clear(within(editor).getByLabelText('正文'))
    await interaction.type(within(editor).getByLabelText('正文'), '更新后的正文')
    await interaction.click(within(editor).getByRole('button', { name: '保存修改' }))

    await waitFor(() => {
      expect(notesApi.update).toHaveBeenCalledWith('note-1', {
        title: '更新后的标题',
        body: '更新后的正文',
        version: 1,
      })
    })
    expect(await screen.findByText('更新后的标题')).toBeInTheDocument()
    expect(screen.getByText('更新后的正文')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: '编辑留言' })).not.toBeInTheDocument()
  })

  it('保存冲突后刷新最新内容，并保留不可再次提交的草稿', async () => {
    const original = note('note-1', '维护通知', '旧正文', 1)
    const latest = note('note-1', '版本已更新', '其他设备保存的正文', 2)
    notesApi.get
      .mockResolvedValueOnce(snapshot(1, [original]))
      .mockResolvedValueOnce(snapshot(2, [latest]))
    notesApi.update.mockRejectedValue(
      new ApiError(409, '版本冲突', 'version_conflict'),
    )
    const interaction = await openBoard(adminUser)

    expect(await screen.findByText('维护通知')).toBeInTheDocument()
    await interaction.click(
      screen.getByRole('button', { name: '编辑留言「维护通知」' }),
    )
    const editor = await screen.findByRole('dialog', { name: '编辑留言' })
    const body = within(editor).getByLabelText('正文')
    await interaction.clear(body)
    await interaction.type(body, '这是尚未保存的草稿')
    await interaction.click(within(editor).getByRole('button', { name: '保存修改' }))

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith(
        '留言已在其他设备更新，正在刷新最新内容',
      )
      expect(notesApi.get).toHaveBeenCalledTimes(2)
    })
    expect(await screen.findByText('版本已更新')).toBeInTheDocument()
    expect(screen.getByText('其他设备保存的正文')).toBeInTheDocument()
    expect(body).toHaveValue('这是尚未保存的草稿')
    expect(body).toBeDisabled()
    expect(within(editor).getByRole('button', { name: '保存修改' })).toBeDisabled()
    expect(
      within(editor).getByText(/请关闭弹窗并重新打开最新版本后再编辑/),
    ).toBeInTheDocument()
  })
})
