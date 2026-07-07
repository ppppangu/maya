#!/usr/bin/env node

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateSequences } from './gate-commands.mjs';
import {
  packageBoundaryBuiltCommands,
  packageBuildScripts,
  packageLayerOrder,
  packageTypecheckCommands,
  publicAbiPackages,
  publishablePackages,
  registryPackageNames,
  tarballSmokePackages,
  workspacePrivateConsumerPackages,
  workspacePackageRegistry,
} from './workspace-package-registry.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const validPublishStatuses = new Set(['public-npm', 'workspace-private', 'sample-private', 'app-private']);
const validBoundaryProfiles = new Set([
  'headless-composition',
  'protocol',
  'react-ui',
  'trusted-module-sample',
  'product-kit-builder',
  'app',
  'backend',
]);
const validDeclarationContractModes = new Set(['publicExportClosure']);

const rootPackage = await readJson(path.join(workspace, 'package.json'));
const projectPackages = await listProjectPackages();

check('registry.unique-names', new Set(registryPackageNames()).size === workspacePackageRegistry.length, {
  names: registryPackageNames(),
});
check('registry.package-layer-order.explicit', sameArray(packageLayerOrder, [
  'composition',
  'protocol',
  'ui',
  'module',
  'product-kit',
  'app',
  'backend',
]), {
  packageLayerOrder,
});
check('registry.covers-workspace-packages', sameArray(
  projectPackages.map((pkg) => pkg.name).sort(),
  registryPackageNames().sort(),
), {
  actual: projectPackages.map((pkg) => pkg.name).sort(),
  expected: registryPackageNames().sort(),
});
check('root.script.verify-package-registry', rootPackage.scripts?.['verify:package-registry'] === 'node tools/verify-package-registry.mjs', {
  actual: rootPackage.scripts?.['verify:package-registry'],
});
check('gate.package-boundary-built.includes-registry', gateSequences['package-boundary-built']?.includes('pnpm verify:package-registry'), {
  sequence: gateSequences['package-boundary-built'],
});
check('gate.build-packages.registry-derived', sameArray(gateSequences['build-packages'] ?? [], packageBuildScripts), {
  actual: gateSequences['build-packages'],
  expected: packageBuildScripts,
});
check('gate.typecheck-all.registry-derived', sameArray(gateSequences['typecheck-all'] ?? [], packageTypecheckCommands), {
  actual: gateSequences['typecheck-all'],
  expected: packageTypecheckCommands,
});
check('gate.package-boundary-built.no-duplicates', noDuplicates(gateSequences['package-boundary-built'] ?? []), {
  sequence: gateSequences['package-boundary-built'],
});
check('gate.package-boundary-built.registry-package-slice', sameArray(
  (gateSequences['package-boundary-built'] ?? []).slice(2, 2 + packageBoundaryBuiltCommands.length),
  packageBoundaryBuiltCommands,
), {
  actual: (gateSequences['package-boundary-built'] ?? []).slice(2, 2 + packageBoundaryBuiltCommands.length),
  expected: packageBoundaryBuiltCommands,
});

for (const pkg of workspacePackageRegistry) {
  await checkRegistryPackage(pkg);
}

check('registry.publishable-packages.explicit', sameArray(
  registryPackageNames(publishablePackages),
  ['@maya/assistant-composition', '@maya/assistant-protocol', '@maya/assistant-ui'],
), {
  actual: registryPackageNames(publishablePackages),
});
check('registry.tarball-smoke-packages.explicit', sameArray(
  registryPackageNames(tarballSmokePackages),
  ['@maya/assistant-composition', '@maya/assistant-protocol', '@maya/assistant-ui'],
), {
  actual: registryPackageNames(tarballSmokePackages),
});
check('registry.public-abi-packages.explicit', sameArray(
  registryPackageNames(publicAbiPackages),
  [
    '@maya/assistant-composition',
    '@maya/assistant-protocol',
    '@maya/assistant-ui',
    '@maya/data-lab-module',
    '@maya/claude-workspace',
  ],
), {
  actual: registryPackageNames(publicAbiPackages),
});
check('registry.workspace-private-consumer-packages.explicit', sameArray(
  registryPackageNames(workspacePrivateConsumerPackages),
  ['@maya/data-lab-module', '@maya/claude-workspace'],
), {
  actual: registryPackageNames(workspacePrivateConsumerPackages),
});

