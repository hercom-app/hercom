import { Metadata } from "next";
import NextLink from "next/link";

export const metadata: Metadata = {
  title: "Eliminar cuenta",
  description: "Cómo pedir el borrado de una cuenta de Hercom.",
};

export default function EliminarCuentaPage() {
  return (
    <main className="section py-16">
      <h1 className="text-3xl font-semibold text-[#0B0B0C]">Eliminar cuenta</h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-[#5E6066]">
        Puedes borrar tu cuenta de cliente o de chofer desde la app Hercom, o
        pedirlo por escrito si ya no tienes el teléfono.
      </p>
      <h2 className="mt-8 text-xl font-semibold text-[#0B0B0C]">Desde la app</h2>
      <ol className="mt-3 max-w-2xl list-decimal space-y-2 pl-5 text-base leading-7 text-[#5E6066]">
        <li>Abre Hercom e inicia sesión.</li>
        <li>Si eres cliente, entra a Mi información. Si eres chofer, entra a Perfil.</li>
        <li>Toca Eliminar cuenta y confirma Eliminar mi cuenta.</li>
      </ol>
      <h2 className="mt-8 text-xl font-semibold text-[#0B0B0C]">Si no puedes entrar a la app</h2>
      <p className="mt-3 max-w-2xl text-base leading-7 text-[#5E6066]">
        Escribe desde el correo de la cuenta a{" "}
        <a className="text-[#0B70FE]" href="mailto:reclutamiento@ricardosymas.com">
          reclutamiento@ricardosymas.com
        </a>{" "}
        con el asunto «Eliminar cuenta Hercom» e indica el correo y el teléfono
        registrados. Te confirmamos cuando la cuenta quede cerrada.
      </p>
      <h2 className="mt-8 text-xl font-semibold text-[#0B0B0C]">Qué se borra</h2>
      <p className="mt-3 max-w-2xl text-base leading-7 text-[#5E6066]">
        Se cierra el acceso y se borran el perfil, las fotos, los lugares
        guardados y los chats de soporte. Las llamadas por internet no se
        graban ni se guardan. Los viajes ya hechos se conservan sin
        tu nombre ni tu teléfono, durante el plazo legal indicado en la{" "}
        <NextLink className="text-[#0B70FE]" href="/politica-de-privacidad">
          política de privacidad
        </NextLink>
        . Si hay un viaje activo, hay que terminarlo o cancelarlo antes. Si la
        billetera del chofer tiene saldo, en la misma pantalla de Eliminar
        cuenta se abre el chat de soporte para pedir el cierre; cuando el saldo
        queda en cero, se puede borrar la cuenta.
      </p>
    </main>
  );
}
