#!/usr/bin/env node

import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishablePackages } from './workspace-package-registry.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspaceConfigPath = path.join(workspace, 'pnpm-workspace.yaml');
const lockfilePath = path.join(workspace, 'pnpm-lock.yaml');
const nodeVersionPath = path.join(workspace, '.node-version');
const supplyChainDocPath = path.join(workspace, '.docs', 'security', 'supply-chain.md');
const workflowsRoot = path.join(workspace, '.github', 'workflows');
const releaseGateWorkflowPath = path.join(workflowsRoot, 'release-gate.yml');
const npmPublishWorkflowPath = path.join(workflowsRoot, 'npm-publish.yml');
const licensePath = path.join(workspace, 'LICENSE');
const storybookHeadersPath = path.join(workspace, 'projects', 'claude-ui', 'storybook-static-headers');
const reportPath = path.join(workspace, '.tmp', 'reports', 'supply-chain.json');
const workspacePackageRootNames = ['apps', 'projects'];
const approvedWorkspacePackages = ['apps/*', 'projects/*'];
const approvedAllowBuilds = { esbuild: true, 'core-js': true };
const protocolLikeDependencySpec = /^[a-z][a-z0-9+.-]*:/i;
const forbiddenInstallScripts = new Set(['preinstall', 'install', 'postinstall', 'prepare']);
const allowedPublishFiles = ['dist', 'LICENSE'];
const dependencyFields = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const validSpdxLicenseIds = new Set([
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MIT',
  'MPL-2.0',
]);
const checks = [];
const hasLicenseFile = await fileExists(licensePath);

await main();

async function main() {
  const [rootPackageJson, projectPackages, supplyChainDoc, workspaceConfigText] = await Promise.all([
    readJson(path.join(workspace, 'package.json')),
    listProjectPackages(),
    readFile(supplyChainDocPath, 'utf8'),
    readFile(workspaceConfigPath, 'utf8'),
  ]);
  const workspaceConfig = parsePnpmWorkspaceYaml(workspaceConfigText);
  const workflowFiles = await listWorkflowFiles();
  const workflowTexts = Object.fromEntries(await Promise.all(workflowFiles.map(async (filePath) => [filePath, await readFile(filePath, 'utf8')])));
  const releaseGateWorkflow = workflowTexts[releaseGateWorkflowPath] ?? '';
  const npmPublishWorkflow = workflowTexts[npmPublishWorkflowPath] ?? '';
  const nodeVersion = (await readFile(nodeVersionPath, 'utf8')).trim();
  const licenseText = hasLicenseFile ? await readFile(licensePath, 'utf8') : '';

  compareEquals('root.private', true, rootPackageJson.private);
  compareEquals('root.packageManager.pnpm', true, /^pnpm@\d+\.\d+\.\d+$/.test(rootPackageJson.packageManager ?? ''));
  compareEquals('root.nodeVersion.pinned', true, /^\d+\.\d+\.\d+$/.test(nodeVersion));
  checkWorkspaceConfig(workspaceConfig);
  compareEquals('lockfile.exists', true, await fileExists(lockfilePath));
  compareEquals('license.exists', true, hasLicenseFile);
  compareEquals('storybook.headers.exists', true, await fileExists(storybookHeadersPath));
  compareEquals('license.mit', true, licenseText.includes('MIT License'));
  compareEquals('license.policy.documented', true, supplyChainDoc.includes('valid SPDX license') && supplyChainDoc.includes('UNLICENSED'));
  compareEquals('docs.supplyChain.staticOffline', true, supplyChainDoc.includes('static and offline'));
  compareEquals('docs.supplyChain.noNetwork', true, supplyChainDoc.includes('network requests'));
  compareEquals('docs.supplyChain.noDuplicatePackageDocs', true, supplyChainDoc.includes('duplicate truth'));
  compareEquals('docs.supplyChain.reportArtifact', true, supplyChainDoc.includes('.tmp/reports/supply-chain.json'));
  compareEquals('docs.supplyChain.pinnedActions', true, supplyChainDoc.includes('GitHub Actions must be pinned to commit SHAs'));
  compareEquals('docs.supplyChain.workflowExtensions', true, supplyChainDoc.includes('.github/workflows/*.yml') && supplyChainDoc.includes('.github/workflows/*.yaml'));
  compareEquals('docs.supplyChain.actionVersionComment', true, supplyChainDoc.includes('previous non-empty comment'));
  compareEquals('docs.supplyChain.manualEntry', true, supplyChainDoc.includes('pnpm security:supply-chain'));
  compareEquals('docs.supplyChain.workspaceConfig', true, supplyChainDoc.includes('pnpm-workspace.yaml') && supplyChainDoc.includes('allowBuilds'));
  compareEquals('docs.supplyChain.dependencyAllowlist', true, supplyChainDoc.includes('allowlist') && supplyChainDoc.includes('registry') && supplyChainDoc.includes('npm:'));
  compareEquals('docs.supplyChain.nodeVersion', true, supplyChainDoc.includes('.node-version'));
  compareEquals('docs.supplyChain.publishProvenance', true, supplyChainDoc.includes('pnpm-packed tarballs') && supplyChainDoc.includes('npm publish "$tarball" --access public --provenance'));
  checkScripts('root', rootPackageJson.scripts ?? {});
  checkDependencySpecs('root', rootPackageJson);
  for (const [workflowPath, workflow] of Object.entries(workflowTexts)) {
    checkPinnedWorkflowActions(workflowPath, workflow);
  }
  compareEquals('workflow.releaseGate.nodeVersionFile', true, releaseGateWorkflow.includes('node-version-file: .node-version'));
  checkNpmPublishWorkflow(npmPublishWorkflow);

  for (const packageInfo of projectPackages) {
    await checkProjectPackage(packageInfo);
  }

  const failures = checks.filter((check) => !check.ok);
  const summary = {
    ok: failures.length === 0,
    checkedAt: new Date().toISOString(),
    checked: checks.length,
    packages: projectPackages.map((packageInfo) => packageInfo.relativePath),
    failures,
  };

  await writeReport(summary);
  console.log(JSON.stringify(summary, null, 2));
  if (failures.length) process.exitCode = 1;
}

