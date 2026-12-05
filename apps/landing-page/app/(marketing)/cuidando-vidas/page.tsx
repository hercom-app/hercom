import { Metadata } from "next";
import Image, { StaticImageData } from "next/image";
import NextLink from "next/link";
import { ReactNode } from "react";

import { PageHero } from "@/components/page-hero";
import { StoreBadges } from "@/components/store-badges";
import CuidandoVidasImg from "@/assets/cliente_background.png";
import PasoTomaImg from "@/assets/paso-toma.jpg";
import PasoNoManejesImg from "@/assets/paso-no-manejes.jpg";
import PasoChoferImg from "@/assets/servicios_background.png";
import AppScreenImg from "@/assets/splash.jpg";

export const metadata: Metadata = {
  title: "Cuidando vidas",
  description:
    "Tomar y manejar puede terminar en un accidente, una multa, la cárcel o la muerte. Hercom cuida esa decisión.",
};

const STEPS: {
  title: string;
  body: string;
  image: StaticImageData;
  imageAlt: string;
  imageClassName: string;
}[] = [
  {
    title: "¡No te Preocupes!",
    body: "Disfruta tu reunión, salida o celebración con tranquilidad, sabiendo que el regreso no depende de que arriesgues tu vida ni tu licencia.",
    image: PasoTomaImg,
    imageAlt: "Amigos brindando en una reunión",
    imageClassName: "object-center",
  },
  {
    title: "No manejes",
    body: "Deja las llaves a un lado en cuanto empieces a tomar; evitar ponerte al volante es la decisión que frena multas, delitos y tragedias.",
    image: PasoNoManejesImg,
    imageAlt: "Llaves del auto dejadas sobre la mesa junto a un vaso",
    imageClassName: "object-[40%_60%]",
  },
  {
    title: "Pide tu chofer con Hercom",
    body: "Solicita un conductor profesional desde la app o la web para volver a casa en tu propio auto con total respaldo.",
    image: PasoChoferImg,
    imageAlt: "Chofer HERCOM manejando el auto de un cliente",
    imageClassName: "object-[70%_40%]",
  },
];

function Mark({ children }: { children: ReactNode }) {
  return (
    <strong className="rounded-md bg-primary/10 px-1.5 py-0.5 font-bold text-primary">
      {children}
    </strong>
  );
}

function ChapterHeading({
  number,
  children,
}: {
  number: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline gap-4">
      <span className="text-sm font-bold tracking-[0.2em] text-primary">
        {number}
      </span>
      <h3 className="text-2xl font-bold leading-tight tracking-tight text-balance sm:text-3xl">
        {children}
      </h3>
    </div>
  );
}

const articleText =
  "space-y-6 text-lg leading-[1.85] text-default-700 dark:text-default-600";

