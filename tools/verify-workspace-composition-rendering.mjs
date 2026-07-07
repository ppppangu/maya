#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];

const files = {
  assistantWorkspace: 'projects/claude-ui/src/components/AssistantWorkspace.tsx',
  controllers: 'projects/claude-ui/src/types/workspace/controllers.ts',
  compositionSurface: 'projects/claude-ui/src/components/workspace/WorkspaceCompositionMainSurface.tsx',
  mainSurface: 'projects/claude-ui/src/components/workspace/WorkspaceMainSurface.tsx',
  routing: 'projects/claude-ui/src/workspaceCompositionRouting.ts',
  workspaceEntry: 'projects/claude-ui/src/workspace.ts',
  rootEntry: 'projects/claude-ui/src/index.ts',
  tests: 'projects/claude-ui/test/workspace-composition-rendering.test.ts',
  story: 'projects/claude-ui/stories/WorkspaceCompositions.stories.tsx',
  storyMetadata: 'projects/claude-ui/stories/storyMetadata.ts',
  assistantUiDocs: '.docs/packages/assistant-ui.md',
  gateCommands: 'tools/gate-commands.mjs',
};

const source = Object.fromEntries(
  await Promise.all(Object.entries(files).map(async ([key, filePath]) => [key, await readWorkspaceFile(filePath)])),
);

const parsed = Object.fromEntries(
  Object.entries(source).map(([key, text]) => [key, ts.createSourceFile(files[key], text, ts.ScriptTarget.Latest, true, scriptKindFor(files[key]))]),
);

const compositionInterface = findInterface(parsed.controllers, 'AssistantWorkspaceCompositionInput');
const groupedInput = findTypeAlias(parsed.controllers, 'AssistantWorkspaceGroupedInput');
const workspaceInput = findTypeAlias(parsed.controllers, 'AssistantWorkspaceInput');

check('workspace-composition.types.composition-input-exported', Boolean(compositionInterface), {
  expected: 'AssistantWorkspaceCompositionInput interface',
});
check('workspace-composition.types.input-union-exported', Boolean(workspaceInput), {
  expected: 'AssistantWorkspaceInput union',
});
check('workspace-composition.types.grouped-input-exported', Boolean(groupedInput), {
  expected: 'AssistantWorkspaceGroupedInput type',
});

if (compositionInterface) {
  const members = interfaceMembers(compositionInterface);
  check('workspace-composition.types.composition-required', requiredMember(members, 'composition'), {
    members,
  });
  check('workspace-composition.types.render-runtime-required', requiredMember(members, 'renderRuntime'), {
    members,
  });
  check('workspace-composition.types.no-runtime-resolution-inputs', !['modules', 'builtins', 'policy', 'renderPacks', 'controllers', 'moduleState'].some((name) => members[name]), {
    members,
  });
}

