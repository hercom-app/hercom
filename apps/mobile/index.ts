import { registerRootComponent } from "expo";
import "./src/lib/sentry";
import "./src/lib/appErrorReporter";
import "./src/lib/backgroundTripTracking";
import App from "./App";

registerRootComponent(App);
