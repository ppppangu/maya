import type { RendererClaim, RoutePath } from './contributions.ts';
import type { CompositionJsonObject } from './json.ts';
import type { DiagnosticSchemaVersion } from './versions.ts';

export type WorkspaceDiagnosticCode = string;

export type WorkspaceDiagnosticSeverity = 'info' | 'warning' | 'error';

export type WorkspaceDiagnosticOrigin = 'composer' | 'render-runtime' | 'host-helper' | 'module-conformance';

export type WorkspaceDiagnosticCategory = 'structure' | 'namespace' | 'route' | 'renderer' | 'version' | 'policy' | 'handle';

export interface DiagnosticSubject {
  readonly ownerKind?: 'module' | 'builtin' | 'host';
  readonly ownerId?: string;
  readonly packageId?: string;
  readonly contributionKind?: string;
  readonly localId?: string;
  readonly canonicalKey?: string;
  readonly routePath?: RoutePath;
  readonly rendererClaim?: RendererClaim;
}

export interface WorkspaceDiagnostic {
  readonly diagnosticSchemaVersion: DiagnosticSchemaVersion;
  readonly code: WorkspaceDiagnosticCode;
  readonly severity: WorkspaceDiagnosticSeverity;
  readonly origin: WorkspaceDiagnosticOrigin;
  readonly category: WorkspaceDiagnosticCategory;
  readonly subjects: readonly DiagnosticSubject[];
  readonly details: CompositionJsonObject;
  readonly decisionIds: readonly string[];
  readonly docsAnchor: string;
  readonly message: string;
}
