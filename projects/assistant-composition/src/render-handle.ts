import type { CompositionJsonObject } from './json.ts';
import type { RenderHandleVersion } from './versions.ts';

export type RenderHandleData = CompositionJsonObject;

export interface RenderHandle<TData extends RenderHandleData = RenderHandleData> {
  readonly renderHandleVersion: RenderHandleVersion;
  readonly kind: string;
  readonly id: string;
  readonly data?: TData;
}
