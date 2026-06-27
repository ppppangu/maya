#!/usr/bin/env node

import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectsRoot = path.join(workspace, 'projects');
const lockfilePath = path.join(workspace, 'pnpm-lock.yaml');
const nodeVersionPath = path.join(workspace, '.node-version');
const supplyChainDocPath = path.join(workspace, '.docs', 'security', 'supply-chain.md');
const workflowsRoot = path.join(workspace, '.github', 'workflows');
const releaseGateWorkflowPath = path.join(workflowsRoot, 'release-gate.yml');
const npmPublishWorkflowPath = path.join(workflowsRoot, 'npm-publish.yml');
const licensePath = path.join(workspace, 'LICENSE');
const reportPath = path.join(workspace, '.tmp', 'reports', 'supply-chain.json');
const forbiddenDependencySpecPrefixes = /^(?:https?:|git:|git\+|github:|file:|link:)/i;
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
  const [rootPackageJson, projectPackages, supplyChainDoc] = await Promise.all([
    readJson(path.join(workspace, 'package.json')),
    listProjectPackages(),
    readFile(supplyChainDocPath, 'utf8'),
  ]);
  const workflowFiles = await listWorkflowFiles();
  const workflowTexts = Object.fromEntries(await Promise.all(workflowFiles.map(async (filePath) => [filePath, await readFile(filePath, 'utf8')])));
  const releaseGateWorkflow = workflowTexts[releaseGateWorkflowPath] ?? '';
  const npmPublishWorkflow = workflowTexts[npmPublishWorkflowPath] ?? '';
  const nodeVersion = (await readFile(nodeVersionPath, 'utf8')).trim();
  const licenseText = hasLicenseFile ? await readFile(licensePath, 'utf8') : '';

  compareEquals('root.private', true, rootPackageJson.private);
  compareEquals('root.packageManager.pnpm', true, /^pnpm@\d+\.\d+\.\d+$/.test(rootPackageJson.packageManager ?? ''));
  compareEquals('root.nodeVersion.pinned', true, /^\d+\.\d+\.\d+$/.test(nodeVersion));
  compareEquals('lockfile.exists', true, await fileExists(lockfilePath));
  compareEquals('license.exists', true, hasLicenseFile);
  compareEquals('license.mit', true, licenseText.includes('MIT License'));
  compareEquals('license.policy.documented', true, supplyChainDoc.includes('valid SPDX license') && supplyChainDoc.includes('UNLICENSED'));
  compareEquals('docs.supplyChain.staticOffline', true, supplyChainDoc.includes('static and offline'));
  compareEquals('docs.supplyChain.noNetwork', true, supplyChainDoc.includes('network requests'));
  compareEquals('docs.supplyChain.noDuplicatePackageDocs', true, supplyChainDoc.includes('duplicate truth'));
  compareEquals('docs.supplyChain.reportArtifact', true, supplyChainDoc.includes('.tmp/reports/supply-chain.json'));
  compareEquals('docs.supplyChain.pinnedActions', true, supplyChainDoc.includes('GitHub Actions must be pinned to commit SHAs'));
  compareEquals('docs.supplyChain.nodeVersion', true, supplyChainDoc.includes('.node-version'));
  compareEquals('docs.supplyChain.publishProvenance', true, supplyChainDoc.includes('npm publish --provenance'));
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
    .filter((entry) => entry.isFile() && entry.name.endsWith('.yml'))
    .map((entry) => path.join(workflowsRoot, entry.name))
    .sort((a, b) => a.localeCompare(b));
}

function checkPinnedWorkflowActions(workflowPath, workflow) {
  const usesLines = workflow
    .split(/\r?\n/)
    .map((line, index) => ({ line: line.trim(), lineNumber: index + 1 }))
    .filter((entry) => entry.line.startsWith('uses: '));

  const prefix = `workflow.${path.basename(workflowPath, '.yml')}`;
  compareAtLeast(`${prefix}.uses.count`, usesLines.length, 1);
  for (const entry of usesLines) {
    const spec = entry.line.slice('uses: '.length).trim();
    if (spec.startsWith('./') || spec.startsWith('../')) continue;
    compareEquals(`${prefix}.uses.${entry.lineNumber}.pinnedSha`, true, /@[a-f0-9]{40}$/i.test(spec));
  }
}

function checkNpmPublishWorkflow(workflow) {
  compareEquals('workflow.npmPublish.exists', true, nonEmptyString(workflow));
  compareEquals('workflow.npmPublish.manualDispatch', true, workflow.includes('workflow_dispatch:'));
  compareEquals('workflow.npmPublish.environmentProtected', true, workflow.includes('environment: npm-publish'));
  compareEquals('workflow.npmPublish.idTokenWrite', true, workflow.includes('id-token: write'));
  compareEquals('workflow.npmPublish.nodeVersionFile', true, workflow.includes('node-version-file: .node-version'));
  compareEquals('workflow.npmPublish.releaseGate', true, workflow.includes('run: pnpm release:gate'));
  compareEquals('workflow.npmPublish.refGuard', true, workflow.includes('Validate publish ref') && workflow.includes('refs/heads/main') && workflow.includes('refs/tags/v'));
  compareEquals('workflow.npmPublish.tagVersionGuard', true, workflow.includes('Validate tag package versions') && workflow.includes('tag_version="${BASH_REMATCH[1]}"') && workflow.includes('projects/claude-protocol/package.json') && workflow.includes('projects/claude-ui/package.json') && workflow.includes('must match protocol'));
  compareEquals('workflow.npmPublish.versionPreflight', true, workflow.includes('Check published versions') && workflow.includes('npm view "@maya/assistant-protocol@${protocol_version}"') && workflow.includes('npm view "@maya/assistant-ui@${ui_version}"'));
  compareEquals('workflow.npmPublish.skipAlreadyPublished', true, workflow.includes("steps.published.outputs.protocol_exists != 'true'") && workflow.includes("steps.published.outputs.ui_exists != 'true'"));
  compareEquals('workflow.npmPublish.protocolDryRun', true, workflow.includes('working-directory: projects/claude-protocol') && workflow.includes('npm publish --access public --provenance --dry-run'));
  compareEquals('workflow.npmPublish.uiDryRun', true, workflow.includes('working-directory: projects/claude-ui') && workflow.includes('npm publish --access public --provenance --dry-run'));
  compareEquals('workflow.npmPublish.protocolProvenance', true, workflow.includes('Publish @maya/assistant-protocol') && workflow.includes('npm publish --access public --provenance'));
  compareEquals('workflow.npmPublish.uiProvenance', true, workflow.includes('Publish @maya/assistant-ui') && workflow.includes('npm publish --access public --provenance'));
}

async function writeReport(summary) {
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

async function listProjectPackages() {
  const projectEntries = await readdir(projectsRoot, { withFileTypes: true });
  const packages = [];
  for (const entry of projectEntries) {
    if (!entry.isDirectory()) continue;
    const packagePath = path.join(projectsRoot, entry.name, 'package.json');
    if (!(await fileExists(packagePath))) continue;
    packages.push({
      path: packagePath,
      root: path.dirname(packagePath),
      relativePath: relativePath(packagePath),
      json: await readJson(packagePath),
    });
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
      compareEquals(`${prefix}.${field}.${dependencyName}.specString`, true, typeof spec === 'string' && spec.length > 0);
      compareEquals(`${prefix}.${field}.${dependencyName}.noDirectUrlOrPath`, false, forbiddenDependencySpecPrefixes.test(String(spec)));
    }
  }
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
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
