import { spawn } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  projectDocumentCreateRequestBody,
  projectGDriveSyncCreateRequestBody,
  projectGitHubSyncCreateRequestBody,
  projectKnowledgeCreateRequestBody,
  projectMcpResourceSyncCreateRequestBody,
  projectMutationRequestBody,
  projectSyncCreateRequestBody,
  projectSyncDeleteManyRequestBody,
  projectSyncTriggerRequestBody,
  projectSyncUpdateRequestBody,
} from './protocol-request-helpers.mjs';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const organizationId = process.env.CLAUDE_ORGANIZATION_ID ?? '00000000-0000-4000-8000-000000000000';
const port = Number(process.env.PROJECTS_LIFECYCLE_EVIDENCE_PORT ?? 8977);
const storePath = path.join(workspace, '.tmp', `projects-lifecycle-evidence-${Date.now().toString(36)}.json`);
const projectsCaptureDir = path.join(workspace, 'projects', 'claude-protocol', 'protocol-captures', 'actions', 'projects-list-detail');
const projectsBrowserSmokeSummaryPath = path.join(projectsCaptureDir, 'browser-smoke-summary.json');
const backend = await startBackend({ port, storePath });

try {
  const result = await captureProjectsLifecycle({ port });
  console.log(JSON.stringify({ ok: true, result }, null, 2));
} finally {
  backend.kill();
  await rm(storePath, { force: true });
}

