import apiClient from "./client";
import { safeUpperCase } from "@/lib/string";

export interface LinkReferralCodeRequest {
  partnerId: string;
  user: string;
  code: string;
  timestamp: number;
  signature: string;
}

export interface ReferralLinkResponse {
  partnerId: string;
  userAddress: string;
  code: string;
  referrerAddress: string;
  linkedAt: number;
}

export interface CreatedReferralCodeSummary {
  code: string;
  createdAt: number;
}

export interface LinkedReferralCodeSummary {
  code: string;
  referrerAddress: string;
  linkedAt: number;
}

export interface ReferredUserSummary {
  userAddress: string;
  linkedAt: number;
}

export interface UserReferralSummaryResponse {
  createdCode?: CreatedReferralCodeSummary;
  linkedCode?: LinkedReferralCodeSummary;
  referredUsers: ReferredUserSummary[];
}

export function normalizeReferralCode(code: string | null | undefined) {
  return safeUpperCase(code).trim();
}

export function normalizePartnerId(partnerId: string) {
  return partnerId.trim();
}

export async function linkReferralCode(
  request: LinkReferralCodeRequest,
  signal?: AbortSignal,
): Promise<ReferralLinkResponse> {
  const response = await apiClient.post<ReferralLinkResponse>(
    "/api/v1/referrals/link",
    request,
    { signal },
  );
  return response.data;
}

/** Validate the backend response before treating a code as registered. */
export async function checkReferralCode(
  partnerId: string,
  code: string,
  signal?: AbortSignal,
): Promise<{ valid: boolean; creatorAddress?: string }> {
  const normalizedCode = normalizeReferralCode(code);
  const response = await apiClient.get<unknown>(
    `/api/v1/referrals/check/${encodeURIComponent(normalizedCode)}`,
    { params: { partnerId: normalizePartnerId(partnerId) }, signal },
  );
  const data = response.data;
  if (typeof data !== "object" || data === null || !("valid" in data) ||
      typeof data.valid !== "boolean" ||
      ("code" in data && (typeof data.code !== "string" || normalizeReferralCode(data.code) !== normalizedCode)) ||
      ("partnerId" in data && data.partnerId !== normalizePartnerId(partnerId))) {
    throw new Error("Invalid referral code status response");
  }
  const creatorAddress = "creatorAddress" in data && typeof data.creatorAddress === "string" &&
    /^0x[0-9a-f]{40}$/i.test(data.creatorAddress) ? data.creatorAddress : undefined;
  return { valid: data.valid, creatorAddress };
}

export async function getUserReferralSummary(
  partnerId: string,
  address: string,
  signal?: AbortSignal,
): Promise<UserReferralSummaryResponse> {
  const response = await apiClient.get<UserReferralSummaryResponse>(
    `/api/v1/referrals/user/${address}`,
    {
      params: { partnerId: normalizePartnerId(partnerId) },
      signal,
    },
  );
  return response.data;
}
