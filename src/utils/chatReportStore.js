let snapshot = Object.freeze({ open: false, month: null, quiet: false });
const listeners = new Set();

const publish = (next) => {
  if (
    snapshot.open === next.open
    && snapshot.month === next.month
    && snapshot.quiet === next.quiet
  ) return;

  snapshot = Object.freeze(next);
  listeners.forEach((listener) => listener());
};

export const getChatReportSnapshot = () => snapshot;
export const getChatReportServerSnapshot = () => snapshot;

export const subscribeChatReport = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const openChatReport = (month = null) => {
  publish({ open: true, month, quiet: false });
};

export const closeChatReport = ({ quiet = false } = {}) => {
  publish({ open: false, month: null, quiet });
};

export const isChatReportOpen = () => snapshot.open;
