import { useState, useEffect } from 'react';

let listeners = [];
let driveModalState = {
  isOpen: false,
  target: { mode: 'full' },
};

const normalizeTarget = (targetOrEvent) => {
  if (
    targetOrEvent &&
    typeof targetOrEvent === 'object' &&
    typeof targetOrEvent.mode === 'string' &&
    !('nativeEvent' in targetOrEvent)
  ) {
    return targetOrEvent;
  }
  return { mode: 'full' };
};

const emit = () => {
  const snapshot = { ...driveModalState };
  listeners.forEach((fn) => fn(snapshot));
};

export const openDriveModal = (targetOrEvent = null) => {
  driveModalState = {
    isOpen: true,
    target: normalizeTarget(targetOrEvent),
  };
  emit();
};

export const setDriveModalTarget = (targetOrEvent = null) => {
  driveModalState = {
    ...driveModalState,
    target: normalizeTarget(targetOrEvent),
  };
  emit();
};

export const closeDriveModal = () => {
  driveModalState = {
    ...driveModalState,
    isOpen: false,
  };
  emit();
};

export const useDriveModal = () => {
  const [state, setState] = useState(() => ({ ...driveModalState }));

  useEffect(() => {
    listeners.push(setState);
    return () => {
      listeners = listeners.filter((fn) => fn !== setState);
    };
  }, []);

  return {
    isOpen: state.isOpen,
    target: state.target,
    open: openDriveModal,
    close: closeDriveModal,
    setTarget: setDriveModalTarget,
  };
};
