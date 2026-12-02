import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import { AL_FALLO_LEGAL } from "@/lib/legal-identity";

export const metadata = {
  title: "Aviso legal · Al Fallo Nutrition",
  description: "Identificación fiscal del titular de Al Fallo Nutrition, condiciones generales de uso y contacto.",
  alternates: { canonical: `${AL_FALLO_LEGAL.publicBaseUrl}${AL_FALLO_LEGAL.legalNoticePath}` },
  robots: { index: true, follow: true },
};

export default function AvisoLegalPage() {
  return <main className="min-h-screen bg-[#1a1021] px-5 py-10 text-white sm:py-14">
    <article className="mx-auto max-w-3xl">
      <Link href="/cliente/login" className="inline-flex items-center gap-2 text-sm text-[#ffb4db]"><ArrowLeft size={17}/> Volver a Al Fallo</Link>
      <div className="mt-8 flex items-center gap-4">
        <img src="/gasolina/al-fallo-logo.svg" width={90} height={95} alt="Al Fallo Nutrition" className="h-24 w-auto object-contain" />
        <div><p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#ff91c6]"><Scale size={16}/> Información del prestador</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Aviso legal</h1></div>
      </div>
      <p className="mt-6 text-sm leading-7 text-[#d3bacc]">Última actualización: 2 de diciembre de 2026. Identificación del prestador y condiciones generales de acceso a la aplicación Al Fallo Nutrition, conforme a la normativa española de servicios de la sociedad de la información.</p>
      <div className="mt-8 space-y-6 rounded-[26px] border border-[#75465f] bg-[#2b1a2e] p-6 text-sm leading-7 text-[#eddae6] sm:p-9">
        <section className="space-y-2">
          <h2 className="font-bold text-[#ffacd3]">1. Titular e identificación fiscal</h2>
          <p>Nombre y apellidos: <strong>{AL_FALLO_LEGAL.controllerName}</strong>.</p>
          <p>NIF: <strong>{AL_FALLO_LEGAL.taxId}</strong>.</p>
          <p>Nombre comercial: <strong>{AL_FALLO_LEGAL.tradeName}</strong>.</p>
          <p>Domicilio fiscal y postal: <strong>{AL_FALLO_LEGAL.fiscalAddress}</strong>.</p>
          <p>Correo electrónico de contacto: <a href={`mailto:${AL_FALLO_LEGAL.privacyContact}`} className="font-semibold text-[#ffacd3] underline">{AL_FALLO_LEGAL.privacyContact}</a>.</p>
          <p>Dirección de esta aplicación: <a href={AL_FALLO_LEGAL.publicBaseUrl} className="font-semibold text-[#ffacd3] underline">{AL_FALLO_LEGAL.publicBaseUrl}</a>.</p>
        </section>
        <section className="space-y-2 border-t border-[#75465f] pt-5">
          <h2 className="font-bold text-[#ffacd3]">2. Objeto y uso de la aplicación</h2>
          <p>La aplicación permite a los atletas que tienen acceso autorizado consultar su seguimiento nutricional, planes, formularios, check-ins y recursos de Comunidad. El acceso a los servicios personalizados requiere una cuenta válida y puede depender de una contratación previa.</p>
          <p>La información orientativa que se publica de forma abierta no sustituye una valoración nutricional o médica individualizada. Ante síntomas o patologías, deben seguirse las indicaciones del profesional sanitario competente.</p>
        </section>
        <section className="space-y-2 border-t border-[#75465f] pt-5">
          <h2 className="font-bold text-[#ffacd3]">3. Condiciones de uso y propiedad intelectual</h2>
          <p>Los textos, diseños, materiales educativos, planes y otros contenidos propios de Al Fallo están protegidos por los derechos aplicables. Su reproducción o distribución fuera de los usos autorizados requiere permiso del titular o del titular de los derechos correspondientes.</p>
          <p>El usuario deberá utilizar las funcionalidades de manera lícita, respetar la confidencialidad de sus credenciales y evitar contenido abusivo, engañoso, discriminatorio o que vulnera derechos de terceros. La Comunidad permite denunciar y bloquear contenidos y usuarios; el equipo se reserva la moderación conforme a las normas del servicio.</p>
        </section>
        <section className="space-y-2 border-t border-[#75465f] pt-5">
          <h2 className="font-bold text-[#ffacd3]">4. Servicio contratado y responsabilidad</h2>
          <p>El alcance, precio, duración, seguimiento y condiciones de pago del asesoramiento personalizado son los pactados en cada contratación. Este aviso general no modifica ni sustituye los términos particulares aceptados por el cliente.</p>
          <p>Se adoptan medidas razonables de disponibilidad y seguridad; pueden existir interrupciones por mantenimiento o incidencias de proveedores. Los resultados deportivos o físicos dependen de circunstancias individuales y no se garantizan marcas, transformaciones o resultados específicos.</p>
        </section>
        <section className="space-y-2 border-t border-[#75465f] pt-5">
          <h2 className="font-bold text-[#ffacd3]">5. Privacidad, cookies y contacto</h2>
          <p>Consulta nuestra <Link href={AL_FALLO_LEGAL.privacyPath} className="font-semibold text-[#ffacd3] underline">política de privacidad</Link> para conocer las categorías de datos tratados, sus finalidades, proveedores y los procedimientos para ejercer derechos o solicitar la eliminación de tu cuenta.</p>
          <p>Si necesitas comunicar una incidencia de seguridad, una solicitud de privacidad o un problema de acceso, puedes escribir a <a href={`mailto:${AL_FALLO_LEGAL.privacyContact}`} className="font-semibold text-[#ffacd3] underline">{AL_FALLO_LEGAL.privacyContact}</a>.</p>
        </section>
        <section className="space-y-2 border-t border-[#75465f] pt-5">
          <h2 className="font-bold text-[#ffacd3]">6. Legislación aplicable</h2>
          <p>Con carácter general se aplica la legislación española, sin perjuicio de los derechos de consumidores y usuarios y de las normas imperativas que resulten aplicables en cada caso.</p>
        </section>
      </div>
      <p className="mt-6 text-center text-xs text-[#bda9ba]">Al Fallo Nutrition · {AL_FALLO_LEGAL.controllerName}</p>
    </article>
  </main>;
}
