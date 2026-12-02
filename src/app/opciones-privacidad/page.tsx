import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, UserRoundCog, Mail, Trash2 } from "lucide-react";
import { AL_FALLO_LEGAL } from "@/lib/legal-identity";

export const metadata = {
  title: "Opciones de privacidad · Al Fallo Nutrition",
  description: "Cómo consultar, rectificar o solicitar la eliminación de tus datos y gestionar tu privacidad en Al Fallo Nutrition.",
  alternates: { canonical: AL_FALLO_LEGAL.privacyChoicesUrl },
  robots: { index: true, follow: true },
};

export default function PrivacyChoices() {
  return (
    <main className="min-h-screen bg-[#1a1021] px-5 py-10 text-white sm:py-14">
      <article className="mx-auto max-w-3xl">
        <Link href="/cliente/login" className="inline-flex items-center gap-2 text-sm text-[#ffb4db]"><ArrowLeft size={17} /> Volver a Al Fallo</Link>
        <div className="mt-8 flex items-center gap-4">
          <img src="/gasolina/al-fallo-logo.svg" width={90} height={95} alt="Al Fallo Nutrition" className="h-24 w-auto object-contain" />
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#ff91c6]"><ShieldCheck size={16}/> Protección de datos</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Opciones de privacidad</h1>
          </div>
        </div>
        <p className="mt-6 text-sm leading-7 text-[#d3bacc]">Puedes ejercer tus derechos sobre los datos que tratamos en Al Fallo Nutrition. Esta información es pública y no requiere iniciar sesión. Para consultar o modificar datos concretos de tu cuenta será necesario identificarte de forma segura.</p>
        <div className="mt-8 grid gap-4">
          <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
            <div className="flex items-center gap-3"><UserRoundCog size={22} className="text-[#ffacd3]"/><h2 className="text-lg font-bold">Consultar y gestionar tu cuenta</h2></div>
            <p className="mt-3 text-sm leading-7 text-[#eddae6]">Accede con tu cuenta de atleta para revisar tu información, consultar los enlaces legales y gestionar los bloqueos que hayas aplicado en Comunidad.</p>
            <Link href="/cliente/cuenta" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#e6197e] px-4 py-2.5 text-sm font-bold text-white">Ir a Mi cuenta <ArrowRight size={17}/></Link>
            <p className="mt-3 text-xs text-[#bda9ba]">Si aún no has iniciado sesión, te pediremos que lo hagas.</p>
          </section>
          <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
            <div className="flex items-center gap-3"><Trash2 size={22} className="text-[#ffacd3]"/><h2 className="text-lg font-bold">Solicitar eliminación de tu cuenta</h2></div>
            <p className="mt-3 text-sm leading-7 text-[#eddae6]">Desde <strong>Mi cuenta y privacidad</strong> puedes solicitar la eliminación de tu cuenta y los datos asociados. La solicitud no equivale a cerrar únicamente la sesión. Revisaremos los datos que correspondan suprimir y los que deban conservarse legalmente, y te informaremos de su tramitación.</p>
            <Link href="/cliente/cuenta" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#ffacd3]/50 px-4 py-2.5 text-sm font-bold text-[#ffacd3]">Solicitar eliminación <ArrowRight size={17}/></Link>
          </section>
          <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
            <div className="flex items-center gap-3"><Mail size={22} className="text-[#ffacd3]"/><h2 className="text-lg font-bold">Ejercer derechos o contactar</h2></div>
            <p className="mt-3 text-sm leading-7 text-[#eddae6]">Para solicitar acceso, rectificación, portabilidad, limitación del tratamiento, oposición o retirada del consentimiento cuando corresponda, escribe al responsable <strong>{AL_FALLO_LEGAL.controllerName}</strong> a través de:</p>
            <a href={`mailto:${AL_FALLO_LEGAL.privacyContact}`} className="mt-3 inline-block break-all text-sm font-bold text-[#ffacd3] underline">{AL_FALLO_LEGAL.privacyContact}</a>
            <p className="mt-3 text-xs leading-6 text-[#bda9ba]">Para proteger tus datos, podremos verificar tu identidad antes de atender una solicitud. Responderemos dentro de los plazos establecidos por la normativa aplicable.</p>
          </section>
        </div>
        <div className="mt-7 flex flex-wrap gap-5 text-sm text-[#ffacd3]">
          <Link className="underline" href={AL_FALLO_LEGAL.privacyPath}>Política de privacidad</Link>
          <Link className="underline" href={AL_FALLO_LEGAL.legalNoticePath}>Aviso legal</Link>
        </div>
      </article>
    </main>
  );
}
