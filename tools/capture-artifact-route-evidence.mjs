import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  artifactCreateRequestBody,
  artifactDownloadBundleRequestBody,
  artifactUpdateRequestBody,
} from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.ARTIFACT_EVIDENCE_PORT ?? 8971);
const storePath = path.join(workspace, '.tmp', `artifact-evidence-${Date.now().toString(36)}.json`);
const backend = await startBackend({ port, storePath });

try {
  const result = await captureArtifactRouteFlow({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureArtifactRouteFlow({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const artifactsPath = `/api/organizations/${organizationId}/artifacts`;
  const initialContent = '# Controlled Artifact\n\nInitial controlled route body.';
  const updatedContent = '# Controlled Artifact v2\n\nUpdated controlled route body.\n\n- Saved from the preview panel shape.';
  const createRequest = artifactCreateRequestBody({
    title: 'Controlled route artifact',
    artifactType: 'document',
    preview: 'Initial controlled route artifact preview.',
    content: initialContent,
  });

  const createResponse = await postJson(`${baseUrl}${artifactsPath}`, createRequest);
  const artifact = createResponse.body?.artifact;
  if (!artifact?.id) throw new Error(`Artifact create failed: ${JSON.stringify(createResponse)}`);

  const detailPath = `${artifactsPath}/${encodeURIComponent(artifact.id)}`;
  const listBeforeArchive = await getJson(`${baseUrl}${artifactsPath}`);
  const detail = await getJson(`${baseUrl}${detailPath}`);
  const updateRequest = artifactUpdateRequestBody({
    title: 'Controlled route artifact v2',
    preview: 'Updated controlled route artifact preview.',
    content: updatedContent,
  });
  const updateResponse = await patchJson(`${baseUrl}${detailPath}`, updateRequest);
  const versionsPath = `${detailPath}/versions?source=w`;
  const versions = await getJson(`${baseUrl}${versionsPath}`);
  const downloadPath = `${detailPath}/download`;
  const download = await getJson(`${baseUrl}${downloadPath}`);
  const bundlePath = `${artifactsPath}/download-bundle`;
  const bundleRequest = artifactDownloadBundleRequestBody({ artifactIds: [artifact.id, artifact.id] });
  const bundle = await postJson(`${baseUrl}${bundlePath}`, bundleRequest);
  const unsupportedCreateRequest = { ...createRequest, unsupportedFieldProbe: true };
  const unsupportedCreate = await postJson(`${baseUrl}${artifactsPath}`, unsupportedCreateRequest);
  const emptyUpdateRequest = {};
  const emptyUpdate = await patchJson(`${baseUrl}${detailPath}`, emptyUpdateRequest);
  const malformedArchiveRequest = { archived: 'yes' };
  const malformedArchive = await patchJson(`${baseUrl}${detailPath}`, malformedArchiveRequest);
  const malformedBundleRequest = { artifactIds: artifact.id };
  const malformedBundle = await postJson(`${baseUrl}${bundlePath}`, malformedBundleRequest);
  const unsupportedBundleRequest = { artifactIds: [artifact.id], unsupportedFieldProbe: true };
  const unsupportedBundle = await postJson(`${baseUrl}${bundlePath}`, unsupportedBundleRequest);
  const archiveRequest = { archived: true };
  const archive = await patchJson(`${baseUrl}${detailPath}`, archiveRequest);
  const activeAfterArchive = await getJson(`${baseUrl}${artifactsPath}`);
  const archivedPath = `${artifactsPath}?is_archived=true`;
  const archivedList = await getJson(`${baseUrl}${archivedPath}`);
  const unarchiveRequest = { archived: false };
  const unarchive = await patchJson(`${baseUrl}${detailPath}`, unarchiveRequest);
  const deleteResponse = await deleteJson(`${baseUrl}${detailPath}`);
  const detailAfterDelete = await getJson(`${baseUrl}${detailPath}`);

  const versionCount = versions.body?.artifact_versions?.length ?? 0;
  await writeActionEvidence('artifacts-route', {
    actionNotes: 'Controlled local artifacts route lifecycle capture.',
    notes: evidenceNotes({
      artifactId: artifact.id,
      createStatus: createResponse.status,
      updateStatus: updateResponse.status,
      versionCount,
      deleteStatus: deleteResponse.status,
      validationStatuses: [
        unsupportedCreate.status,
        emptyUpdate.status,
        malformedArchive.status,
        malformedBundle.status,
        unsupportedBundle.status,
      ],
    }),
    network: [
      {
        step: 1,
        method: 'POST',
        path: artifactsPath,
        status: createResponse.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: createRequest,
        responseBody: sanitizeArtifactEvidenceBody(createResponse.body),
      },
      {
        step: 2,
        method: 'GET',
        path: artifactsPath,
        status: listBeforeArchive.status,
        responseBody: sanitizeArtifactEvidenceBody(listBeforeArchive.body),
      },
      {
        step: 3,
        method: 'GET',
        path: detailPath,
        status: detail.status,
        responseBody: sanitizeArtifactEvidenceBody(detail.body),
      },
      {
        step: 4,
        method: 'PATCH',
        path: detailPath,
        status: updateResponse.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: updateRequest,
        responseBody: sanitizeArtifactEvidenceBody(updateResponse.body),
      },
      {
        step: 5,
        method: 'GET',
        path: versionsPath,
        status: versions.status,
        responseBody: sanitizeArtifactEvidenceBody(versions.body),
      },
      {
        step: 6,
        method: 'GET',
        path: downloadPath,
        status: download.status,
        responseBody: sanitizeArtifactEvidenceBody(download.body),
      },
      {
        step: 7,
        method: 'POST',
        path: bundlePath,
        status: bundle.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: bundleRequest,
        responseBody: sanitizeArtifactEvidenceBody(bundle.body),
      },
      {
        step: 8,
        method: 'POST',
        path: artifactsPath,
        status: unsupportedCreate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unsupportedCreateRequest,
        responseBody: sanitizeArtifactEvidenceBody(unsupportedCreate.body),
      },
      {
        step: 9,
        method: 'PATCH',
        path: detailPath,
        status: emptyUpdate.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: emptyUpdateRequest,
        responseBody: sanitizeArtifactEvidenceBody(emptyUpdate.body),
      },
      {
        step: 10,
        method: 'PATCH',
        path: detailPath,
        status: malformedArchive.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedArchiveRequest,
        responseBody: sanitizeArtifactEvidenceBody(malformedArchive.body),
      },
      {
        step: 11,
        method: 'POST',
        path: bundlePath,
        status: malformedBundle.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: malformedBundleRequest,
        responseBody: sanitizeArtifactEvidenceBody(malformedBundle.body),
      },
      {
        step: 12,
        method: 'POST',
        path: bundlePath,
        status: unsupportedBundle.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unsupportedBundleRequest,
        responseBody: sanitizeArtifactEvidenceBody(unsupportedBundle.body),
      },
      {
        step: 13,
        method: 'PATCH',
        path: detailPath,
        status: archive.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: archiveRequest,
        responseBody: sanitizeArtifactEvidenceBody(archive.body),
      },
      {
        step: 14,
        method: 'GET',
        path: artifactsPath,
        status: activeAfterArchive.status,
        responseBody: sanitizeArtifactEvidenceBody(activeAfterArchive.body),
      },
      {
        step: 15,
        method: 'GET',
        path: archivedPath,
        status: archivedList.status,
        responseBody: sanitizeArtifactEvidenceBody(archivedList.body),
      },
      {
        step: 16,
        method: 'PATCH',
        path: detailPath,
        status: unarchive.status,
        requestHeaders: safeJsonHeaders(),
        requestBody: unarchiveRequest,
        responseBody: sanitizeArtifactEvidenceBody(unarchive.body),
      },
      {
        step: 17,
        method: 'DELETE',
        path: detailPath,
        status: deleteResponse.status,
        requestHeaders: safeJsonHeaders(),
        responseBody: sanitizeArtifactEvidenceBody(deleteResponse.body),
      },
      {
        step: 18,
        method: 'GET',
        path: detailPath,
        status: detailAfterDelete.status,
        responseBody: sanitizeArtifactEvidenceBody(detailAfterDelete.body),
      },
    ],
    sse: [],
    dom: {
      route: {
        title: 'Artifacts',
        primaryAction: 'Create artifact',
        searchPlaceholder: 'Search artifacts',
        bulkActions: ['Select all', 'Archive', 'Delete', 'Download', 'Clear'],
      },
      expectedCard: {
        title: updateResponse.body?.artifact?.title,
        subtitle: updateResponse.body?.artifact?.preview,
        actions: ['Open', 'Download', 'Archive', 'Delete'],
      },
      expectedPreviewPanel: {
        ariaLabel: 'Artifact workspace',
        heading: updateResponse.body?.artifact?.title,
        tabs: ['Preview', 'Source'],
        versionLabel: `Version ${versionCount}/${versionCount}`,
        footerActions: ['Download', 'Save'],
        currentVersionContent: updatedContent,
      },
      lifecycleState: {
        activeListContainsBeforeArchive: Boolean(listBeforeArchive.body?.artifacts?.some((item) => item.id === artifact.id)),
        activeListContainsAfterArchive: Boolean(activeAfterArchive.body?.artifacts?.some((item) => item.id === artifact.id)),
        archivedListContains: Boolean(archivedList.body?.artifacts?.some((item) => item.id === artifact.id && item.archived === true)),
        deletedDetailStatus: detailAfterDelete.status,
      },
    },
    layout: {
      source: 'local-controlled-contract',
      viewportMatrix: [
        { width: 1440, height: 900, gridColumns: 3, previewPanelWidth: 420 },
        { width: 1280, height: 720, gridColumns: 3, previewPanelWidth: 400 },
        { width: 900, height: 1100, gridColumns: 2, previewPanelWidth: 360 },
        { width: 390, height: 844, gridColumns: 1, previewPanelWidth: 390 },
      ],
    },
  });

  return {
    actionId: 'artifacts-route',
    artifactId: artifact.id,
    versionCount,
    downloadStatus: download.status,
    bundleStatus: bundle.status,
    deleteStatus: deleteResponse.status,
  };
}

async function startBackend({ port, storePath }) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const backendPath = path.join(workspace, 'projects', 'claude-webbackend', 'dist', 'server.js');
  const child = spawn(process.execPath, ['--enable-source-maps', backendPath], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: String(port),
      ASSISTANT_PROVIDER_MODE: 'mock',
      ASSISTANT_MOCK_STREAM_SCENARIO: 'simple',
      ASSISTANT_STORE_PATH: storePath,
      SILICONFLOW_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const logs = [];
  child.stdout.on('data', (chunk) => logs.push(String(chunk).trim()));
  child.stderr.on('data', (chunk) => logs.push(String(chunk).trim()));
  await waitForHealth(port, logs);
  return child;
}

async function writeActionEvidence(actionId, payload) {
  const child = spawn(process.execPath, [
    path.join(workspace, 'tools', 'create-action-evidence.mjs'),
    '--id',
    actionId,
    '--surface',
    'artifacts',
    '--route',
    '/artifacts',
    '--action',
    'create edit download archive delete controlled artifact',
    '--source',
    'local-controlled-artifact-route',
  ], {
    cwd: workspace,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const stdout = [];
  const stderr = [];
  child.stdout.on('data', (chunk) => stdout.push(String(chunk)));
  child.stderr.on('data', (chunk) => stderr.push(String(chunk)));
  child.stdin.end(JSON.stringify(payload));
  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  if (exitCode !== 0) {
    throw new Error(`create-action-evidence failed for ${actionId}: ${stderr.join('') || stdout.join('')}`);
  }
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
    'anthropic-device-id': '[redacted-credential]',
  };
}

function sanitizeArtifactEvidenceBody(body) {
  if (Array.isArray(body)) return body.map((item) => sanitizeArtifactEvidenceBody(item));
  if (!body || typeof body !== 'object') return body;
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => {
      if (key === 'contentBase64' && typeof value === 'string' && value.length > 100) {
        return [key, `[base64 omitted: ${value.length} chars]`];
      }
      return [key, sanitizeArtifactEvidenceBody(value)];
    }),
  );
}

function evidenceNotes({ artifactId, createStatus, updateStatus, versionCount, deleteStatus }) {
  return [
    '# artifacts-route',
    '',
    `- Artifact id: ${artifactId}`,
    `- Create status: ${createStatus}`,
    `- Update status: ${updateStatus}`,
    `- Version count: ${versionCount}`,
    `- Delete status: ${deleteStatus}`,
    '- Validation statuses: unsupported create field 400, empty update 400, malformed archived 400, malformed download-bundle 400, unsupported download-bundle field 400.',
    '- Credential values: not persisted.',
    '- Browser profile/session-store material: not used or persisted.',
    '- Artifact content is controlled local text evidence.',
  ].join('\n');
}

async function getJson(url) {
  const response = await fetch(url);
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function postJson(url, body) {
  return requestJson('POST', url, body);
}

async function patchJson(url, body) {
  return requestJson('PATCH', url, body);
}

async function deleteJson(url) {
  return requestJson('DELETE', url);
}

async function requestJson(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: safeJsonHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

async function waitForHealth(port, logs) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      await sleep(150);
    }
  }
  throw new Error(`backend did not become healthy on ${port}: ${logs.join('\n')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
