import type { ChatStreamArtifact } from '../protocol.js';

export interface StreamArtifactStore {
  createArtifact(input?: {
    id?: string;
    title?: string;
    artifactType?: ChatStreamArtifact['artifactType'];
    conversationId?: string;
    preview?: string;
    content?: string;
  }): Promise<unknown>;
}

export async function persistStreamArtifacts(store: StreamArtifactStore, conversationId: string, artifacts: ChatStreamArtifact[]) {
  for (const artifact of artifacts) {
    await store.createArtifact({
      id: artifact.id,
      title: artifact.title,
      artifactType: artifact.artifactType,
      conversationId,
      preview: artifact.preview,
      content: streamArtifactContent(artifact),
    });
  }
}

export function streamArtifactContent(artifact: ChatStreamArtifact) {
  if (artifact.artifactType === 'code') {
    return artifact.preview ?? 'export default function ControlledArtifact() {\n  return null;\n}\n';
  }

  if (artifact.artifactType === 'canvas') {
    return artifact.preview ?? 'Controlled canvas artifact metadata.';
  }

  return `# ${artifact.title}\n\n${artifact.preview ?? 'Controlled artifact metadata for protocol verification.'}`;
}
