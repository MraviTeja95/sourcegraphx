import test from "node:test";
import assert from "node:assert/strict";
import { ApiRequestError, getProjects, getProject } from "../lib/api.ts";

test("retries a temporary 503, then returns actual JSON", async (t) => {
  const data = [{ id: "project-test" }];
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    fetch.mock.callCount() === 0
      ? new Response("Waking", { status: 503 })
      : Response.json(data));
  assert.deepEqual(await getProjects(), data);
  assert.equal(fetch.mock.callCount(), 2);
});

test("retries a transient network rejection", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    if (fetch.mock.callCount() === 0) throw new TypeError("Failed to fetch");
    return Response.json([]);
  });
  assert.deepEqual(await getProjects(), []);
  assert.equal(fetch.mock.callCount(), 2);
});

test("retries a wake-up response that is not JSON", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    fetch.mock.callCount() === 0 ? new Response("<html>waking</html>") : Response.json([]));
  assert.deepEqual(await getProjects(), []);
  assert.equal(fetch.mock.callCount(), 2);
});

test("does not retry a missing project", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 404 }));
  await assert.rejects(getProject("missing"), (error) => error instanceof ApiRequestError && error.status === 404);
  assert.equal(fetch.mock.callCount(), 1);
});

test("stops after three failed attempts", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 503 }));
  await assert.rejects(getProjects(), (error) => error instanceof ApiRequestError && error.status === 503);
  assert.equal(fetch.mock.callCount(), 3);
});
