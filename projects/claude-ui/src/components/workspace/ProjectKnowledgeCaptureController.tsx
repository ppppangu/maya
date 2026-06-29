import { useRef, useState, type ReactNode } from 'react';
import type { MaybePromise } from '../../types/shared';
import type { WorkspaceProjectKnowledgeCreateInput } from '../../types/workspace/inputs';
import { useAssistantUiText } from '../localizationContext';
import { runAsyncAction } from '../primitives/interaction';
import {
  captureDisplayScreenshot,
  projectKnowledgeInputFromFile,
  screenshotCaptureErrorMessage,
} from './projectKnowledgeCapture';

export type ProjectDetailScreenshotState = {
  status: 'idle' | 'capturing' | 'saved' | 'error';
  message?: string;
};

export type ProjectKnowledgeCaptureControls = {
  chooseProjectFiles: () => void;
  screenshotState: ProjectDetailScreenshotState;
  takeProjectScreenshot: () => void;
};

export function ProjectKnowledgeCaptureController({
  canEditProjectKnowledge,
  children,
  onBeforeCapture,
  onProjectKnowledgeCreate,
  projectId,
}: {
  canEditProjectKnowledge: boolean;
  children: (controls: ProjectKnowledgeCaptureControls) => ReactNode;
  onBeforeCapture: () => void;
  onProjectKnowledgeCreate: (projectId: string, input: WorkspaceProjectKnowledgeCreateInput) => MaybePromise<void>;
  projectId: string;
}) {
  const text = useAssistantUiText();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [screenshotState, setScreenshotState] = useState<ProjectDetailScreenshotState>({ status: 'idle' });

  const createFileKnowledge = async (file: File) => {
    if (!canEditProjectKnowledge) return;
    await onProjectKnowledgeCreate(projectId, await projectKnowledgeInputFromFile(file));
  };

  const chooseProjectFiles = () => {
    if (!canEditProjectKnowledge) return;
    onBeforeCapture();
    fileInputRef.current?.click();
  };

  const takeProjectScreenshot = async () => {
    if (!canEditProjectKnowledge) return;
    onBeforeCapture();
    setScreenshotState({ status: 'capturing', message: text.translate('workspace.projects.knowledge.capturePrompt', 'Select a screen or window to capture') });

    try {
      const file = await captureDisplayScreenshot();
      await createFileKnowledge(file);
      setScreenshotState({ status: 'saved', message: text.translate('workspace.projects.knowledge.screenshotSaved', `${file.name} added to project files`, { name: file.name }) });
    } catch (error) {
      setScreenshotState({ status: 'error', message: text.translate('workspace.projects.knowledge.screenshotFailed', screenshotCaptureErrorMessage(error)) });
    }
  };

  return (
    <>
      {children({ chooseProjectFiles, screenshotState, takeProjectScreenshot })}
      <input
        ref={fileInputRef}
        aria-label={text.translate('workspace.projects.knowledge.fileInput', 'Project knowledge file')}
        hidden
        type="file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) runAsyncAction(() => createFileKnowledge(file));
          event.currentTarget.value = '';
        }}
      />
    </>
  );
}
