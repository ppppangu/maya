export const workspacePackageRegistry = [
  {
    name: '@maya/assistant-composition',
    root: 'projects/assistant-composition',
    layer: 'composition',
    role: 'headless-contract',
    publishStatus: 'public-npm',
    npmPublishable: true,
    publicAbiSnapshot: true,
    tarballSmoke: true,
    boundaryProfile: 'headless-composition',
    buildScript: 'build:composition',
    typecheckCommand: 'pnpm --filter @maya/assistant-composition typecheck',
    packageBoundaryCommands: ['pnpm --filter @maya/assistant-composition test'],
    docsPath: '.docs/packages/assistant-composition.md',
    declarationContractMode: 'publicExportClosure',
    expectedExportKeys: ['.', './package.json'],
  },
  {
    name: '@maya/assistant-protocol',
    root: 'projects/claude-protocol',
    layer: 'protocol',
    role: 'protocol-contract',
    publishStatus: 'public-npm',
    npmPublishable: true,
    publicAbiSnapshot: true,
    tarballSmoke: true,
    boundaryProfile: 'protocol',
    buildScript: 'build:protocol',
    typecheckCommand: 'pnpm --filter @maya/assistant-protocol typecheck',
    packageBoundaryCommands: [],
    docsPath: '.docs/packages/assistant-protocol.md',
    declarationContractMode: 'publicExportClosure',
    expectedExportKeys: ['.', './auth', './official', './package.json'],
  },
  {
    name: '@maya/assistant-ui',
    root: 'projects/claude-ui',
    layer: 'ui',
    role: 'react-renderer',
    publishStatus: 'public-npm',
    npmPublishable: true,
    publicAbiSnapshot: true,
    tarballSmoke: true,
    boundaryProfile: 'react-ui',
    buildScript: 'build:ui',
    typecheckCommand: 'pnpm --filter @maya/assistant-ui typecheck',
    packageBoundaryCommands: [
      'pnpm --filter @maya/assistant-ui exec vitest run --config vitest.config.ts test/workspace-composition-rendering.test.ts',
      'pnpm --filter @maya/assistant-ui exec vitest run --config vitest.config.ts test/render-runtime.test.ts',
    ],
    docsPath: '.docs/packages/assistant-ui.md',
    declarationContractMode: 'publicExportClosure',
    expectedExportKeys: [
      '.',
      './auth',
      './workspace',
      './routes',
      './share',
      './tokens',
      './composer',
      './transcript',
      './dialog',
      './menu',
      './route-list',
      './render-runtime',
      './settings-dialog',
      './auth.css',
      './composer.css',
      './dialog.css',
      './menu.css',
      './route-list.css',
      './settings-dialog.css',
      './share.css',
      './transcript.css',
      './styles.css',
      './global.css',
      './tokens.css',
      './package.json',
    ],
  },
  {
    name: '@maya/data-lab-module',
    root: 'projects/data-lab-module',
    layer: 'module',
    role: 'first-party-sample-module',
    publishStatus: 'sample-private',
    npmPublishable: false,
    publicAbiSnapshot: true,
    tarballSmoke: false,
    workspacePrivateConsumer: true,
    boundaryProfile: 'trusted-module-sample',
    buildScript: 'build:sample-module',
    typecheckCommand: 'pnpm --filter @maya/data-lab-module typecheck',
    packageBoundaryCommands: [
      'pnpm --filter @maya/data-lab-module test',
      'pnpm verify:sample-module',
      'pnpm verify:sample-module:conformance',
      'pnpm verify:module-conformance',
    ],
    docsPath: '.docs/packages/data-lab-module.md',
    declarationContractMode: 'publicExportClosure',
    expectedExportKeys: ['.', './fixtures', './package.json', './render-pack', './styles.css'],
  },
  {
    name: '@maya/claude-workspace',
    root: 'projects/claude-workspace',
    layer: 'product-kit',
    role: 'claude-product-kit',
    publishStatus: 'workspace-private',
    npmPublishable: false,
    publicAbiSnapshot: true,
    tarballSmoke: false,
    workspacePrivateConsumer: true,
    boundaryProfile: 'product-kit-builder',
    buildScript: 'build:claude-workspace',
    typecheckCommand: 'pnpm --filter @maya/claude-workspace typecheck',
    packageBoundaryCommands: [
      'pnpm --filter @maya/claude-workspace test',
      'pnpm verify:claude-workspace-runtime',
      'pnpm verify:claude-builtins-fixture-parity',
    ],
    docsPath: '.docs/packages/claude-workspace.md',
    declarationContractMode: 'publicExportClosure',
    expectedExportKeys: ['.', './package.json'],
  },
  {
    name: '@maya/assistant-web',
    root: 'projects/web',
    layer: 'app',
    role: 'host-app',
    publishStatus: 'app-private',
    npmPublishable: false,
    publicAbiSnapshot: false,
    tarballSmoke: false,
    boundaryProfile: 'app',
    buildScript: 'build:web',
    typecheckCommand: 'pnpm --filter @maya/assistant-web typecheck',
  },
  {
    name: '@maya/docs',
    root: 'apps/docs',
    layer: 'app',
    role: 'docs-site',
    publishStatus: 'app-private',
    npmPublishable: false,
    publicAbiSnapshot: false,
    tarballSmoke: false,
    boundaryProfile: 'app',
    buildScript: 'docs:build',
    typecheckCommand: 'pnpm --filter @maya/docs typecheck',
    docsPath: '.docs/architecture/docs-web-decisions.md',
  },
  {
    name: '@maya/assistant-backend',
    root: 'projects/claude-webbackend',
    layer: 'backend',
    role: 'host-backend',
    publishStatus: 'app-private',
    npmPublishable: false,
    publicAbiSnapshot: false,
    tarballSmoke: false,
    boundaryProfile: 'backend',
    buildScript: 'build:backend',
    typecheckCommand: 'pnpm --filter @maya/assistant-backend typecheck',
  },
];

