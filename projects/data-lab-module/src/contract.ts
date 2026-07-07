import type { ModuleContract } from '@maya/assistant-composition';

export const dataLabModuleContract = {
  capabilities: {
    required: [
      {
        id: 'data-lab.query',
        label: 'Query Data Lab',
        description: 'Allows the host to activate query-oriented Data Lab UI.',
      },
    ],
    optional: [
      {
        id: 'data-lab.write',
        label: 'Write Data Lab',
        description: 'Allows host-approved mutation actions to appear in Data Lab UI.',
      },
    ],
  },
  grants: {
    required: [
      {
        id: 'data-lab.query',
        label: 'Query grant',
        description: 'UI activation grant for Data Lab query surfaces.',
      },
    ],
    optional: [
      {
        id: 'data-lab.write',
        label: 'Write grant',
        description: 'UI activation grant for host-approved write controls.',
      },
    ],
  },
  permissions: [
    {
      id: 'data-lab.tenant-access',
      label: 'Tenant access',
      description: 'Host and backend authorization for this tenant data source.',
      scope: 'data-lab:tenant',
    },
  ],
  configuration: [
    {
      id: 'data-lab.api-key',
      label: 'API key',
      description: 'A host-owned secret used by the backend or host controller.',
      kind: 'api-key',
      secret: true,
    },
    {
      id: 'data-lab.base-url',
      label: 'Base URL',
      description: 'A host-owned endpoint label for the Data Lab controller.',
      kind: 'base-url',
    },
  ],
  runtime: {
    supports: ['ready', 'readOnly', 'needsConfiguration', 'unauthorized', 'disabled', 'error'],
  },
  fallback: {
    needsConfiguration: 'Data Lab needs host-provided configuration before query UI can run.',
    unauthorized: 'Data Lab is unavailable for the current user or tenant policy.',
    readOnly: 'Data Lab can render query results but write actions are unavailable.',
    disabled: 'Data Lab has been disabled by host policy.',
    error: 'Data Lab health checks failed in the host runtime.',
  },
} as const satisfies ModuleContract;
