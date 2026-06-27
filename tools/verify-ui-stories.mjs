#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(workspaceRoot, 'projects', 'claude-ui');
const reportPath = path.join(workspaceRoot, '.tmp', 'reports', 'ui-stories.json');
const requiredFixtureExports = [
  'composerProps',
  'dialogProps',
  'menuProps',
  'models',
  'routeListProps',
  'settingsDialogProps',
  'settingsSummary',
  'transcriptProps',
  'createWorkspaceProps',
];
const requiredStoryTargets = [
  'Composer',
  'Transcript',
  'Dialog',
  'Menu',
  'RouteList',
  'SettingsDialog',
  'AssistantWorkspace',
  'empty',
  'loading',
  'error',
  'long',
];

const checks = [];
const storyFiles = listFiles(path.join(packageRoot, 'stories'), (filePath) => /\.stories\.(?:ts|tsx)$/.test(filePath));
const storyDataPath = firstExistingPath(
  path.join(packageRoot, 'stories', 'storyData.tsx'),
  path.join(packageRoot, 'stories', 'storyData.ts'),
);
const mainPath = path.join(packageRoot, '.storybook', 'main.ts');
const previewPath = path.join(packageRoot, '.storybook', 'preview.tsx');
const mainSource = readOptional(mainPath);
const previewSource = readOptional(previewPath);
const storyDataSource = readOptional(storyDataPath);
const storySources = storyFiles.map((filePath) => ({ filePath, source: fs.readFileSync(filePath, 'utf8') }));
const combinedStoryText = storySources.map((story) => story.source).join('\n');
const coverageText = `${storyDataSource}\n${combinedStoryText}`;

check('storybook.react-vite-configured', mainSource.includes("@storybook/react-vite") && mainSource.includes("stories"));
check('storybook.dist-css-imports', ['../dist/global.css', '../dist/styles.css', '../dist/tokens.css'].every((needle) => previewSource.includes(needle)));
check('storybook.theme-globals', ['light', 'dark', 'system', 'highContrastDark', 'reducedMotion'].every((needle) => previewSource.includes(needle)));
check('storybook.aui-root-decorator', previewSource.includes('className="aui-root"') && previewSource.includes('data-theme') && previewSource.includes('data-resolved-theme'));
for (const exportName of requiredFixtureExports) {
  check(`story-data.exports.${exportName}`, new RegExp(`export\\s+(?:const|function)\\s+${exportName}\\b`).test(storyDataSource));
}
for (const target of requiredStoryTargets) {
  check(`story-coverage.${target}`, new RegExp(target, 'i').test(coverageText));
}

writeAndExit({
  schemaVersion: 1,
  ok: checks.every((item) => item.ok),
  storyFiles: storyFiles.map(relativeToRoot),
  requiredFixtureExports,
  requiredStoryTargets,
  checks,
});

function check(name, ok, details = {}) {
  checks.push({ name, ok: Boolean(ok), ...details });
}

function readOptional(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function firstExistingPath(...filePaths) {
  return filePaths.find((filePath) => fs.existsSync(filePath)) ?? filePaths[0];
}

function listFiles(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(entryPath, predicate);
    return entry.isFile() && predicate(entryPath) ? [entryPath] : [];
  });
}

function writeAndExit(report) {
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}

function relativeToRoot(filePath) {
  return path.relative(workspaceRoot, filePath).replaceAll(path.sep, '/');
}
