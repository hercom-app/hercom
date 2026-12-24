import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { requireFullAdmin, requireRole, requireUser } from "./lib/auth";

export const ratingTagAudienceValidator = v.union(
  v.literal("driver"),
  v.literal("client"),
);
export const ratingTagToneValidator = v.union(
  v.literal("positive"),
  v.literal("negative"),
);

const MAX_TAGS_PER_RATING = 6;
const MAX_LABEL_LENGTH = 40;

type RatingTagAudience = "driver" | "client";
type RatingTagTone = "positive" | "negative";

type DefaultTag = {
  slug: string;
  audience: RatingTagAudience;
  label: string;
  tone: RatingTagTone;
  sortOrder: number;
};

/** Semilla inicial. El superadmin puede cambiar, apagar o agregar etiquetas. */
const DEFAULT_TAGS: DefaultTag[] = [
  { slug: "driver-aseado", audience: "driver", label: "Conductor aseado", tone: "positive", sortOrder: 10 },
  { slug: "driver-precaucion", audience: "driver", label: "Maneja con precaución", tone: "positive", sortOrder: 20 },
  { slug: "driver-amable", audience: "driver", label: "Conductor amable", tone: "positive", sortOrder: 30 },
  { slug: "driver-puntual", audience: "driver", label: "Puntual", tone: "positive", sortOrder: 40 },
  { slug: "driver-comunicacion", audience: "driver", label: "Buena comunicación", tone: "positive", sortOrder: 50 },
  { slug: "driver-tarde", audience: "driver", label: "Llegó tarde", tone: "negative", sortOrder: 60 },
  { slug: "driver-brusco", audience: "driver", label: "Manejó de forma brusca", tone: "negative", sortOrder: 70 },
  { slug: "driver-poco-amable", audience: "driver", label: "Poco amable", tone: "negative", sortOrder: 80 },
  { slug: "client-puntual", audience: "client", label: "Cliente puntual", tone: "positive", sortOrder: 10 },
  { slug: "client-respetuoso", audience: "client", label: "Cliente respetuoso", tone: "positive", sortOrder: 20 },
  { slug: "client-amable", audience: "client", label: "Cliente amable", tone: "positive", sortOrder: 30 },
  { slug: "client-pago", audience: "client", label: "Pagó sin problemas", tone: "positive", sortOrder: 40 },
  { slug: "client-violento", audience: "client", label: "Cliente violento", tone: "negative", sortOrder: 50 },
  { slug: "client-maleducado", audience: "client", label: "Cliente maleducado", tone: "negative", sortOrder: 60 },
  { slug: "client-etilico", audience: "client", label: "Cliente en estado etílico", tone: "negative", sortOrder: 70 },
  { slug: "client-impuntual", audience: "client", label: "Cliente impuntual", tone: "negative", sortOrder: 80 },
  { slug: "client-no-pago", audience: "client", label: "No pagó el saldo", tone: "negative", sortOrder: 90 },
  { slug: "client-vehiculo-sucio", audience: "client", label: "Carro sucio", tone: "negative", sortOrder: 100 },
];

/** El cliente no valora el carro: en remplazo el vehículo es suyo. */
const RETIRED_SLUGS = ["driver-vehiculo-limpio", "driver-vehiculo-sucio"];

function normalizeLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