export default function Page() {
  return (
    <>
      <PageHero
        description={
          <p>
            Si vas a beber no tomes el volante. Un chofer para remplazo te
            llevará de regreso con tu familia en la comodidad de tu propio
            vehículo.
          </p>
        }
        image={CuidandoVidasImg}
        imageAlt="Familia viajando segura con HERCOM"
        imageClassName="object-[50%_42%]"
        title="Tomar y manejar no es una anécdota"
      />

      <section className="section pb-16 lg:pb-24">
        <div className="border-t border-default-200 pt-12 dark:border-default-100 lg:pt-16">
          <header className="mx-auto max-w-4xl text-center">
            <h2 className="text-3xl font-bold leading-[1.1] tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Desde el primer motor en las calles, proteger la vida siempre fue
              el verdadero reto
            </h2>
            <div className="mx-auto mt-8 h-1 w-16 rounded-full bg-primary" />
          </header>

          <div className="mx-auto mt-14 max-w-3xl space-y-16 lg:mt-20 lg:space-y-20">
            <article>
              <ChapterHeading number="1896">
                El primer accidente y el nacimiento de la responsabilidad vial
              </ChapterHeading>
              <div className={`mt-6 ${articleText}`}>
                <p className="first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-7xl first-letter:font-bold first-letter:leading-[0.8] first-letter:text-primary">
                  El 30 de mayo de 1896, en las calles de Nueva York, la
                  emoción por la invención del automóvil chocó por primera vez
                  con la seguridad humana. Henry Wells probaba su flamante
                  Duryea Motor Wagon cuando impactó a Evelyn Thomas, quien iba
                  en bicicleta a su trabajo. Evelyn se convirtió en la primera
                  persona hospitalizada por un accidente de tránsito, y Henry
                  en el primer conductor arrestado de la historia. Ese día
                  nacieron también las primeras sanciones y multas: la
                  sociedad entendió que tener un vehículo exige una enorme
                  responsabilidad al volante.
                </p>
              </div>
            </article>

            <article>
              <ChapterHeading number="PERÚ">
                La realidad en el Perú: cifras, alcohol, multas y consecuencias
              </ChapterHeading>

              <div className={`mt-6 ${articleText}`}>
                <p>
                  En el Perú, los accidentes de tránsito dejaron{" "}
                  <Mark>2,979 fallecidos en 2025</Mark> —cerca de 8 muertes
                  cada día— y <Mark>2,664 muertes hasta octubre de 2026</Mark>{" "}
                  según el SINADEF, con más de <Mark>10,000 fallecidos</Mark>{" "}
                  en los últimos cinco años.
                </p>
                <p>
                  Con límites de <Mark>0.5 g/l</Mark> en sangre para
                  particulares y <Mark>0.25 g/l</Mark> para transporte público
                  o carga, cruzar ese umbral trae consecuencias severas:
                </p>
                <blockquote className="space-y-6 border-l-4 border-primary pl-6">
                  <p>
                    Conducir ebrio o negarse al examen (M.2) implica una multa
                    de <Mark>S/ 2,750</Mark> (50 % de la UIT), suspensión de
                    licencia por 3 años e internamiento del vehículo. Si ocurre
                    un accidente bajo los efectos del alcohol (M.1), la multa
                    sube a <Mark>S/ 5,500</Mark> (100 % de la UIT), con
                    cancelación e inhabilitación definitiva del brevete,
                    retención de licencia y responsabilidad solidaria del
                    propietario si prestó el auto.
                  </p>
                </blockquote>
                <p>
                  A nivel penal, conducir en estado de ebriedad se sanciona
                  como delito de peligro común con pena de cárcel, y ante un
                  accidente con heridos o fallecidos escala a lesiones graves u
                  homicidio culposo, implicando condenas de más años de
                  prisión.
                </p>
              </div>
            </article>

            <article className="rounded-[2rem] bg-default-100 p-8 dark:bg-default-50 sm:p-12">
              <ChapterHeading number="HOY">
                La prevención moderna está en tus manos
              </ChapterHeading>
              <div className={`mt-6 ${articleText}`}>
                <p>
                  No podemos cambiar la historia de 1896, pero sí podemos
                  evitar que se repita hoy. Por eso creamos HERCOM – Chofer
                  para remplazo: para transformar la prevención en una acción
                  simple desde tu celular.
                </p>
                <p>
                  Profesionalizamos a quienes van al volante bajo estrictos
                  estándares de seguridad, brindándote respaldo inmediato las
                  24 horas para que nunca tengas que arriesgarte si estás
                  cansado, estresado o tomaste unas copas. Porque el mejor
                  viaje siempre es el que termina contigo sano y salvo en casa.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-default-100/70 py-16 dark:bg-default-50/50 lg:py-24">
        <div className="section">
          <h2 className="mx-auto max-w-4xl text-center text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">
            ¿QUE HACER EN CASO SI HE TOMADO Y ESTOY CON MI VEHICULO?
          </h2>

          <ol className="mx-auto mt-14 max-w-3xl space-y-10 lg:space-y-12">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:gap-10 sm:text-left"
              >
                <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-full bg-default-200 ring-4 ring-white shadow-lg dark:ring-default-100 sm:h-40 sm:w-40">
                  <Image
                    fill
                    alt={step.imageAlt}
                    className={`object-cover ${step.imageClassName}`}
                    placeholder="blur"
                    sizes="160px"
                    src={step.image}
                  />
                </div>
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    {index + 1}. {step.title}
                  </h3>
                  <p className="mt-2 text-lg leading-relaxed text-default-600">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mx-auto mt-16 grid max-w-5xl items-center gap-10 overflow-hidden rounded-[2rem] bg-primary px-6 py-12 text-white sm:px-12 lg:mt-20 lg:grid-cols-[1fr_auto] lg:gap-16 lg:px-16 lg:py-16">
            <div className="order-2 text-center lg:order-1 lg:text-left">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/70">
                HERCOM – Chofer para remplazo
              </p>
              <p className="mt-4 text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl">
                Pide tu chofer con Hercom
              </p>
              <div className="mt-8 flex flex-col items-center gap-6 lg:items-start">
                <NextLink
                  className="rounded-full bg-white px-7 py-3.5 font-semibold text-primary transition-opacity hover:opacity-90"
                  href="/#descarga"
                >
                  Descargar la app
                </NextLink>
                <StoreBadges />
              </div>
            </div>

            <div className="order-1 mx-auto lg:order-2">
              <div className="relative w-56 rounded-[2.75rem] border-[10px] border-neutral-900 bg-neutral-900 shadow-2xl sm:w-64">
                <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-neutral-900" />
                <div className="relative aspect-[557/1024] overflow-hidden rounded-[2rem] bg-white">
                  <Image
                    fill
                    alt="App HERCOM – Chofer para remplazo"
                    className="object-cover"
                    placeholder="blur"
                    sizes="256px"
                    src={AppScreenImg}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