check('workspace-composition.types.grouped-input-rejects-half-mode', source.controllers.includes('readonly composition?: never') && source.controllers.includes('readonly renderRuntime?: never'), {
  expected: 'grouped input rejects composition-only or renderRuntime-only mode',
});
check('workspace-composition.component.public-signature', source.assistantWorkspace.includes('AssistantWorkspace(props: AssistantWorkspaceInput)'), {
  expected: 'AssistantWorkspace consumes AssistantWorkspaceInput',
});
check('workspace-composition.component.runtime-guard', source.assistantWorkspace.includes('props.composition') && source.assistantWorkspace.includes('props.renderRuntime'), {
  expected: 'runtime guard requires both composition and renderRuntime',
});
check('workspace-composition.component.main-surface-wired', source.mainSurface.includes('compositionInput') && source.mainSurface.includes('WorkspaceCompositionMainSurface'), {
  expected: 'WorkspaceMainSurface receives composition input',
});
check(
  'workspace-composition.component.composition-mode-all-or-nothing',
  source.mainSurface.includes('if (compositionInput) {') &&
    source.mainSurface.includes('<WorkspaceCompositionMainSurface compositionInput={compositionInput} route={compositionRoute} />') &&
    source.mainSurface.includes('</WorkspaceRouteRenderContextProvider>'),
  {
    expected: 'composition mode always renders the composition route outlet or explicit route-miss fallback',
  },
);
check('workspace-composition.surface.calls-host-runtime-render', source.compositionSurface.includes('compositionInput.renderRuntime.render'), {
  expected: 'composition route execution uses host-provided renderRuntime.render',
});
check('workspace-composition.surface.route-miss-fallback', source.compositionSurface.includes('data-composition-route-miss') && source.compositionSurface.includes('Route unavailable'), {
  expected: 'selector miss is explicit fallback, not silent grouped-controller route rendering',
});
check('workspace-composition.surface.selects-routes-only', source.routing.includes('routes: readonly ComposedRoute[]') && source.routing.includes('compositionInput.composition.routes'), {
  expected: 'composition surface selects from WorkspaceComposition.routes',
});
check('workspace-composition.surface.builtin-path-matchers-only', source.routing.includes('isBuiltinRoute(route)') && source.routing.includes('route.metadata?.pathMatchers') && !source.routing.includes('builtin-claude-workspace') && !source.routing.includes('isClaudeBuiltinRoute'), {
  expected: 'metadata pathMatchers are honored only for built-in product parent routes without Claude owner coupling',
});
check('workspace-composition.surface.no-module-runtime-read', !source.compositionSurface.includes('.modules') && !source.mainSurface.includes('.modules'), {
  expected: 'UI route rendering does not inspect composition.modules runtime state',
});
check('workspace-composition.source.no-compose-workspace', noValueImport(parsed.assistantWorkspace, '@maya/assistant-composition', ['composeWorkspace']) && noValueImport(parsed.mainSurface, '@maya/assistant-composition', ['composeWorkspace']) && noValueImport(parsed.compositionSurface, '@maya/assistant-composition', ['composeWorkspace']), {
  expected: 'AssistantWorkspace rendering does not compose inside UI',
});
check(
  'workspace-composition.source.no-composition-value-imports',
  [parsed.assistantWorkspace, parsed.mainSurface, parsed.compositionSurface].every((sourceFile) =>
    noValueImportFromMatchingSpecifier(sourceFile, /^@maya\/assistant-composition(?:\/|$)/),
  ),
  { expected: 'UI render path uses assistant-composition types only, not kernel runtime values or subpath factories' },
);
check('workspace-composition.source.no-runtime-factory', noValueImport(parsed.assistantWorkspace, '../render-runtime', ['createReactRenderRuntime']) && !source.assistantWorkspace.includes('createReactRenderRuntime') && !source.mainSurface.includes('createReactRenderRuntime') && !source.compositionSurface.includes('createReactRenderRuntime'), {
  expected: 'AssistantWorkspace rendering does not create render runtimes',
});
check('workspace-composition.exports.root-and-workspace-types', [
  'AssistantWorkspaceCompositionInput',
  'AssistantWorkspaceInput',
  'AssistantWorkspaceGroupedInput',
].every((name) => source.rootEntry.includes(name) && source.workspaceEntry.includes(name)), {
  expected: 'root and workspace entries export composition input types',
});

for (const fixtureId of [
  'fixture-workspace-composition-default-claude-routes-render-through-composed-route-inventory',
  'fixture-workspace-composition-renders-composed-route',
  'fixture-workspace-composition-route-path-selects-composed-route',
  'fixture-workspace-composition-explicit-selector-miss-fails-closed',
  'fixture-workspace-composition-built-in-detail-state-selects-parent-route',
  'fixture-workspace-composition-active-path-matches-built-in-route-parent-only',
  'fixture-workspace-composition-runtime-required',
  'fixture-workspace-composition-does-not-read-module-runtime-state',
  'fixture-workspace-composition-missing-provider-keeps-shell-mounted',
]) {
  check(`workspace-composition.tests.${fixtureId}`, source.tests.includes(fixtureId), { fixtureId });
}

