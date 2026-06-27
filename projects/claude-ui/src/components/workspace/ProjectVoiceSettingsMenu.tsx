import { Mic } from 'lucide-react';
import { useState } from 'react';
import type { RefObject } from 'react';
import { KeyboardMenu } from '../primitives/KeyboardMenu';

export function ProjectVoiceSettingsMenu({ onClose, restoreFocusRef }: { onClose: () => void; restoreFocusRef?: RefObject<HTMLElement | null> }) {
  const devices = ['Microphone Array (AMD Audio Device)', '默认 - Microphone Array (AMD Audio Device)', '通讯 - Microphone Array (AMD Audio Device)'];
  const [selectedDevice, setSelectedDevice] = useState(devices[0]);
  const [holdToRecord, setHoldToRecord] = useState(false);

  return (
    <KeyboardMenu id="aui-project-voice-menu" className="aui-project-voice-menu" restoreFocusRef={restoreFocusRef} onEscape={onClose}>
      <div className="aui-project-voice-menu-heading">
        <Mic size={16} />
        <span>Microphone</span>
      </div>
      {devices.map((device) => (
        <button key={device} type="button" role="menuitemcheckbox" aria-checked={selectedDevice === device} onClick={() => setSelectedDevice(device)}>
          <span>{device}</span>
          {selectedDevice === device ? <span className="aui-project-menu-check">✓</span> : null}
        </button>
      ))}
      <button type="button" role="menuitemcheckbox" aria-checked={holdToRecord} data-separated="true" onClick={() => setHoldToRecord((enabled) => !enabled)}>
        <span>Hold to record</span>
        {holdToRecord ? <span className="aui-project-menu-check">✓</span> : null}
      </button>
    </KeyboardMenu>
  );
}
