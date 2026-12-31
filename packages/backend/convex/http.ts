import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { mercadopagoWebhook } from "./mercadopagoWebhookHttp";

const http = httpRouter();

// Registra las rutas HTTP necesarias para Convex Auth.
auth.addHttpRoutes(http);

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