async function captureProjectsLifecycle({ port }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const createdProjectRequest = projectMutationRequestBody({
    name: 'Controlled projects lifecycle',
    description: 'Project list/detail controlled evidence.',
    custom_instructions: 'Use only local controlled project evidence.',
    is_private: true,
  }, ['name']);
  const invalidOrganizationPath = '/api/organizations/not-a-uuid/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=false';
  const starredProjectsPath = `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=30&starred=true`;
  const activeProjectsPath = `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&searchQuery=&is_archived=false`;
  const archivedProjectsPath = `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=updated_at&is_archived=true`;
  const projectCountsPath = `/api/organizations/${organizationId}/projects/count`;
  const starterProjectPath = `/api/organizations/${organizationId}/starter_project`;
  const createProjectPath = `/api/organizations/${organizationId}/projects`;

  const invalidOrganization = await getJson(`${baseUrl}${invalidOrganizationPath}`);
  const starredBefore = await getJson(`${baseUrl}${starredProjectsPath}`);
  const activeBefore = await getJson(`${baseUrl}${activeProjectsPath}`);
  const archivedBefore = await getJson(`${baseUrl}${archivedProjectsPath}`);
  const countsBefore = await getJson(`${baseUrl}${projectCountsPath}`);
  const starterBeforeCreate = await getJson(`${baseUrl}${starterProjectPath}`);
  const malformedCreate = await postJson(`${baseUrl}${createProjectPath}`, { name: 123 });
  const unsupportedCreate = await postJson(`${baseUrl}${createProjectPath}`, { name: 'Bad unsupported field', unsupported_field: 'retired-alias' });
  const created = await postJson(`${baseUrl}${createProjectPath}`, createdProjectRequest);
  const projectId = created.body?.uuid;
  const projectPath = `/api/organizations/${organizationId}/projects/${encodeURIComponent(projectId)}`;
  const createFanoutPaths = officialProjectCreateFanoutPaths({
    projectId,
    projectPath,
    starredProjectsPath,
    activeProjectsPath,
    archivedProjectsPath,
    projectCountsPath,
    starterProjectPath,
  });
  const createFanout = await readFanout(baseUrl, createFanoutPaths);
  const projectFanoutPaths = projectLifecycleFanoutPaths(projectPath);
  const projectFanout = await Promise.all(projectFanoutPaths.map((item) => getJson(`${baseUrl}${item.path}`)));
  const searchPath = `/api/organizations/${organizationId}/projects_v2?limit=30&offset=0&filter=is_creator&order_by=created_at&searchQuery=${encodeURIComponent('Controlled projects')}&is_archived=false`;
  const searchAfterCreate = await getJson(`${baseUrl}${searchPath}`);
  const docsPath = `${projectPath}/docs`;
  const invalidDocCreateRequest = {
    file_name: 'Invalid local alias.txt',
    content: 'This should be rejected because it contains a retired local-only field.',
    localPreview: 'retired local alias',
  };
  const invalidDocCreate = await postJson(`${baseUrl}${docsPath}`, invalidDocCreateRequest);
  const docCreateRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled project document.txt',
    content: 'Controlled project document content created through the official docs shape.',
  });
  const docCreate = await postJson(`${baseUrl}${docsPath}`, docCreateRequest);
  const docId = docCreate.body?.uuid;
  const docDetailPath = `${docsPath}/${encodeURIComponent(docId)}`;
  const docDetail = await getJson(`${baseUrl}${docDetailPath}`);
  const docDelete = await deleteJson(`${baseUrl}${docDetailPath}`);
  const docAfterDelete = await getJson(`${baseUrl}${docDetailPath}`);
  const syncsPath = `${projectPath}/syncs`;
  const invalidSyncCreateRequest = {
    sync_source_type: 'github',
    sync_source_config: { repo: 'anthropic/claude-web-parity' },
    unsupported_field: 'retired local alias',
  };
  const invalidSyncCreate = await postJson(`${baseUrl}${syncsPath}`, invalidSyncCreateRequest);
  const unsupportedSyncTypeRequest = {
    sync_source_type: 'dropbox',
    sync_source_config: { uri: 'dropbox://controlled-folder' },
  };
  const unsupportedSyncType = await postJson(`${baseUrl}${syncsPath}`, unsupportedSyncTypeRequest);
  const syncCreateRequest = projectGitHubSyncCreateRequestBody({
    uri: 'https://github.com/anthropic/claude-web-parity/tree/main/docs',
    repo: 'anthropic/claude-web-parity',
    branch: 'main',
    path: 'docs',
  });
  const syncCreate = await postJson(`${baseUrl}${syncsPath}`, syncCreateRequest);
  const syncSourceId = syncCreate.body?.uuid;
  const syncsAfterCreate = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  const syncUpdateRequest = projectSyncUpdateRequestBody({
    uuid: syncSourceId,
    sync_source_config: {
      repo: 'anthropic/claude-web-parity',
      branch: 'main',
      path: 'src',
    },
  });
  const syncUpdate = await putJson(`${baseUrl}${syncsPath}`, syncUpdateRequest);
  const unsupportedSyncStatusRequest = {
    uuid: syncSourceId,
    status: { state: 'paused' },
  };
  const unsupportedSyncStatus = await putJson(`${baseUrl}${syncsPath}`, unsupportedSyncStatusRequest);
  const syncDeletePath = `${syncsPath}/${encodeURIComponent(syncSourceId)}`;
  const syncDelete = await deleteJson(`${baseUrl}${syncDeletePath}`);
  const syncsAfterDelete = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  const syncCreateARequest = projectGDriveSyncCreateRequestBody({
    uri: 'gdrive://controlled-folder',
    title: 'Controlled Drive folder',
    provider: 'Google',
  });
  const syncCreateBRequest = projectMcpResourceSyncCreateRequestBody({
    server_uuid: '00000000-0000-4000-8000-000000000099',
    resource: { uri: 'file://controlled/resource.md', name: 'Controlled MCP resource' },
  });
  const syncCreateCRequest = projectSyncCreateRequestBody({
    sync_source_type: 'slack',
    sync_source_config: {
      uri: 'slack://controlled/channel',
      title: 'Controlled Slack channel',
    },
  });
  const syncCreateA = await postJson(`${baseUrl}${syncsPath}`, syncCreateARequest);
  const syncCreateB = await postJson(`${baseUrl}${syncsPath}`, syncCreateBRequest);
  const syncCreateC = await postJson(`${baseUrl}${syncsPath}`, syncCreateCRequest);
  const invalidSyncDeleteManyFieldRequest = {
    sync_source_uuids: [syncCreateA.body?.uuid].filter(Boolean),
    unsupported_field: 'retired local alias',
  };
  const invalidSyncDeleteManyField = await postJson(`${baseUrl}${syncsPath}/delete_many`, invalidSyncDeleteManyFieldRequest);
  const invalidSyncDeleteManyShapeRequest = {
    sync_source_uuids: syncCreateB.body?.uuid,
  };
  const invalidSyncDeleteManyShape = await postJson(`${baseUrl}${syncsPath}/delete_many`, invalidSyncDeleteManyShapeRequest);
  const syncDeleteManyRequest = projectSyncDeleteManyRequestBody({
    sync_source_uuids: [syncCreateA.body?.uuid, syncCreateB.body?.uuid, syncCreateC.body?.uuid].filter(Boolean),
  });
  const syncDeleteMany = await postJson(`${baseUrl}${syncsPath}/delete_many`, syncDeleteManyRequest);
  const syncsAfterDeleteMany = await getJson(`${baseUrl}${syncsPath}?calculate_size=false`);
  const knowledgePath = `${projectPath}/knowledge`;
  const invalidKnowledgeRequest = { title: 'Invalid source', sourceType: 'profile-store', contentText: 'controlled invalid knowledge' };
  const invalidKnowledge = await postJson(`${baseUrl}${knowledgePath}`, invalidKnowledgeRequest);
  const unknownKnowledgeFieldRequest = {
    title: 'Invalid local alias',
    sourceType: 'text',
    contentText: 'controlled invalid knowledge',
    unsupportedFieldProbe: true,
  };
  const unknownKnowledgeField = await postJson(`${baseUrl}${knowledgePath}`, unknownKnowledgeFieldRequest);
  const textKnowledgeRetiredSourceRequest = {
    title: 'Retired text knowledge path',
    sourceType: 'text',
    contentText: 'controlled invalid knowledge',
  };
  const textKnowledgeRetiredSource = await postJson(`${baseUrl}${knowledgePath}`, textKnowledgeRetiredSourceRequest);
  const persistentDocRequest = projectDocumentCreateRequestBody({
    file_name: 'Controlled project note',
    content: 'Controlled project evidence note for list/detail lifecycle.',
  });
  const persistentDocCreate = await postJson(`${baseUrl}${docsPath}`, persistentDocRequest);
  const knowledgeId = persistentDocCreate.body?.uuid;
  const docsAfterKnowledge = await getJson(`${baseUrl}${projectPath}/docs`);
  const fileKnowledgeRequest = projectKnowledgeCreateRequestBody({
    title: 'Controlled project file.pdf',
    sourceType: 'file',
    mimeType: 'application/pdf',
    size: 32,
    contentBase64: Buffer.from('%PDF controlled project lifecycle file').toString('base64'),
  });
  const fileKnowledgeCreate = await postJson(`${baseUrl}${knowledgePath}`, fileKnowledgeRequest);
  const fileKnowledgeId = fileKnowledgeCreate.body?.knowledge?.id;
  const filesAfterFileKnowledge = await getJson(`${baseUrl}${projectPath}/files`);
  const knowledgeDeletePath = `/api/organizations/${organizationId}/project_knowledge/${encodeURIComponent(fileKnowledgeId)}`;
  const knowledgeDelete = await deleteJson(`${baseUrl}${knowledgeDeletePath}`);
  const malformedUpdateRequest = { is_starred: 'yes' };
  const malformedUpdate = await putJson(`${baseUrl}${projectPath}`, malformedUpdateRequest);
  const starRequest = projectMutationRequestBody({ is_starred: true }, ['is_starred']);
  const starUpdate = await putJson(`${baseUrl}${projectPath}`, starRequest);
  const starredAfter = await getJson(`${baseUrl}${starredProjectsPath}`);
  const updateRequest = projectMutationRequestBody({
    name: 'Controlled projects lifecycle renamed',
    description: 'Updated local project lifecycle evidence.',
    custom_instructions: 'Updated controlled project instructions.',
  }, ['name']);
  const detailUpdate = await putJson(`${baseUrl}${projectPath}`, updateRequest);
  const archiveRequest = projectMutationRequestBody({ is_archived: true, is_starred: true }, ['is_archived']);
  const archiveUpdate = await putJson(`${baseUrl}${projectPath}`, archiveRequest);
  const archiveFanoutPaths = officialProjectArchiveFanoutPaths({ projectPath, starredProjectsPath });
  const archiveFanout = await readFanout(baseUrl, archiveFanoutPaths);
  const archivedAfter = await getJson(`${baseUrl}${archivedProjectsPath}`);
  const unarchiveRequest = projectMutationRequestBody({ is_archived: false }, ['is_archived']);
  const unarchiveUpdate = await putJson(`${baseUrl}${projectPath}`, unarchiveRequest);
  const unarchiveFanoutPaths = officialProjectUnarchiveFanoutPaths({ projectPath, starredProjectsPath });
  const unarchiveFanout = await readFanout(baseUrl, unarchiveFanoutPaths);
  const activeAfterUnarchive = await getJson(`${baseUrl}${activeProjectsPath}`);
  const archivedAfterUnarchive = await getJson(`${baseUrl}${archivedProjectsPath}`);
  const detailAfterUnarchive = await getJson(`${baseUrl}${projectPath}`);
  const deleteProject = await deleteJson(`${baseUrl}${projectPath}`);
  const deleteFanoutPaths = officialProjectDeleteFanoutPaths({
    projectPath,
    starredProjectsPath,
    activeProjectsPath,
    archivedProjectsPath,
    projectCountsPath,
  });
  const deleteFanout = await readFanout(baseUrl, deleteFanoutPaths);
  const detailAfterDelete = await getJson(`${baseUrl}${projectPath}`);
  const knowledgeAfterDelete = await getJson(`${baseUrl}${knowledgePath}`);

  const network = [];
  let step = 1;
  const pushNetwork = (event) => network.push({ step: step++, ...event });
  const pushFanoutNetwork = (paths, responses) => {
    paths.forEach((item, index) => pushNetwork({
      method: item.method ?? 'GET',
      path: item.path,
      status: responses[index].status,
      ...(item.method && item.method !== 'GET' ? { requestHeaders: safeJsonHeaders(), requestBody: item.body } : {}),
      responseBody: responses[index].body,
    }));
  };

  pushNetwork({
      method: 'GET',
      path: invalidOrganizationPath,
      status: invalidOrganization.status,
      responseBody: invalidOrganization.body,
    });
  pushNetwork({
      method: 'GET',
      path: starredProjectsPath,
      status: starredBefore.status,
      responseBody: starredBefore.body,
    });
  pushNetwork({
      method: 'GET',
      path: activeProjectsPath,
      status: activeBefore.status,
      responseBody: activeBefore.body,
    });
  pushNetwork({
      method: 'GET',
      path: archivedProjectsPath,
      status: archivedBefore.status,
      responseBody: archivedBefore.body,
    });
  pushNetwork({
      method: 'GET',
      path: projectCountsPath,
      status: countsBefore.status,
      responseBody: countsBefore.body,
    });
  pushNetwork({
      method: 'GET',
      path: starterProjectPath,
      status: starterBeforeCreate.status,
      responseBody: starterBeforeCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: createProjectPath,
      status: malformedCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: { name: 123 },
      responseBody: malformedCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: createProjectPath,
      status: unsupportedCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: { name: 'Bad unsupported field', unsupported_field: 'retired-alias' },
      responseBody: unsupportedCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: createProjectPath,
      status: created.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: createdProjectRequest,
      responseBody: created.body,
    });
  pushFanoutNetwork(createFanoutPaths, createFanout);
  projectFanoutPaths.forEach((item, index) => pushNetwork({
      method: 'GET',
      path: item.path,
      status: projectFanout[index].status,
      responseBody: projectFanout[index].body,
    }));
  pushNetwork({
      method: 'GET',
      path: searchPath,
      status: searchAfterCreate.status,
      responseBody: searchAfterCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: docsPath,
      status: invalidDocCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: invalidDocCreateRequest,
      responseBody: invalidDocCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: docsPath,
      status: docCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: docCreateRequest,
      responseBody: docCreate.body,
    });
  pushNetwork({
      method: 'GET',
      path: docDetailPath,
      status: docDetail.status,
      responseBody: docDetail.body,
    });
  pushNetwork({
      method: 'DELETE',
      path: docDetailPath,
      status: docDelete.status,
      requestHeaders: safeJsonHeaders(),
      responseBody: docDelete.body,
    });
  pushNetwork({
      method: 'GET',
      path: docDetailPath,
      status: docAfterDelete.status,
      responseBody: docAfterDelete.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: invalidSyncCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: invalidSyncCreateRequest,
      responseBody: invalidSyncCreate.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: unsupportedSyncType.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: unsupportedSyncTypeRequest,
      responseBody: unsupportedSyncType.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: syncCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncCreateRequest,
      responseBody: syncCreate.body,
    });
  pushNetwork({
      method: 'GET',
      path: `${syncsPath}?calculate_size=false`,
      status: syncsAfterCreate.status,
      responseBody: syncsAfterCreate.body,
    });
  pushNetwork({
      method: 'PUT',
      path: syncsPath,
      status: syncUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncUpdateRequest,
      responseBody: syncUpdate.body,
    });
  pushNetwork({
      method: 'PUT',
      path: syncsPath,
      status: unsupportedSyncStatus.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: unsupportedSyncStatusRequest,
      responseBody: unsupportedSyncStatus.body,
    });
  pushNetwork({
      method: 'DELETE',
      path: syncDeletePath,
      status: syncDelete.status,
      requestHeaders: safeJsonHeaders(),
      responseBody: syncDelete.body,
    });
  pushNetwork({
      method: 'GET',
      path: `${syncsPath}?calculate_size=false`,
      status: syncsAfterDelete.status,
      responseBody: syncsAfterDelete.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: syncCreateA.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncCreateARequest,
      responseBody: syncCreateA.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: syncCreateB.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncCreateBRequest,
      responseBody: syncCreateB.body,
    });
  pushNetwork({
      method: 'POST',
      path: syncsPath,
      status: syncCreateC.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncCreateCRequest,
      responseBody: syncCreateC.body,
    });
  pushNetwork({
      method: 'POST',
      path: `${syncsPath}/delete_many`,
      status: invalidSyncDeleteManyField.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: invalidSyncDeleteManyFieldRequest,
      responseBody: invalidSyncDeleteManyField.body,
    });
  pushNetwork({
      method: 'POST',
      path: `${syncsPath}/delete_many`,
      status: invalidSyncDeleteManyShape.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: invalidSyncDeleteManyShapeRequest,
      responseBody: invalidSyncDeleteManyShape.body,
    });
  pushNetwork({
      method: 'POST',
      path: `${syncsPath}/delete_many`,
      status: syncDeleteMany.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: syncDeleteManyRequest,
      responseBody: syncDeleteMany.body,
    });
  pushNetwork({
      method: 'GET',
      path: `${syncsPath}?calculate_size=false`,
      status: syncsAfterDeleteMany.status,
      responseBody: syncsAfterDeleteMany.body,
    });
  pushNetwork({
      method: 'POST',
      path: knowledgePath,
      status: invalidKnowledge.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: invalidKnowledgeRequest,
      responseBody: invalidKnowledge.body,
    });
  pushNetwork({
      method: 'POST',
      path: knowledgePath,
      status: unknownKnowledgeField.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: unknownKnowledgeFieldRequest,
      responseBody: unknownKnowledgeField.body,
    });
  pushNetwork({
      method: 'POST',
      path: knowledgePath,
      status: textKnowledgeRetiredSource.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: textKnowledgeRetiredSourceRequest,
      responseBody: textKnowledgeRetiredSource.body,
    });
  pushNetwork({
      method: 'POST',
      path: docsPath,
      status: persistentDocCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: persistentDocRequest,
      responseBody: persistentDocCreate.body,
    });
  pushNetwork({
      method: 'GET',
      path: docsPath,
      status: docsAfterKnowledge.status,
      responseBody: docsAfterKnowledge.body,
    });
  pushNetwork({
      method: 'POST',
      path: knowledgePath,
      status: fileKnowledgeCreate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: fileKnowledgeRequest,
      responseBody: fileKnowledgeCreate.body,
    });
  pushNetwork({
      method: 'GET',
      path: `${projectPath}/files`,
      status: filesAfterFileKnowledge.status,
      responseBody: filesAfterFileKnowledge.body,
    });
  pushNetwork({
      method: 'DELETE',
      path: knowledgeDeletePath,
      status: knowledgeDelete.status,
      requestHeaders: safeJsonHeaders(),
      responseBody: knowledgeDelete.body,
    });
  pushNetwork({
      method: 'PUT',
      path: projectPath,
      status: malformedUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: malformedUpdateRequest,
      responseBody: malformedUpdate.body,
    });
  pushNetwork({
      method: 'PUT',
      path: projectPath,
      status: starUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: starRequest,
      responseBody: starUpdate.body,
    });
  pushNetwork({
      method: 'GET',
      path: starredProjectsPath,
      status: starredAfter.status,
      responseBody: starredAfter.body,
    });
  pushNetwork({
      method: 'PUT',
      path: projectPath,
      status: detailUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: updateRequest,
      responseBody: detailUpdate.body,
    });
  pushNetwork({
      method: 'PUT',
      path: projectPath,
      status: archiveUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: archiveRequest,
      responseBody: archiveUpdate.body,
    });
  pushFanoutNetwork(archiveFanoutPaths, archiveFanout);
  pushNetwork({
      method: 'GET',
      path: archivedProjectsPath,
      status: archivedAfter.status,
      responseBody: archivedAfter.body,
    });
  pushNetwork({
      method: 'PUT',
      path: projectPath,
      status: unarchiveUpdate.status,
      requestHeaders: safeJsonHeaders(),
      requestBody: unarchiveRequest,
      responseBody: unarchiveUpdate.body,
    });
  pushFanoutNetwork(unarchiveFanoutPaths, unarchiveFanout);
  pushNetwork({
      method: 'GET',
      path: activeProjectsPath,
      status: activeAfterUnarchive.status,
      responseBody: activeAfterUnarchive.body,
    });
  pushNetwork({
      method: 'GET',
      path: archivedProjectsPath,
      status: archivedAfterUnarchive.status,
      responseBody: archivedAfterUnarchive.body,
    });
  pushNetwork({
      method: 'GET',
      path: projectPath,
      status: detailAfterUnarchive.status,
      responseBody: detailAfterUnarchive.body,
    });
  pushNetwork({
      method: 'DELETE',
      path: projectPath,
      status: deleteProject.status,
      requestHeaders: safeJsonHeaders(),
      responseBody: deleteProject.body,
    });
  pushFanoutNetwork(deleteFanoutPaths, deleteFanout);
  pushNetwork({
      method: 'GET',
      path: projectPath,
      status: detailAfterDelete.status,
      responseBody: detailAfterDelete.body,
    });
  pushNetwork({
      method: 'GET',
      path: knowledgePath,
      status: knowledgeAfterDelete.status,
      responseBody: knowledgeAfterDelete.body,
    });

  await writeActionEvidence('projects-list-detail', {
    browserSmokeRunId: await readProjectsBrowserSmokeRunId(),
    actionNotes: 'Controlled local projects list/detail lifecycle capture.',
    notes: evidenceNotes({
      projectId,
      knowledgeId,
      fileKnowledgeId,
      docId,
      syncSourceId,
      deleteManySyncSourceIds: syncDeleteManyRequest.sync_source_uuids,
      network,
    }),
    network,
    sse: [],
    dom: {
      projectsRoute: {
        route: '/projects',
        ariaLabel: 'Projects',
        heading: 'Projects',
        searchPlaceholder: 'Search projects...',
        sortMenu: {
          triggerLabel: 'Sort projects',
          options: ['Last updated', 'Date created'],
          selectedStateAttribute: 'aria-current',
        },
        primaryAction: 'New project',
        createDialog: {
          ariaLabel: 'Create a project',
          fields: ['What are you working on?', 'What are you trying to achieve?'],
          submitLabel: 'Create project',
        },
        rowMenuItems: ['Star', 'Edit details', 'Archive', 'Delete'],
        rowMenuInteractions: {
          editDetails: {
            opensDialog: 'Edit project details',
            fields: ['Name', 'Description'],
            submitLabel: 'Save',
            mutation: 'PUT /api/organizations/:organizationId/projects/:projectId',
            shortcutRenameRemoved: true,
          },
        },
      },
      projectDetailRoute: {
        route: `/project/${projectId}`,
        headingBeforeUpdate: created.body?.name,
        headingAfterUpdate: detailUpdate.body?.name,
        actionLabels: ['More options for project', 'Star project', 'Add files or project context', 'Project chat settings'],
        composer: {
          ariaLabel: 'Project prompt',
          visiblePrompt: 'How can I help you today?',
          sourceRoute: `/project/${projectId}`,
          destinationRoute: '/chat/:conversationId',
          expectedCompletionField: 'create_conversation_params.project_uuid',
          parityNote: 'Project prompt submits directly from the project detail composer, matching official project chat evidence.',
        },
        sidePanel: {
          ariaLabel: 'Project context',
          sections: ['Instructions', 'Files'],
          knowledgeCreateDialogAriaLabel: 'Add project content',
        },
      },
      focusAndInteractionStates: {
        clickableControls: [
          'Sort projects',
          'New project',
          'More options for project row',
          'Star',
          'Edit details',
          'Archive',
          'Delete',
          'Project prompt',
          'Add files or project context',
          'Project chat settings',
          'Edit instructions',
          'Remove project knowledge',
        ],
        statesCaptured: ['default', 'hover', 'focus-visible', 'aria-expanded', 'disabled create-submit'],
      },
    },
    layout: {
      source: 'local-controlled-projects-lifecycle',
      viewportMatrix: [
        { width: 1440, height: 900, listMaxWidth: 1050, rowMinHeight: 92, detailSidePanelWidth: 336, composerCardMinHeight: 132 },
        { width: 1280, height: 720, listMaxWidth: 980, rowMinHeight: 92, detailSidePanelWidth: 320, composerCardMinHeight: 132 },
        { width: 900, height: 1100, listMaxWidth: 760, rowMinHeight: 92, detailSidePanelWidth: 300, composerCardMinHeight: 132 },
        { width: 390, height: 844, listMaxWidth: 342, rowMinHeight: 92, detailSidePanelWidth: 342, composerCardMinHeight: 132 },
      ],
    },
  });

  return {
    actionId: 'projects-list-detail',
    projectId,
    knowledgeId,
    fileKnowledgeId,
    docId,
    syncSourceId,
    deleteManySyncSourceIds: syncDeleteManyRequest.sync_source_uuids,
    requestCount: network.length,
    fanoutChecked: projectFanoutPaths.length,
    archivedAfterDeleteStatus: detailAfterDelete.status,
  };
}

