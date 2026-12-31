import axios from "axios";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import {
  LuArrowUpDown,
  LuFileText,
  LuInbox,
  LuLayoutGrid,
  LuLayers,
  LuList,
  LuPlay,
  LuPlus,
  LuSearch,
  LuSettings,
  LuShare2,
  LuX,
} from "react-icons/lu";
import { Sidebar } from "./sidebar";
import type { ContentFilter } from "./sidebar";
import { Card } from "./card";
import { FolderArt } from "./FolderArt";
import { LOGO } from "./landing/assets";
import { CreateModal } from "../components/createModal";
import { ShareModal } from "../components/shareModal";
import { ExtensionBanner } from "./ExtensionBanner";
import { OnboardingModal } from "./OnboardingModal";
import { NotesSkeleton } from "./skeletons";
import { useEmailSync } from "../hooks/useEmailSync";
import { useOnboardingStatus } from "../hooks/useOnboardingStatus";
import { getContentType } from "../lib/notes";
import {
  readDefaultView,
  readSidebarHidden,
  writeSidebarHidden,
} from "../lib/prefs";
import { useSettingsDialog } from "./settings/useSettingsDialog";
import { TourProvider } from "../tour/TourProvider";
import type { ViewMode } from "../lib/prefs";
import {
  createCollection,
  deleteCollection as deleteCollectionRequest,
  fetchCollections,
  fetchTags,
  patchNote,
} from "../lib/api";
import type { Collection, NotePatch, Tag } from "../lib/api";
import { API_URL } from "../config";
import { useBilling } from "../billing/useBilling";
import "./dashboard.css";

export type Note = {
  _id: string;
  title: string;
  content?: string;
  createdAt: string;
  tags?: string[];
  note?: string;
  collectionId?: string | null;
};

type CreateNotePayload = {
  title: string;
  link: string;
};

type SortOrder = "recent" | "oldest" | "title";

const SORT_LABELS: Record<SortOrder, string> = {
  recent: "Recent",
  oldest: "Oldest",
  title: "A–Z",
};

const SORT_CYCLE: SortOrder[] = ["recent", "oldest", "title"];

const CHIPS: { value: ContentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "video", label: "Videos" },
  { value: "tweet", label: "Tweets" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "podcast", label: "Podcasts" },
  { value: "document", label: "Docs" },
];

const makeOptimisticNote = (data: CreateNotePayload): Note => ({
  _id: `temp-${crypto.randomUUID()}`,
  title: data.title,
  content: data.link,
  createdAt: new Date().toISOString(),
});

