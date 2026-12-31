import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { mercadopagoWebhook } from "./mercadopagoWebhookHttp";
import { oauthAppReturn } from "./oauthAppReturnHttp";

const http = httpRouter();

// Registra las rutas HTTP necesarias para Convex Auth.
auth.addHttpRoutes(http);

http.route({
  path: "/oauth-app-return",
  method: "GET",
  handler: oauthAppReturn,
});

http.route({
  path: "/mercadopago/webhook",
  method: "GET",
  handler: mercadopagoWebhook,
});

http.route({
  path: "/mercadopago/webhook",
  method: "POST",
  handler: mercadopagoWebhook,
});

export default http;
