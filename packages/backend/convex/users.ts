import { createAccount, modifyAccountCredentials } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { districtScopeValidator, userRoleValidator } from "./schema";
import {
  districtScopeKey,
  getAccessContext,
  isStaffRole,
  listDistrictScopes,
} from "./lib/adminAccess";
import { normalizeCountryCode } from "./data/countryCatalog";
import {
  getCurrentUser,
  requireFullAdmin,
  requireMasterAdmin,
  requireStaff,
  requireTeamEditor,
  requireUser,
} from "./lib/auth";
import {
  assertDniAvailable,
  findDniOwnerUserId,
  isClientIdentityComplete,
  isValidDni,
  normalizeDni,
} from "./lib/identity";
import {
  RENIEC_DRIVER_MAX_LOOKUPS,
  afterReniecDriverLookupSuccess,
  normalizeReniecDriverQuota,
} from "./lib/reniecDriverQuota";
import {
  formatPeruPersonFullName,
  normalizePersonNamePart,
} from "./lib/personName";

const MIN_PASSWORD_LENGTH = 8;

function normalizeDistricts(
  districts: Array<{
    countryCode: string;
    department: string;
    province: string;
    district: string;
  }>,
) {
  const unique = new Map<
    string,
    {
      countryCode: string;
      department: string;
      province: string;
      district: string;
    }
  >();
  for (const raw of districts) {
    const scope = {
      countryCode: normalizeCountryCode(raw.countryCode),
      department: raw.department.trim(),
      province: raw.province.trim(),
      district: raw.district.trim(),
    };
    if (scope.department === "" || scope.province === "") {
      throw new Error("Cada zona debe incluir departamento y provincia.");
    }
    unique.set(districtScopeKey(scope), scope);
  }
  if (unique.size === 0) {
    throw new Error("Asigna al menos una provincia o distrito.");
  }
  return [...unique.values()];
}

/**
 * Devuelve el usuario autenticado actual (o null si no hay sesión).
 * Completa nombres desde la solicitud de chofer si aún no están en users.
 */
export const getMe = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }

    const applications = await ctx.db
      .query("driverApplications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const preferred =
      applications.find((row) => row.status === "approved") ??
      applications.find((row) => row.status === "pending") ??
      [...applications].sort((a, b) => b.submittedAt - a.submittedAt)[0];
    const resolved = {
      ...user,
      ...(preferred !== undefined
        ? {
            dni: user.dni ?? preferred.dni,
            firstName: user.firstName ?? preferred.firstName,
            firstLastName: user.firstLastName ?? preferred.firstLastName,
            secondLastName: user.secondLastName ?? preferred.secondLastName,
          }
        : {}),
    };
    const selfieUrl =
      user.selfieStorageId !== undefined
        ? await ctx.storage.getUrl(user.selfieStorageId)
        : null;
    return {
      ...resolved,
      selfieUrl,
      identityComplete: isClientIdentityComplete(resolved),
    };
  },
});

/**
 * Contexto del panel interno: rol, si es dueño y distritos asignados.
 */
export const getAdminContext = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) {
      return null;
    }
    const isStaff = isStaffRole(user.role);
    if (user.role === "hr") {
      const access = await getAccessContext(ctx, user);
      return {
        ...user,
        isStaff: true as const,
        isFullAdmin: false,
        isHr: true as const,
        canManageMasters: false,
        isOperations: false,
        canReviewDriverApplications: true as const,
        districtScopes: access.districtScopes,
      };
    }
    if (!isStaff) {
      return {
        ...user,
        isStaff: false as const,
        isFullAdmin: false,
        isHr: false as const,
        canManageMasters: false,
        isOperations: false,
        canReviewDriverApplications: false as const,
        districtScopes: [],
      };
    }
    const access = await getAccessContext(ctx, user);
    return {
      ...user,
      isStaff: true as const,
      isFullAdmin: access.isFullAdmin,
      isHr: false as const,
      districtScopes: access.districtScopes,
      canManageMasters:
        access.isFullAdmin && user.role !== "operations",
      isOperations: user.role === "operations",
      canReviewDriverApplications: user.role === "superadmin",
    };
  },
});

