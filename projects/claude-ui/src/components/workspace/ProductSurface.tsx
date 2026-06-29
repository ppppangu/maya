import { Suspense, lazy } from 'react';
import type { ProductSurfaceProps } from './ProductSurface.types';
import { useAssistantUiText } from '../localizationContext';

const codeWorkspaceSurface = lazy(() => import('./CodeWorkspaceSurface').then((module) => ({ default: module.CodeWorkspaceSurface })));
const designWorkspaceSurface = lazy(() => import('./DesignWorkspaceSurface').then((module) => ({ default: module.DesignWorkspaceSurface })));

export function ProductSurface(props: ProductSurfaceProps) {
  const text = useAssistantUiText();
  const Surface = props.route === 'code' ? codeWorkspaceSurface : designWorkspaceSurface;
  return (
    <Suspense fallback={<section className="aui-route-surface" role="status" aria-live="polite" aria-busy="true">{text.workspace.statusLoading}</section>}>
      <Surface {...props} />
    </Suspense>
  );
}
