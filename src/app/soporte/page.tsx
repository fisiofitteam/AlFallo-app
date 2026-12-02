import Link from "next/link";
import { ArrowLeft, LifeBuoy, Mail, ShieldCheck, Smartphone } from "lucide-react";
import { AL_FALLO_LEGAL } from "@/lib/legal-identity";

export const metadata = {
  title: "Soporte de la app · Al Fallo Nutrition",
  description: "Ayuda con el acceso, los planes nutricionales, las descargas, los check-ins y la aplicación iOS de Al Fallo Nutrition.",
  alternates: { canonical: `${AL_FALLO_LEGAL.publicBaseUrl}/soporte` },
  robots: { index: true, follow: true },
};

export default function AlFalloSupport() {
  return <main className="min-h-screen bg-[#1a1021] px-5 py-10 text-white sm:py-14">
    <article className="mx-auto max-w-3xl">
      <Link href="/cliente/login" className="inline-flex items-center gap-2 text-sm text-[#ffacd3]"><ArrowLeft size={17} /> Volver a Al Fallo</Link>
      <div className="mt-8 flex items-center gap-4">
        <img src="/gasolina/al-fallo-logo.svg" width={90} height={95} alt="Al Fallo Nutrition" className="h-24 w-auto object-contain" />
        <div><p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#ff91c6]"><LifeBuoy size={16}/> Atención al usuario</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Soporte de Al Fallo</h1></div>
      </div>
      <p className="mt-5 text-sm leading-7 text-[#d3bacc]">Si tienes problemas de acceso, errores en tus planes, check-ins o Comunidad, contacta con el equipo de Al Fallo Nutrition. Esta página está disponible sin iniciar sesión, también para los revisores de la App Store.</p>
      <div className="mt-8 space-y-4">
        <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Mail size={20} className="text-[#ffacd3]"/> Contacto de soporte</h2>
          <p className="mt-3 text-sm leading-7 text-[#eddae6]">Escríbenos describiendo el problema, qué pantalla estabas utilizando y si usas la aplicación de iPhone o la versión web. Puedes incluir una captura, pero evita compartir contraseñas, documentos de identidad o datos de salud en el primer mensaje.</p>
          <a href={`mailto:${AL_FALLO_LEGAL.privacyContact}?subject=Soporte%20Al%20Fallo%20Nutrition`} className="mt-4 inline-block break-all rounded-xl bg-[#e6197e] px-4 py-3 text-sm font-bold text-white">{AL_FALLO_LEGAL.privacyContact}</a>
        </section>
        <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Smartphone size={20} className="text-[#ffacd3]"/> Preguntas frecuentes</h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-[#eddae6]">
            <div><h3 className="font-bold">No puedo acceder con mi usuario</h3><p>El acceso del iPhone está destinado a atletas de Al Fallo, no a las cuentas del panel profesional. Comprueba que utilizas la cuenta de atleta que te facilitó el equipo y, si el problema continúa, contáctanos.</p></div>
            <div><h3 className="font-bold">Mi plan no aparece o no se actualiza</h3><p>Comprueba tu conexión, cierra y vuelve a abrir la app. Si sigue sin aparecer el plan o alguna comida, comunícanos la pantalla afectada para que tu nutricionista lo revise.</p></div>
            <div><h3 className="font-bold">Quiero guardar el PDF de mi dieta</h3><p>Abre Mi plan y utiliza «Guardar o compartir PDF» en iPhone. Puedes guardar el archivo en la aplicación Archivos o compartirlo desde la hoja de iOS.</p></div>
            <div><h3 className="font-bold">He detectado un contenido inapropiado</h3><p>Dentro de Comunidad puedes denunciar publicaciones o comentarios y bloquear a otro atleta. Las denuncias se revisan desde el panel de moderación.</p></div>
          </div>
        </section>
        <section className="rounded-2xl border border-[#75465f] bg-[#2b1a2e] p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} className="text-[#ffacd3]"/> Tus datos personales</h2>
          <p className="mt-3 text-sm leading-7 text-[#eddae6]">Para conocer los datos tratados y solicitar acceso, rectificación o eliminación, consulta la información legal y las opciones de privacidad de Al Fallo.</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-[#ffacd3] underline">
            <Link href={AL_FALLO_LEGAL.privacyPath}>Política de privacidad</Link>
            <Link href={AL_FALLO_LEGAL.privacyChoicesPath}>Opciones de privacidad</Link>
            <Link href={AL_FALLO_LEGAL.legalNoticePath}>Aviso legal</Link>
          </div>
        </section>
      </div>
    </article>
  </main>;
}
