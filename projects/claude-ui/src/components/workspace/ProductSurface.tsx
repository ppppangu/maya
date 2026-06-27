import type { ProductSurfaceProps } from './ProductSurface.types';
import { CodeWorkspaceSurface } from './CodeWorkspaceSurface';
import { DesignWorkspaceSurface } from './DesignWorkspaceSurface';

export function ProductSurface(props: ProductSurfaceProps) {
  if (props.route === 'code') return <CodeWorkspaceSurface {...props} />;
  return <DesignWorkspaceSurface {...props} />;
}