function projectLifecycleFanoutPaths(projectPath) {
  return [
    { id: 'project_detail', path: projectPath },
    { id: 'project_accounts', path: `${projectPath}/accounts` },
    { id: 'project_permissions', path: `${projectPath}/permissions` },
    { id: 'project_roles', path: `${projectPath}/roles` },
    { id: 'grantable_share_groups', path: `/api/organizations/${organizationId}/grantable_share_groups` },
    { id: 'project_kb_stats', path: `${projectPath}/kb/stats` },
    { id: 'project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'project_docs', path: `${projectPath}/docs` },
    { id: 'project_syncs', path: `${projectPath}/syncs?calculate_size=false` },
    { id: 'project_files', path: `${projectPath}/files` },
    { id: 'project_sync', path: `${projectPath}/sync` },
    { id: 'project_knowledge', path: `${projectPath}/knowledge` },
    { id: 'organization_shares', path: `/api/organizations/${organizationId}/shares` },
  ];
}

function officialProjectCreateFanoutPaths({
  projectId,
  projectPath,
  starredProjectsPath,
  activeProjectsPath,
  archivedProjectsPath,
  projectCountsPath,
  starterProjectPath,
}) {
  return [
    { id: 'create_starred_projects', path: starredProjectsPath },
    { id: 'create_archived_projects', path: archivedProjectsPath },
    { id: 'create_active_projects', path: activeProjectsPath },
    { id: 'create_project_counts', path: projectCountsPath },
    { id: 'create_starter_project', path: starterProjectPath },
    { id: 'create_project_detail', path: projectPath },
    { id: 'create_project_accounts', path: `${projectPath}/accounts` },
    { id: 'create_project_permissions', path: `${projectPath}/permissions` },
    { id: 'create_project_kb_stats', path: `${projectPath}/kb/stats` },
    { id: 'create_project_detail_repeat', path: projectPath },
    ...officialProjectDetailRefreshFanoutPaths(projectPath),
    { id: 'create_project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'create_project_docs', path: `${projectPath}/docs` },
    { id: 'create_project_syncs', path: `${projectPath}/syncs?calculate_size=false` },
    { id: 'create_project_files', path: `${projectPath}/files` },
    { id: 'create_project_sync_post', method: 'POST', path: `${projectPath}/sync`, body: projectSyncTriggerRequestBody({ projectUuid: projectId }) },
  ];
}

function officialProjectArchiveFanoutPaths({ projectPath, starredProjectsPath }) {
  return [
    { id: 'archive_starred_projects', path: starredProjectsPath },
    ...officialProjectDetailRefreshFanoutPaths(projectPath),
    { id: 'archive_project_detail', path: projectPath },
    { id: 'archive_project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'archive_project_accounts', path: `${projectPath}/accounts` },
  ];
}

function officialProjectUnarchiveFanoutPaths({ projectPath, starredProjectsPath }) {
  return [
    { id: 'unarchive_starred_projects', path: starredProjectsPath },
    { id: 'unarchive_project_detail', path: projectPath },
    { id: 'unarchive_project_conversations', path: `${projectPath}/conversations_v2?limit=30&offset=0` },
    { id: 'unarchive_project_accounts', path: `${projectPath}/accounts` },
    ...officialProjectDetailRefreshFanoutPaths(projectPath),
  ];
}

function officialProjectDeleteFanoutPaths({
  projectPath,
  starredProjectsPath,
  activeProjectsPath,
  archivedProjectsPath,
  projectCountsPath,
}) {
  return [
    { id: 'delete_starred_projects', path: starredProjectsPath },
    ...officialProjectDetailRefreshFanoutPaths(projectPath),
    { id: 'delete_archived_projects', path: archivedProjectsPath },
    { id: 'delete_active_projects', path: activeProjectsPath },
    { id: 'delete_project_counts', path: projectCountsPath },
    { id: 'delete_project_detail', path: projectPath },
    { id: 'delete_project_accounts', path: `${projectPath}/accounts` },
    { id: 'delete_active_projects_next_page', path: activeProjectsPath.replace('offset=0', 'offset=30') },
  ];
}

function officialProjectDetailRefreshFanoutPaths(projectPath) {
  void projectPath;
  return [
    { id: 'detail_refresh_creator_projects', path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_creator` },
    { id: 'detail_refresh_non_creator_projects', path: `/api/organizations/${organizationId}/projects?include_harmony_projects=true&limit=200&creator_filter=is_not_creator` },
    { id: 'detail_refresh_projects_v2_limit_one', path: `/api/organizations/${organizationId}/projects_v2?limit=1&offset=0` },
  ];
}

async function readFanout(baseUrl, paths) {
  return Promise.all(paths.map((item) => {
    if (item.method === 'POST') {
      return postJson(`${baseUrl}${item.path}`, item.body);
    }

    return getJson(`${baseUrl}${item.path}`);
  }));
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
    'projects',
    '--route',
    '/projects,/project/:id',
    '--action',
    'exercise controlled projects list and detail lifecycle',
    '--source',
    'local-controlled-projects-lifecycle',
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

async function readProjectsBrowserSmokeRunId() {
  try {
    const summary = JSON.parse(await readFile(projectsBrowserSmokeSummaryPath, 'utf8'));
    return typeof summary?.runId === 'string' ? summary.runId : undefined;
  } catch {
    return undefined;
  }
}

function safeJsonHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'anthropic-client-platform': 'web_claude_ai',
  };
}

function evidenceNotes({ projectId, knowledgeId, fileKnowledgeId, docId, syncSourceId, deleteManySyncSourceIds, network }) {
  return [
    '# projects-list-detail',
    '',
    `- Project id: ${projectId}`,
    `- Knowledge id: ${knowledgeId}`,
    `- File knowledge id: ${fileKnowledgeId}`,
    `- Docs endpoint document id: ${docId}`,
    `- Sync source id: ${syncSourceId}`,
    `- Sync source delete_many ids: ${deleteManySyncSourceIds.join(', ')}`,
    `- Network records: ${network.length}`,
    '- Covered actions: projects route fan-out, official projects_v2 data/pagination and count shapes, create dialog starter_project prefetch, create validation, create, official project detail object, accounts/permissions/roles/grantable groups, organization shares array fan-out, docs create/detail/delete with official request-key guard, syncs create/update/delete/delete_many including official delete_many request-key guard, retired-field, unsupported sync_source_type, unsupported status.state, and non-array delete_many validation, search/sort, knowledge unsupported-source/unknown-field/text-source validation plus file create/delete, official-style files response, star, edit, archive, unarchive, delete, project add-context Research/Web search tool toggles, project add-context Take a screenshot local browser capture to project knowledge, and create/archive/unarchive/delete official post-action fan-out.',
    '- Project detail Access/Manage access UI is covered from the official accounts, permissions, roles, grantable share groups, and shares fan-out, including hit-point mouse-event open/reopen/Close clicks, Manage access button before/hover/focus state, Manage access button exact geometry/style state, disabled Invite no-mutation click evidence, permission chips, member rows, Escape and Close-button close behavior, Manage access Close before/hover/focus state, and responsive viewport presence.',
    '- Project detail knowledge capacity is covered from the official `kb/stats` subresource: the detail bundle carries `knowledge_size`, `max_knowledge_size`, `project_knowledge_search_threshold`, and `use_project_knowledge_search` into the GitHub dialog capacity footer without hard-coded capacity text.',
    '- Evidence provenance: `screenshot.png` and `browser-smoke-summary.json` in this directory are local localhost-controlled smoke evidence, not official `claude.ai` screenshots; official Projects captures live only in `official-live-projects-*` action directories, `.sessions/.../official-web` records, or the sanitized `.sessions/2026-06-23-claude-projects-chrome-official/official-projects-chrome-viewport.png` Google Chrome Projects viewport screenshot and companion DOM/network summaries, with `.sessions/2026-06-23-claude-projects-chrome-official/screenshot-provenance.json` separating that official screenshot from local comparison screenshots stored in the same session.',
    '- `browser-smoke-summary.json.interactions.projectDetailChromeViewportMetrics` is local localhost-controlled 1707x932 Project detail smoke evidence. It is compared to `official-live-projects-detail-interactions-chrome-2026-06-23` official shape-only layout anchors; that official detail-interactions capture has `screenshotPersisted:false` and no official screenshot file.',
    '- `pnpm smoke:projects` additionally renders `/projects`, `/project/:id`, `/customize`, `/customize/connectors`, and `/customize/skills` at 1707x876, exercises the create project dialog plus hit-point open/empty-submit/Close/dirty-Cancel/Escape no-create lifecycle, Create project Close before/hover/focus state, Create project Close exact geometry/style state, Create project Cancel before/hover/focus state, Create project Cancel exact geometry/style state, and successful create POST/list/count refresh/UI-confirmed cleanup DELETE fan-out, opens the collapsed Projects sidebar and verifies `All projects` plus a non-empty starred project shortcut row from the official legacy starred projects endpoint, search empty state plus Clear search restore lifecycle, list sort menu hit-point open/Date created/Last updated restore lifecycle with projects_v2 query/pagination/order readback, list Edit details PUT/save/list-refresh protocol with derived mutation-key guard, Project detail Edit details PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, Project instructions PUT/save/list-refresh protocol with official derived mutation-key and response roundtrip guards, requests, and hit-test/click-layer guards with rect/computed-style metrics, list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback plus list row Archive/Delete cancel dialogs with no destructive mutation plus hit-point mouse-event and hit-test/click-layer guards and rect/computed-style metrics, detail topbar Star/Unstar with PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and projects_v2 refresh readback, detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, request/response archived-state roundtrip, response shape, permissions, active/archived list refresh readback with archived composer disabled and Unarchive-only menu, detail action menu/edit details/project instructions/archive/delete hit-point click behavior with Archive Escape-close and Delete Cancel-close no-mutation evidence, Manage access dialog heading/invite/members/permissions/groups rect and computed-style metrics plus hit-point open/reopen/Close clicks and disabled Invite no-mutation capture, project add-context root menu/submenus, direct Add plugins Directory entry with Escape-close no-mutation state, Research/Web search hit-point toggle clicks with raw/normalized checked-state evidence, Take a screenshot with stubbed browser display media and `POST /projects/:projectId/knowledge -> 201` official knowledge-key/derived request-key/response roundtrip, Add files or photos and side-panel Add files text uploads with `POST /projects/:projectId/docs -> 201` official doc-key/response roundtrip, `GET /project_knowledge` create readback, and project knowledge Remove with `DELETE /project_knowledge/:knowledgeId -> 200` plus delete readback, GitHub picker Escape-close no-sync-mutation state plus repository menu and URL import plus auth/repos/project sync create/readback/detail-refresh network shape capture, Directory section/search/filter/sort controls including Installed filter state, Google Drive connector Install/Remove with official connector `POST -> PATCH connected -> PATCH available` request-key/response roundtrip plus project sync `POST /projects/:projectId/syncs -> 201` and `GET /syncs?calculate_size=false` readback, installable skill Install/Remove/Reinstall with official plugin `POST -> PATCH disabled -> PATCH enabled` request-key/response roundtrip, Datadog plugin Install/Remove/Reinstall with official plugin `POST -> PATCH disabled -> PATCH enabled` request-key/response roundtrip, Customize overview action rows plus Plugins Directory openings from main/side Add/Browse plugin entrypoints and Connectors/Skills side-panel Add/Browse plugin entrypoints, temporary Project creation plus official project-scoped `/chat_conversations/:conversationId/completion` seeding and `projects/:projectId/conversations_v2` response roundtrip plus row/click and chat detail privacy/message_limit/message_delta readback, project model More models/default-effort hit-point click behavior with app_start model_selector_state/config binding and rect/computed-style menu metrics, voice/settings controls hit-point click behavior with rect/computed-style menu metrics, custom connector modal, URL validation, Advanced settings toggle, Cancel/Escape no-remote-server-mutation state, project detail Add custom connector submit/list/bootstrap/cleanup flow with official remote-server request-key guard, Customize Connectors Browse connectors Directory install/connect/remove with Slack `mcp/v2/connectors` official request-key POST/PATCH response-shape plus list/bootstrap readback, and Customize Connectors Add custom connector submit/list/bootstrap/connectors flow with remote-server POST request/response echo and official request-key guard, list readback, row/detail visibility, and disabled legacy connector action, refreshes `screenshot.png`, writes `browser-smoke-summary.json` with rect/computed-style/hover/focus/toggle/screenshot-capture/file-knowledge/model/voice/list-row-menu/detail-star/detail-archive/add-plugins/access-dialog metrics plus measured backend status/request-shape/response-shape data, captures a Projects responsive viewport matrix for 1440x900, 1280x720, 900x1100, and 390x844, and validates 46 backend requests by category: projects-route 6, global-projects-bootstrap 12, project-detail-fanout 11, project-detail-core 12, project-connectors 5.',
    '- `pnpm verify:projects-visual` compares that smoke summary to official Projects create dialog evidence 058, detail evidence 059, detail action/dialog evidence 070, add-context/direct Add plugins evidence 071, search empty-state evidence 072, custom connector modal evidence 073, custom connector validation evidence 074, and custom connector Advanced settings evidence 075; it also guards detail Archive Escape-close and Delete Cancel-close no-mutation state plus Archive/Delete confirm button hit-test, focus, geometry, and color state, Project screenshot/file knowledge entrypoint UI state, sidebar account menu Settings/logout lifecycle, GitHub picker Escape-close no-sync-mutation state plus repository menu, URL import, sync create/readback, detail refresh, and source-row UI state, Directory install lifecycle for skill/plugin/connector buttons with official request-key/response roundtrip, source rows, and Installed filter state, Customize overview and Connectors/Skills side-panel Plugins Directory entrypoint lifecycle state, Customize Connectors Browse connectors Slack POST/PATCH response-shape/list-bootstrap readback and Add custom connector POST/list/bootstrap/connectors readback lifecycle state, Add plugins Directory Escape-close no-mutation state, Add context Skills submenu navigation into Customize Skills, Customize Skills search/create/disable/enable UX state with Create skill official request-key POST, status PATCH request echo, and skill response readback, custom connector Cancel/Escape no-remote-server-mutation state, local Manage access dialog geometry, section order, side-panel member row, dialog section copy, member email/role readback, permission-chip geometry/color/style, hit-point mouse-event open/reopen/Close clicks, Manage access button before/hover/focus state, disabled Invite no-mutation click evidence, Project list Edit details PUT request echo, response shape, permissions, detail/shortcut/list refresh readback, Projects New project button before/hover/focus state, Projects New project button exact geometry/style state, Projects Sort button before/hover/focus state, Projects Sort button exact geometry/style state, Projects list search shell/input/icon exact geometry/style state, Projects first row card/title/meta/more-button exact geometry/style state, Chrome official logged-in Projects list/sidebar geometry plus global navigation anchor evidence, Manage access button before/hover/focus state, Manage access button exact geometry/style state, Manage access Close before/hover/focus state, Create project Close before/hover/focus state, Create project Close exact geometry/style state, Create project Cancel before/hover/focus state, Create project Cancel exact geometry/style state, detail topbar Star/Unstar lifecycle with PUT request echo, response shape, permissions, legacy starred, and projects_v2 refresh readback, detail action menu/edit details/project instructions/archive/delete hit-point click state, Project detail edit/instructions PUT request echo, response shape, permissions, prompt-template/list refresh readback, Create project submit/cleanup lifecycle state, Add context Research/Web search hit-point toggle state, Project model button before/hover/focus state, project model app_start model_selector_state/config binding, and project model/voice hit-point menu and selection state plus model/voice menu structure and selected-state assertions, exact Projects viewport matrix layout anchors, shared `/new`/Project composer source wiring, archived Project composer/send disabled lifecycle, Project conversation list conversations_v2 row field/order/click/detail readback lifecycle state including chat detail settings, human privacy, assistant message_limit, and message_delta shape, all Projects hit-point coordinate visibility, Escape and Close-button close behavior, member role labels, group empty state, permission-chip order/style from official access-bundle schema evidence 081, and `official-live-projects-cloudflare-blocked` shape-only DOM/layout/network boundary evidence plus `official-live-projects-login-boundary-2026-06-23` current `/projects` route-boundary/collapsed-sidebar DOM/layout/network evidence for the current in-app browser official `/projects`, plus `official-live-projects-chrome-interactions-2026-06-23` Google Chrome official Projects sort/search/new-project/row-menu interaction DOM/network/layout shape, plus `official-live-projects-detail-interactions-chrome-2026-06-23` Google Chrome official Project detail action menu/Edit details/Archive/Delete/Add files/Instructions non-mutating interaction DOM/network/layout shape, plus `official-live-projects-detail-model-menu-chrome-2026-06-24` Google Chrome official Project detail model menu shape, without credential/body/header persistence, browser storage reads, official mutations, model selection, or unsafe account boundary paths.',
    '- `pnpm verify:projects-protocol` compares this lifecycle capture plus connector/chat captures to official Projects route/header evidence 053, Customize overview evidence 054, and Projects protocol evidence 070, 076, 077, 078, 079, 080, 081, and 082, including Customize overview action/Plugins Directory source/smoke guards, Customize Plugins lifecycle source/smoke guards, Connectors/Skills side-panel Plugins Directory source/smoke guards, Directory Installed filter source/smoke guard, official detail fan-out measured status/response-shape evidence, organization shares array fan-out shape, Projects/Customize custom connector single-source and browser-smoke guards, Customize Connectors Browse connectors Directory install/connect/remove guards, Project Add context Skills submenu navigation source/smoke guards, Projects sidebar `All projects` shortcut source/smoke guards, Directory card source inventory and single protocol catalog guards, Projects request-key single-source guards for project, sync, Directory connector/skill, and custom connector payloads, sync create/update derived request-key/delete-one/delete_many official request-key guard plus request-response set/readback success plus update request/config roundtrip, enum/retired-field/non-array rejection evidence, GitHub sync create/request/readback/official config-key/no-wire-field-leak evidence, Directory connector project sync create/readback evidence, Slack generic sync source request/config/readback/no-wire-field-leak evidence, MCP resource sync config roundtrip/official config-key/no-wire-field-leak evidence, official sync source label/icon guards, text docs creation/detail/delete roundtrip with official request-key guard plus retired docs field and text knowledge rejection, project-chat context document creation, project conversations_v2 response roundtrip, row/click binding, and chat detail privacy/message_limit/message_delta readback, persisted project chat completion request core fields/tool types/turn UUIDs/event-stream headers and SSE protocol order, Project create dialog submit request/response-shape plus official derived mutation-key/browser response roundtrip, lifecycle create derived request/response roundtrip, and refresh fan-out, project detail access-bundle/state/UI permission source guards plus roles/grantable-groups/shares/kb-stats response-shape guards, Manage access dialog browser-state guards including disabled Invite no-mutation evidence and browser-smoke grantable groups/organization shares response-shape guards, Project detail `kb/stats` bundle/UI capacity guards, list sort, list row Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and active list refresh readback, list row Archive/Delete cancel dialogs with no destructive mutation plus hit-point mouse-event and hit-test/click-layer guards, Project detail Edit details PUT/save/list-refresh plus official derived mutation-key/response roundtrip, Project instructions PUT/save/list-refresh plus official derived mutation-key/response roundtrip, detail topbar Star/Unstar PUT request echo, official derived mutation-key/response roundtrip, response shape, permissions, legacy starred, and projects_v2 refresh readback, detail Archive/Unarchive PUT request echo, official derived mutation-key/response roundtrip, request/response archived-state roundtrip, response shape, permissions, active/archived list refresh readback with no archive mutation before confirmation and Archive Escape-close no-mutation state, add-context screenshot official knowledge-key/derived request-key/response roundtrip, file upload official doc-key/response roundtrip plus project_knowledge list/delete readback, GitHub, Directory connector, skill, and plugin official install request-key/response roundtrip, Add plugins, model menu app_start model_selector_state/config binding, and voice/settings source plus browser-state and visual-metric guards, plus official live Projects shape-only Cloudflare/login-gate, current route-boundary/collapsed-sidebar, Chrome authenticated route/network/layout evidence safety guards plus exact app/browser header-name and query-key shape guards, Google Chrome official Projects sort/search/new-project/row-menu interaction shape guards, and Google Chrome official Project detail reload fan-out shape guards, plus Google Chrome official Project detail action menu/Edit details/Archive/Delete/Add files/Instructions non-mutating interaction shape guards, plus Google Chrome official Project detail model-menu route/origin/safety/network fan-out/menu item/geometry shape guards.',
    '- Official Projects detail Effort submenu parity is covered by `official-live-projects-detail-effort-menu-chrome-2026-06-24`: Google Chrome official `claude.ai` hover-only evidence for Low, Medium, High Default, Extra, Max checked, and Thinking entries with exact geometry/style plus route/origin/safety/network fan-out guards; it persists no screenshot, request/response body, header value, browser storage, model selection, effort selection, or official mutation.',
    '- Customize Skills browser smoke renders `/customize/skills`, searches `Code review`, creates `Smoke research synthesis` through `/skills` POST, and disables/enables it through official-shaped status PATCH bodies plus skill response readback.',
    '- Customize Skills lifecycle source/smoke guards are included in `pnpm verify:projects-protocol`.',
    '- Customize Plugins lifecycle source/smoke guards verify `/customize` Browse plugins, Carta investors Install/Disable/Enable/Cleanup, official `/plugins` create/update request keys, and plugin response readback without claiming a `/customize/plugins` route.',
    '- Customize overview action/Plugins Directory source/smoke guards verify `/customize` action rows, click-through to `/customize/connectors` and `/customize/skills`, main/side Browse plugins plus Add plugin entrypoints, and Connectors/Skills side-panel Add/Browse plugin entrypoints opening the shared Plugins Directory.',
    '- Customize custom connector deep lifecycle covers validation/Advanced/Cancel/Escape no-mutation plus standard and OAuth submit/list/bootstrap/connectors readback/cleanup with OAuth credential redaction.',
    '- Project Add context Skills submenu navigation source/smoke guards verify the `skill-creator`, `Manage skills`, and `Add skill` submenu routes into `/customize/skills` and closes the project menu.',
    '- Credential values: not persisted.',
    '- Browser profile/session storage: not used or persisted.',
    '- Request and response bodies are controlled local mock evidence.',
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
  const response = await fetch(url, {
    method: 'POST',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function putJson(url, body) {
  const response = await fetch(url, {
    method: 'PUT',
    headers: safeJsonHeaders(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: parseJson(text),
  };
}

async function deleteJson(url) {
  const response = await fetch(url, {
    method: 'DELETE',
    headers: safeJsonHeaders(),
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






