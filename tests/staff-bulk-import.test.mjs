import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import vm from "node:vm";
const out = await build({
  entryPoints: ["supabase/functions/manage-staff/index.ts"],
  bundle: true,
  format: "cjs",
  platform: "node",
  write: false,
  plugins: [
    {
      name: "mock",
      setup(b) {
        b.onResolve({ filter: /^npm:/ }, () => ({
          path: "client",
          namespace: "mock",
        }));
        b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
          contents: "export const createClient=()=>globalThis.client;",
        }));
      },
    },
  ],
});
const person = (email = "new@example.test") => ({
  email,
  full_name: "Test staff",
  phone: "0901234567",
  gender: "female",
  birth_year: 1998,
});
async function setup({
  authorized = true,
  authenticated = true,
  failOnce = false,
} = {}) {
  let serve,
    created = 0,
    committed = 0;
  const identities = new Map([
    [
      "old@example.test",
      { id: "old", full_name: "Old profile", role: "student", revision: 3 },
    ],
  ]);
  const client = {
    auth: {
      getUser: async () => ({
        data: { user: authenticated ? { id: "admin" } : null },
      }),
      admin: {
        createUser: async (p) => {
          created++;
          assert.equal(p.password, "123456");
          const id = "new-" + p.email;
          identities.set(p.email, {
            id,
            full_name: null,
            role: "student",
            revision: 0,
          });
          return { data: { user: { id } } };
        },
      },
    },
    rpc: async (name, args) => {
      assert.equal(args.actor, "admin");
      if (name === "staff_account_lookup")
        return authorized
          ? { data: identities.get(args.email_address) || null }
          : { error: {} };
      if (name === "commit_staff_account") {
        committed++;
        assert(!("password" in args.payload));
        if (failOnce) {
          failOnce = false;
          return { error: { code: "40001", message: "Retry" } };
        }
        identities.set(args.payload.email, {
          id: args.pid,
          full_name: args.payload.full_name,
          role: args.payload.role,
          revision: 1,
        });
        return { data: args.pid };
      }
      throw Error(name);
    },
  };
  vm.runInContext(
    out.outputFiles[0].text,
    vm.createContext({
      Request,
      Response,
      console,
      client,
      Deno: { env: { get: () => "test" }, serve: (f) => (serve = f) },
    }),
  );
  return {
    counts: () => ({ created, committed }),
    call: async (body = {}) => {
      const r = await serve(
        new Request("https://test.invalid", {
          method: "POST",
          headers: { Authorization: "Bearer test" },
          body: JSON.stringify({
            bulk: true,
            role: "teacher",
            scopes: [],
            people: [person()],
            preview: false,
            ...body,
          }),
        }),
      );
      return { status: r.status, body: await r.json() };
    },
  };
}
test("bulk preview never creates; existing profiles keep role/profile/password unchanged", async () => {
  const h = await setup();
  const p = await h.call({
    preview: true,
    people: [person(), person("old@example.test")],
  });
  assert.deepEqual(
    p.body.results.map((x) => x.status),
    ["ready", "existing"],
  );
  assert.deepEqual(h.counts(), { created: 0, committed: 0 });
  const r = await h.call({ people: [person(), person("old@example.test")] });
  assert.deepEqual(
    r.body.results.map((x) => x.status),
    ["created", "existing"],
  );
  assert.deepEqual(h.counts(), { created: 1, committed: 1 });
  await h.call();
  assert.deepEqual(h.counts(), { created: 1, committed: 1 });
});
test("bulk rejects forbidden role, duplicates, invalid rows, invalid scope and oversize before Auth creation", async () => {
  for (const body of [
    { role: "admin" },
    { people: [person(), person(" NEW@EXAMPLE.TEST ")] },
    { people: [person("bad")] },
    { scopes: [{ class_id: "bad" }] },
    { people: Array(6).fill(person()) },
    { role: "qlcl", scopes: [] },
  ]) {
    const h = await setup();
    const r = await h.call(body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.deepEqual(h.counts(), { created: 0, committed: 0 });
  }
});
test("bulk requires authenticated and current Admin authorization", async () => {
  for (const opts of [{ authenticated: false }, { authorized: false }]) {
    const h = await setup(opts);
    assert((await h.call()).status >= 400);
    assert.deepEqual(h.counts(), { created: 0, committed: 0 });
  }
});
test("bulk safely completes an Auth-only identity after failed SQL without another Auth account", async () => {
  const h = await setup({ failOnce: true });
  assert.equal((await h.call()).body.results[0].status, "error");
  assert.equal((await h.call()).body.results[0].status, "created");
  assert.deepEqual(h.counts(), { created: 1, committed: 2 });
});
const modelOut = await build({
  entryPoints: ["src/features/administration/import-model.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { staffImportFile, staffImportSettings, staffImportRequest } =
  await import(
    "data:text/javascript;base64," +
      Buffer.from(modelOut.outputFiles[0].text).toString("base64")
  );
test("staff file validates names, years, duplicate emails and bounded request chunks", () => {
  assert(staffImportFile.safeParse([person()]).success);
  assert(!staffImportFile.safeParse([person(), person()]).success);
  assert(!staffImportFile.safeParse([{ ...person(), full_name: "A" }]).success);
  assert(!staffImportSettings.safeParse({ role: "qlcl", scopes: [] }).success);
  assert(
    !staffImportRequest.safeParse({
      settings: { role: "teacher", scopes: [] },
      people: Array.from({ length: 6 }, (_, i) => person(`${i}@example.test`)),
      preview: true,
    }).success,
  );
});
