import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import {
  ChefHat,
  ClipboardCheck,
  Dumbbell,
  GraduationCap,
  ShoppingCart,
  Stethoscope,
  TrendingUp,
  Users,
  UtensilsCrossed,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOnboardedClient } from "@/lib/client-session";
import { getDailyQuote } from "@/lib/dailyQuote";
import { shouldShowCheckInReminder } from "@/lib/weeklyCheckin";
import { getDueSatisfactionForm } from "@/lib/satisfactionForms";
import { getTodayStatus, todayKey, weekStart, addDays } from "@/lib/habits";
import { HabitTodayCard, type HabitTodayItem } from "@/components/cliente/HabitTodayCard";
import { ReferralBanner } from "@/components/cliente/ReferralBanner";
import { listActiveCompetitionPlans } from "@/lib/competitionPlans";
import { Trophy } from "lucide-react";
import { communityVisibilityForAthlete } from "@/lib/app-review-demo";

export const metadata = { title: "Al Fallo" };

type Section = {
  key: string; // también nombre del archivo en /public/avocados/<key>.png
  href: string;
  label: string;
  icon: LucideIcon; // fallback si no hay imagen
  ready: boolean;
};

// Lista MAESTRA de secciones del cliente. El mosaico de la home solo pinta
// las que tienen `ready: true` — los placeholders se ocultan hasta que se
// monten para no enseñar tiles muertos. Mantén los `ready: false` aquí (con
// su icono/key) para que sea trivial activarlos cuando toque.
// Orden visible en el mosaico (grid de 2 columnas):
//   Fila 1: Mi plan        · Mi compra
//   Fila 2: Recetas        · Mi progreso
//   Fila 3: Comunidad      · Recursos
// Los items con ready=false se ocultan hasta que se monten.
const SECTIONS: Section[] = [
  { key: "plan", href: "/cliente/plan", label: "Mi plan", icon: UtensilsCrossed, ready: true },
  { key: "compra", href: "/cliente/compra", label: "Mi compra", icon: ShoppingCart, ready: true },
  { key: "recetas", href: "/cliente/recetas", label: "Recetas", icon: ChefHat, ready: true },
  { key: "progreso", href: "/cliente/progreso", label: "Mi progreso", icon: TrendingUp, ready: true },
  { key: "comunidad", href: "/cliente/comunidad", label: "Comunidad", icon: Users, ready: true },
  { key: "recursos", href: "/cliente/recursos", label: "Recursos", icon: GraduationCap, ready: true },
  { key: "training", href: "/cliente/training", label: "Entreno", icon: Dumbbell, ready: false },
  { key: "nutri", href: "/cliente/nutricionista", label: "Tu nutri", icon: Stethoscope, ready: false },
];
const VISIBLE_SECTIONS = SECTIONS.filter((s) => s.ready);

// Si existe public/avocados/<key>.png devuelve la ruta; si no, null.
function avocadoSrc(key: string): string | null {
  // Acepta png o webp.
  for (const ext of ["png", "webp", "jpg"]) {
    const file = path.join(process.cwd(), "public", "avocados", `${key}.${ext}`);
    if (existsSync(file)) return `/avocados/${key}.${ext}`;
  }
  return null;
}

