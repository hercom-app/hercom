import type { Id } from "@proyecto/backend/dataModel";
import { canPlaceTripCall } from "../lib/tripCallWindow";
import { RoundAction } from "./driver/driverUi";
import { useTripCall } from "./TripCallHost";

export function TripCallRoundAction({
  serviceId,
  status,
}: {
  serviceId: Id<"services">;
  status: string;
}) {
  const { startCall } = useTripCall();
  if (!canPlaceTripCall(status)) {
    return null;
  }
  return (
    <RoundAction
      icon="phone"
      label="Llamar"
      onPress={() => {
        void startCall(serviceId);
      }}
    />
  );
}
