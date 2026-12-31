/** Device-local preferences. Nothing here is worth a round trip to the server. */

export type ViewMode = "grid" | "list";

const DEFAULT_VIEW_KEY = "brain-expo-default-view";
const SIDEBAR_KEY = "brain-expo-sidebar-hidden";

export const readDefaultView = (): ViewMode => {
  try {
    return localStorage.getItem(DEFAULT_VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    // Private mode / blocked storage — fall through to the default.
    return "grid";
  }
};

export const writeDefaultView = (mode: ViewMode) => {
  try {
    localStorage.setItem(DEFAULT_VIEW_KEY, mode);
  } catch {
    // Nothing to do: the choice just won't survive a reload.
  }
};

export const readSidebarHidden = (): boolean => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
};

export const writeSidebarHidden = (hidden: boolean) => {
  try {
    localStorage.setItem(SIDEBAR_KEY, hidden ? "1" : "0");
  } catch {
    // Nothing to do: the choice just won't survive a reload.
  }
};
