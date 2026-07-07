import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const registryPath = path.join(workspaceRoot, 'projects', 'claude-ui', 'docs', 'public-surface-registry.json');

export const assistantUiDocsCatalog = JSON.parse(readFileSync(registryPath, 'utf8'));

export const assistantUiVisualEntries = assistantUiDocsCatalog.filter((entry) => entry.section === 'components');
export const assistantUiHelperEntries = assistantUiDocsCatalog.filter((entry) => entry.section === 'helpers');
export const assistantUiTokenEntries = assistantUiDocsCatalog.filter((entry) => entry.section === 'tokens');
export const assistantUiAssetEntries = assistantUiDocsCatalog.filter((entry) => entry.section === 'assets');
export const assistantUiMetadataEntries = assistantUiDocsCatalog.filter((entry) => entry.section === 'metadata');
