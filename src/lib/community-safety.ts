import "server-only";
import { prisma } from "@/lib/prisma";

/** A blocked relationship is mutual for visibility and interactions. */
export async function hiddenCommunityClientIds(clientId: string): Promise<string[]> {
  const blocks = await prisma.communityBlock.findMany({
    where: { OR: [{ blockerClientId: clientId }, { blockedClientId: clientId }] },
    select: { blockerClientId: true, blockedClientId: true },
  });
  return [...new Set(blocks.map((b) => b.blockerClientId === clientId ? b.blockedClientId : b.blockerClientId))];
}
export async function communityAccountsBlocked(a: string, b: string): Promise<boolean> {
  if (a === b) return false;
  return Boolean(await prisma.communityBlock.findFirst({
    where: { OR: [
      { blockerClientId: a, blockedClientId: b },
      { blockerClientId: b, blockedClientId: a },
    ] }, select: { blockerClientId: true },
  }));
}
