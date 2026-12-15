import assert from "node:assert/strict";
import test from "node:test";
import { googleUserProfile } from "./googleUserProfile.ts";

test("omite foto y nombre nulos para no romper el esquema", () => {
  const profile = googleUserProfile({
    sub: "google-1",
    name: null,
    email: "ana@gmail.com",
    picture: null,
  });
  assert.deepEqual(profile, {
    id: "google-1",
    role: "client",
    email: "ana@gmail.com",
  });
  assert.equal("image" in profile, false);
  assert.equal("name" in profile, false);
});

test("conserva foto y nombre cuando Google sí los envía", () => {
  const profile = googleUserProfile({
    sub: "google-2",
    name: "Ana",
    email: "ana@gmail.com",
    picture: "https://lh3.googleusercontent.com/a",
  });
  assert.equal(profile.image, "https://lh3.googleusercontent.com/a");
  assert.equal(profile.name, "Ana");
});