// Calcula si hay publicaciones en /comunidad que el cliente todavía no ha visto.
// Compara el último post (ajeno) con `communityLastSeenAt`. Si nunca ha entrado,
// cualquier post cuenta como novedad.
async function hasNewCommunity(clientId: string, isDemo: boolean): Promise<boolean> {
  const me = await prisma.client.findUnique({
    where: { id: clientId },
    select: { communityLastSeenAt: true },
  });
  const latest = await prisma.communityFeedPost.findFirst({
    where: { AND: [communityVisibilityForAthlete(clientId, isDemo), { published: true, NOT: { authorClientId: clientId } }] },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (!latest) return false;
  if (!me?.communityLastSeenAt) return true;
  return latest.createdAt > me.communityLastSeenAt;
}

export default async function ClientHomePage() {
  const me = await requireOnboardedClient();
  const newCommunity = await hasNewCommunity(me.id, me.isAppReviewDemo);
  // Frase del día (estable durante todo el calendario, ver lib/dailyQuote).
  const quote = getDailyQuote();
  // Aviso de check-in: solo se ve el lunes hasta que el cliente lo envía.
  const showCheckInReminder = await shouldShowCheckInReminder(me.id);
  // Medida inicial: hasta que el atleta no envíe su primer check-in de la
  // vida, mostramos un aviso destacado ámbar. Prioriza sobre el semanal
  // porque es más importante para el histórico.
  const clientState = await prisma.client.findUnique({
    where: { id: me.id },
    select: { initialCheckInDone: true },
  });
  const showInitialCheckIn = clientState && !clientState.initialCheckInDone;
  const dueForm = await getDueSatisfactionForm(me.id);

  // Hábitos de hoy + conteo semanal para pintar la tarjeta plácida.
  const habitToday = await getTodayStatus(me.id);
  let habitItems: HabitTodayItem[] = [];
  if (habitToday.habits.length > 0) {
    const wStart = weekStart(todayKey());
    const wEnd = addDays(wStart, 7);
    const weekLogs = await prisma.habitLog.groupBy({
      by: ["habitId"],
      where: {
        clientId: me.id,
        habitId: { in: habitToday.habits.map((h) => h.id) },
        date: { gte: wStart, lt: wEnd },
      },
      _count: { habitId: true },
    });
    const countByHabit = new Map(weekLogs.map((l) => [l.habitId, l._count.habitId]));
    habitItems = habitToday.habits.map((h) => ({
      id: h.id,
      name: h.name,
      emoji: h.emoji,
      weeklyTarget: h.weeklyTarget,
      doneToday: h.doneToday,
      weekDoneCount: countByHabit.get(h.id) ?? 0,
    }));
  }

  // Plan de competición vigente hoy (si lo hay). Mostramos banner destacado.
  const activeCompetitionPlans = await listActiveCompetitionPlans(me.id);
  const activeCompetitionPlan = activeCompetitionPlans[0] ?? null;

  // Última revisión del nutri que el atleta aún no ha visto. Si existe,
  // sale banner en la home. Al abrir /cliente/checkin/[id]/revisado se
  // marca como leída.
  const pendingReview = await prisma.checkIn.findFirst({
    where: {
      clientId: me.id,
      reviewedAt: { not: null },
      clientSeenReviewAt: null,
    },
    orderBy: { reviewedAt: "desc" },
    select: { id: true, reviewedAt: true, reviewNotes: true },
  });

  return (
    <div className="relative pt-1">
      {/* Marca de agua: "A" gigante semitransparente al fondo */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={0.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute left-1/2 top-32 h-[120vmin] w-[120vmin] -translate-x-1/2 -translate-y-1/4 text-primary opacity-[0.05]"
      >
        <path d="M4 21 L12 3 L20 21" />
        <path d="M7.7 14 H16.3" />
      </svg>

      {/* Frase motivacional del día. Rota por día del año (ver lib/dailyQuote)
          para que el cliente no se queme con la misma frase eternamente. */}
      <h1 className="relative text-[2rem] font-extrabold leading-tight tracking-tight">
        {quote.head}
        <br />
        <span className="text-primary">{quote.tail}</span>
      </h1>

      {/* Aviso de medida inicial: hasta el primer check-in de la vida del
          atleta. Sale destacado en ámbar. Cuando lo mande, desaparece. */}
      {showInitialCheckIn ? <InitialCheckInCard /> : null}

      {/* Aviso del check-in semanal — visible solo el día del aviso si todavía
          no lo han enviado. Recuadro rosa translúcido para que destaque sin
          robarle la portada a la frase. Ocultamos si aún no ha hecho la
          medida inicial para no duplicar avisos. */}
      {!showInitialCheckIn && showCheckInReminder ? <CheckInReminderCard /> : null}

      {/* Formulario de satisfacción disparado por semana del programa. Se
          oculta si ya toca el check-in inicial para no acumular banners. */}
      {!showInitialCheckIn && dueForm ? (
        <SatisfactionCard href={`/cliente/formulario/${dueForm.id}`} title={dueForm.name} />
      ) : null}

      {/* Plan de competición vigente. Sale destacado en amarillo/trofeo. */}
      {activeCompetitionPlan ? (
        <CompetitionActiveCard
          title={activeCompetitionPlan.title}
          endDate={activeCompetitionPlan.endDate}
        />
      ) : null}

      {/* Revisión del nutri pendiente de leer. Verde con icono de nutri. */}
      {pendingReview ? (
        <ReviewedCheckInCard
          href={`/cliente/checkin/${pendingReview.id}/revisado`}
          hasComment={!!(pendingReview.reviewNotes && pendingReview.reviewNotes.trim())}
        />
      ) : null}

      <HabitTodayCard items={habitItems} />

      {/* Mosaico de secciones — solo las "ready". Las que no, se ocultan
          hasta que estén montadas (sin badges "Pronto" que ensucien la UI). */}
      <div className="relative mt-7 grid grid-cols-2 gap-3">
        {VISIBLE_SECTIONS.map((s) => {
          const Icon = s.icon;
          const avocado = avocadoSrc(s.key);
          return (
            <Link
              key={s.href}
              href={s.href}
              className="group relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-border bg-surface p-4 text-center transition hover:border-primary hover:bg-surface-2"
            >
              {avocado ? (
                <Image
                  src={avocado}
                  alt={s.label}
                  width={140}
                  height={140}
                  className="h-[58%] w-auto object-contain transition group-hover:scale-105"
                  priority
                />
              ) : (
                <Icon
                  size={48}
                  className="text-primary transition group-hover:scale-110"
                  strokeWidth={1.6}
                />
              )}
              <span className="text-base font-bold">{s.label}</span>
              {s.key === "comunidad" && newCommunity && (
                <span
                  aria-label="Hay novedades"
                  className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-fg shadow-md"
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  Nuevo
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Banner de referidos: al fondo del escritorio principal, sin robar
          protagonismo al mosaico. */}
      <ReferralBanner firstName={me.fullName.split(" ")[0]} />
    </div>
  );
}

/** Banner ámbar destacado para el check-in INICIAL. Aparece la primera vez
 *  que el atleta entra en la app tras registrarse y no desaparece hasta que
 *  envía el primer check-in. Nos da la foto inicial para comparar contra
 *  ella toda la evolución posterior. */
function InitialCheckInCard() {
  return (
    <Link
      href="/cliente/checkin"
      className="relative mt-5 flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm transition hover:bg-amber-100"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-md">
        <ClipboardCheck size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-amber-900">Registra tu medida inicial</p>
        <p className="text-xs leading-snug text-amber-900/80">
          Antes de empezar, rellena tu primer check-in. Nos sirve de referencia para tu evolución.
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-amber-800" />
    </Link>
  );
}

/** Banner para el formulario de satisfacción disparado por semana del
 *  programa. Estilo similar al del check-in pero con acento distinto para
 *  que no se confunda con un check-in normal. */
function SatisfactionCard({ href, title }: { href: string; title: string }) {
  return (
    <Link
      href={href}
      className="relative mt-5 flex items-center gap-3 rounded-2xl border border-sky-300 bg-sky-50 p-4 shadow-sm transition hover:bg-sky-100"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white shadow-md">
        <ClipboardCheck size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-sky-900">{title}</p>
        <p className="text-xs leading-snug text-sky-900/80">
          Un minuto para contarnos cómo lo estás llevando.
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-sky-800" />
    </Link>
  );
}

/** Banner rosa translúcido que invita a hacer el check-in semanal. Se pinta
 *  debajo de la frase motivacional cuando toca (lunes y aún no enviado). */
/** Banner "Tu nutri ha revisado tu check-in". Verde esmeralda con icono
 *  de estetoscopio. Al abrirlo se marca como leído y desaparece. */
function ReviewedCheckInCard({ href, hasComment }: { href: string; hasComment: boolean }) {
  return (
    <Link
      href={href}
      className="relative mt-5 flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm transition hover:bg-emerald-100"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
        <Stethoscope size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-emerald-900">
          Tu nutri ha revisado tu check-in
        </p>
        <p className="text-xs leading-snug text-emerald-900/80">
          {hasComment
            ? "Toca para ver su mensaje y el resumen de lo que enviaste."
            : "Lo ha revisado sin comentarios esta vez. Toca para ver el resumen."}
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-emerald-800" />
    </Link>
  );
}

/** Banner del plan de competición vigente. Amarillo con trofeo. */
function CompetitionActiveCard({ title, endDate }: { title: string; endDate: Date }) {
  const daysLeft = Math.max(
    0,
    Math.ceil((endDate.getTime() - Date.now()) / 86_400_000),
  );
  return (
    <Link
      href="/cliente/competicion"
      className="relative mt-5 flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm transition hover:bg-amber-100"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-md">
        <Trophy size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-amber-900">Plan de competición: {title}</p>
        <p className="text-xs leading-snug text-amber-900/80">
          Ábrelo para ver las instrucciones{daysLeft > 0 ? ` · ${daysLeft} ${daysLeft === 1 ? "día" : "días"} restantes` : " · último día"}.
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-amber-800" />
    </Link>
  );
}

function CheckInReminderCard() {
  return (
    <Link
      href="/cliente/checkin"
      className="relative mt-5 flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4 backdrop-blur-sm transition hover:bg-primary/15"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg shadow-md">
        <ClipboardCheck size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-primary">Hoy toca check-in</p>
        <p className="text-xs leading-snug text-text/80">
          Cuéntanos cómo te ha ido la semana — peso, perímetros y sensaciones.
        </p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-primary" />
    </Link>
  );
}