export const publishablePackages = workspacePackageRegistry.filter((pkg) => pkg.npmPublishable);
export const tarballSmokePackages = workspacePackageRegistry.filter((pkg) => pkg.tarballSmoke);
export const publicAbiPackages = workspacePackageRegistry.filter((pkg) => pkg.publicAbiSnapshot);
export const workspacePrivateConsumerPackages = workspacePackageRegistry.filter((pkg) => pkg.workspacePrivateConsumer);
export const packageLayerOrder = [
  'composition',
  'protocol',
  'ui',
  'module',
  'product-kit',
  'app',
  'backend',
];
export const packageBuildScripts = workspacePackageRegistry
  .filter((pkg) => ['composition', 'protocol', 'ui', 'module', 'product-kit'].includes(pkg.layer))
  .sort(comparePackageLayerOrder)
  .map((pkg) => `pnpm ${pkg.buildScript}`);
export const packageTypecheckCommands = workspacePackageRegistry
  .filter((pkg) => pkg.typecheckCommand)
  .sort(comparePackageLayerOrder)
  .map((pkg) => pkg.typecheckCommand);
export const packageBoundaryBuiltCommands = workspacePackageRegistry
  .filter((pkg) => (pkg.packageBoundaryCommands ?? []).length > 0)
  .sort(comparePackageLayerOrder)
  .flatMap((pkg) => pkg.packageBoundaryCommands ?? []);

export function packageByName(name) {
  return workspacePackageRegistry.find((pkg) => pkg.name === name);
}

export function registryPackageNames(packages = workspacePackageRegistry) {
  return packages.map((pkg) => pkg.name);
}

function comparePackageLayerOrder(left, right) {
  const leftLayer = packageLayerOrder.indexOf(left.layer);
  const rightLayer = packageLayerOrder.indexOf(right.layer);
  const leftOrder = leftLayer === -1 ? Number.MAX_SAFE_INTEGER : leftLayer;
  const rightOrder = rightLayer === -1 ? Number.MAX_SAFE_INTEGER : rightLayer;
  return leftOrder - rightOrder || left.name.localeCompare(right.name);
}
