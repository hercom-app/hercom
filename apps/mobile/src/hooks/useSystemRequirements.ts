import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import {
  openRequirementSetting,
  readSystemRequirements,
  requirementsAreSatisfied,
  type SystemRequirement,
  type SystemRequirementId,
} from "../lib/systemRequirements";

type AppMode = "client" | "driver";

/** Relee los requisitos cada vez que la app vuelve a primer plano. */
export function useSystemRequirements(mode: AppMode) {
  const [items, setItems] = useState<SystemRequirement[]>([]);
  const [isChecking, setIsChecking] = useState(true);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const ticket = generation.current + 1;
    generation.current = ticket;
    setIsChecking(true);
    try {
      const next = await readSystemRequirements(mode);
      if (generation.current === ticket) {
        setItems(next);
      }
    } finally {
      if (generation.current === ticket) {
        setIsChecking(false);
      }
    }
  }, [mode]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === "active") {
        void refresh();
      }
    };
    const subscription = AppState.addEventListener("change", onChange);
    return () => subscription.remove();
  }, [refresh]);

  const openSettingFor = useCallback(
    async (id: SystemRequirementId) => {
      await openRequirementSetting(id);
      await refresh();
    },
    [refresh],
  );

  return {
    items,
    allRequiredOk: requirementsAreSatisfied(items),
    isChecking,
    refresh,
    openSettingFor,
  };
}
