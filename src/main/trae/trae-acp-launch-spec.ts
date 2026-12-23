import { join } from 'node:path'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import { GENERIC_ACP_DIALECT } from '../acp/acp-dialects/acp-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import { deliverTraeInstructions } from '../acp/launch/acp-instructions'
import { agentSessionSetupFor } from '../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { readEnvironmentVariable } from '../../shared/shell/launch/environment-overlay'
import type { StructuredAgentSessionHistory } from '../native-chat/conversation-adoption/structured-agent-cli-conversations'

// TRAE CLI keeps sessions under `$TRAE_HOME/cli`; ACP reopens them by id, so its terminal resume
// flags stay unparsed here.
const TRAE_SESSION_HISTORY: StructuredAgentSessionHistory = {
  rowAgents: [],
  resumeAgents: ['trae'],
  rowSessionId: (link) => link.handle.nativeId,
  parseResumeArgs: () => null
}

// Windows installs under %LOCALAPPDATA%\Programs\TraeCLI\bin; the shell installer uses ~/.local/bin.
function traeInstallDirectories(input: {
  env: Readonly<Record<string, string>>
  homePath: string
}): string[] {
  if (process.platform !== 'win32') {
    return [join(input.homePath, '.local', 'bin')]
  }
  const localAppData =
    readEnvironmentVariable(input.env, 'LOCALAPPDATA')?.trim() ||
    join(input.homePath, 'AppData', 'Local')
  return [join(localAppData, 'Programs', 'TraeCLI', 'bin')]
}

// TRAE CN's `traecli` serves ACP; its own `mode` selector holds Workspace Edit, Auto and Full Access.
export const TRAE_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'trae',
  command: 'traecli',
  args: () => ['acp', 'serve'],
  env: {},
  dialect: GENERIC_ACP_DIALECT,
  loginCommand: agentSessionSetupFor('trae')?.loginCommand ?? [],
  account: directoryAccountBinding('TRAE_HOME', (homePath) => join(homePath, '.trae')),
  installDirectories: traeInstallDirectories,
  permissionModeConfig: {
    values: { ask: 'default', 'full-access': 'bypass_permissions' }
  },
  // `session/new` reports models and efforts as config options, its configured model included. A
  // listing session starts no turn, so TRAE saves no rollout to delete after it.
  modelDiscovery: {
    kind: 'session',
    listingNamesConfiguredModel: true,
    inPrivateFolder: true,
    listsOnDemand: true,
    discardSession: async () => undefined
  },
  // The account binding always sets TRAE_HOME, where its model choices live.
  modelConfigFiles: ({ env }) => {
    const home = env.TRAE_HOME?.trim()
    return home ? [join(home, 'traecli.toml')] : []
  },
  instructions: deliverTraeInstructions,
  compaction: true,
  compactionInstructions: true,
  transcriptImport: null,
  sessionHistory: TRAE_SESSION_HISTORY
}
