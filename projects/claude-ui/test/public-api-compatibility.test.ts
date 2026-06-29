import { describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  buildPublicDeclarationContract,
  changedContractFiles,
  classifyPublicApiReleaseImpact,
  highestReleaseLevel,
  publicDeclarationModelHash,
} from '../../../tools/public-api-contract.mjs';

const baseContract = {
  files: [{ file: 'dist/index.d.ts', bytes: 10, sha256: 'a' }],
  entries: [
    {
      specifier: '.',
      file: 'dist/index.d.ts',
      exportedNames: ['WidgetProps', 'WidgetMode'],
      typeExportedNames: ['WidgetProps', 'WidgetMode'],
      valueExportedNames: [],
    },
  ],
  symbols: [
    {
      key: '.:WidgetProps',
      specifier: '.',
      name: 'WidgetProps',
      exportKinds: ['type'],
      declarationHeaderHash: 'props-header-v1',
      kind: 'interface',
      signatureHash: 'props-v1',
      members: [{ name: 'label', kind: 'property', optional: false, readonly: false, typeHash: 'string' }],
      unionLiterals: [],
    },
    {
      key: '.:WidgetMode',
      specifier: '.',
      name: 'WidgetMode',
      exportKinds: ['type'],
      declarationHeaderHash: 'mode-header-v1',
      kind: 'type-alias',
      signatureHash: 'mode-v1',
      members: [],
      unionLiterals: ["'compact'", "'full'"],
    },
  ],
};

