import { Prisma, PrismaClient } from "@prisma/client";
import { BlobNotFoundError, del, head } from "@vercel/blob";
import { prisma } from "@/lib/prisma";

const FINISHED = ["deleted", "reviewed"];
const BLOB_HOST = /^[a-z0-9-]+\.(?:public|private)\.blob\.vercel-storage\.com$/i;
const MAX_BATCH = 6;
type Tx = Prisma.TransactionClient;
export type BlobErasure = { remove(url: string): Promise<void>; exists(url: string): Promise<boolean> };

const storage: BlobErasure = {
  async remove(url) { await del(url, { abortSignal: AbortSignal.timeout(8000) }); },
  async exists(url) {
    try { await head(url, { abortSignal: AbortSignal.timeout(8000) }); return true; }
    catch (error) { if (error instanceof BlobNotFoundError) return false; throw error; }
  },
};

/** No arbitrary fetches: only the Blob SDK receives URLs matching its storage hosts. */
export function normalizeFileUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    url.hash = "";
    // Blob's download query does not identify a different stored file.
    if (BLOB_HOST.test(url.hostname)) url.search = "";
    return url.href;
  } catch { return null; }
}

async function lockClient(tx: Tx, clientId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('al-fallo-erasure'), hashtext(${clientId}))`;
}

// Every persisted application model is checked, including JSON fields and library assets.
// Only table identifiers from Prisma's generated schema enter the SQL; URLs are parameters.
const referenceTables = Prisma.dmmf.datamodel.models
  .filter((model) => !["ClientDeletionRequest", "ClientErasureFile", "ClientStoredFile"].includes(model.name))
  .map((model) => model.dbName ?? model.name);
export function createClientErasure(db: PrismaClient, blobs: BlobErasure = storage,
  referenceSchema = new URL(process.env.DATABASE_URL || "postgresql://localhost/app").searchParams.get("schema") || "public") {
  const quotedSchema = '"' + referenceSchema.replace(/"/g, '""') + '"';
  const sharedSql = `SELECT EXISTS (${referenceTables.map((table) =>
    `SELECT 1 FROM ${quotedSchema}."${table.replace(/"/g, '""')}" AS t WHERE strpos(to_jsonb(t)::text, $1) > 0`
  ).join(" UNION ALL ")}) AS used`;
  async function sharedElsewhere(url: string, clientId: string) {
    if (await db.clientStoredFile.count({ where: { url, clientId: { not: clientId } } })) return true;
    const result = await db.$queryRawUnsafe<Array<{ used: boolean }>>(sharedSql, url);
    return result[0]?.used ?? true; // Fail closed if the reference check is inconclusive.
  }

  async function verifyFiles(clientId: string) {
    return db.$transaction(async (tx) => {
      await lockClient(tx, clientId);
      const request = await tx.clientDeletionRequest.findUnique({ where: { clientId } });
      if (!request?.filesCapturedAt) return false;
      const [account, unfinished, untracked] = await Promise.all([
        tx.client.count({ where: { id: clientId } }),
        tx.clientErasureFile.count({ where: { requestId: request.id, status: { notIn: FINISHED } } }),
        tx.clientStoredFile.count({ where: { clientId } }),
      ]);
      const ready = account === 0 && unfinished === 0 && untracked === 0;
      await tx.clientDeletionRequest.update({ where: { id: request.id }, data: {
        filesVerifiedAt: ready ? new Date() : null,
      } });
      return ready;
    });
  }

  async function cleanFiles(clientId: string) {
    const now = new Date();
    const lease = new Date(now.getTime() + 180_000);
    const acquired = await db.clientDeletionRequest.updateMany({
      where: { clientId, filesCapturedAt: { not: null }, OR: [
        { filesLeaseUntil: null }, { filesLeaseUntil: { lt: now } },
      ] }, data: { filesLeaseUntil: lease },
    });
    if (!acquired.count) return false;
    try {
      const request = await db.clientDeletionRequest.findUniqueOrThrow({ where: { clientId } });
      if (await db.client.count({ where: { id: clientId } })) return false;
      const files = await db.clientErasureFile.findMany({
        where: { requestId: request.id, status: { in: ["pending", "error", "shared"] } },
        orderBy: [{ status: "asc" }, { createdAt: "asc" }], take: MAX_BATCH,
      });
      // Three independent objects at a time; each result is durably stored.
      for (let offset = 0; offset < files.length; offset += 3) {
        await Promise.all(files.slice(offset, offset + 3).map(async (file) => {
          let status = "error";
          let reason: string | null = "No se pudo verificar el almacenamiento. Reintenta la limpieza.";
          try {
            const url = normalizeFileUrl(file.url);
            if (!url || !BLOB_HOST.test(new URL(url).hostname)) {
              status = "external";
              reason = "Archivo externo: revisar su eliminación en el servicio de origen.";
            } else if (await sharedElsewhere(url, clientId)) {
              status = "shared";
              reason = "Otra ficha o recurso sigue usando este archivo. Requiere revisión de dirección.";
            } else {
              // head() authenticates against the selected store. Missing files are already clean.
              if (await blobs.exists(url)) await blobs.remove(url);
              if (await blobs.exists(url)) {
                reason = "El almacenamiento todavía informa de que el archivo existe. Reintenta la verificación.";
              } else { status = "deleted"; reason = null; }
            }
          } catch { /* No raw provider errors, URLs or credentials in logs or the UI. */ }
          await db.$transaction(async (tx) => {
            await tx.clientErasureFile.update({ where: { id: file.id }, data: { status, reason } });
            if (status === "deleted") await tx.clientStoredFile.deleteMany({ where: { clientId, url: file.url } });
          });
        }));
      }
      return await verifyFiles(clientId);
    } finally {
      await db.clientDeletionRequest.updateMany({
        where: { clientId, filesLeaseUntil: lease }, data: { filesLeaseUntil: null },
      });
    }
  }

  async function eraseAccount(clientId: string, expectedName: string) {
    const request = await db.$transaction(async (tx) => {
      await lockClient(tx, clientId);
      const client = await tx.client.findUnique({ where: { id: clientId }, include: {
        competitionPlans: { select: { pdfUrl: true } },
        communityFeedPosts: { select: { id: true, imageUrl: true, videoUrl: true } },
      } });
      if (!client) {
        const existing = await tx.clientDeletionRequest.findUnique({ where: { clientId } });
        if (existing?.filesCapturedAt) return existing;
        throw new Error("La cuenta ya no existe y no hay un inventario de archivos verificado.");
      }
      if (!expectedName.trim() || expectedName.trim() !== client.fullName.trim()) {
        throw new Error("El nombre de confirmación no coincide.");
      }
      const stored = await tx.clientStoredFile.findMany({ where: { clientId }, select: { url: true } });
      const rawUrls = [client.imageUrl, ...client.competitionPlans.map((p) => p.pdfUrl),
        ...client.communityFeedPosts.flatMap((p) => [p.imageUrl, p.videoUrl]), ...stored.map((f) => f.url)];
      const urls = [...new Set(rawUrls.filter((url): url is string => Boolean(url))
        .map((url) => normalizeFileUrl(url) ?? url))];
      const record = await tx.clientDeletionRequest.upsert({ where: { clientId }, create: {
        clientId, status: "processing", filesCapturedAt: new Date(),
      }, update: { status: "processing", filesCapturedAt: new Date(), filesVerifiedAt: null,
        processedAt: null, processedBy: null, resolution: null, filesReviewNote: null } });
      if (urls.length) await tx.clientErasureFile.createMany({
        data: urls.map((url) => ({ requestId: record.id, url })), skipDuplicates: true,
      });
      // These records deliberately lack foreign keys; do not leave their personal content behind.
      const comments = await tx.communityComment.findMany({ where: { clientId }, select: { id: true } });
      await tx.communityReport.deleteMany({ where: { OR: [
        { reporterClientId: clientId },
        { postId: { in: client.communityFeedPosts.map((p) => p.id) } },
        { commentId: { in: comments.map((c) => c.id) } },
      ] } });
      await tx.planGenerationFeedback.deleteMany({ where: { clientId } });
      // Inventory and account deletion commit together. Cascades revoke sessions too.
      await tx.client.delete({ where: { id: clientId } });
      return record;
    }, { timeout: 20_000 });
    // A provider outage must not lose the inventory or report a completed erasure.
    try { await cleanFiles(clientId); } catch { /* Recoverable from the privacy panel. */ }
    return request;
  }

  /** Called only by handleUpload's verified completion callback, with signed tokenPayload. */
  async function recordUpload(clientId: string, rawUrl: string) {
    const url = normalizeFileUrl(rawUrl);
    if (!url || !BLOB_HOST.test(new URL(url).hostname)) throw new Error("Archivo de almacenamiento no válido.");
    const accountRemoved = await db.$transaction(async (tx) => {
      await lockClient(tx, clientId);
      const existing = await tx.clientStoredFile.findUnique({ where: { url } });
      if (existing && existing.clientId !== clientId) throw new Error("El archivo pertenece a otra cuenta.");
      await tx.clientStoredFile.upsert({ where: { url }, create: { url, clientId }, update: {} });
      if (await tx.client.count({ where: { id: clientId } })) return false;
      const request = await tx.clientDeletionRequest.upsert({ where: { clientId },
        create: { clientId, status: "processing" },
        update: { status: "processing", filesVerifiedAt: null, processedAt: null, processedBy: null, resolution: null },
      });
      await tx.clientErasureFile.upsert({ where: { requestId_url: { requestId: request.id, url } },
        create: { requestId: request.id, url }, update: { status: "pending", reason: null, reviewedAt: null },
      });
      return true;
    });
    if (accountRemoved) {
      try { await cleanFiles(clientId); } catch { /* The durable request remains open for retry. */ }
    }
  }

  async function reviewExceptions(clientId: string, note: string) {
    if (note.trim().length < 20) throw new Error("Describe cómo se han resuelto los archivos externos o compartidos.");
    await db.$transaction(async (tx) => {
      await lockClient(tx, clientId);
      const request = await tx.clientDeletionRequest.findUniqueOrThrow({ where: { clientId } });
      if (request.filesLeaseUntil && request.filesLeaseUntil > new Date()) {
        throw new Error("La limpieza sigue en curso. Espera a que termine antes de registrar la revisión.");
      }
      if (await tx.client.count({ where: { id: clientId } })) throw new Error("La cuenta todavía existe.");
      const files = await tx.clientErasureFile.findMany({ where: {
        requestId: request.id, status: { in: ["external", "shared"] },
      } });
      if (!files.length) return;
      await tx.clientErasureFile.updateMany({ where: { id: { in: files.map((f) => f.id) } },
        data: { status: "reviewed", reviewedAt: new Date(), reason: note.trim() } });
      await tx.clientStoredFile.deleteMany({ where: { clientId, url: { in: files.map((f) => f.url) } } });
      await tx.clientDeletionRequest.update({ where: { id: request.id }, data: { filesReviewNote: note.trim() } });
    });
    return verifyFiles(clientId);
  }

  async function confirmErasure(clientId: string, professionalId: string) {
    return db.$transaction(async (tx) => {
      await lockClient(tx, clientId);
      const request = await tx.clientDeletionRequest.findUnique({ where: { clientId } });
      if (!request || request.status !== "processing" || !request.filesCapturedAt || !request.filesVerifiedAt) return false;
      if (await tx.client.count({ where: { id: clientId } }) ||
          await tx.clientStoredFile.count({ where: { clientId } }) ||
          await tx.clientErasureFile.count({ where: { requestId: request.id, status: { notIn: FINISHED } } })) return false;
      await tx.clientDeletionRequest.update({ where: { id: request.id }, data: {
        status: "completed", processedAt: new Date(), processedBy: professionalId,
        resolution: "Cuenta eliminada y archivos inventariados resueltos; cierre confirmado por dirección.",
      } });
      return true;
    });
  }

  return { eraseAccount, cleanFiles, recordUpload, reviewExceptions, confirmErasure };
}

export const clientErasure = createClientErasure(prisma);
