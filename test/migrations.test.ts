import { describe, expect, it } from 'vitest'
import { declaredMigrations, migrate, rollback } from '@fairgarden/distribution/migrations'
import { ROOT, useDatabase } from './helpers/database'

/**
 * The migrator itself is fg-dist's, and tested there. What is this app's is
 * its migrations: that they apply, and that every one of them undoes.
 */
describe('the migrations', () => {
  const database = useDatabase({ migrated: false })

  it('are declared where fg-dist looks, under their own journal', () => {
    const migrations = declaredMigrations(ROOT)!
    expect(migrations.table).toBe('id_migrations')
    // the database the app itself uses, whichever of these is set first
    expect(migrations.database).toEqual(['FG_ID_DATABASE_URL', 'DATABASE_URL', 'POSTGRES_URL'])
  })

  it('apply, and undo completely', async () => {
    const migrations = declaredMigrations(ROOT)!
    expect((await migrate(database.pool, migrations.directory, migrations)).length).toBeGreaterThan(0)
    expect((await rollback(database.pool, migrations.directory, migrations, { to: '0' })).length).toBeGreaterThan(0)
    const left = await database.pool.query(
      `select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name like 'id\\_%' and table_name <> 'id_migrations'`
    )
    expect(left.rows[0].n).toBe(0)
  })

  it('give every row a tenant, dropping those made before there were tenants, and can be undone', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await migrate(pool, migrations.directory, migrations)
    await rollback(pool, migrations.directory, migrations, { to: '0002_policy_revisions' })
    // As the release before kept them: no tenant anywhere.
    await pool.query(`insert into id_accounts (id, email) values ('old', 'old@example.com')`)
    await pool.query(`insert into id_passkeys (id, account_id, public_key, device_type, backed_up, name) values ('pk', 'old', 'k', 'singleDevice', false, 'Old')`)
    await pool.query(`insert into id_oidc (type, id, payload) values ('Session', 's', '{}')`)

    await migrate(pool, migrations.directory, migrations)
    for (const table of ['id_accounts', 'id_passkeys', 'id_oidc']) {
      expect((await pool.query(`select count(*)::int as n from ${table}`)).rows[0].n, table).toBe(0)
    }
    // Unique per tenant: one address on two sites.
    await pool.query(`insert into id_accounts (tenant, id, email) values ('a.test', '1', 'x@example.com'), ('b.test', '1', 'x@example.com')`)
    await expect(pool.query(`insert into id_accounts (tenant, id, email) values ('a.test', '2', 'X@example.com')`)).rejects.toThrow(/id_accounts_email/)
    await expect(pool.query(`insert into id_accounts (id, email) values ('3', 'y@example.com')`)).rejects.toThrow(/tenant/)
    // A passkey belongs to an account of its own site.
    await expect(
      pool.query(`insert into id_passkeys (tenant, id, account_id, public_key, device_type, backed_up, name) values ('c.test', 'pk', '1', 'k', 'singleDevice', false, 'P')`)
    ).rejects.toThrow(/id_passkeys_account_fk/)

    await rollback(pool, migrations.directory, migrations, { to: '0002_policy_revisions' })
    await pool.query(`insert into id_accounts (id, email) values ('again', 'again@example.com')`)
    await pool.query(`insert into id_oidc (type, id, payload) values ('Session', 's', '{}') on conflict (type, id) do nothing`)
    await migrate(pool, migrations.directory, migrations)
  })
})
