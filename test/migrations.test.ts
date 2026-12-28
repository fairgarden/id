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

  it('make the one name there was the legal one, and leave the release before the one everybody is shown by, there and back', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await migrate(pool, migrations.directory, migrations)
    await rollback(pool, migrations.directory, migrations, { to: '0010_setting_up' })
    const add = (id: string, name: string | null) => pool.query(`insert into id_accounts (tenant, id, email, name) values ('names.test', $1, $1 || '@example.com', $2)`, [id, name])
    const names = async () => (await pool.query(`select * from id_accounts where tenant = 'names.test' order by id`)).rows.map(({ id, name, legal_name, preferred_name }) => [id, name, legal_name, preferred_name])
    await add('ann', 'Ann Gardener')
    await add('new', null)
    await migrate(pool, migrations.directory, migrations)
    // The release before is still running, and knows of the one name.
    await add('ben', 'Ben Gardener')
    expect(await names()).toEqual([['ann', 'Ann Gardener', 'Ann Gardener', null], ['ben', 'Ben Gardener', null, null], ['new', null, null, null]])

    // As this release saves it.
    await pool.query(`update id_accounts set preferred_name = 'Ann G.', name = 'Ann G.' where id = 'ann'`)
    await pool.query(`insert into id_verifications (tenant, account_id, detail, method, verified_by, digest, sealed_with) values ('names.test', 'ann', 'legal_name', 'letter', 'ben', 'd', 's')`)
    for (const [detail, method] of [['email', 'letter'], ['mailing_address', 'passport']]) {
      await expect(pool.query(`insert into id_verifications (tenant, account_id, detail, method, verified_by, digest, sealed_with) values ('names.test', 'ann', $1, $2, 'ben', 'd', 's')`, [detail, method])).rejects.toThrow(/id_verifications/)
    }
    await rollback(pool, migrations.directory, migrations, { to: '0010_setting_up' })
    expect(await names()).toEqual([['ann', 'Ann G.', undefined, undefined], ['ben', 'Ben Gardener', undefined, undefined], ['new', null, undefined, undefined]])
    await migrate(pool, migrations.directory, migrations)
    await pool.query(`delete from id_accounts where tenant = 'names.test'`)
  })

  it('keep what is asked of somebody’s details, and what was done about it, and go back with nobody’s details changed', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await migrate(pool, migrations.directory, migrations)
    await pool.query(`insert into id_accounts (tenant, id, email, name, legal_name, preferred_name) values ('checks.test', 'ann', 'ann@example.com', 'Ann G.', 'Ann Gardener', 'Ann G.')`)
    const verified = (detail: string, method: string) => pool.query(`insert into id_verifications (tenant, account_id, detail, method, verified_by, digest, sealed_with) values ('checks.test', 'ann', $1, $2, 'ben', 'd', 's')`, [detail, method])
    await verified('legal_name', 'letter')
    await verified('preferred_name', 'in_use')
    await verified('mailing_address', 'other')
    await verified('residential_address', 'official_mail')
    await pool.query(`update id_verifications set method_said = 'By telephone.' where detail = 'mailing_address'`)
    await expect(pool.query(`update id_verifications set method_said = 'By telephone.' where detail = 'legal_name'`)).rejects.toThrow(/id_verifications_method_said/)
    const ask = (columns: string, values: string) => pool.query(`insert into id_detail_requests (tenant, id, account_id, detail, kind${columns}) values ('checks.test', gen_random_uuid(), 'ann', ${values})`)
    // A value is kept by a change that waits, and by nothing else; and a detail is asked about once.
    await expect(ask(', name', `'legal_name', 'check', 'Ann'`)).rejects.toThrow(/id_detail_requests_proposed/)
    await expect(ask(', name, decided_at, decided_by, outcome', `'legal_name', 'change', 'Ann', now(), 'ben', 'accepted'`)).rejects.toThrow(/id_detail_requests_proposed/)
    await expect(ask(', decided_at', `'legal_name', 'check', now()`)).rejects.toThrow(/id_detail_requests_decided/)
    await ask(', name', `'legal_name', 'change', 'Ann'`)
    await expect(ask('', `'legal_name', 'check'`)).rejects.toThrow(/id_detail_requests_detail/)
    await expect(pool.query(`insert into id_detail_events (tenant, id, account_id, detail, act, done_by, reason) values ('checks.test', 'e', 'ann', 'legal_name', 'locked', 'ben', 'why')`)).rejects.toThrow(/id_detail_events_reason/)

    await rollback(pool, migrations.directory, migrations, { to: '0011_preferred_name' })
    expect((await pool.query(`select detail, method from id_verifications order by detail`)).rows).toEqual([{ detail: 'legal_name', method: 'letter' }, { detail: 'mailing_address', method: 'other' }])
    expect((await pool.query(`select legal_name, preferred_name from id_accounts where tenant = 'checks.test'`)).rows).toEqual([{ legal_name: 'Ann Gardener', preferred_name: 'Ann G.' }])
    await expect(verified('preferred_name', 'letter')).rejects.toThrow(/id_verifications_detail/)
    await migrate(pool, migrations.directory, migrations)
    await pool.query(`delete from id_accounts where tenant = 'checks.test'`)
  })

  it('give nobody a username, let one be one person’s, and go back with everything else as it was', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await migrate(pool, migrations.directory, migrations)
    await rollback(pool, migrations.directory, migrations, { to: '0012_checking_details' })
    const add = (id: string) => pool.query(`insert into id_accounts (tenant, id, email, name, legal_name) values ('usernames.test', $1, $1 || '@example.com', 'Ann Gardener', 'Ann Gardener')`, [id])
    const ask = (id: string, detail: string) => pool.query(`insert into id_detail_requests (tenant, id, account_id, detail, kind) values ('usernames.test', gen_random_uuid(), $1, $2, 'check')`, [id, detail])
    await add('ann')
    await ask('ann', 'legal_name')
    await expect(ask('ann', 'username')).rejects.toThrow(/id_detail_requests_of/)
    await migrate(pool, migrations.directory, migrations)
    // The release before is still running, and knows of none of this.
    await add('ben')
    const accounts = async () => (await pool.query(`select * from id_accounts where tenant = 'usernames.test' order by id`)).rows as Record<string, unknown>[]
    expect((await accounts()).map(({ id, joining_since, username, username_taken, username_agreed_at }) => [id, joining_since, username, username_taken, username_agreed_at])).toEqual([['ann', null, null, null, null], ['ben', null, null, null, null]])

    const have = (id: string, username: string) => pool.query(`update id_accounts set username = $2 where tenant = 'usernames.test' and id = $1`, [id, username])
    const keep = (id: string, username: string, insteadOf: string | null = null) => pool.query(`insert into id_usernames (tenant, username, account_id, instead_of) values ('usernames.test', $2, $1, $3)`, [id, username, insteadOf])
    await have('ann', 'ann-g')
    await keep('ann', 'ann-g')
    await expect(have('ben', 'ann-g')).rejects.toThrow(/id_accounts_username/)
    await expect(keep('ben', 'ann-g')).rejects.toThrow(/id_usernames_tenant_username_pk/)
    await keep('ben', 'ann-k', 'ann-g')
    await expect(keep('ben', 'ann-l', 'ann-g')).rejects.toThrow(/id_usernames_instead_of/)
    await expect(pool.query(`update id_accounts set username_taken = 'x' where id = 'ann'`)).rejects.toThrow(/id_accounts_username_taken/)
    await expect(pool.query(`update id_accounts set username_agreed_at = now() where id = 'ben'`)).rejects.toThrow(/id_accounts_username_agreed/)
    await ask('ben', 'username')
    for (const [detail, act] of [['username', 'given'], ['legal_name', 'verified']]) await pool.query(`insert into id_detail_events (tenant, id, account_id, detail, act, done_by) values ('usernames.test', gen_random_uuid(), 'ben', $1, $2, 'ann')`, [detail, act])

    await rollback(pool, migrations.directory, migrations, { to: '0012_checking_details' })
    expect(await accounts()).toMatchObject([{ id: 'ann', name: 'Ann Gardener', legal_name: 'Ann Gardener', preferred_name: null }, { id: 'ben', name: 'Ann Gardener' }])
    for (const column of ['username', 'joining_since']) expect((await accounts())[0]).not.toHaveProperty(column)
    const left = async (table: string) => (await pool.query(`select detail from ${table} where tenant = 'usernames.test'`)).rows
    expect([await left('id_detail_requests'), await left('id_detail_events')]).toEqual([[{ detail: 'legal_name' }], [{ detail: 'legal_name' }]])
    await migrate(pool, migrations.directory, migrations)
    await pool.query(`delete from id_accounts where tenant = 'usernames.test'`)
  })

  it('keep which name tags were made and how a tray is set up, and go back without them', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await migrate(pool, migrations.directory, migrations)
    await rollback(pool, migrations.directory, migrations, { to: '0013_usernames' })
    const add = (id: string) => pool.query(`insert into id_accounts (tenant, id, email) values ('tags.test', $1, $1 || '@example.com')`, [id])
    await add('ann')
    await migrate(pool, migrations.directory, migrations)
    await add('ben')

    const batch = (id: string, medium: string, tray: string | null, size: string) =>
      pool.query(`insert into id_name_tag_batches (tenant, id, made_by, medium, tray, size, with_since) values ('tags.test', $1, 'ann', $2, $3, $4, true)`, [id, medium, tray, size])
    await batch('one', 'tray', 'canon-mp', 'card')
    await batch('two', 'fold', null, 'neck')
    await expect(batch('three', 'tray', null, 'card')).rejects.toThrow(/id_name_tag_batches_tray/)
    await expect(batch('three', 'pictures', 'canon-mp', 'card')).rejects.toThrow(/id_name_tag_batches_tray/)
    await expect(batch('three', 'tray', 'canon-mp', 'neck')).rejects.toThrow(/id_name_tag_batches_card/)
    await expect(batch('three', 'stone', null, 'card')).rejects.toThrow(/id_name_tag_batches_medium/)
    const tag = (of: string, id: string) => pool.query(`insert into id_name_tags (tenant, batch_id, account_id, place, name, username, address) values ('tags.test', $1, $2, 0, 'Ben', 'ben', 'https://x.test/ben')`, [of, id])
    await tag('one', 'ben')
    await expect(tag('one', 'ben')).rejects.toThrow(/id_name_tags_tenant_batch_id_account_id_pk/)
    await expect(tag('one', 'nobody')).rejects.toThrow(/id_name_tags_account_fk/)
    const tray = (name: string, measured: boolean) =>
      pool.query(`insert into id_name_tag_trays (tenant, tray, move_right, paper_width, paper_height, upright, in_inches) values ('tags.test', $1, -3, $2, $2, $3, $3)`, [name, measured ? 120_000 : null, measured ? false : null])
    await tray('canon-mp', false)
    await tray('own', true)
    await expect(tray('canon-g', true)).rejects.toThrow(/id_name_tag_trays_own/)
    await pool.query(`insert into id_name_tag_tray_cards (tenant, tray, place, from_left, from_top) values ('tags.test', 'own', 0, 100, 200)`)

    // A tag goes with whose it is, and a tray's cards with the tray.
    await pool.query(`delete from id_accounts where tenant = 'tags.test' and id = 'ben'`)
    await pool.query(`delete from id_name_tag_trays where tenant = 'tags.test'`)
    for (const table of ['id_name_tags', 'id_name_tag_tray_cards']) expect((await pool.query(`select * from ${table}`)).rows, table).toEqual([])

    await rollback(pool, migrations.directory, migrations, { to: '0013_usernames' })
    expect((await pool.query(`select table_name from information_schema.tables where table_name like 'id_name_tag%'`)).rows).toEqual([])
    expect((await pool.query(`select id from id_accounts where tenant = 'tags.test'`)).rows).toEqual([{ id: 'ann' }])
    await migrate(pool, migrations.directory, migrations)
    await pool.query(`delete from id_accounts where tenant = 'tags.test'`)
  })

  it('give each name tag a color, white for those that were made before and by a release that knows none, and forget them again', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await rollback(pool, migrations.directory, migrations, { to: '0015_signals' })
    for (const id of ['ann', 'ben', 'cy', 'di']) await pool.query(`insert into id_accounts (tenant, id, email) values ('colors.test', $1, $1 || '@example.com')`, [id])
    await pool.query(`insert into id_name_tag_batches (tenant, id, made_by, medium, tray, size, with_since) values ('colors.test', 'one', 'ann', 'fold', null, 'neck', true)`)
    const before = (id: string) => pool.query(`insert into id_name_tags (tenant, batch_id, account_id, place, name, username, address) values ('colors.test', 'one', $1, 0, $1, $1, 'https://x.test')`, [id])
    await before('ann')
    await migrate(pool, migrations.directory, migrations)
    await before('ben')
    const color = (id: string, is: string, role: string | null) =>
      pool.query(`insert into id_name_tags (tenant, batch_id, account_id, place, name, username, address, color, role) values ('colors.test', 'one', $1, 0, $1, $1, 'https://x.test', $2, $3)`, [id, is, role])
    await color('cy', 'orange', 'Treasurer')
    await color('di', 'purple', null)
    await expect(color('ann', 'white', 'Treasurer')).rejects.toThrow(/id_name_tags_role/)
    await expect(color('ann', 'pink', null)).rejects.toThrow(/id_name_tags_color/)
    const colors = async () => (await pool.query(`select account_id, color, role from id_name_tags where tenant = 'colors.test' order by account_id`)).rows
    expect(await colors()).toEqual([
      { account_id: 'ann', color: 'white', role: null },
      { account_id: 'ben', color: 'white', role: null },
      { account_id: 'cy', color: 'orange', role: 'Treasurer' },
      { account_id: 'di', color: 'purple', role: null },
    ])
    await rollback(pool, migrations.directory, migrations, { to: '0015_signals' })
    expect((await pool.query(`select account_id from id_name_tags where tenant = 'colors.test'`)).rows).toHaveLength(4)
    await migrate(pool, migrations.directory, migrations)
    expect(new Set((await colors()).map((one) => one.color))).toEqual(new Set(['white']))
    await pool.query(`delete from id_accounts where tenant = 'colors.test'`)
  })

  it('turn what was JSON into rows, and back', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    const one = async (query: string) => (await pool.query(query)).rows
    await rollback(pool, migrations.directory, migrations, { to: '0006_names' })
    const address = { street_address: '1 Garden Way', locality: 'Leafton', country: 'NZ', formatted: '1 Garden Way\nLeafton\nNZ' }
    const logo = (file: string) => ({ light: { file, width: 40, height: 20 } })
    const logos = { site: { ...logo('a.svg'), dark: { file: 'b.svg', width: 40, height: 20 } }, services: { events: logo('c.svg') } }
    const grant = {
      kind: 'Grant',
      jti: 'g',
      accountId: 'ann',
      clientId: 'events',
      iat: 1_800_000_000,
      openid: { scope: 'openid email phone' },
      rejected: { openid: { scope: 'openid phone address' } },
    }
    await pool.query(
      `insert into id_accounts (tenant, id, email, address, residential_address, gender, pronouns) values
        ('a.test', 'ann', 'ann@example.com', $1, '{"formatted": ""}', 'other', 'xe / xem / xyr / xemself'), ('a.test', 'bob', 'bob@example.com', null, null, 'male', 'left behind')`,
      [address]
    )
    await pool.query(`insert into id_passkeys (tenant, id, account_id, public_key, device_type, backed_up, name, transports) values ('a.test', 'pk', 'ann', 'k', 'multiDevice', true, 'P', '["usb", "telepathy", "nfc"]')`)
    await pool.query(`insert into id_tenants (tenant, name, names, logos) values ('a.test', 'A', '{"es": "Á"}', $1), ('plain.test', null, '{}', '{}')`, [logos])
    await pool.query(`insert into id_clients (tenant, id, name, names, url, redirect_uris, post_logout_redirect_uris, claims) values
      ('a.test', 'events', 'Events', '{"es": "Eventos"}', 'https://e.test', '["https://e.test/cb", "https://e.test/auth/callback"]', '["https://e.test"]', '{"tickets": ["seat", "row"], "empty": []}')`)
    await pool.query(
      `insert into id_oidc (tenant, type, id, payload, expires_at) values
        ('a.test', 'Grant', 'g', $1, now() + interval '1 day'), ('a.test', 'Grant', 'expired', $1, now() - interval '1 day'),
        ('a.test', 'Grant', 'nobody', $2, now() + interval '1 day'), ('a.test', 'Session', 's', '{"accountId": "ann"}', now() + interval '1 day')`,
      [grant, { ...grant, accountId: 'nobody' }]
    )

    await migrate(pool, migrations.directory, migrations)
    expect(await one('select account_id, kind, street_address, locality, region, country from id_addresses')).toEqual([
      { account_id: 'ann', kind: 'mailing', street_address: '1 Garden Way', locality: 'Leafton', region: null, country: 'NZ' },
    ])
    expect(await one('select authenticator_transports as hints from id_passkeys')).toEqual([{ hints: ['usb', 'nfc'] }])
    expect(await one('select id, account_id, client_id, extract(epoch from issued_at)::int as iat from id_grants')).toEqual([
      { id: 'g', account_id: 'ann', client_id: 'events', iat: 1_800_000_000 },
    ])
    expect(await one('select scope, granted from id_grant_scopes order by scope')).toEqual([
      { scope: 'address', granted: false },
      { scope: 'email', granted: true },
      { scope: 'openid', granted: true },
      { scope: 'phone', granted: false },
    ])
    expect(await one('select service, light_file, dark_file from id_logos order by service nulls first')).toEqual([
      { service: null, light_file: 'a.svg', dark_file: 'b.svg' },
      { service: 'events', light_file: 'c.svg', dark_file: null },
    ])
    expect(await one('select locale, name from id_tenant_names union all select locale, name from id_client_names')).toEqual([
      { locale: 'es', name: 'Á' },
      { locale: 'es', name: 'Eventos' },
    ])
    expect(await one('select jwks_uri from id_clients')).toEqual([{ jwks_uri: 'https://e.test/auth/jwks' }])
    expect(await one('select scope, claim from id_client_scopes left join id_client_claims using (tenant, scope) order by 1, 2')).toEqual([
      { scope: 'empty', claim: null },
      { scope: 'tickets', claim: 'row' },
      { scope: 'tickets', claim: 'seat' },
    ])
    expect(await one(`select pronouns from id_accounts order by id`)).toEqual([{ pronouns: 'xe / xem / xyr / xemself' }, { pronouns: null }])
    // What the release before reads is as it was, should it be rolled back to.
    expect(await one(`select address from id_accounts where id = 'ann'`)).toEqual([{ address }])
    expect(await one(`select count(*)::int as n from id_oidc`)).toEqual([{ n: 4 }])

    // Back, as things are by then.
    await pool.query(`update id_addresses set locality = 'Rootville', region = 'South'`)
    await rollback(pool, migrations.directory, migrations, { to: '0006_names' })
    expect(await one(`select address, residential_address from id_accounts where id = 'ann'`)).toEqual([
      {
        address: { ...address, locality: 'Rootville', region: 'South', formatted: '1 Garden Way\nRootville South\nNZ' },
        residential_address: null,
      },
    ])
    expect(await one(`select names, logos from id_tenants order by tenant`)).toEqual([
      { names: { es: 'Á' }, logos },
      { names: {}, logos: {} },
    ])
    const [client] = await one(`select names, redirect_uris, post_logout_redirect_uris, claims from id_clients`)
    expect(client).toEqual({
      names: { es: 'Eventos' },
      redirect_uris: ['https://e.test/auth/callback', 'https://e.test/cb'],
      post_logout_redirect_uris: ['https://e.test'],
      claims: { tickets: ['row', 'seat'], empty: [] },
    })
    const [kept, ...others] = await one(`select type, payload from id_oidc`)
    expect(others).toEqual([])
    expect(kept.payload).toMatchObject({ accountId: 'ann', clientId: 'events', iat: 1_800_000_000 })
    expect(kept.payload.rejected.openid.scope.split(' ').sort()).toEqual(['address', 'phone'])
    await migrate(pool, migrations.directory, migrations)
  })

  it('keep once for each service and address when somebody was last written to, and forget it with them', async () => {
    const migrations = declaredMigrations(ROOT)!
    const { pool } = database
    await pool.query(`insert into id_accounts (tenant, id, email) values ('uses.test', 'ann', 'ann@example.com')`)
    const use = (id: string, detail: string) => pool.query(`insert into id_contact_uses (tenant, account_id, service, detail) values ('uses.test', $1, 'members', $2)`, [id, detail])
    await use('ann', 'email')
    await use('ann', 'mailing_address')
    await expect(use('ann', 'email')).rejects.toThrow(/id_contact_uses/)
    await expect(use('ann', 'phone')).rejects.toThrow(/id_contact_uses_detail/)
    await expect(use('nobody', 'email')).rejects.toThrow(/id_contact_uses_account_fk/)
    await pool.query(`delete from id_accounts where tenant = 'uses.test'`)
    expect((await pool.query(`select * from id_contact_uses`)).rows).toEqual([])

    await rollback(pool, migrations.directory, migrations, { to: '0016_tag_colors' })
    expect((await pool.query(`select table_name from information_schema.tables where table_name = 'id_contact_uses'`)).rows).toEqual([])
    await migrate(pool, migrations.directory, migrations)
  })
})
