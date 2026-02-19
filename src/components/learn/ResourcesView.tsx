import { TechniqueCards } from './TechniqueCards';
import { DecisionTree } from './DecisionTree';

export function ResourcesView() {
  return (
    <div className="space-y-12">
      {/* Decision Tree — top section for quick discovery */}
      <DecisionTree />

      {/* Divider */}
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-border" />
        <span className="text-base font-medium text-text-muted">or browse all techniques</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {/* Technique Reference Cards */}
      <TechniqueCards />
    </div>
  );
}
