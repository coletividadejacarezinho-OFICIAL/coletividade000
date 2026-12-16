// Exclusively a fresh, private, disposable PostgreSQL cluster launched by lab.sh
const { Client } = require("pg"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const socket = process.argv[2];
assert.match(socket, /^\/tmp\/cj-lab\.[a-zA-Z0-9]+$/);
const connect = () =>
  new Client({ host: socket, database: "postgres", user: process.env.USER, port: 5432 });
const a = connect(),
  b = connect();
async function run() {
  await Promise.all([a.connect(), b.connect()]);
  await a.query(`create role anon; create role authenticated;
 create schema auth;
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function public.roleta_can_use() returns boolean language sql as $$select true$$;
 create table public.roleta_account_state(user_id uuid primary key,payload jsonb,revision bigint not null default 0);
 grant update on public.roleta_account_state to authenticated;
 insert into public.roleta_account_state(user_id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
  await a.query(fs.readFileSync(__dirname + "/contrato.sql", "utf8"));
  for (const c of [a, b])
    await c.query("set role authenticated;set test.uid='00000000-0000-0000-0000-000000000001'");
  const doc = {
    version: 1,
    draws: [{ id: "d", winners: [{ id: "w", name: "Ana" }] }],
    settings: {},
    merchants: [],
  };
  const voucher = {
    name: "Ana",
    winnerId: "w",
    code: "ABCD-2345-EFGH-6789",
    prize: "Suco",
    shop: "Loja",
    address: "",
    issued: 1,
    until: "2099-12-31",
  };
  const save = async (c, rev, op) =>
    (await c.query("select roleta_save_v2($1,$2,$3) as result", [rev, doc, op])).rows[0].result;
  const issue = { kind: "issue", drawId: "d", voucher };
  const close = { kind: "close", code: voucher.code, action: "Utilizado" };
  await save(a, 0, { kind: "days", days: 15 });
  await assert.rejects(
    save(a, 1, { ...issue, voucher: { ...voucher, shop: null } }),
    /Invalid voucher/,
  );
  const issued = await save(a, 1, issue);
  const clock = (
    await a.query(
      "select to_char((clock_timestamp() at time zone 'America/Sao_Paulo')::date+15,'YYYY-MM-DD') as deadline",
    )
  ).rows[0];
  assert.equal(issued.vouchers[0].until, clock.deadline);
  assert.ok(Math.abs(issued.vouchers[0].issued - Date.now()) < 60000);
  await assert.rejects(save(a, 2, issue), /Invalid voucher/);
  console.log("OK prazo e emissão do banco, duplicidade de emissão");
  await a.query("select roleta_save(2,$1)", [doc]);
  const results = await Promise.allSettled([save(a, 3, close), save(b, 3, close)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.match(results.find((r) => r.status === "rejected").reason.message, /Conflict/);
  await assert.rejects(save(a, 4, close), /unavailable/);
  await a.query("select roleta_save(4,$1)", [{ ...doc, vouchers: [voucher], voucherDays: 90 }]);
  const after = await save(b, 5, null);
  assert.equal(after.vouchers[0].closed.action, "Utilizado");
  assert.equal(after.voucherDays, 15);
  console.log("OK versão antiga, duas conexões, repetição e preservação da baixa");
  await b.query("set test.uid='00000000-0000-0000-0000-000000000002'");
  await assert.rejects(save(b, 0, close), /no rows/);
  await assert.rejects(
    b.query("update roleta_account_state set payload=null"),
    /permission denied/,
  );
  await b.query("reset role");
  await b.query(
    `update roleta_account_state set payload=jsonb_set(payload,'{vouchers}', $1::jsonb) where revision=6`,
    [JSON.stringify([{ ...voucher, until: "2000-01-01" }])],
  );
  await assert.rejects(save(a, 6, close), /unavailable/);
  console.log("OK isolamento, escrita direta bloqueada e vencido");
  doc.draws[0].winners[0].id = "other";
  voucher.winnerId = "other";
  voucher.code = "AAAA-BBBB-CCCC-DDDD";
  close.code = voucher.code;
  await save(a, 6, issue);
  await b.query("set role authenticated;set test.uid='00000000-0000-0000-0000-000000000001'");
  const race = await Promise.allSettled([
    save(a, 7, close),
    save(b, 7, { ...close, action: "Cancelado" }),
  ]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  await assert.rejects(save(a, 8, close), /unavailable/);
  console.log("OK corrida entre cancelamento e retirada");
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([a.end(), b.end()]));