describe('public API release impact classifier', () => {
  it('classifies identical contracts as none', () => {
    const changes = classifyPublicApiReleaseImpact(baseContract, baseContract);
    expect(highestReleaseLevel(changes)).toBe('none');
    expect(changes).toEqual([]);
  });

  it('classifies byte-only declaration changes as patch', () => {
    const next = { ...baseContract, files: [{ file: 'dist/index.d.ts', bytes: 12, sha256: 'b' }] };
    const changes = classifyPublicApiReleaseImpact(baseContract, next);
    expect(highestReleaseLevel(changes)).toBe('patch');
    expect(changes[0]?.reason).toBe('declaration-bytes-changed');
  });

  it('reports added and removed declaration contract files', () => {
    const extraFile = { file: 'dist/extra.d.ts', bytes: 8, sha256: 'x' };

    expect(changedContractFiles(baseContract.files, [...baseContract.files, extraFile])).toEqual(['dist/extra.d.ts']);
    expect(changedContractFiles([...baseContract.files, extraFile], baseContract.files)).toEqual(['dist/extra.d.ts']);
  });

  it('hashes the modeled entries and symbols independently from declaration file bytes', () => {
    const changedModel = structuredClone(baseContract);
    changedModel.symbols[0].kind = 'type-alias';

    expect(publicDeclarationModelHash(changedModel)).not.toBe(publicDeclarationModelHash(baseContract));
  });

  it('classifies added exports and optional members as minor', () => {
    const next = structuredClone(baseContract);
    next.entries[0].exportedNames.push('WidgetExtra');
    next.entries[0].typeExportedNames.push('WidgetExtra');
    next.symbols.push({
      key: '.:WidgetExtra',
      specifier: '.',
      name: 'WidgetExtra',
      exportKinds: ['type'],
      kind: 'interface',
      signatureHash: 'extra-v1',
      members: [],
      unionLiterals: [],
    });
    next.symbols[0].signatureHash = 'props-v2';
    next.symbols[0].members.push({ name: 'description', kind: 'property', optional: true, readonly: false, typeHash: 'string' });

    const changes = classifyPublicApiReleaseImpact(baseContract, next);
    expect(highestReleaseLevel(changes)).toBe('minor');
    expect(changes.map((change) => change.reason)).toContain('public-symbol-added');
    expect(changes.map((change) => change.reason)).toContain('optional-member-added');
  });

  it('classifies optional props referenced by public functions as minor', async () => {
    await withDeclarationContracts(
      [
        'export interface WidgetProps {',
        '  label: string;',
        '}',
        'export declare function Widget(props: WidgetProps): string;',
        '',
      ].join('\n'),
      [
        'export interface Localization {',
        '  locale?: string;',
        '}',
        'export interface WidgetProps {',
        '  label: string;',
        '  localization?: Localization;',
        '}',
        'export declare function Widget(props: WidgetProps): string;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('minor');
        expect(changes.map((change) => change.reason)).toContain('optional-member-added');
        expect(changes.map((change) => change.reason)).toContain('referenced-declaration-widened');
      },
    );
  });

  it('classifies required members whose referenced controller widened as minor', async () => {
    await withDeclarationContracts(
      [
        'export interface ShellController {',
        '  route: string;',
        '}',
        'export interface WorkspaceProps {',
        '  shell: ShellController;',
        '}',
        '',
      ].join('\n'),
      [
        'export interface ShellController {',
        '  route: string;',
        '  localization?: { locale?: string };',
        '}',
        'export interface WorkspaceProps {',
        '  shell: ShellController;',
        '}',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('minor');
        expect(changes.map((change) => change.reason)).toContain('member-type-widened-by-referenced-declaration');
      },
    );
  });

  it('keeps direct member type changes major when another member reference widened', async () => {
    await withDeclarationContracts(
      [
        'export interface Bar {',
        '  value: string;',
        '}',
        'export interface WidgetProps {',
        '  label: string;',
        '  bar: Bar;',
        '}',
        '',
      ].join('\n'),
      [
        'export interface Bar {',
        '  value: string;',
        '  description?: string;',
        '}',
        'export interface WidgetProps {',
        '  label: number;',
        '  bar: Bar;',
        '}',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes).toEqual(expect.arrayContaining([
          expect.objectContaining({
            key: '.:WidgetProps.bar',
            reason: 'member-type-widened-by-referenced-declaration',
            requiredLevel: 'minor',
          }),
          expect.objectContaining({
            key: '.:WidgetProps.label',
            reason: 'member-signature-changed',
            requiredLevel: 'major',
          }),
        ]));
      },
    );
  });

  it('classifies required member additions and removals as major', () => {
    const nextRequired = structuredClone(baseContract);
    nextRequired.symbols[0].signatureHash = 'props-required-v2';
    nextRequired.symbols[0].members.push({ name: 'id', kind: 'property', optional: false, readonly: false, typeHash: 'string' });
    expect(highestReleaseLevel(classifyPublicApiReleaseImpact(baseContract, nextRequired))).toBe('major');

    const nextRemoved = structuredClone(baseContract);
    nextRemoved.symbols = nextRemoved.symbols.filter((symbol) => symbol.name !== 'WidgetProps');
    nextRemoved.entries[0].exportedNames = ['WidgetMode'];
    nextRemoved.entries[0].typeExportedNames = ['WidgetMode'];
    expect(highestReleaseLevel(classifyPublicApiReleaseImpact(baseContract, nextRemoved))).toBe('major');
  });

  it('keeps direct member type changes as major', () => {
    const next = structuredClone(baseContract);
    next.symbols[0].signatureHash = 'props-type-v2';
    next.symbols[0].members[0].typeHash = 'number';

    const changes = classifyPublicApiReleaseImpact(baseContract, next);
    expect(highestReleaseLevel(changes)).toBe('major');
    expect(changes.map((change) => change.reason)).toContain('member-signature-changed');
  });

  it('keeps combined declaration header changes and optional members as major', () => {
    const next = structuredClone(baseContract);
    next.symbols[0].declarationHeaderHash = 'props-header-v2';
    next.symbols[0].signatureHash = 'props-v3';
    next.symbols[0].members.push({ name: 'description', kind: 'property', optional: true, readonly: false, typeHash: 'string' });

    const changes = classifyPublicApiReleaseImpact(baseContract, next);
    expect(highestReleaseLevel(changes)).toBe('major');
    expect(changes.map((change) => change.reason)).toContain('public-declaration-signature-changed');
  });

  it('classifies union widening as minor and narrowing as major', () => {
    const widened = structuredClone(baseContract);
    widened.symbols[1].signatureHash = 'mode-v2';
    widened.symbols[1].unionLiterals.push("'roomy'");
    expect(highestReleaseLevel(classifyPublicApiReleaseImpact(baseContract, widened))).toBe('minor');

    const narrowed = structuredClone(baseContract);
    narrowed.symbols[1].signatureHash = 'mode-v3';
    narrowed.symbols[1].unionLiterals = ["'compact'"];
    expect(highestReleaseLevel(classifyPublicApiReleaseImpact(baseContract, narrowed))).toBe('major');
  });

  it('classifies referenced declaration changes behind public aliases as major', async () => {
    await withDeclarationContracts(
      [
        'interface TranscriptMessage {',
        '  id: string;',
        '  content: string;',
        '}',
        'export type WorkspaceMessage = TranscriptMessage;',
        '',
      ].join('\n'),
      [
        'interface TranscriptMessage {',
        '  id: string;',
        '}',
        'export type WorkspaceMessage = TranscriptMessage;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('referenced-declaration-changed');
      },
    );
  });

  it('classifies inherited referenced declaration changes behind public aliases as major', async () => {
    await withDeclarationContracts(
      [
        'interface TranscriptBase {',
        '  content: string;',
        '}',
        'interface TranscriptMessage extends TranscriptBase {',
        '  id: string;',
        '}',
        'export type WorkspaceMessage = TranscriptMessage;',
        '',
      ].join('\n'),
      [
        'interface TranscriptBase {',
        '}',
        'interface TranscriptMessage extends TranscriptBase {',
        '  id: string;',
        '}',
        'export type WorkspaceMessage = TranscriptMessage;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('referenced-declaration-changed');
      },
    );
  });

  it('keeps inherited referenced changes plus optional members as major', async () => {
    await withDeclarationContracts(
      [
        'interface TranscriptBase {',
        '  content: string;',
        '}',
        'export interface WorkspaceMessage extends TranscriptBase {',
        '  id: string;',
        '}',
        '',
      ].join('\n'),
      [
        'interface TranscriptBase {',
        '}',
        'export interface WorkspaceMessage extends TranscriptBase {',
        '  id: string;',
        '  description?: string;',
        '}',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('public-declaration-signature-changed');
      },
    );
  });

  it('classifies merged local declaration changes behind public aliases as major', async () => {
    await withDeclarationContracts(
      [
        'interface LocalMessage {',
        '  id: string;',
        '}',
        'interface LocalMessage {',
        '  content: string;',
        '}',
        'export type WorkspaceMessage = LocalMessage;',
        '',
      ].join('\n'),
      [
        'interface LocalMessage {',
        '  id: string;',
        '}',
        'interface LocalMessage {',
        '}',
        'export type WorkspaceMessage = LocalMessage;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('referenced-declaration-changed');
      },
    );
  });

  it('classifies local return type changes behind public functions as major', async () => {
    await withDeclarationContracts(
      [
        'interface RunResult {',
        '  id: string;',
        '  output: string;',
        '}',
        'export declare function runAssistant(): RunResult;',
        '',
      ].join('\n'),
      [
        'interface RunResult {',
        '  id: string;',
        '}',
        'export declare function runAssistant(): RunResult;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('referenced-declaration-changed');
      },
    );
  });

  it('classifies public overload changes as major', async () => {
    await withDeclarationContracts(
      [
        'export declare function runAssistant(input: string): string;',
        'export declare function runAssistant(input: number): number;',
        '',
      ].join('\n'),
      [
        'export declare function runAssistant(input: number): number;',
        '',
      ].join('\n'),
      (previous, next) => {
        const changes = classifyPublicApiReleaseImpact(previous, next);

        expect(highestReleaseLevel(changes)).toBe('major');
        expect(changes.map((change) => change.reason)).toContain('public-declaration-signature-changed');
      },
    );
  });
});

async function withDeclarationContracts(previousSource: string, nextSource: string, assertContracts: (previous: unknown, next: unknown) => void) {
  const packageRoot = await mkdtemp(path.join(tmpdir(), 'assistant-ui-public-api-'));
  await mkdir(path.join(packageRoot, 'dist'), { recursive: true });
  const declarationPath = path.join(packageRoot, 'dist', 'index.d.ts');

  try {
    await writeFile(declarationPath, previousSource);
    const previous = await buildPublicDeclarationContract({ packageRoot, files: [declarationPath] });

    await writeFile(declarationPath, nextSource);
    const next = await buildPublicDeclarationContract({ packageRoot, files: [declarationPath] });
    assertContracts(previous, next);
  } finally {
    await rm(packageRoot, { force: true, recursive: true });
  }
}
