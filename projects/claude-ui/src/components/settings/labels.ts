import type { WorkspaceConnector, WorkspaceSettingsSummary, WorkspaceSkill } from '../../types/workspace/domain/index';

export function connectorStatusLabel(status: WorkspaceConnector['status']) {
  if (status === 'connected') return 'Connected';
  if (status === 'attention') return 'Needs attention';
  return 'Not connected';
}

export function skillStatusLabel(status: WorkspaceSkill['status']) {
  return status === 'enabled' ? 'Enabled' : 'Disabled';
}

export function initialsForName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2);
  return initials ? initials.toUpperCase() : 'CU';
}

export function browserExtensionDefaultPolicyLabel(value: WorkspaceSettingsSummary['browserExtensionDefaultPolicy']) {
  if (value === 'allow') return 'Allow';
  if (value === 'deny') return 'Deny';
  return 'Ask';
}

export function settingsPlanHeading(plan: string) {
  return plan.toLowerCase().includes('plan') ? plan : `${plan} plan`;
}