/**
 * Actualiza datos no identitarios del usuario autenticado.
 * Nombre y DNI de identidad no se editan aquí.
 */
/**
 * Primeros datos del cliente tras registrarse (pantalla Setup).
 * No sustituye la identidad con DNI y selfie.
 */
export const completeClientSetup = mutation({
  args: {
    firstName: v.string(),
    firstLastName: v.string(),
    secondLastName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (isStaffRole(user.role)) {
      return user._id;
    }
    const firstName = normalizePersonNamePart(args.firstName);
    const firstLastName = normalizePersonNamePart(args.firstLastName);
    const secondLastName = normalizePersonNamePart(args.secondLastName ?? "");
    if (firstName === "" || firstLastName === "") {
      throw new ConvexError("Ingresa tus nombres y apellido.");
    }
    const fullName = formatPeruPersonFullName({
      firstName,
      firstLastName,
      secondLastName,
    });
    await ctx.db.patch(user._id, {
      firstName,
      firstLastName,
      ...(secondLastName !== "" ? { secondLastName } : {}),
      name: fullName,
    });
    return user._id;
  },
});

export const updateProfile = mutation({
  args: {
    phone: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      ...(args.phone !== undefined ? { phone: args.phone } : {}),
      ...(args.image !== undefined ? { image: args.image } : {}),
    });
    return user._id;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Indica si el DNI ya pertenece a otra cuenta.
 */
export const getDniRegistration = query({
  args: {
    dni: v.string(),
  },
  handler: async (ctx, args) => {
    const dni = normalizeDni(args.dni);
    if (!isValidDni(dni)) {
      return { registered: false, isMine: false };
    }
    const me = await getCurrentUser(ctx);
    const ownerId = await findDniOwnerUserId(ctx, dni);
    if (ownerId === null) {
      return { registered: false, isMine: false };
    }
    return {
      registered: true,
      isMine: me !== null && me._id === ownerId,
    };
  },
});

/**
 * Guarda DNI, nombres y selfie declarados por el cliente.
 * La verificación RENIEC se hace en el panel interno.
 */
export const submitIdentity = mutation({
  args: {
    dni: v.string(),
    firstName: v.string(),
    firstLastName: v.string(),
    secondLastName: v.string(),
    selfieStorageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const dni = normalizeDni(args.dni);
    if (!isValidDni(dni)) {
      throw new ConvexError("El DNI debe tener exactamente 8 dígitos.");
    }
    const firstName = normalizePersonNamePart(args.firstName);
    const firstLastName = normalizePersonNamePart(args.firstLastName);
    const secondLastName = normalizePersonNamePart(args.secondLastName);
    if (firstName === "" || firstLastName === "" || secondLastName === "") {
      throw new ConvexError("Ingresa tus nombres y apellidos.");
    }
    await assertDniAvailable(ctx, dni, user._id);
    const fullName = formatPeruPersonFullName({
      firstLastName,
      secondLastName,
      firstName,
    });
    await ctx.db.patch(user._id, {
      dni,
      firstName,
      firstLastName,
      secondLastName,
      name: fullName,
      selfieStorageId: args.selfieStorageId,
      identityVerifiedAt: Date.now(),
    });
    return user._id;
  },
});

/**
 * Guarda el token Expo Push del dispositivo para avisos del sistema.
 */
export const saveExpoPushToken = mutation({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const token = args.token.trim();
    if (token === "") {
      throw new ConvexError("Token de notificaciones inválido.");
    }
    if (user.expoPushToken === token) {
      return user._id;
    }
    await ctx.db.patch(user._id, { expoPushToken: token });
    return user._id;
  },
});

/**
 * Asigna un rol a un usuario. Solo superadmin.
 * No crea admins operativos: usa createAdminUser.
 */