check('workspace-composition.tests.uses-real-render-runtime', source.tests.includes('createReactRenderRuntime') && source.tests.includes("vi.spyOn(runtime, 'render')"), {
  expected: 'component tests use real scoped React render runtime',
});
check('workspace-composition.story.parity-story', ['CompositionParityWorkspace', 'DefaultClaudeRoutesComposition', 'CompositionRouteMiss', 'createReactRenderRuntime'].every((snippet) => source.story.includes(snippet)), {
  expected: 'WorkspaceCompositions stories dogfood explicit composition runtime, default routes, and route-miss fallback',
});
check('workspace-composition.story.play-contract', storyExportHasPlay(parsed.story, 'CompositionParityWorkspace'), {
  expected: 'CompositionParityWorkspace has a play check',
});
check('workspace-composition.story.default-routes-play-contract', storyExportHasPlay(parsed.story, 'DefaultClaudeRoutesComposition'), {
  expected: 'DefaultClaudeRoutesComposition has a play check',
});
check('workspace-composition.story.route-miss-play-contract', storyExportHasPlay(parsed.story, 'CompositionRouteMiss'), {
  expected: 'CompositionRouteMiss has a play check',
});
check('workspace-composition.story.metadata-scenario', ['workspace-composition-parity', 'CompositionParityWorkspace', 'DefaultClaudeRoutesComposition', 'CompositionRouteMiss'].every((snippet) => source.storyMetadata.includes(snippet)), {
  expected: 'Story metadata includes workspace composition parity scenario group',
});
check('workspace-composition.docs.happy-path', [
  'Composition Rendering Happy Path',
  'Host calls `composeWorkspace(...)`',
  'createReactRenderRuntime',
  '<AssistantWorkspace',
  'renderRuntime={renderRuntime}',
].every((snippet) => source.assistantUiDocs.includes(snippet)), {
  expected: 'assistant-ui docs include composition rendering happy path',
});
check('workspace-composition.gate.registered', source.gateCommands.includes('pnpm verify:workspace-composition-rendering'), {
  expected: 'workspace composition verifier is part of package boundary gates',
});

const summary = {
  ok: checks.every((result) => result.ok),
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  failures: checks.filter((result) => !result.ok),
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) process.exitCode = 1;

async function readWorkspaceFile(filePath) {
  return readFile(path.join(workspace, filePath), 'utf8');
}

function scriptKindFor(filePath) {
  if (filePath.endsWith('.tsx')) return ts.ScriptKind.TSX;
  if (filePath.endsWith('.ts')) return ts.ScriptKind.TS;
  return ts.ScriptKind.JS;
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function findInterface(sourceFile, name) {
  return sourceFile.statements.find((statement) => ts.isInterfaceDeclaration(statement) && statement.name.text === name);
}

function findTypeAlias(sourceFile, name) {
  return sourceFile.statements.find((statement) => ts.isTypeAliasDeclaration(statement) && statement.name.text === name);
}

function interfaceMembers(interfaceDeclaration) {
  const members = {};
  for (const member of interfaceDeclaration.members) {
    if (!ts.isPropertySignature(member) || !member.name || !ts.isIdentifier(member.name)) continue;
    members[member.name.text] = {
      optional: Boolean(member.questionToken),
      text: member.getText(),
    };
  }
  return members;
}

function requiredMember(members, name) {
  return Boolean(members[name] && !members[name].optional);
}

function noValueImport(sourceFile, moduleSpecifier, names) {
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    if (statement.moduleSpecifier.getText(sourceFile).replaceAll("'", '').replaceAll('"', '') !== moduleSpecifier) continue;
    if (statement.importClause?.isTypeOnly) continue;
    const namedBindings = statement.importClause?.namedBindings;
    if (!namedBindings || !ts.isNamedImports(namedBindings)) continue;
    for (const element of namedBindings.elements) {
      if (!element.isTypeOnly && names.includes(element.name.text)) return false;
    }
  }
  return true;
}

function noValueImportFromMatchingSpecifier(sourceFile, modulePattern) {
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const specifier = statement.moduleSpecifier.getText(sourceFile).replaceAll("'", '').replaceAll('"', '');
    if (!modulePattern.test(specifier)) continue;
    if (statement.importClause?.isTypeOnly) continue;
    const namedBindings = statement.importClause?.namedBindings;
    if (namedBindings && ts.isNamedImports(namedBindings) && namedBindings.elements.every((element) => element.isTypeOnly)) continue;
    return false;
  }
  return true;
}

function storyExportHasPlay(sourceFile, storyName) {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const hasExport = statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
    if (!hasExport) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== storyName) continue;
      if (!declaration.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) return false;
      return declaration.initializer.properties.some((property) => (
        ts.isPropertyAssignment(property) &&
        ((ts.isIdentifier(property.name) && property.name.text === 'play') || property.name.getText(sourceFile) === "'play'")
      ));
    }
  }
  return false;
}