const failures = checks.filter((result) => !result.ok);
const summary = {
  ok: failures.length === 0,
  checkedAt: new Date().toISOString(),
  checked: checks.length,
  packages: workspacePackageRegistry.map((pkg) => ({
    name: pkg.name,
    root: pkg.root,
    publishStatus: pkg.publishStatus,
    npmPublishable: pkg.npmPublishable,
    publicAbiSnapshot: pkg.publicAbiSnapshot,
    boundaryProfile: pkg.boundaryProfile,
  })),
  failures,
};

console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;

async function checkRegistryPackage(pkg) {
  const packageRoot = path.join(workspace, pkg.root);
  const packageJsonPath = path.join(packageRoot, 'package.json');
  const manifest = await readJson(packageJsonPath);

  check(`${pkg.name}.registry.layer-known`, packageLayerOrder.includes(pkg.layer), {
    layer: pkg.layer,
    packageLayerOrder,
  });
  check(`${pkg.name}.registry.publish-status-known`, validPublishStatuses.has(pkg.publishStatus), {
    publishStatus: pkg.publishStatus,
  });
  check(`${pkg.name}.registry.boundary-profile-known`, validBoundaryProfiles.has(pkg.boundaryProfile), {
    boundaryProfile: pkg.boundaryProfile,
  });
  check(`${pkg.name}.registry.npm-publishable-matches-status`, pkg.publishStatus === 'public-npm' ? pkg.npmPublishable === true : pkg.npmPublishable === false, {
    publishStatus: pkg.publishStatus,
    npmPublishable: pkg.npmPublishable,
  });
  check(`${pkg.name}.registry.tarball-smoke-boolean`, typeof pkg.tarballSmoke === 'boolean', {
    tarballSmoke: pkg.tarballSmoke,
  });
  check(`${pkg.name}.registry.publishable-has-tarball-smoke`, pkg.npmPublishable ? pkg.tarballSmoke === true : true, {
    npmPublishable: pkg.npmPublishable,
    tarballSmoke: pkg.tarballSmoke,
  });
  if (pkg.publicAbiSnapshot) {
    check(`${pkg.name}.registry.declaration-contract-mode-known`, validDeclarationContractModes.has(pkg.declarationContractMode), {
      declarationContractMode: pkg.declarationContractMode,
    });
    check(`${pkg.name}.registry.expected-export-keys-nonempty`, Array.isArray(pkg.expectedExportKeys) && pkg.expectedExportKeys.length > 0, {
      expectedExportKeys: pkg.expectedExportKeys,
    });
  } else {
    check(`${pkg.name}.registry.no-declaration-contract-mode`, !Object.hasOwn(pkg, 'declarationContractMode'), {
      declarationContractMode: pkg.declarationContractMode,
    });
  }
  check(`${pkg.name}.registry.package-boundary-commands-unique`, noDuplicates(pkg.packageBoundaryCommands ?? []), {
    packageBoundaryCommands: pkg.packageBoundaryCommands,
  });

  check(`${pkg.name}.manifest.name`, manifest.name === pkg.name, { actual: manifest.name, expected: pkg.name });
  check(`${pkg.name}.manifest.root`, Boolean(projectPackages.find((projectPackage) => projectPackage.name === pkg.name && projectPackage.root === pkg.root)), {
    root: pkg.root,
  });
  if (pkg.docsPath) {
    check(`${pkg.name}.docs.exists`, await fileExists(path.join(workspace, pkg.docsPath)), { docsPath: pkg.docsPath });
  }
  if (pkg.buildScript) {
    const buildCommand = `pnpm ${pkg.buildScript}`;
    check(`${pkg.name}.root-build-script.exists`, Boolean(rootPackage.scripts?.[pkg.buildScript]), {
      buildScript: pkg.buildScript,
    });
    if (packageBuildScripts.includes(buildCommand)) {
      check(`${pkg.name}.gate-build-packages.includes-build`, gateSequences['build-packages']?.includes(buildCommand), {
        command: buildCommand,
      });
    }
  }
  if (pkg.typecheckCommand) {
    check(`${pkg.name}.gate-typecheck-all.includes-typecheck`, packageTypecheckCommands.includes(pkg.typecheckCommand), {
      command: pkg.typecheckCommand,
    });
  }
  for (const command of pkg.packageBoundaryCommands ?? []) {
    check(`${pkg.name}.gate-package-boundary-built.includes:${slug(command)}`, gateSequences['package-boundary-built']?.includes(command), {
      command,
    });
  }
  if (pkg.publicAbiSnapshot) {
    check(`${pkg.name}.api-contract.exists`, await fileExists(path.join(packageRoot, 'api-contract', 'public-dts-contract.json')), {
      contractPath: `${pkg.root}/api-contract/public-dts-contract.json`,
    });
  }
  if (pkg.npmPublishable) {
    check(`${pkg.name}.publish.private-not-true`, manifest.private !== true, { private: manifest.private });
    check(`${pkg.name}.publish.license`, manifest.license === 'MIT', { license: manifest.license });
    check(`${pkg.name}.publish.files`, sameArray(manifest.files ?? [], ['dist', 'LICENSE']), { files: manifest.files });
    check(`${pkg.name}.publish.publish-config`, manifest.publishConfig?.access === 'public', { publishConfig: manifest.publishConfig });
    check(`${pkg.name}.publish.homepage`, typeof manifest.homepage === 'string' && manifest.homepage.includes(pkg.docsPath ?? '.docs/'), {
      homepage: manifest.homepage,
      docsPath: pkg.docsPath,
    });
    check(`${pkg.name}.publish.bugs`, typeof manifest.bugs?.url === 'string' && manifest.bugs.url.length > 0, {
      bugs: manifest.bugs,
    });
    check(`${pkg.name}.publish.license-file`, await fileExists(path.join(packageRoot, 'LICENSE')), {
      path: `${pkg.root}/LICENSE`,
    });
    check(`${pkg.name}.publish.prepack`, manifest.scripts?.prepack === 'pnpm build', { prepack: manifest.scripts?.prepack });
    check(`${pkg.name}.publish.pack-check`, typeof manifest.scripts?.['pack:check'] === 'string' && manifest.scripts['pack:check'].includes('--pack-only'), {
      packCheck: manifest.scripts?.['pack:check'],
    });
  } else {
    check(`${pkg.name}.private.private-true`, manifest.private === true, { private: manifest.private });
    check(`${pkg.name}.private.no-publish-config`, !Object.hasOwn(manifest, 'publishConfig'), { publishConfig: manifest.publishConfig });
  }
  if (pkg.boundaryProfile === 'headless-composition') {
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      const names = Object.keys(manifest[field] ?? {});
      check(`${pkg.name}.headless.${field}.empty`, names.length === 0, { names });
    }
    check(`${pkg.name}.headless.no-css-exports`, !(pkg.expectedExportKeys ?? []).some((key) => key.endsWith('.css')), {
      expectedExportKeys: pkg.expectedExportKeys,
    });
  }
  if (pkg.name === '@maya/assistant-ui') {
    check(`${pkg.name}.peer.composition`, manifest.peerDependencies?.['@maya/assistant-composition'] === '>=0.1.0 <0.2.0', {
      peerDependencies: manifest.peerDependencies,
    });
    check(`${pkg.name}.dev.composition-workspace`, manifest.devDependencies?.['@maya/assistant-composition'] === 'workspace:*', {
      devDependencies: manifest.devDependencies,
    });
    check(`${pkg.name}.dependency.no-composition`, !manifest.dependencies?.['@maya/assistant-composition'], {
      dependencies: manifest.dependencies,
    });
  }
}

async function listProjectPackages() {
  const workspacePackageRoots = ['apps', 'projects'];
  const packages = [];
  for (const packageRootName of workspacePackageRoots) {
    const root = path.join(workspace, packageRootName);
    const entries = await readdir(root, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const packageJsonPath = path.join(root, entry.name, 'package.json');
      if (!(await fileExists(packageJsonPath))) continue;
      const manifest = await readJson(packageJsonPath);
      packages.push({
        name: manifest.name,
        root: `${packageRootName}/${entry.name}`,
      });
    }
  }
  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function fileExists(filePath) {
  try {
    await readFile(filePath);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

function sameArray(left, right) {
  return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((value, index) => value === right[index]);
}

function noDuplicates(values) {
  return Array.isArray(values) && values.length === new Set(values).size;
}

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function slug(value) {
  return value.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
}
