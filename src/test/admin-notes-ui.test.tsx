import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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
  style?: AdminNote['style'],
): AdminNote {
  return {
    id,
    title,
    body,
    version,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    ...(style ? { style } : {}),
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

function stickyElement(noteId: string) {
  const element = document.querySelector<HTMLElement>(
    `[data-admin-note-id="${noteId}"]`,
  )
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function dragSticky(element: HTMLElement, deltaX: number, deltaY: number) {
  fireEvent.pointerDown(element, {
    pointerId: 1,
    button: 0,
    clientX: 100,
    clientY: 100,
  })
  fireEvent.pointerMove(element, {
    pointerId: 1,
    clientX: 100 + deltaX,
    clientY: 100 + deltaY,
  })
  fireEvent.pointerUp(element, {
    pointerId: 1,
    clientX: 100 + deltaX,
    clientY: 100 + deltaY,
  })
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
  ])('%s直接查看整块黑板且没有管理操作', async (_, user) => {
    notesApi.get.mockResolvedValue(
      snapshot(1, [
        note('note-1', '例行维护', '周六凌晨进行维护。', 1, {
          color: '#ffe98a',
          fontSize: 16,
          x: 0.25,
          y: 0.25,
          rotation: 0,
        }),
      ]),
    )

    await openBoard(user)

    expect(await screen.findByText('例行维护')).toBeInTheDocument()
    expect(screen.getByText('周六凌晨进行维护。')).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: '便利贴黑板区' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('仅管理员可贴便利贴')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '贴到黑板' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('便利贴内容')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('字号')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '编辑留言「例行维护」' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '删除留言「例行维护」' }),
    ).not.toBeInTheDocument()

    const sticky = stickyElement('note-1')
    dragSticky(sticky, 98, 118)

    expect(sticky.style.left).toBe('196px')
    expect(sticky.style.top).toBe('236px')
    expect(notesApi.update).not.toHaveBeenCalled()
  })

  it('管理员通过编辑台发布随机位置与样式的便利贴', async () => {
    notesApi.create.mockImplementation(async (input) => ({
      note: note('note-created', input.title, input.body, 1, input.style),
      revision: 1,
    }))
    const interaction = await openBoard(adminUser)

    expect(
      await screen.findByText('点选左侧『贴到黑板』即可开始'),
    ).toBeInTheDocument()
    expect(screen.getByText('新增便利贴')).toBeInTheDocument()

    await interaction.click(screen.getByRole('button', { name: '贴到黑板' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      '先写点内容，再贴到黑板上。',
    )
    expect(notesApi.create).not.toHaveBeenCalled()

    await interaction.click(screen.getByRole('button', { name: '颜色 #9ad0ff' }))
    fireEvent.change(screen.getByLabelText('字号'), { target: { value: '22' } })
    expect(screen.getByText('22px')).toBeInTheDocument()
    const textarea = screen.getByLabelText('便利贴内容')
    await interaction.type(textarea, '周五晚十点更新。')
    await interaction.click(screen.getByRole('button', { name: '贴到黑板' }))

    await waitFor(() => {
      expect(notesApi.create).toHaveBeenCalledOnce()
    })
    const input = notesApi.create.mock.calls[0][0]
    expect(input.title).toBe('周五晚十点更新。')
    expect(input.body).toBe('周五晚十点更新。')
    expect(input.style.color).toBe('#9ad0ff')
    expect(input.style.fontSize).toBe(22)
    expect(input.style.x).toBeGreaterThanOrEqual(0)
    expect(input.style.x).toBeLessThanOrEqual(1)
    expect(input.style.y).toBeGreaterThanOrEqual(0)
    expect(input.style.y).toBeLessThanOrEqual(1)
    expect(input.style.rotation).toBeGreaterThanOrEqual(-3)
    expect(input.style.rotation).toBeLessThanOrEqual(3)
    expect(await screen.findByText('周五晚十点更新。')).toBeInTheDocument()
    expect(textarea).toHaveValue('')
    expect(
      screen.getByRole('button', { name: '编辑留言「周五晚十点更新。」' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '删除留言「周五晚十点更新。」' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(notesCache.set).toHaveBeenCalled()
    })
  })

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['⌘', { metaKey: true }],
  ])('管理员按 %s + Enter 快速贴便利贴', async (_, modifier) => {
    notesApi.create.mockImplementation(async (input) => ({
      note: note('note-shortcut', input.title, input.body, 1, input.style),
      revision: 1,
    }))
    const interaction = await openBoard(adminUser)
    const textarea = screen.getByLabelText('便利贴内容')
    await interaction.type(textarea, '快捷键公告')

    fireEvent.keyDown(textarea, { key: 'Enter', ...modifier })

    await waitFor(() => {
      expect(notesApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '快捷键公告',
          body: '快捷键公告',
          style: expect.objectContaining({
            color: '#ffe98a',
            fontSize: 16,
          }),
        }),
      )
    })
  })

  it('管理员拖动便利贴后仅提交坐标', async () => {
    const original = note('note-1', '拖拽公告', '拖动我调整位置。', 1, {
      color: '#ffe98a',
      fontSize: 16,
      x: 0.25,
      y: 0.25,
      rotation: 0,
    })
    const moved = note('note-1', '拖拽公告', '拖动我调整位置。', 2, {
      color: '#ffe98a',
      fontSize: 16,
      x: 0.5,
      y: 0.5,
      rotation: 0,
    })
    notesApi.get.mockResolvedValue(snapshot(1, [original]))
    notesApi.update.mockResolvedValue({ note: moved, revision: 2 })
    await openBoard(adminUser)

    expect(await screen.findByText('拖拽公告')).toBeInTheDocument()
    const sticky = stickyElement('note-1')
    dragSticky(sticky, 98, 118)

    await waitFor(() => {
      expect(notesApi.update).toHaveBeenCalledWith('note-1', {
        style: { x: 0.5, y: 0.5 },
        version: 1,
      })
    })
    expect(sticky.style.left).toBe('196px')
    expect(sticky.style.top).toBe('236px')
  })

  it('拖动便利贴遇到版本冲突时自动刷新后重试', async () => {
    const original = note('note-1', '拖拽公告', '拖动我调整位置。', 1, {
      color: '#ffe98a',
      fontSize: 16,
      x: 0.25,
      y: 0.25,
      rotation: 0,
    })
    const latest = note('note-1', '拖拽公告', '拖动我调整位置。', 2, {
      color: '#ffe98a',
      fontSize: 16,
      x: 0.3,
      y: 0.3,
      rotation: 0,
    })
    const moved = note('note-1', '拖拽公告', '拖动我调整位置。', 3, {
      color: '#ffe98a',
      fontSize: 16,
      x: 0.5,
      y: 0.5,
      rotation: 0,
    })
    notesApi.get
      .mockResolvedValueOnce(snapshot(1, [original]))
      .mockResolvedValueOnce(snapshot(2, [latest]))
    notesCache.get.mockResolvedValue({
      schemaVersion: 1,
      notes: [
        note('note-1', '缓存旧公告', '缓存中的旧内容。', 9, {
          color: '#ffe98a',
          fontSize: 16,
          x: 0.8,
          y: 0.8,
          rotation: 0,
        }),
      ],
      revision: 30,
      fetchedAt: 1_700_000_000_000,
    })
    notesApi.update
      .mockRejectedValueOnce(
        new ApiError(409, '版本冲突', 'version_conflict'),
      )
      .mockResolvedValueOnce({ note: moved, revision: 3 })
    await openBoard(adminUser)

    expect(await screen.findByText('拖拽公告')).toBeInTheDocument()
    expect(screen.queryByText('缓存旧公告')).not.toBeInTheDocument()
    dragSticky(stickyElement('note-1'), 98, 118)

    await waitFor(() => {
      expect(notesApi.update).toHaveBeenCalledTimes(2)
    })
    expect(notesApi.update).toHaveBeenNthCalledWith(1, 'note-1', {
      style: { x: 0.5, y: 0.5 },
      version: 1,
    })
    expect(notesApi.update).toHaveBeenNthCalledWith(2, 'note-1', {
      style: { x: 0.5, y: 0.5 },
      version: 2,
    })
    expect(toastMocks.error).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('管理员删除留言后立即移除并刷新黑板', async () => {
    const original = note('note-1', '待删除公告', '删除后不应继续显示。')
    const refreshed = deferred<AdminNotesSnapshot>()
    notesApi.get
      .mockResolvedValueOnce(snapshot(9, [original]))
      .mockReturnValueOnce(refreshed.promise)
    notesApi.remove.mockResolvedValue({ ok: true, revision: 2 })
    const interaction = await openBoard(adminUser)

    expect(await screen.findByText('待删除公告')).toBeInTheDocument()
    await interaction.click(
      screen.getByRole('button', { name: '删除留言「待删除公告」' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: '删除这条留言？',
    })
    await interaction.click(
      within(dialog).getByRole('button', { name: '确认删除' }),
    )

    await waitFor(() => {
      expect(notesApi.remove).toHaveBeenCalledWith('note-1', 1)
      expect(
        screen.queryByRole('dialog', { name: '删除这条留言？' }),
      ).not.toBeInTheDocument()
    })
    expect(screen.queryByText('待删除公告')).not.toBeInTheDocument()
    expect(notesApi.get).toHaveBeenCalledTimes(2)

    refreshed.resolve(snapshot(10, []))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: '刷新留言' }),
      ).toBeEnabled()
    })
  })

  it('删除返回 404 时按已删除处理并刷新', async () => {
    const original = note('note-1', '早已删除', '其他设备已经删除了这条留言。')
    notesApi.get
      .mockResolvedValueOnce(snapshot(4, [original]))
      .mockResolvedValueOnce(snapshot(5, []))
    notesApi.remove.mockRejectedValue(
      new ApiError(404, '笔记不存在', 'not_found'),
    )
    const interaction = await openBoard(adminUser)

    expect(await screen.findByText('早已删除')).toBeInTheDocument()
    await interaction.click(
      screen.getByRole('button', { name: '删除留言「早已删除」' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: '删除这条留言？',
    })
    await interaction.click(
      within(dialog).getByRole('button', { name: '确认删除' }),
    )

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: '删除这条留言？' }),
      ).not.toBeInTheDocument()
      expect(notesApi.get).toHaveBeenCalledTimes(2)
    })
    expect(screen.queryByText('早已删除')).not.toBeInTheDocument()
    expect(
      screen.queryByText('这条留言不存在或已被删除'),
    ).not.toBeInTheDocument()
    expect(toastMocks.error).not.toHaveBeenCalled()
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
      expect(notesApi.get).toHaveBeenCalledTimes(2)
    })
    expect(toastMocks.error).not.toHaveBeenCalled()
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