export const setRole = mutation({
  args: {
    userId: v.id("users"),
    role: userRoleValidator,
  },
  handler: async (ctx, args) => {
    await requireMasterAdmin(ctx);
    if (args.role === "admin") {
      throw new Error(
        "Para crear un admin operativo usa el formulario de equipo (con distritos y clave).",
      );
    }
    if (args.role === "hr") {
      throw new Error(
        "Para crear RR.HH. usa el formulario de cuenta RR.HH. (createHrUser).",
      );
    }
    await ctx.db.patch(args.userId, { role: args.role });
    if (args.role !== "superadmin") {
      const existing = await listDistrictScopes(ctx, args.userId);
      for (const row of existing) {
        await ctx.db.delete(row._id);
      }
    }
    return args.userId;
  },
});

/**
 * Lista usuarios del panel. Clientes = quienes iniciaron sesión en la app
 * (rol client), aunque aún no hayan pedido un servicio.
 */
export const listAll = query({
  args: {
    role: v.optional(userRoleValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    if (user.role === "hr") {
      throw new Error("No autorizado: RR.HH. no gestiona cuentas de usuario.");
    }
    const access = await getAccessContext(ctx, user);
    let users = await ctx.db.query("users").order("desc").collect();
    if (args.role !== undefined) {
      users = users.filter((item) => item.role === args.role);
    }
    if (!access.isFullAdmin) {
      users = users.filter((item) => item.role === "client");
    }
    return users;
  },
});

/**
 * Admins operativos creados por el superadmin, con sus distritos.
 */
export const listAdmins = query({
  args: {},
  handler: async (ctx) => {
    await requireFullAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    const admins = users.filter((user) => user.role === "admin");
    return await Promise.all(
      admins.map(async (user) => {
        const access = await getAccessContext(ctx, user);
        return {
          ...user,
          districtScopes: access.districtScopes,
        };
      }),
    );
  },
});

export const listHrUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireFullAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    const hrUsers = users.filter((user) => user.role === "hr");
    return await Promise.all(
      hrUsers.map(async (user) => {
        const access = await getAccessContext(ctx, user);
        return {
          ...user,
          districtScopes: access.districtScopes,
        };
      }),
    );
  },
});

/**
 * Crea un admin operativo con clave y una o más zonas (provincia o distrito).
 */
/**
 * Cuenta RR.HH.: solo expedientes de choferes (sin viajes, ingresos ni clientes).
 */
export const createHrUser = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    districts: v.array(districtScopeValidator),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const email = args.email.trim().toLowerCase();
    const name = args.name.trim();
    const password = args.password;
    if (email === "" || !email.includes("@")) {
      throw new Error("Correo inválido.");
    }
    if (name === "") {
      throw new Error("El nombre es obligatorio.");
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`La clave debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
    }
    const districts = normalizeDistricts(args.districts);
    if (districts.length === 0) {
      throw new Error("Asigna al menos una zona (usa los botones de zona operativa).");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (existing !== null) {
      throw new Error("Ya existe una cuenta con ese correo.");
    }

    await createAccount(ctx as never, {
      provider: "password",
      account: { id: email, secret: password },
      profile: { email, name, role: "hr" as const },
    });

    const created = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (created === null) {
      throw new Error("No se pudo crear la cuenta RR.HH.");
    }
    if (created.role !== "hr") {
      await ctx.db.patch(created._id, { role: "hr", name });
    }
    for (const district of districts) {
      await ctx.db.insert("adminDistrictScopes", {
        userId: created._id,
        ...district,
      });
    }
    return created._id;
  },
});

export const createAdminUser = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    districts: v.array(districtScopeValidator),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const email = args.email.trim().toLowerCase();
    const name = args.name.trim();
    const password = args.password;
    if (email === "" || !email.includes("@")) {
      throw new Error("Correo inválido.");
    }
    if (name === "") {
      throw new Error("El nombre es obligatorio.");
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`La clave debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
    }
    const districts = normalizeDistricts(args.districts);

    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (existing !== null) {
      throw new Error("Ya existe una cuenta con ese correo.");
    }

    await createAccount(ctx as never, {
      provider: "password",
      account: { id: email, secret: password },
      profile: { email, name, role: "admin" as const },
    });

    const created = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();
    if (created === null) {
      throw new Error("No se pudo crear el admin.");
    }
    if (created.role !== "admin") {
      await ctx.db.patch(created._id, { role: "admin", name });
    }

    for (const district of districts) {
      await ctx.db.insert("adminDistrictScopes", {
        userId: created._id,
        ...district,
      });
    }
    return created._id;
  },
});