async function listWorkflowFiles() {
  const workflowEntries = await readdir(workflowsRoot, { withFileTypes: true });
  return workflowEntries
    .filter((entry) => entry.isFile() && /\.ya?ml$/i.test(entry.name))
    .map((entry) => path.join(workflowsRoot, entry.name))
    .sort((a, b) => a.localeCompare(b));
}

function checkPinnedWorkflowActions(workflowPath, workflow) {
  const lines = workflow.split(/\r?\n/);
  const usesLines = workflow
    .split(/\r?\n/)
    .map((line, index) => {
      const match = line.trim().match(/^(?:-\s*)?uses:\s+(.+)$/);
      return match ? { spec: parseYamlScalar(match[1].trim()), lineNumber: index + 1, index } : null;
    })
    .filter(Boolean);

  const prefix = `workflow.${path.basename(workflowPath).replace(/\.ya?ml$/i, '')}`;
  compareAtLeast(`${prefix}.uses.count`, usesLines.length, 1);
  for (const entry of usesLines) {
    const spec = entry.spec;
    if (spec.startsWith('./') || spec.startsWith('../')) continue;
    compareEquals(`${prefix}.uses.${entry.lineNumber}.pinnedSha`, true, /@[a-f0-9]{40}$/i.test(spec));
    compareEquals(`${prefix}.uses.${entry.lineNumber}.humanVersionComment`, true, hasHumanVersionComment(lines, entry.index, spec));
  }
}

function hasHumanVersionComment(lines, usesIndex, spec) {
  const previous = previousNonEmptyLine(lines, usesIndex);
  if (!previous) return false;

  const comment = previous.trim();
  if (!comment.startsWith('#')) return false;

  const commentSpec = comment.slice(1).trim();
  const actionName = spec.split('@')[0];
  const [commentActionName, commentRef] = splitActionSpec(commentSpec);
  return commentActionName === actionName && Boolean(commentRef) && !/^[a-f0-9]{40}$/i.test(commentRef);
}

function previousNonEmptyLine(lines, index) {
  for (let previousIndex = index - 1; previousIndex >= 0; previousIndex -= 1) {
    if (lines[previousIndex].trim()) return lines[previousIndex];
  }
  return '';
}

function splitActionSpec(spec) {
  const refIndex = spec.lastIndexOf('@');
  if (refIndex <= 0) return [spec, ''];
  return [spec.slice(0, refIndex), spec.slice(refIndex + 1)];
}