function slugFromLabel(audience: RatingTagAudience, label: string): string {
  const base = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${audience}-${base !== "" ? base : "etiqueta"}-${Date.now()}`;
}

async function seedDefaultsIfEmpty(ctx: MutationCtx): Promise<void> {
  const now = Date.now();
  const existing = await ctx.db.query("ratingTags").take(1);
  if (existing.length === 0) {
    for (const tag of DEFAULT_TAGS) {
      await ctx.db.insert("ratingTags", {
        slug: tag.slug,
        audience: tag.audience,
        label: tag.label,
        tone: tag.tone,
        sortOrder: tag.sortOrder,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  } else {
    for (const tag of DEFAULT_TAGS) {
      const found = await ctx.db
        .query("ratingTags")
        .withIndex("by_slug", (q) => q.eq("slug", tag.slug))
        .unique();
      if (found === null) {
        await ctx.db.insert("ratingTags", {
          slug: tag.slug,
          audience: tag.audience,
          label: tag.label,
          tone: tag.tone,
          sortOrder: tag.sortOrder,
          active: true,
          createdAt: now,
          updatedAt: now,
        });
      } else if (
        tag.slug === "client-vehiculo-sucio" &&
        found.label === "Dejó el vehículo sucio"
      ) {
        await ctx.db.patch(found._id, {
          label: tag.label,
          updatedAt: now,
        });
      }
    }
  }

  for (const slug of RETIRED_SLUGS) {
    const retired = await ctx.db
      .query("ratingTags")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (retired !== null && retired.active) {
      await ctx.db.patch(retired._id, {
        active: false,
        updatedAt: now,
      });
    }
  }
}

async function assertUniqueLabel(
  ctx: QueryCtx,
  audience: RatingTagAudience,
  label: string,
  exceptId?: Id<"ratingTags">,
): Promise<void> {
  const tags = await ctx.db
    .query("ratingTags")
    .withIndex("by_audience", (q) => q.eq("audience", audience))
    .collect();
  const needle = label.toLocaleLowerCase("es");
  const clash = tags.find(
    (tag) =>
      tag._id !== exceptId && tag.label.toLocaleLowerCase("es") === needle,
  );
  if (clash !== undefined) {
    throw new ConvexError("Ya existe una etiqueta con ese texto para este lado.");
  }
}

/**
 * Valida las etiquetas elegidas y devuelve ids + textos para guardar en la valoración.
 */
export async function resolveSelectedTags(
  ctx: MutationCtx,
  tagIds: Id<"ratingTags">[] | undefined,
  audience: RatingTagAudience,
): Promise<{ ids: Id<"ratingTags">[]; labels: string[] }> {
  if (tagIds === undefined || tagIds.length === 0) {
    return { ids: [], labels: [] };
  }
  const uniqueIds = [...new Set(tagIds)];
  if (uniqueIds.length > MAX_TAGS_PER_RATING) {
    throw new ConvexError(`Puedes marcar hasta ${MAX_TAGS_PER_RATING} comentarios.`);
  }
  const ids: Id<"ratingTags">[] = [];
  const labels: string[] = [];
  for (const tagId of uniqueIds) {
    const tag = await ctx.db.get(tagId);
    if (tag === null || !tag.active || tag.audience !== audience) {
      throw new ConvexError("Uno de los comentarios ya no está disponible.");
    }
    ids.push(tag._id);
    labels.push(tag.label);
  }
  return { ids, labels };
}

/**
 * Crea las etiquetas iniciales y oculta las que ya no aplican.
 * La app y el maestro lo llaman al abrir la valoración o el listado.
 */
export const ensureDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    await seedDefaultsIfEmpty(ctx);
    return null;
  },
});

/** Etiquetas activas que ve la app al valorar. */
export const listActive = query({
  args: {
    audience: ratingTagAudienceValidator,
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const tags = await ctx.db
      .query("ratingTags")
      .withIndex("by_audience", (q) => q.eq("audience", args.audience))
      .collect();
    return tags
      .filter((tag) => tag.active)
      .map((tag) => ({
        _id: tag._id,
        label: tag.label,
        tone: tag.tone,
        sortOrder: tag.sortOrder,
      }));
  },
});

/** Maestro: listado con conteo de uso para análisis. */
export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireFullAdmin(ctx);
    const tags = await ctx.db.query("ratingTags").collect();
    const ratings = await ctx.db.query("serviceRatings").collect();
    const counts = new Map<string, number>();
    for (const rating of ratings) {
      for (const tagId of rating.clientTagIds ?? []) {
        counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
      }
      for (const tagId of rating.driverTagIds ?? []) {
        counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
      }
    }
    return tags
      .slice()
      .sort((a, b) => {
        if (a.audience !== b.audience) {
          return a.audience.localeCompare(b.audience);
        }
        return a.sortOrder - b.sortOrder;
      })
      .map((tag) => ({
        _id: tag._id,
        slug: tag.slug,
        audience: tag.audience,
        label: tag.label,
        tone: tag.tone,
        sortOrder: tag.sortOrder,
        active: tag.active,
        usageCount: counts.get(tag._id) ?? 0,
      }));
  },
});

export const create = mutation({
  args: {
    audience: ratingTagAudienceValidator,
    label: v.string(),
    tone: ratingTagToneValidator,
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, "superadmin");
    const label = normalizeLabel(args.label);
    if (label.length < 2 || label.length > MAX_LABEL_LENGTH) {
      throw new ConvexError("El comentario debe tener entre 2 y 40 caracteres.");
    }
    await assertUniqueLabel(ctx, args.audience, label);
    const siblings = await ctx.db
      .query("ratingTags")
      .withIndex("by_audience", (q) => q.eq("audience", args.audience))
      .collect();
    const sortOrder =
      siblings.reduce((max, tag) => Math.max(max, tag.sortOrder), 0) + 10;
    const now = Date.now();
    return await ctx.db.insert("ratingTags", {
      slug: slugFromLabel(args.audience, label),
      audience: args.audience,
      label,
      tone: args.tone,
      sortOrder,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    tagId: v.id("ratingTags"),
    label: v.optional(v.string()),
    tone: v.optional(ratingTagToneValidator),
    sortOrder: v.optional(v.number()),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, "superadmin");
    const tag = await ctx.db.get(args.tagId);
    if (tag === null) {
      throw new ConvexError("Etiqueta no encontrada.");
    }
    const patch: {
      label?: string;
      tone?: RatingTagTone;
      sortOrder?: number;
      active?: boolean;
      updatedAt: number;
    } = { updatedAt: Date.now() };
    if (args.label !== undefined) {
      const label = normalizeLabel(args.label);
      if (label.length < 2 || label.length > MAX_LABEL_LENGTH) {
        throw new ConvexError("El comentario debe tener entre 2 y 40 caracteres.");
      }
      await assertUniqueLabel(ctx, tag.audience, label, tag._id);
      patch.label = label;
    }
    if (args.tone !== undefined) {
      patch.tone = args.tone;
    }
    if (args.sortOrder !== undefined) {
      if (!Number.isFinite(args.sortOrder)) {
        throw new ConvexError("El orden no es válido.");
      }
      patch.sortOrder = Math.round(args.sortOrder);
    }
    if (args.active !== undefined) {
      patch.active = args.active;
    }
    await ctx.db.patch(tag._id, patch);
    return tag._id;
  },
});
