import { useState, useEffect } from 'react';

let listeners = [];
let isBackendModalOpen = false;

export const openBackendModal = () => {
  isBackendModalOpen = true;
  listeners.forEach((fn) => fn(isBackendModalOpen));
};

export const closeBackendModal = () => {
  isBackendModalOpen = false;
  listeners.forEach((fn) => fn(isBackendModalOpen));
};

export const useBackendModal = () => {
  const [isOpen, setIsOpen] = useState(isBackendModalOpen);

  useEffect(() => {
    listeners.push(setIsOpen);
    return () => {
      listeners = listeners.filter((fn) => fn !== setIsOpen);
    };
  }, []);

  return {
    isOpen,
    open: openBackendModal,
    close: closeBackendModal,
  };
};