export const updateAdminDistricts = mutation({
  args: {
    userId: v.id("users"),
    districts: v.array(districtScopeValidator),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const user = await ctx.db.get(args.userId);
    if (user === null || user.role !== "admin") {
      throw new Error("Solo se pueden editar distritos de admins operativos.");
    }
    const districts = normalizeDistricts(args.districts);
    const existing = await listDistrictScopes(ctx, args.userId);
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
    for (const district of districts) {
      await ctx.db.insert("adminDistrictScopes", {
        userId: args.userId,
        ...district,
      });
    }
    return args.userId;
  },
});

export const updateHrDistricts = mutation({
  args: {
    userId: v.id("users"),
    districts: v.array(districtScopeValidator),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const user = await ctx.db.get(args.userId);
    if (user === null || user.role !== "hr") {
      throw new Error("Solo se pueden editar zonas de cuentas RR.HH.");
    }
    const districts = normalizeDistricts(args.districts);
    if (districts.length === 0) {
      throw new Error("Asigna al menos una zona.");
    }
    const existing = await listDistrictScopes(ctx, args.userId);
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
    for (const district of districts) {
      await ctx.db.insert("adminDistrictScopes", {
        userId: args.userId,
        ...district,
      });
    }
    return args.userId;
  },
});

export const setHrPassword = mutation({
  args: {
    userId: v.id("users"),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const user = await ctx.db.get(args.userId);
    if (user === null || user.role !== "hr") {
      throw new Error("Solo se puede cambiar la clave de una cuenta RR.HH.");
    }
    const email = user.email?.trim().toLowerCase();
    if (email === undefined || email === "") {
      throw new Error("La cuenta no tiene correo.");
    }
    if (args.password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`La clave debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
    }
    await modifyAccountCredentials(ctx as never, {
      provider: "password",
      account: { id: email, secret: args.password },
    });
    return args.userId;
  },
});

export const setAdminPassword = mutation({
  args: {
    userId: v.id("users"),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    await requireTeamEditor(ctx);
    const user = await ctx.db.get(args.userId);
    if (user === null || user.role !== "admin") {
      throw new Error("Solo se puede cambiar la clave de un admin operativo.");
    }
    const email = user.email?.trim().toLowerCase();
    if (email === undefined || email === "") {
      throw new Error("El admin no tiene correo.");
    }
    if (args.password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`La clave debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
    }
    await modifyAccountCredentials(ctx as never, {
      provider: "password",
      account: { id: email, secret: args.password },
    });
    return args.userId;
  },
});

export const assertStaffCaller = internalQuery({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return { ok: true as const };
  },
});

export const getReniecDriverQuotaForUser = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (user === null) {
      throw new Error("Usuario no encontrado.");
    }
    return normalizeReniecDriverQuota(user);
  },
});

export const recordReniecDriverLookup = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (user === null) {
      throw new Error("Usuario no encontrado.");
    }
    const { count } = normalizeReniecDriverQuota(user);
    const next = afterReniecDriverLookupSuccess(count);
    await ctx.db.patch(args.userId, {
      reniecDriverLookupCount: next.count,
      ...(next.blockedUntil !== undefined
        ? { reniecDriverLookupBlockedUntil: next.blockedUntil }
        : { reniecDriverLookupBlockedUntil: undefined }),
    });
    return {
      lookupsUsed: next.count,
      lookupsRemaining: Math.max(0, RENIEC_DRIVER_MAX_LOOKUPS - next.count),
      blockedUntil: next.blockedUntil ?? null,
    };
  },
});
