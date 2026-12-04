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
      name: "mock-client",
      setup(b) {
        b.onResolve({ filter: /^npm:/ }, () => ({
          path: "client",
          namespace: "mock",
        }));
        b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
          contents: "export const createClient=()=>globalThis.mockClient;",
        }));
      },
    },
  ],
});
async function request({
  authenticated = true,
  authorized = true,
  existing = false,
  preview = false,
  reuse = false,
  password = "initial-test-secret",
  failCommit = false,
} = {}) {
  let serve,
    created = 0,
    committed = 0;
  const client = {
    auth: {
      getUser: async () => ({
        data: { user: authenticated ? { id: "verified-admin" } : null },
        error: null,
      }),
      admin: {
        createUser: async (input) => {
          created++;
          assert.equal(input.password, "123456");
          return { data: { user: { id: "new-person" } } };
        },
      },
    },
    rpc: async (name, args) => {
      if (name === "staff_account_lookup") {
        assert.equal(args.actor, "verified-admin");
        return authorized
          ? { data: existing ? { id: "old-person", revision: 7 } : null }
          : { error: {} };
      }
      if (name === "commit_staff_account") {
        committed++;
        assert.equal(args.actor, "verified-admin");
        assert.equal(args.pid, existing ? "old-person" : "new-person");
        assert(!("password" in args.payload));
        assert.equal(args.payload.revision, existing ? 7 : 0);
        return failCommit
          ? { error: { code: "40001", message: "Changed" } }
          : { data: args.pid };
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
      mockClient: client,
      Deno: { env: { get: () => "test" }, serve: (fn) => (serve = fn) },
    }),
  );
  const response = await serve(
    new Request("https://test.invalid", {
      method: "POST",
      headers: { Authorization: "Bearer verified" },
      body: JSON.stringify({
        email: " Person@Example.test ",
        full_name: "Test person",
        role: "cskh",
        enabled: true,
        scopes: [],
        preview,
        reuse_existing: reuse,
        revision: existing ? 7 : 0,
        password,
      }),
    }),
  );
  return {
    status: response.status,
    body: await response.json(),
    created,
    committed,
  };
}
test("staff preview and unauthorized calls never create Auth identities", async () => {
  for (const options of [
    { preview: true },
    { authenticated: false },
    { authorized: false },
  ]) {
    const r = await request(options);
    assert.equal(r.created, 0);
    assert.equal(r.committed, 0);
    if (!options.preview) assert(r.status >= 400);
  }
});
test("new staff always uses default 123456; SQL payload excludes it", async () => {
  const r = await request();
  assert.equal(r.body.success, true);
  assert.equal(r.created, 1);
  assert.equal(r.committed, 1);
  const short = await request({ password: "123" });
  assert.equal(short.status, 200);
  assert.equal(short.created, 1);
});
test("existing staff requires explicit reuse and never resets password", async () => {
  let r = await request({ existing: true });
  assert(r.body.existing);
  assert.equal(r.created, 0);
  assert.equal(r.committed, 0);
  r = await request({ existing: true, reuse: true, password: "" });
  assert.equal(r.body.success, true);
  assert.equal(r.created, 0);
  assert.equal(r.committed, 1);
});
test("a failed staff commit is not reported as successful", async () => {
  const r = await request({ failCommit: true });
  assert.equal(r.status, 400);
  assert(!r.body.success);
});
