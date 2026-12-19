// @vitest-environment node
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'

const EXACT_ADMIN_ID = 'usr_6bef6f5d475d708d'
const TRIGGER_NAMES = [
  'admin_notes_revision_after_delete',
  'admin_notes_revision_after_insert',
  'admin_notes_revision_after_update',
]

function migration(name) {
  return readFileSync(
    new URL(`../migrations/${name}`, import.meta.url),
    'utf8',
  )
}

function insertUser(database, id, displayName) {
  database
    .prepare(
      `INSERT INTO users (id, email, display_name, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(id, `${id}@example.com`, displayName, 'unused', 1)
}

function createDatabase({ seedUsers = false } = {}) {
  const database = new DatabaseSync(':memory:')
  database.exec(migration('0001_init.sql'))
  if (seedUsers) {
    insertUser(database, EXACT_ADMIN_ID, '管理员')
    insertUser(database, 'usr_same_name_decoy', 'jiangbkvir')
  }
  database.exec(migration('0004_admin_notes.sql'))
  database.exec(migration('0004_admin_notes.sql'))
  database.exec(migration('0005_admin_notes_style.sql'))
  return database
}

function readRevision(database) {
  return database
    .prepare('SELECT revision FROM admin_notes_meta WHERE id = 1')
    .get().revision
}

function readTriggerNames(database) {
  return database
    .prepare(
      `SELECT name
         FROM sqlite_master
        WHERE type = 'trigger'
          AND name LIKE 'admin_notes_revision_%'
        ORDER BY name`,
    )
    .all()
    .map((row) => row.name)
}

describe('管理员笔记迁移', () => {
  it('重复执行时只创建一组 revision 触发器，并在写操作后递增 revision', () => {
    const database = createDatabase({ seedUsers: true })

    expect(readTriggerNames(database)).toEqual(TRIGGER_NAMES)
    expect(readRevision(database)).toBe(0)

    database
      .prepare(
        `INSERT INTO admin_notes
           (id, author_user_id, title, body, version, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      )
      .run('note_trigger_insert', EXACT_ADMIN_ID, '标题', '正文', 1, 1, 1)
    expect(readRevision(database)).toBe(1)

    database
      .prepare(
        `UPDATE admin_notes
            SET title = ?, version = version + 1, updated_at = ?
          WHERE id = ?`,
      )
      .run('新标题', 2, 'note_trigger_insert')
    expect(readRevision(database)).toBe(2)

    database
      .prepare('DELETE FROM admin_notes WHERE id = ?')
      .run('note_trigger_insert')
    expect(readRevision(database)).toBe(3)

    database.exec(migration('0004_admin_notes.sql'))
    expect(readTriggerNames(database)).toEqual(TRIGGER_NAMES)
    expect(readRevision(database)).toBe(3)

    database.close()
  })

  it('只按精确用户 ID 绑定管理员', () => {
    const database = createDatabase({ seedUsers: true })
    const admins = database
      .prepare('SELECT user_id FROM admin_users ORDER BY user_id')
      .all()
      .map((row) => row.user_id)

    expect(admins).toEqual([EXACT_ADMIN_ID])

    database.close()
  })

  it('新库没有用户时可安全执行', () => {
    const database = createDatabase()
    const admins = database
      .prepare('SELECT user_id FROM admin_users')
      .all()

    expect(admins).toEqual([])

    database.close()
  })

  it('0005 为既有留言补充可空样式列且保留旧数据', () => {
    const database = new DatabaseSync(':memory:')
    database.exec(migration('0001_init.sql'))
    insertUser(database, EXACT_ADMIN_ID, '管理员')
    database.exec(migration('0004_admin_notes.sql'))
    database
      .prepare(
        `INSERT INTO admin_notes
           (id, author_user_id, title, body, version, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      )
      .run('legacy_note', EXACT_ADMIN_ID, '旧留言', '旧正文', 1, 1, 1)

    database.exec(migration('0005_admin_notes_style.sql'))

    const columns = database
      .prepare('PRAGMA table_info(admin_notes)')
      .all()
      .map((row) => row.name)
    expect(columns).toContain('style')
    expect(
      database
        .prepare('SELECT title, style FROM admin_notes WHERE id = ?')
        .get('legacy_note'),
    ).toEqual({ title: '旧留言', style: null })

    database
      .prepare('UPDATE admin_notes SET style = ? WHERE id = ?')
      .run('{"color":"#ffe98a","x":0.5,"y":0.5}', 'legacy_note')
    expect(
      database
        .prepare('SELECT style FROM admin_notes WHERE id = ?')
        .get('legacy_note').style,
    ).toBe('{"color":"#ffe98a","x":0.5,"y":0.5}')

    database.close()
  })
})