function checkNpmPublishWorkflow(workflow) {
  compareEquals('workflow.npmPublish.exists', true, nonEmptyString(workflow));
  compareEquals('workflow.npmPublish.manualDispatch', true, workflow.includes('workflow_dispatch:'));
  compareEquals('workflow.npmPublish.environmentProtected', true, workflow.includes('environment: npm-publish'));
  compareEquals('workflow.npmPublish.idTokenWrite', true, workflow.includes('id-token: write'));
  compareEquals('workflow.npmPublish.nodeVersionFile', true, workflow.includes('node-version-file: .node-version'));
  compareEquals('workflow.npmPublish.releaseGate', true, workflow.includes('run: pnpm release:gate'));
  compareEquals('workflow.npmPublish.packTarballs', true, workflow.includes('Pack publish tarballs') && workflow.includes('pack_dir="$GITHUB_WORKSPACE/.tmp/npm-publish"') && workflow.includes('mkdir -p "$pack_dir"'));
  compareEquals('workflow.npmPublish.noRawDirectoryPublish', false, workflow.includes('npm publish --access public'));
  compareEquals('workflow.npmPublish.refGuard', true, workflow.includes('Validate publish ref') && workflow.includes('refs/heads/main') && workflow.includes('refs/tags/v'));
  compareEquals('workflow.npmPublish.tagVersionGuard', true, workflow.includes('Validate tag package versions') && workflow.includes('tag_version="${BASH_REMATCH[1]}"'));
  compareEquals('workflow.npmPublish.publishableRegistryCoverage', [
    '@maya/assistant-composition',
    '@maya/assistant-protocol',
    '@maya/assistant-ui',
  ], publishablePackages.map((pkg) => pkg.name));
  for (const pkg of publishablePackages) {
    const slug = publishSlug(pkg.name);
    const tarball = publishTarballBaseName(pkg.name);
    compareEquals(`workflow.npmPublish.${slug}.tagVersionGuard`, true, workflow.includes(`${pkg.root}/package.json`) && workflow.includes(`${slug}_version`));
    compareEquals(`workflow.npmPublish.${slug}.versionPreflight`, true, workflow.includes(`npm view "${pkg.name}@\${${slug}_version}"`));
    compareEquals(`workflow.npmPublish.${slug}.publishedOutput`, true, workflow.includes(`${slug}_exists=true`) && workflow.includes(`${slug}_exists=false`));
    compareEquals(`workflow.npmPublish.${slug}.skipAlreadyPublished`, true, workflow.includes(`steps.published.outputs.${slug}_exists != 'true'`));
    compareEquals(`workflow.npmPublish.${slug}.pnpmPack`, true, workflow.includes(`pnpm --dir ${pkg.root} pack --pack-destination "$pack_dir" --json`));
    compareEquals(`workflow.npmPublish.${slug}.tarballPath`, true, workflow.includes(`$GITHUB_WORKSPACE/.tmp/npm-publish/${tarball}-$(node -p "require('./package.json').version").tgz`));
    compareEquals(`workflow.npmPublish.${slug}.dryRun`, true, workflow.includes(`Dry-run publish ${pkg.name}`) && workflow.includes(`working-directory: ${pkg.root}`) && workflow.includes('npm publish "$tarball" --access public --provenance --dry-run'));
    compareEquals(`workflow.npmPublish.${slug}.provenance`, true, workflow.includes(`Publish ${pkg.name}`) && workflow.includes(`working-directory: ${pkg.root}`) && workflow.includes('npm publish "$tarball" --access public --provenance'));
  }
}

