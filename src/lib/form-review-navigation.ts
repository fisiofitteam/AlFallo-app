export type FormReviewFilter = "pendientes" | "revisados" | "todos";

export function parseFormReviewFilter(value?: string): FormReviewFilter {
  return value === "revisados" || value === "todos" ? value : "pendientes";
}

export function parseFormReviewPage(value?: string): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1;
}

export function formsPanelHref(filter: FormReviewFilter = "pendientes", page = 1): string {
  const query = new URLSearchParams({ tab: "formularios", reviewStatus: filter });
  if (page > 1) query.set("formsPage", String(page));
  return `/?${query}`;
}

export function formResponseHref(
  clientId: string, responseId: string, filter: FormReviewFilter, page: number,
): string {
  const query = new URLSearchParams({
    tab: "formularios", from: "formularios", reviewStatus: filter,
    formsPage: String(page),
  });
  return `/clientes/${encodeURIComponent(clientId)}?${query}#respuesta-${encodeURIComponent(responseId)}`;
}
