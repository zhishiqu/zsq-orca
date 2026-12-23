import { readEnvironmentVariable } from '../../../../shared/shell/launch/environment-overlay'
import type { ProviderRateLimits } from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { fetchZcodeRateLimits } from '../zcode/zcode-usage-fetcher'
import { resolveUsageCredentials } from '../zcode/zcode-usage-credentials'

/** A GLM Coding Plan key a Claude launch signs in with, and the plan host serving its quota. */
export type ClaudeGlmPlanCredential = { apiKey: string; baseUrl: string }

/** Claude pointed at a GLM plan endpoint bills that plan, so its windows are the plan's quota. */
export function claudeGlmPlanCredential(
  env: Readonly<Record<string, string | undefined>>,
  platform: NodeJS.Platform
): ClaudeGlmPlanCredential | null {
  const apiKey = readEnvironmentVariable(env, 'ANTHROPIC_AUTH_TOKEN', platform)?.trim()
  const baseUrl = readEnvironmentVariable(env, 'ANTHROPIC_BASE_URL', platform)?.trim()
  if (!apiKey || !baseUrl) {
    return null
  }
  return resolveUsageCredentials(apiKey, baseUrl, 'claude') ? { apiKey, baseUrl } : null
}

/** Reads the plan's 5-hour and weekly windows as this Claude session's usage; null when unreadable. */
export async function fetchClaudeGlmPlanRateLimits(
  plan: ClaudeGlmPlanCredential,
  signal?: AbortSignal
): Promise<ProviderRateLimits | null> {
  const limits = await fetchZcodeRateLimits({ planCredential: plan, signal })
  return limits.status === 'ok' ? { ...limits, provider: 'claude' } : null
}
