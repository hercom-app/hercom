/** Solo strings. `null` (cuenta Google sin foto o sin nombre) rompe el esquema de `users`. */
function clean(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function googleUserProfile(profile: {
  sub: string;
  name?: string | null;
  email?: string | null;
  picture?: string | null;
}) {
  const name = clean(profile.name);
  const email = clean(profile.email);
  const image = clean(profile.picture);
  return {
    id: profile.sub,
    role: "client" as const,
    ...(name !== undefined ? { name } : {}),
    ...(email !== undefined ? { email } : {}),
    ...(image !== undefined ? { image } : {}),
  };
}