export const Dashboard = () => {
  const [isModalOpen, setModalOpen] = useState(false);
  const { refresh: refreshBilling } = useBilling();
  const [isShareModalOpen, setShareModalOpen] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  // Both start true: on first paint nothing has been fetched yet, so the
  // library is unknown — not empty. Showing "Nothing here yet" before the
  // request lands would tell a user with 200 saves that they have none.
  const [isLoadingNotes, setLoadingNotes] = useState(true);
  const [isLoadingSidebar, setLoadingSidebar] = useState(true);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [activeFilter, setActiveFilter] = useState<ContentFilter>("all");
  // The sidebar links here from other screens (Settings) with a filter in the
  // query string, so the first render already honours it.
  const initialFilter = () => new URLSearchParams(window.location.search);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    () => initialFilter().get("collection"),
  );
  const [activeTag, setActiveTag] = useState<string | null>(() =>
    initialFilter().get("tag"),
  );
  const [query, setQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("recent");
  const [viewMode, setViewMode] = useState<ViewMode>(readDefaultView);
  const searchRef = useRef<HTMLInputElement>(null);
  const { getToken } = useAuth();
  const { user } = useUser();
  const { open: openSettings } = useSettingsDialog();

  // Ensure email preferences exist for this user
  useEmailSync();

  // Floats the onboarding card over the dashboard until it's done or skipped.
  const {
    status: onboardingStatus,
    markComplete: markOnboarded,
    tourStatus,
    markTourComplete,
  } = useOnboardingStatus();
  const [tourTrigger, setTourTrigger] = useState(false);

  const [isSidebarHidden, setSidebarHidden] = useState(readSidebarHidden);
  const toggleSidebar = () => {
    setSidebarHidden(!isSidebarHidden);
    writeSidebarHidden(!isSidebarHidden);
  };

  // Tags aren't stored yet, so every note counts as unsorted.
  const inboxCount = useMemo(
    () => notes.filter((note) => !note.tags?.length).length,
    [notes],
  );

  const visibleNotes = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const matched = notes.filter((note) => {
      if (activeFilter === "inbox" && note.tags?.length) return false;
      if (activeCollectionId && note.collectionId !== activeCollectionId) return false;
      if (activeTag && !note.tags?.includes(activeTag)) return false;
      if (
        activeFilter !== "all" &&
        activeFilter !== "inbox" &&
        getContentType(note.content) !== activeFilter
      ) {
        return false;
      }
      if (!needle) return true;
      return (
        note.title.toLowerCase().includes(needle) ||
        note.content?.toLowerCase().includes(needle) ||
        note.tags?.some((tag) => tag.toLowerCase().includes(needle))
      );
    });

    return matched.sort((a, b) => {
      if (sortOrder === "title") return a.title.localeCompare(b.title);
      const delta =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortOrder === "oldest" ? delta : -delta;
    });
  }, [notes, activeFilter, activeCollectionId, activeTag, query, sortOrder]);

  // The folder always holds the newest saves, whatever order the grid is in.
  const latestVisible = useMemo(
    () =>
      [...visibleNotes]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 3),
    [visibleNotes],
  );

  // ⌘K / Ctrl-K jumps to search.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const getData = useCallback(async () => {
    try {
      const token = await getToken();
      const posts = await axios.get(`${API_URL}/notes`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        withCredentials: true,
      });
      setNotes(posts.data.post || []);
    } catch (error) {
      console.error("Error fetching notes:", error);
    } finally {
      setLoadingNotes(false);
    }
  }, [getToken]);

  // Collections and tags are derived server-side, so they refresh together
  // whenever a note's tags or filing change.
  const getSidebarData = useCallback(async () => {
    try {
      const token = await getToken();
      const [nextCollections, nextTags] = await Promise.all([
        fetchCollections(token),
        fetchTags(token),
      ]);
      setCollections(nextCollections);
      setTags(nextTags);
    } catch (error) {
      console.error("Error fetching collections and tags:", error);
    } finally {
      setLoadingSidebar(false);
    }
  }, [getToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getData();
  }, [getData]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getSidebarData();
  }, [getSidebarData]);

  const createNote = async (data: CreateNotePayload): Promise<string | void> => {
    const optimisticNote = makeOptimisticNote(data);
    setNotes((prev) => [optimisticNote, ...prev]);

    try {
      const token = await getToken();
      await axios.post(`${API_URL}/notes/create-note`, {
        title: data.title,
        link: data.link,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        withCredentials: true,
      });
      void refreshBilling();
    } catch (error) {
      setNotes((prev) => prev.filter((note) => note._id !== optimisticNote._id));
      console.error("Error creating note:", error);
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        const msg = error.response.data?.msg;
        return typeof msg === "string"
          ? msg
          : "The free plan includes 50 saves. Deleting a save does not give one back.";
      }
      return "Could not save that. Try again.";
    }
  };

  const deleteNote = async (id: string) => {
    const previousNotes = notes;
    setNotes((prev) => prev.filter((note) => note._id !== id));

    try {
      const token = await getToken();
      await axios.delete(`${API_URL}/notes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        withCredentials: true,
      });
    } catch (error) {
      setNotes(previousNotes);
      console.error("Error deleting note:", error);
    }
  };

  /** Optimistic note update, rolled back and re-synced if the request fails. */
  const updateNote = async (id: string, patch: NotePatch) => {
    const previousNotes = notes;
    setNotes((prev) =>
      prev.map((note) => (note._id === id ? { ...note, ...patch } : note)),
    );

    try {
      const token = await getToken();
      await patchNote(token, id, patch);
      await getSidebarData();
    } catch (error) {
      setNotes(previousNotes);
      console.error("Error updating note:", error);
    }
  };

  const addCollection = async (name: string) => {
    try {
      const token = await getToken();
      await createCollection(token, name);
      await getSidebarData();
    } catch (error) {
      console.error("Error creating collection:", error);
    }
  };

  const removeCollection = async (id: string) => {
    const previousNotes = notes;
    // Deleting a collection never deletes its notes; they fall back to Inbox.
    setNotes((prev) =>
      prev.map((note) =>
        note.collectionId === id ? { ...note, collectionId: null } : note,
      ),
    );
    if (activeCollectionId === id) setActiveCollectionId(null);

    try {
      const token = await getToken();
      await deleteCollectionRequest(token, id);
      await getSidebarData();
    } catch (error) {
      setNotes(previousNotes);
      console.error("Error deleting collection:", error);
    }
  };

  const SyncUser = useCallback(async () => {
    if (!user) return;
    try {
      const token = await getToken();
      await axios.post(`${API_URL}/user/sync`, {
        username: user?.username || user?.firstName || user?.emailAddresses[0]?.emailAddress?.split('@')[0] || "User",
        email: user?.emailAddresses[0]?.emailAddress,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error("Error syncing user:", error);
    }
  }, [user, getToken]);

  useEffect(() => {
    SyncUser();
  }, [SyncUser]);

  const hasNarrowing =
    !!query.trim() || activeFilter !== "all" || !!activeCollectionId || !!activeTag;

  const clearFilters = () => {
    setQuery("");
    setActiveFilter("all");
    setActiveCollectionId(null);
    setActiveTag(null);
  };

  // The panel always names what the grid below is showing.
  const viewTitle = activeCollectionId
    ? collections.find((c) => c._id === activeCollectionId)?.name ?? "Collection"
    : activeTag
      ? `#${activeTag}`
      : activeFilter === "inbox"
        ? "Inbox"
        : activeFilter === "all"
          ? "Your library"
          : CHIPS.find((chip) => chip.value === activeFilter)?.label ?? "Your library";

  const saveCount = `${visibleNotes.length} ${visibleNotes.length === 1 ? "save" : "saves"}`;
  const viewSummary = isLoadingNotes
    ? "Opening your folder…"
    : query.trim()
      ? `${saveCount} matching “${query.trim()}”`
      : activeFilter === "inbox"
        ? `${saveCount} waiting for a tag`
        : saveCount;

  const cycleSort = () =>
    setSortOrder(
      (prev) => SORT_CYCLE[(SORT_CYCLE.indexOf(prev) + 1) % SORT_CYCLE.length],
    );

  return (
    <TourProvider autoStart={tourTrigger} onComplete={markTourComplete}>
    <div className="db-app relative flex min-h-screen bg-bg pb-28 md:pb-0">
      <div className="hidden md:block">
        <Sidebar
          activeFilter={activeFilter}
          onFilterChange={(filter) => {
            setActiveFilter(filter);
            setActiveCollectionId(null);
            setActiveTag(null);
          }}
          inboxCount={inboxCount}
          savedCount={notes.length}
          collections={collections}
          tags={tags}
          isLoading={isLoadingSidebar}
          activeCollectionId={activeCollectionId}
          activeTag={activeTag}
          onSelectCollection={(id) => {
            setActiveCollectionId(id);
            setActiveFilter("all");
          }}
          onSelectTag={(tag) => {
            setActiveTag(tag);
            setActiveFilter("all");
          }}
          onCreateCollection={addCollection}
          onDeleteCollection={removeCollection}
          isHidden={isSidebarHidden}
          onToggleHidden={toggleSidebar}
        />
      </div>

      <CreateModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(data) => {
          createNote(data);
          SyncUser();
          setModalOpen(false);
        }}
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setShareModalOpen(false)}
        itemCount={notes.length}
        notes={notes}
        collections={collections}
        tags={tags}
        activeCollectionId={activeCollectionId}
        activeTag={activeTag}
      />

      {onboardingStatus === "needed" && (
        <OnboardingModal
          onDone={() => {
            markOnboarded();
            // Topics become collections, so the sidebar needs a refresh.
            getSidebarData();
            if (tourStatus === "needed") {
              // Half the tour points into the sidebar.
              setSidebarHidden(false);
              setTourTrigger(true);
            }
          }}
        />
      )}

      {/* Content */}
      <main
        className={`w-full min-w-0 flex-1 p-3 transition-[margin] duration-300 ease-out motion-reduce:transition-none md:pb-10 ${
          isSidebarHidden ? "md:ml-[72px]" : "md:ml-[268px]"
        }`}
      >
        {/* Mobile Header (Hidden on Desktop) */}
        <div className="mb-3 flex items-center justify-between px-1 md:hidden">
          <div className="flex items-center gap-2.5">
            <img src={LOGO} alt="" className="h-9 w-9" />
            <span className="font-display text-lg font-semibold tracking-[-0.03em] text-fg">
              Brain Expo
            </span>
          </div>
          <button
            type="button"
            data-tour-id="dashboard-settings-mobile"
            onClick={() => openSettings("account")}
            title="Settings"
            aria-label="Settings"
            className="grid h-11 w-11 place-items-center rounded-[14px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg cursor-pointer"
          >
            <LuSettings size={19} />
          </button>
        </div>

        <ExtensionBanner />

        {/* Library panel: where you are, and the latest saves */}
        <header className="db-panel">
          <div className="db-flutes" aria-hidden />
          <div className="relative p-5 md:px-8 md:py-7">
            <div className="flex min-h-20 items-end justify-between gap-6 md:min-h-[104px]">
              <div className="min-w-0">
                <h1 className="truncate pb-1 font-display text-[34px] font-medium leading-[1.1] tracking-[-0.045em] md:text-[46px]">
                  {viewTitle}
                </h1>
                <p className="db-sub mt-1 truncate text-[15px]" aria-live="polite">
                  {viewSummary}
                </p>
              </div>

              {/* The reader's latest saves, sitting in the folder. */}
              {(isLoadingNotes || visibleNotes.length > 0) && (
                <div className="-mb-20 -mt-3 mr-2 hidden shrink-0 md:block">
                  <FolderArt items={latestVisible} scale={0.76} />
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Search + primary action, on their own row under the panel */}
        <div className="mt-3 flex items-center gap-2.5">
          <div
            className="db-search relative min-w-0 flex-1 rounded-[14px] border border-line bg-card text-fg shadow-soft transition-colors hover:border-line-strong"
            data-tour-id="dashboard-search"
          >
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle">
              <LuSearch size={18} />
            </span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, notes, tags"
              aria-label="Search titles, notes, tags"
              className="h-12 w-full rounded-[14px] bg-transparent pl-12 pr-4 text-[15px] outline-none placeholder:text-fg-subtle sm:pr-14"
            />
            {!query && (
              <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 font-sans text-xs font-medium text-fg-subtle sm:block">
                ⌘K
              </kbd>
            )}
          </div>

          <button
            type="button"
            data-tour-id="dashboard-add"
            onClick={() => setModalOpen(true)}
            className="btn-indigo hidden h-12 shrink-0 items-center gap-2 px-5 text-[15px] md:flex"
          >
            <LuPlus size={18} />
            Add
          </button>
          <button
            type="button"
            data-tour-id="dashboard-share"
            onClick={() => setShareModalOpen(true)}
            title="Share brain"
            aria-label="Share brain"
            className="hidden h-12 w-12 shrink-0 place-items-center rounded-[14px] border border-line bg-card text-fg-muted shadow-soft transition-colors hover:border-line-strong hover:text-fg md:grid cursor-pointer"
          >
            <LuShare2 size={18} />
          </button>
        </div>

        {/* Filter chips + sort / view */}
        <div className="my-4 flex items-center justify-between gap-3 md:my-5">
          <div className="scrollbar-hide -my-1 flex min-w-0 gap-2 overflow-x-auto p-1" data-tour-id="dashboard-filters">
            {CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                aria-pressed={activeFilter === chip.value}
                onClick={() => setActiveFilter(chip.value)}
                className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer ${
                  activeFilter === chip.value
                    ? "db-chip-on"
                    : "border-line bg-card text-fg-muted hover:border-line-strong hover:text-fg"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1" data-tour-id="dashboard-view-toggle">
            <button
              type="button"
              onClick={cycleSort}
              title="Change sort order"
              aria-label={`Sort order: ${SORT_LABELS[sortOrder]}`}
              className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg cursor-pointer"
            >
              <LuArrowUpDown size={15} />
              <span className="hidden sm:inline">{SORT_LABELS[sortOrder]}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              title={`Switch to ${viewMode === "grid" ? "list" : "grid"} view`}
              aria-label={`Switch to ${viewMode === "grid" ? "list" : "grid"} view`}
              className="grid h-9 w-9 place-items-center rounded-xl text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg cursor-pointer"
            >
              {viewMode === "grid" ? <LuLayoutGrid size={17} /> : <LuList size={17} />}
            </button>
          </div>
        </div>

        {/* Active collection / tag filter */}
        {(activeCollectionId || activeTag) && (
          <div className="mb-4 flex">
            <button
              type="button"
              onClick={() => {
                setActiveCollectionId(null);
                setActiveTag(null);
              }}
              className="flex h-8 items-center gap-1.5 rounded-full bg-tag pl-3 pr-2 text-xs font-medium text-tag-fg cursor-pointer"
            >
              {[
                activeCollectionId &&
                  collections.find((c) => c._id === activeCollectionId)?.name,
                activeTag && `#${activeTag}`,
              ]
                .filter(Boolean)
                .join(" + ")}
              <LuX size={14} aria-hidden />
              <span className="sr-only">Clear filter</span>
            </button>
          </div>
        )}

        {/* Cards */}
        {isLoadingNotes ? (
          <NotesSkeleton viewMode={viewMode} />
        ) : visibleNotes.length === 0 ? (
          <div
            data-tour-id="dashboard-cards"
            className="flex flex-col items-center rounded-[26px] border border-line bg-card px-6 pb-14 pt-10 text-center"
          >
            <FolderArt scale={0.62} />
            <p className="mt-6 font-display text-2xl font-medium tracking-[-0.035em] text-fg">
              {query.trim() ? `No matches for “${query.trim()}”` : "Nothing here yet"}
            </p>
            <p className="mt-1.5 max-w-sm text-[15px] text-fg-muted">
              {query.trim()
                ? "Try a different search or clear the filter."
                : hasNarrowing
                  ? "No saves match this view."
                  : "Save a link and it will show up here."}
            </p>
            {hasNarrowing ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 h-11 rounded-[14px] border border-line-strong px-5 text-sm font-medium text-fg transition-colors hover:bg-surface-hover cursor-pointer"
              >
                Show everything
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn-indigo mt-6 h-11 px-5 text-sm"
              >
                Save a link
              </button>
            )}
          </div>
        ) : (
          <div
            data-tour-id="dashboard-cards"
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                : "flex flex-col gap-3"
            }
          >
            {visibleNotes.map((note) => (
              <Card
                key={note._id}
                layout={viewMode}
                title={note.title}
                type={getContentType(note.content)}
                content={note.content}
                note={note.note}
                tags={note.tags ?? []}
                createdAt={note.createdAt}
                addedDate={new Date(note.createdAt).toLocaleDateString()}
                collections={collections}
                collectionId={note.collectionId ?? null}
                onTagsChange={(next) => updateNote(note._id, { tags: next })}
                onCollectionChange={(next) =>
                  updateNote(note._id, { collectionId: next })
                }
                onDelete={() => deleteNote(note._id)}
                onShare={() => {
                  if (!note.content) return;
                  navigator.clipboard.writeText(note.content);
                }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Floating Action Button (FAB for Mobile) */}
      <button
        data-tour-id="dashboard-fab"
        onClick={() => setModalOpen(true)}
        aria-label="Add content"
        className="btn-indigo fixed bottom-24 right-4 z-40 grid h-14 w-14 place-items-center md:hidden"
      >
        <LuPlus size={24} />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav
        data-tour-id="dashboard-bottom-nav"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-[20px] border border-line bg-card/90 p-1.5 shadow-float backdrop-blur-lg md:hidden"
      >
        {[
          { value: "all" as const, label: "All", icon: <LuLayers size={19} /> },
          { value: "inbox" as const, label: "Inbox", icon: <LuInbox size={19} /> },
          { value: "video" as const, label: "Videos", icon: <LuPlay size={19} /> },
          { value: "document" as const, label: "Docs", icon: <LuFileText size={19} /> },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={activeFilter === item.value}
            onClick={() => setActiveFilter(item.value)}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[14px] py-2 transition-colors cursor-pointer ${
              activeFilter === item.value
                ? "bg-tag text-tag-fg"
                : "text-fg-subtle"
            }`}
          >
            {item.icon}
            <span className="text-[11px] font-medium">{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShareModalOpen(true)}
          className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[14px] py-2 text-fg-subtle transition-colors cursor-pointer"
        >
          <LuShare2 size={19} />
          <span className="text-[11px] font-medium">Share</span>
        </button>
      </nav>
    </div>
    </TourProvider>
  );
};
