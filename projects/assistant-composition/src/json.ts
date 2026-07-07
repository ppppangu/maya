export type CompositionJsonPrimitive = string | number | boolean | null;

export type CompositionJsonValue = CompositionJsonPrimitive | CompositionJsonArray | CompositionJsonObject;

export type CompositionJsonArray = readonly CompositionJsonValue[];

export interface CompositionJsonObject {
  readonly [key: string]: CompositionJsonValue;
}
