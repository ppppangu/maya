import type { CompositionJsonObject, RuntimeAction } from '@maya/assistant-composition';

export interface DataLabQueryInput {
  readonly query: string;
}

export interface DataLabQueryResult {
  readonly title: string;
  readonly summary: string;
  readonly rows?: readonly CompositionJsonObject[];
}

export interface DataLabController {
  readonly instanceId: string;
  readonly label?: string;
  readonly connection: {
    readonly baseUrlLabel: string;
    readonly apiKeyConfigured: boolean;
    readonly health: 'ready' | 'degraded' | 'offline';
  };
  readonly metrics: {
    readonly datasetCount: number;
    readonly lastRefreshLabel: string;
  };
  readonly actions: {
    readonly runQuery?: (input: DataLabQueryInput) => Promise<DataLabQueryResult> | DataLabQueryResult | void;
    readonly openConfiguration?: () => void;
    readonly retryHealthCheck?: () => void;
    readonly openIntegration?: () => void;
    readonly onRuntimeAction?: (action: RuntimeAction) => void;
  };
}