async function writeReport(summary) {
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

async function listProjectPackages() {
  const packages = [];
  for (const rootName of workspacePackageRootNames) {
    const root = path.join(workspace, rootName);
    const projectEntries = await readdir(root, { withFileTypes: true });
    for (const entry of projectEntries) {
      if (!entry.isDirectory()) continue;
      const packagePath = path.join(root, entry.name, 'package.json');
      if (!(await fileExists(packagePath))) continue;
      packages.push({
        path: packagePath,
        root: path.dirname(packagePath),
        relativePath: relativePath(packagePath),
        json: await readJson(packagePath),
      });
    }
  }
  return packages.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

async function checkProjectPackage(packageInfo) {
  const packageJson = packageInfo.json;
  const prefix = packageJson.name ?? packageInfo.relativePath;
  compareEquals(`${prefix}.name.present`, true, nonEmptyString(packageJson.name));
  compareEquals(`${prefix}.description.present`, true, nonEmptyString(packageJson.description));
  compareEquals(`${prefix}.license.present`, true, nonEmptyString(packageJson.license));
  if (!hasLicenseFile) {
    compareEquals(`${prefix}.license.unlicensed-without-license-file`, 'UNLICENSED', packageJson.license);
  }
  compareEquals(`${prefix}.repository.type`, true, nonEmptyString(packageJson.repository?.type));
  compareEquals(`${prefix}.repository.url`, true, nonEmptyString(packageJson.repository?.url));
  compareEquals(`${prefix}.repository.directory`, true, nonEmptyString(packageJson.repository?.directory));
  compareEquals(`${prefix}.repository.directory.matches`, packageInfo.root, path.join(workspace, packageJson.repository?.directory ?? ''));
  compareEquals(`${prefix}.keywords.array`, true, Array.isArray(packageJson.keywords) && packageJson.keywords.length > 0);

  checkScripts(prefix, packageJson.scripts ?? {});
  checkDependencySpecs(prefix, packageJson);

  if (packageJson.publishConfig?.access === 'public') {
    compareEquals(`${prefix}.publishConfigPublic.license.notUnlicensed`, true, packageJson.license !== 'UNLICENSED');
    compareEquals(`${prefix}.publishConfigPublic.license.validSpdx`, true, isValidSpdxLicense(packageJson.license));
  }

  if (!packageJson.private) {
    compareEquals(`${prefix}.publish.files`, allowedPublishFiles, packageJson.files ?? []);
    compareEquals(`${prefix}.publish.readme.exists`, false, await fileExists(path.join(packageInfo.root, 'README.md')));
    compareEquals(`${prefix}.publish.license.fileExists`, true, await fileExists(path.join(packageInfo.root, 'LICENSE')));
    compareEquals(`${prefix}.publish.publishConfig.access`, 'public', packageJson.publishConfig?.access);
    compareEquals(`${prefix}.publish.license.notUnlicensed`, true, packageJson.license !== 'UNLICENSED');
    compareEquals(`${prefix}.publish.license.validSpdx`, true, isValidSpdxLicense(packageJson.license));
    compareEquals(`${prefix}.publish.license.hasRootLicense`, true, hasLicenseFile);
    compareEquals(`${prefix}.publish.homepage.docsUrl`, true, isDocsHomepage(packageJson.homepage));
    compareEquals(`${prefix}.publish.bugs.url`, true, nonEmptyString(packageJson.bugs?.url));
  }
}

function checkScripts(prefix, scripts) {
  for (const scriptName of Object.keys(scripts)) {
    compareEquals(`${prefix}.scripts.${scriptName}.noInstallLifecycle`, false, forbiddenInstallScripts.has(scriptName));
  }
}

function checkDependencySpecs(prefix, packageJson) {
  for (const field of dependencyFields) {
    const dependencies = packageJson[field] ?? {};
    compareEquals(`${prefix}.${field}.object`, true, dependencies && typeof dependencies === 'object' && !Array.isArray(dependencies));

    for (const [dependencyName, spec] of Object.entries(dependencies)) {
      const specString = typeof spec === 'string' && spec.trim().length > 0;
      compareEquals(`${prefix}.${field}.${dependencyName}.specString`, true, specString);
      if (!specString) continue;

      compareEquals(`${prefix}.${field}.${dependencyName}.registryOrWorkspace`, true, isAllowedDependencySpec(spec));
    }
  }
}

function isAllowedDependencySpec(spec) {
  const trimmed = spec.trim();
  if (isLocalDependencySpec(trimmed)) return false;
  if (trimmed.startsWith('workspace:')) return isAllowedWorkspaceSpec(trimmed);
  if (trimmed.startsWith('npm:')) return isAllowedNpmAliasSpec(trimmed);
  if (protocolLikeDependencySpec.test(trimmed)) return false;
  return isAllowedRegistrySpec(trimmed);
}

function isAllowedWorkspaceSpec(spec) {
  const inner = spec.slice('workspace:'.length).trim();
  return inner === '*' || inner === '^' || inner === '~' || isAllowedRegistrySpec(inner);
}

function isAllowedNpmAliasSpec(spec) {
  const alias = spec.slice('npm:'.length);
  const versionSeparator = alias.lastIndexOf('@');
  if (versionSeparator <= 0) return false;

  const packageName = alias.slice(0, versionSeparator);
  const targetSpec = alias.slice(versionSeparator + 1);
  return isValidPackageName(packageName) && isAllowedRegistrySpec(targetSpec);
}

function isAllowedRegistrySpec(spec) {
  if (!spec || isLocalDependencySpec(spec) || protocolLikeDependencySpec.test(spec)) return false;
  if (/[\\/#@]/.test(spec)) return false;
  if (/^[A-Za-z][A-Za-z0-9._-]*$/.test(spec)) return true;
  if (!/[0-9*xX]/.test(spec)) return false;
  return /^[0-9A-Za-z.*xX~^<>=|+\-\s]+$/.test(spec);
}

function isLocalDependencySpec(spec) {
  return spec.startsWith('.') || spec.startsWith('/') || spec === '~' || spec.startsWith('~/') || /^[a-z]:[\\/]/i.test(spec) || spec.includes('\\');
}

function publishSlug(packageName) {
  return packageName.replace(/^@maya\/assistant-/, '').replace(/^@maya\//, '').replace(/-/g, '_');
}

function publishTarballBaseName(packageName) {
  return packageName.replace(/^@/, '').replace(/\//g, '-');
}

function isValidPackageName(name) {
  const packageNamePattern = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
  return packageNamePattern.test(name);
}

function checkWorkspaceConfig(workspaceConfig) {
  compareEquals('workspace.config.topLevelKeys', ['allowBuilds', 'packages'], Object.keys(workspaceConfig).sort());
  compareEquals('workspace.packages.approved', approvedWorkspacePackages, workspaceConfig.packages ?? []);
  compareEquals('workspace.allowBuilds.approved', approvedAllowBuilds, workspaceConfig.allowBuilds ?? {});
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function parsePnpmWorkspaceYaml(text) {
  const result = {};
  let currentKey = '';

  for (const rawLine of text.split(/\r?\n/)) {
    const line = stripYamlComment(rawLine).trimEnd();
    if (!line.trim()) continue;

    const topLevelMatch = line.match(/^([A-Za-z][A-Za-z0-9_-]*):(?:\s*(.*))?$/);
    if (topLevelMatch) {
      const [, key, rawValue] = topLevelMatch;
      const value = (rawValue ?? '').trim();
      if (value) {
        result[key] = parseYamlScalar(value);
        currentKey = '';
      } else {
        result[key] = key === 'packages' ? [] : {};
        currentKey = key;
      }
      continue;
    }

    if (!currentKey) throw new Error(`Unsupported pnpm-workspace.yaml line: ${rawLine}`);

    const listItemMatch = line.match(/^\s+-\s+(.+)$/);
    if (listItemMatch && Array.isArray(result[currentKey])) {
      result[currentKey].push(parseYamlScalar(listItemMatch[1].trim()));
      continue;
    }

    const objectEntryMatch = line.match(/^\s+([A-Za-z0-9._/@-]+):\s+(.+)$/);
    if (objectEntryMatch && result[currentKey] && typeof result[currentKey] === 'object' && !Array.isArray(result[currentKey])) {
      const [, key, value] = objectEntryMatch;
      result[currentKey][key] = parseYamlScalar(value.trim());
      continue;
    }

    throw new Error(`Unsupported pnpm-workspace.yaml line: ${rawLine}`);
  }

  return result;
}

function stripYamlComment(line) {
  let quote = '';
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if ((character === '"' || character === "'") && line[index - 1] !== '\\') {
      quote = quote === character ? '' : quote || character;
    }
    if (character === '#' && !quote) return line.slice(0, index);
  }
  return line;
}

function parseYamlScalar(value) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

async function fileExists(filePath) {
  try {
    const info = await stat(filePath);
    return info.isFile();
  } catch {
    return false;
  }
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidSpdxLicense(value) {
  return typeof value === 'string' && validSpdxLicenseIds.has(value);
}

function isDocsHomepage(value) {
  return typeof value === 'string' && /^https:\/\/github\.com\/ppppangu\/maya\/tree\/main\/\.docs\/packages\/.+\.md$/.test(value);
}

function compareEquals(name, expected, actual) {
  checks.push({ name, ok: valuesEqual(actual, expected), expected, actual });
}

function compareAtLeast(name, actual, minimum) {
  checks.push({ name, ok: Number(actual) >= minimum, minimum, actual });
}

function valuesEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(actual) || Array.isArray(expected) || (actual && typeof actual === 'object') || (expected && typeof expected === 'object')) {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }
  return false;
}

function relativePath(filePath) {
  return path.relative(workspace, filePath).replace(/\\/g, '/');
}
