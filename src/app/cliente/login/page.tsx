import { redirect } from "next/navigation";
import { getActiveClient } from "@/lib/client-session";
import { BrandMark } from "@/components/brand-mark";

export const metadata = { title: "Entrar · Al Fallo" };

export default async function ClientLoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  if (await getActiveClient()) redirect("/cliente");

  const errorMsg =
    searchParams.error === "invalid"
      ? "No hemos encontrado una cuenta de atleta con esos datos. Si eres del equipo, utiliza el panel profesional."
      : searchParams.error === "missing"
      ? "Introduce email y contraseña."
      : searchParams.error
      ? "No se pudo iniciar sesión. Inténtalo de nuevo."
      : null;

  return (
    <main className="shell-cliente min-h-screen bg-bg text-text grid place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center text-center">
          <BrandMark size={56} />
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Al Fallo</h1>
          <p className="mt-1 text-sm text-muted">Tu app de nutrición</p>
        </div>

        <form method="POST" action="/cliente/auth" className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{errorMsg}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-fg transition hover:opacity-90"
          >
            Entrar
          </button>
        </form>
        <p className="mt-5 text-center text-xs leading-relaxed text-muted">
          Este es el acceso para atletas.
          <a href="https://al-fallo-app.vercel.app/login" target="_blank" rel="noopener noreferrer"
            className="ml-1 font-semibold text-primary underline underline-offset-2">
            Acceder al panel del equipo
          </a>
        </p>
        <p className="mt-8 text-center text-xs leading-relaxed text-muted">
          Tus datos y tu privacidad son importantes.
          <a href="/politica-de-privacidad" className="ml-1 font-semibold text-primary underline underline-offset-2">
            Consulta nuestra política de privacidad
          </a> y nuestro <a href="/aviso-legal" className="font-semibold text-primary underline underline-offset-2">aviso legal</a>.
        </p>
      </div>
    </main>
  );
}
