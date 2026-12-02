import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AL_FALLO_LEGAL } from "@/lib/legal-identity";

export const metadata = {
  title: "Política de privacidad · Al Fallo Nutrition",
  description: "Tratamiento de datos personales en los servicios de Al Fallo Nutrition, la aplicación de atletas y el recurso GASOLINA.",
  alternates: { canonical: AL_FALLO_LEGAL.privacyUrl },
  robots: { index: true, follow: true },
};

const mail = `mailto:${AL_FALLO_LEGAL.privacyContact}`;
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-2 border-b border-[#74405e] pb-6 last:border-b-0 last:pb-0">
    <h2 className="text-base font-bold text-[#ffacd3]">{title}</h2>
    <div className="space-y-3 text-sm leading-7 text-[#eddae6]">{children}</div>
  </section>;
}
export default function AlFalloPrivacyPolicy() {
  return <main className="min-h-screen bg-[#1a1021] px-5 py-10 text-white sm:py-14">
    <article className="mx-auto max-w-3xl">
      <Link href="/cliente/login" className="inline-flex items-center gap-2 text-sm text-[#ffb4db]"><ArrowLeft size={17}/> Volver a Al Fallo</Link>
      <div className="mt-8 flex items-center gap-4">
        <img src="/gasolina/al-fallo-logo.svg" width={90} height={95} alt="Al Fallo Nutrition" className="h-24 w-auto object-contain" />
        <div><p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#ff91c6]"><ShieldCheck size={16}/> Protección de datos</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Política de privacidad</h1></div>
      </div>
      <p className="mt-6 text-sm leading-7 text-[#d3bacc]">Última actualización: 2 de diciembre de 2026. Esta política describe el tratamiento de información en la aplicación Al Fallo Nutrition y los recursos interactivos publicados en <strong>alfallonutrition.vercel.app</strong>, incluidos los accesos que todavía utilizan el dominio técnico anterior. La web corporativa externa puede disponer de información legal propia que debe mantenerse coherente con este documento.</p>
      <div className="mt-8 space-y-6 rounded-[26px] border border-[#75465f] bg-[#2b1a2e] p-6 sm:p-9">
        <Section title="1. Responsable del tratamiento y contacto">
          <p>El responsable del tratamiento es <strong>{AL_FALLO_LEGAL.controllerName}</strong>, profesional autónomo y titular del servicio {AL_FALLO_LEGAL.tradeName}.</p>
          <p>NIF del titular: <strong>{AL_FALLO_LEGAL.taxId}</strong>. Domicilio fiscal y postal: <strong>{AL_FALLO_LEGAL.fiscalAddress}</strong>.</p>
          <p>Contacto para ejercer derechos y realizar consultas sobre el uso de datos personales: <a className="font-semibold text-[#ffacd3] underline" href={mail}>{AL_FALLO_LEGAL.privacyContact}</a>. Las consultas comerciales y de nutrición pueden atenderse también por los canales habituales del equipo, sin cambiar la identidad del responsable.</p>
        </Section>
        <Section title="2. Qué datos personales tratamos">
          <p><strong>Identificación y contacto:</strong> nombre, apellidos, email, teléfono cuando sea necesario, identificador interno de usuario, credenciales protegidas y registros de sesión.</p>
          <p><strong>Nutrición y salud:</strong> medidas corporales, evolución, hábitos alimentarios, objetivos deportivos, actividad y entrenamientos, alimentos y cantidades, alergias, intolerancias, restricciones, información sanitaria y medicación que el usuario aporte, respuestas a anamnesis, formularios y check-ins. Parte de esta información puede constituir una categoría especial de datos.</p>
          <p><strong>Uso del servicio:</strong> planes nutricionales, feedback de profesionales, documentos o fotografías aportadas, progreso y datos relativos a la contratación, facturación y atención de incidencias.</p>
          <p><strong>Comunidad:</strong> publicaciones, imágenes, comentarios, reacciones, denuncias de contenido, bloqueos y decisiones de moderación.</p>
          <p><strong>Recursos interactivos:</strong> en GASOLINA, el nombre y las respuestas del test; usuario de Instagram si se facilita voluntariamente; procedencia de la campaña y clic en el enlace de WhatsApp, cuando corresponda.</p>
          <p>Para el funcionamiento y seguridad técnica también pueden tratarse datos de conexión, dirección IP, fecha y hora de solicitudes y registros técnicos de errores o actividad de la plataforma, según la configuración de los proveedores.</p>
        </Section>
        <Section title="3. Finalidades y bases jurídicas">
          <p>Utilizamos los datos para gestionar el acceso, ofrecer el servicio de nutrición y seguimiento contratado, elaborar y revisar planes, contestar solicitudes, mantener el funcionamiento y seguridad de la aplicación y administrar las obligaciones contractuales y fiscales. La base jurídica será, según el caso, la ejecución del contrato o medidas precontractuales, las obligaciones legales y el interés legítimo en mantener la seguridad y prevenir abusos, con las garantías aplicables.</p>
          <p>Para tratar categorías especiales de datos de salud se solicita el <strong>consentimiento explícito</strong> cuando sea la base jurídica aplicable. La retirada de dicho consentimiento puede impedir ciertas funciones esenciales del seguimiento personalizado y no afecta a tratamientos previos lícitos ni a datos que deban conservarse legalmente.</p>
          <p>El contenido que un atleta publica voluntariamente en Comunidad podrá ser visible para los demás usuarios autorizados del servicio. Se emplean mecanismos de revisión, denuncia y bloqueo. No se utilizan las respuestas del recurso GASOLINA para suscribir automáticamente a comunicaciones comerciales.</p>
          <p>Si se ofrecen comunicaciones promocionales por canales específicos, se solicitará el consentimiento correspondiente cuando sea exigible y se facilitará la posibilidad de dejar de recibirlas.</p>
        </Section>
        <Section title="4. Equipo, proveedores y herramientas de IA">
          <p>Los nutricionistas y demás profesionales autorizados del equipo acceden únicamente a la información que necesitan para prestar el servicio, dentro de sus permisos. Los prestadores técnicos pueden incluir <strong>Vercel</strong> (alojamiento y funciones de la aplicación, almacenamiento de archivos mediante Vercel Blob), <strong>Neon</strong> (base de datos) y los proveedores de servicios conectados necesarios.</p>
          <p>La aplicación dispone de funcionalidades de ayuda a la preparación y revisión de contenido o planes mediante tecnologías de inteligencia artificial, con integración técnica de <strong>Anthropic</strong>. Cuando se utilizan, pueden procesarse los datos pertinentes para la tarea, bajo los controles y acuerdos aplicables; los resultados requieren revisión profesional y no equivalen a decisiones clínicas automáticas.</p>
          <p>Otras funciones pueden abrir contenidos de <strong>YouTube/Google</strong>, conversaciones de <strong>WhatsApp/Meta</strong> o integraciones de agenda y comunicación cuando estén configuradas. En esos casos, los proveedores pueden tratar los datos necesarios conforme a sus propias políticas y a la configuración del servicio.</p>
          <p>El acceso de proveedores desde fuera del Espacio Económico Europeo, cuando exista, deberá ampararse en una decisión de adecuación o en las garantías de transferencia previstas en el RGPD. La localización de un servidor europeo no garantiza por sí sola la ausencia de transferencias internacionales.</p>
        </Section>
        <Section title="5. Plazos de conservación">
          <p>Conservaremos los datos personales mientras exista una relación con el usuario o sean necesarios para prestar el servicio. Tras finalizarla o solicitarse la eliminación, suprimiremos los datos que ya no resulten necesarios, salvo información cuya conservación sea obligatoria por normativa fiscal, contractual, sanitaria o para atender responsabilidades durante los plazos aplicables. Esos datos se mantendrán limitados a la finalidad que justifique su conservación.</p>
          <p>Las denuncias y decisiones de moderación se conservarán durante el tiempo necesario para gestionar incidencias, garantizar la seguridad y atender posibles responsabilidades. Se revisará periódicamente su necesidad.</p>
        </Section>
        <Section title="6. Derechos y eliminación de cuenta">
          <p>Puedes solicitar acceso, rectificación, supresión, limitación del tratamiento, oposición, portabilidad y retirada de consentimiento, cuando proceda, escribiendo a <a className="font-semibold text-[#ffacd3] underline" href={mail}>{AL_FALLO_LEGAL.privacyContact}</a>.</p>
          <p>Si tienes cuenta de atleta, puedes iniciar la solicitud de eliminación directamente en <Link href="/cliente/cuenta" className="font-semibold text-[#ffacd3] underline">Mi cuenta y privacidad</Link>. También hemos reunido tus opciones en la <Link href={AL_FALLO_LEGAL.privacyChoicesPath} className="font-semibold text-[#ffacd3] underline">página de opciones de privacidad</Link>. Pediremos una confirmación y registraremos la solicitud, que será revisada para garantizar la supresión de los datos que corresponda sin eliminar los sujetos a conservación legal.</p>
          <p>Responderemos a las solicitudes de derechos conforme a los plazos legalmente aplicables, normalmente en el plazo de un mes, salvo ampliación justificada. Puedes presentar una reclamación ante la <a href="https://www.aepd.es/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#ffacd3] underline">Agencia Española de Protección de Datos</a>.</p>
        </Section>
        <Section title="7. Seguridad, menores y decisiones automatizadas">
          <p>Aplicamos controles de acceso, sesiones autenticadas, separación de roles y medidas de protección técnica de datos. Ningún sistema es completamente infalible; las incidencias de privacidad pueden notificarse a nuestro contacto de protección de datos.</p>
          <p>La aplicación está dirigida principalmente a adultos. Si se permite la participación de menores, se requerirán las autorizaciones legales que correspondan y la supervisión profesional apropiada.</p>
          <p>La IA puede ayudar a proponer borradores o recomendaciones que son revisados por profesionales. No se declara que la contratación o atención clínica esté sujeta exclusivamente a decisiones automatizadas que produzcan efectos jurídicos equivalentes.</p>
        </Section>
        <Section title="8. Cookies, analítica y cambios de esta política">
          <p>La aplicación utiliza tecnologías necesarias para identificar la sesión y asegurar el servicio. Las cookies o herramientas de analítica no esenciales que puedan usarse en otros sitios de Al Fallo deben gestionarse mediante los mecanismos de información y consentimiento correspondientes.</p>
          <p>Si cambian los servicios, proveedores, bases jurídicas o tratamientos relevantes, actualizaremos este aviso y, cuando corresponda, informaremos de manera específica a los interesados.</p>
        </Section>
      </div>
      <p className="mt-6 text-center text-xs text-[#bda9ba]">Al Fallo Nutrition · Responsable: {AL_FALLO_LEGAL.controllerName} · <a href={mail} className="underline">{AL_FALLO_LEGAL.privacyContact}</a></p>
      <p className="mt-3 text-center text-xs text-[#bda9ba]">Consulta nuestro <Link href={AL_FALLO_LEGAL.legalNoticePath} className="underline">aviso legal</Link>.</p>
    </article>
  </main>;
}
