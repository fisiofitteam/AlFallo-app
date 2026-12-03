import "server-only";
import type { Prisma } from "@prisma/client";

/**
 * The Apple review account is deliberately isolated from paying athletes.
 * status="app_review_demo" is never assigned to real clients; no ID or
 * password needs to be embedded in the web/native application.
 */
export const APP_REVIEW_DEMO_STATUS = "app_review_demo";

export function isReviewDemoStatus(status: string | null | undefined): boolean {
  return status === APP_REVIEW_DEMO_STATUS;
}

export function communityVisibilityForAthlete(clientId: string, isDemo: boolean): Prisma.CommunityFeedPostWhereInput {
  if (isDemo) {
    // Demo only sees its own fabricated content; never team or real-client posts.
    return { authorClientId: clientId };
  }
  return {
    OR: [
      { authorClientId: null },
      { authorClient: { is: { status: { not: APP_REVIEW_DEMO_STATUS } } } },
    ],
  };
}

export function canAthleteSeeCommunityPost(
  actor: { clientId: string; isDemo: boolean },
  post: { authorClientId: string | null; authorClient: { status: string } | null },
): boolean {
  if (actor.isDemo) return post.authorClientId === actor.clientId;
  return !isReviewDemoStatus(post.authorClient?.status);
}
