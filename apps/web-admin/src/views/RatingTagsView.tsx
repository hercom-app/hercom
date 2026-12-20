import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@proyecto/backend";
import type { Id } from "@proyecto/backend/dataModel";
import {
  AdminCard,
  AdminLoading,
  AdminPage,
  AdminPageHeader,
  AdminTableWrap,
} from "../components/AdminLayout";
import {
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
  rowClass,
  selectClass,
  tableClass,
  tableHeadClass,
  tdClass,
  thClass,
} from "../lib/adminUi";

type Audience = "driver" | "client";
type Tone = "positive" | "negative";

function audienceLabel(audience: Audience): string {
  return audience === "driver" ? "Chofer" : "Cliente";
}

function toneLabel(tone: Tone): string {
  return tone === "positive" ? "A favor" : "A revisar";
}

export function RatingTagsView({ readOnly = false }: { readOnly?: boolean }) {
  const tags = useQuery(api.ratingTags.listForAdmin, {});
  const ensureDefaults = useMutation(api.ratingTags.ensureDefaults);
  const createTag = useMutation(api.ratingTags.create);
  const updateTag = useMutation(api.ratingTags.update);

  const [audience, setAudience] = useState<Audience>("driver");
  const [label, setLabel] = useState("");
  const [tone, setTone] = useState<Tone>("positive");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<Id<"ratingTags"> | null>(null);
  const [editingLabel, setEditingLabel] = useState("");

  useEffect(() => {
    void ensureDefaults({}).catch(() => {
      // El listado queda vacío si todavía no hay sesión válida.
    });
  }, [ensureDefaults]);

  const visible = useMemo(() => {
    if (tags === undefined) {
      return undefined;
    }
    return tags.filter((tag) => tag.audience === audience);
  }, [audience, tags]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (readOnly) {
      return;
    }
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      await createTag({ audience, label, tone });
      setLabel("");
      setMessage("Comentario agregado.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo agregar el comentario.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function saveLabel(tagId: Id<"ratingTags">) {
    setError(null);
    setMessage(null);
    try {
      await updateTag({ tagId, label: editingLabel });
      setEditingId(null);
      setMessage("Comentario actualizado.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo actualizar el comentario.",
      );
    }
  }

  async function toggleActive(tagId: Id<"ratingTags">, active: boolean) {
    setError(null);
    setMessage(null);
    try {
      await updateTag({ tagId, active: !active });
      setMessage(active ? "Comentario oculto en la app." : "Comentario visible en la app.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo cambiar el estado.",
      );
    }
  }

  async function changeTone(tagId: Id<"ratingTags">, next: Tone) {
    setError(null);
    try {
      await updateTag({ tagId, tone: next });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo cambiar el tono.",
      );
    }
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Comentarios de valoración"
        description="Etiquetas que el cliente y el chofer marcan al calificar. Sirven para contar casos como conductor aseado o cliente en estado etílico, sin depender del comentario libre."
      />

      <div className="flex flex-wrap gap-2">
        {(["driver", "client"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={item === audience ? btnPrimaryClass : btnSecondaryClass}
            onClick={() => {
              setAudience(item);
              setEditingId(null);
            }}
          >
            {item === "driver" ? "Valoran al chofer" : "Valoran al cliente"}
          </button>
        ))}
      </div>

      {!readOnly && (
        <AdminCard>
          <form className="grid gap-4 sm:grid-cols-[1fr_160px_auto]" onSubmit={handleCreate}>
            <label className="block">
              <span className={labelClass}>Nuevo comentario</span>
              <input
                className={inputClass}
                value={label}
                maxLength={40}
                onChange={(event) => setLabel(event.target.value)}
                placeholder={
                  audience === "driver"
                    ? "Ej. Conductor aseado"
                    : "Ej. Cliente maleducado"
                }
              />
            </label>
            <label className="block">
              <span className={labelClass}>Tono</span>
              <select
                className={selectClass}
                value={tone}
                onChange={(event) => setTone(event.target.value as Tone)}
              >
                <option value="positive">A favor</option>
                <option value="negative">A revisar</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                className={btnPrimaryClass}
                disabled={submitting || label.trim().length < 2}
              >
                {submitting ? "Guardando…" : "Agregar"}
              </button>
            </div>
          </form>
        </AdminCard>
      )}

      {message !== null && (
        <p className="text-sm text-emerald-700">{message}</p>
      )}
      {error !== null && <p className="text-sm text-red-600">{error}</p>}

      <AdminCard>
        {visible === undefined ? (
          <AdminLoading message="Cargando comentarios…" />
        ) : visible.length === 0 ? (
          <p className="text-sm text-slate-500">
            Todavía no hay comentarios para este lado.
          </p>
        ) : (
          <AdminTableWrap>
            <table className={tableClass}>
              <thead className={tableHeadClass}>
                <tr>
                  <th className={thClass}>Comentario</th>
                  <th className={thClass}>Lado</th>
                  <th className={thClass}>Tono</th>
                  <th className={thClass}>Veces marcado</th>
                  <th className={thClass}>Estado</th>
                  {!readOnly && <th className={thClass}>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {visible.map((tag) => (
                  <tr key={tag._id} className={rowClass}>
                    <td className={tdClass}>
                      {editingId === tag._id ? (
                        <input
                          className={inputClass}
                          value={editingLabel}
                          maxLength={40}
                          onChange={(event) => setEditingLabel(event.target.value)}
                        />
                      ) : (
                        tag.label
                      )}
                    </td>
                    <td className={tdClass}>{audienceLabel(tag.audience)}</td>
                    <td className={tdClass}>
                      {readOnly ? (
                        toneLabel(tag.tone)
                      ) : (
                        <select
                          className={selectClass}
                          value={tag.tone}
                          onChange={(event) =>
                            void changeTone(tag._id, event.target.value as Tone)
                          }
                        >
                          <option value="positive">A favor</option>
                          <option value="negative">A revisar</option>
                        </select>
                      )}
                    </td>
                    <td className={tdClass}>{tag.usageCount}</td>
                    <td className={tdClass}>
                      {tag.active ? "Visible" : "Oculto"}
                    </td>
                    {!readOnly && (
                      <td className={tdClass}>
                        <div className="flex flex-wrap gap-2">
                          {editingId === tag._id ? (
                            <>
                              <button
                                type="button"
                                className={btnPrimaryClass}
                                onClick={() => void saveLabel(tag._id)}
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                className={btnSecondaryClass}
                                onClick={() => setEditingId(null)}
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className={btnSecondaryClass}
                              onClick={() => {
                                setEditingId(tag._id);
                                setEditingLabel(tag.label);
                              }}
                            >
                              Editar
                            </button>
                          )}
                          <button
                            type="button"
                            className={btnSecondaryClass}
                            onClick={() => void toggleActive(tag._id, tag.active)}
                          >
                            {tag.active ? "Ocultar" : "Mostrar"}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableWrap>
        )}
      </AdminCard>
    </AdminPage>
  );
}
