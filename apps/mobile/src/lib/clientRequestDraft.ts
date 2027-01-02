import * as SecureStore from "expo-secure-store";
import type { AddressDraft } from "./addressDraft";

const DRAFT_KEY = "hercomClientRequestDraft";

export type ClientRequestDraft = {
  /** @deprecated No se persiste: el punto de recojo sale siempre del GPS al abrir. */
  origin: string;
  originLat: number | null;
  originLng: number | null;
  originPlaceId: string | null;
  destination: AddressDraft;
  extraDestinations: AddressDraft[];
  serviceHours: number | null;
  department: string;
  province: string;
  district: string;
  notes: string;
  forSelf: boolean | null;
  passengerName: string;
  passengerPhone: string;
  pickupDay: number | null;
  scheduledPickupAt: number | null;
  /**
   * 2 = hora, tiempo y para quién solo vienen llenos si el cliente los eligió.
   * Borradores anteriores traían esos campos ya marcados y no se restauran.
   */
  choiceVersion?: 2;
  flowStep: "compose" | "confirm";
};

let memoryDraft: ClientRequestDraft | null = null;

export function peekClientRequestDraft(): ClientRequestDraft | null {
  return memoryDraft;
}

export function rememberClientRequestDraft(draft: ClientRequestDraft | null): void {
  memoryDraft = draft;
}

function stripEphemeralOrigin(draft: ClientRequestDraft): ClientRequestDraft {
  return {
    ...draft,
    origin: "",
    originLat: null,
    originLng: null,
    originPlaceId: null,
  };
}

function hasContent(draft: ClientRequestDraft): boolean {
  return (
    draft.destination.address.trim() !== "" ||
    draft.notes.trim() !== "" ||
    draft.passengerName.trim() !== "" ||
    draft.extraDestinations.some((stop) => stop.address.trim() !== "")
  );
}

export async function loadClientRequestDraft(): Promise<ClientRequestDraft | null> {
  if (memoryDraft !== null) {
    return memoryDraft;
  }
  const raw = await SecureStore.getItemAsync(DRAFT_KEY);
  if (raw === null || raw.trim() === "") {
    return null;
  }
  try {
    const parsed = stripEphemeralOrigin(JSON.parse(raw) as ClientRequestDraft);
    if (!hasContent(parsed)) {
      return null;
    }
    memoryDraft = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveClientRequestDraft(draft: ClientRequestDraft): Promise<void> {
  const stored = stripEphemeralOrigin(draft);
  memoryDraft = stored;
  if (!hasContent(stored)) {
    await SecureStore.deleteItemAsync(DRAFT_KEY).catch(() => undefined);
    return;
  }
  await SecureStore.setItemAsync(DRAFT_KEY, JSON.stringify(stored));
}

export async function clearClientRequestDraft(): Promise<void> {
  memoryDraft = null;
  await SecureStore.deleteItemAsync(DRAFT_KEY).catch(() => undefined);
}
