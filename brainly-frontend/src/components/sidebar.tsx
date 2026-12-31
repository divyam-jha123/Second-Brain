import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LuArrowLeft,
  LuFolder,
  LuInbox,
  LuLayers,
  LuPlus,
  LuTrash2,
} from "react-icons/lu";
import { LOGO } from "./landing/assets";
import { AccountMenu } from "./AccountMenu";
import { CollectionsSkeleton, TagsSkeleton } from "./skeletons";
import type { Collection, Tag } from "../lib/api";

export type ContentFilter =
  | "all"
  | "inbox"
  | "tweet"
  | "video"
  | "document"
  | "linkedin"
  | "podcast"
  | "settings";

interface SidebarProps {
  activeFilter?: ContentFilter;
  onFilterChange?: (filter: ContentFilter) => void;
  /** Notes with no tags yet — the number shown on the Inbox badge. */
  inboxCount?: number;
  /** Total saves — fallback usage figure before billing has loaded. */
  savedCount?: number;
  collections?: Collection[];
  tags?: Tag[];
  /** Collections and tags are still in flight; show placeholders, not "none". */
  isLoading?: boolean;
  activeCollectionId?: string | null;
  activeTag?: string | null;
  onSelectCollection?: (id: string | null) => void;
  onSelectTag?: (tag: string | null) => void;
  onCreateCollection?: (name: string) => void;
  onDeleteCollection?: (id: string) => void;
  /** Slid off screen. Only the logo button stays, to bring it back. */
  isHidden?: boolean;
  onToggleHidden?: () => void;
}

const NavItem = ({
  icon,
  label,
  isActive,
  badge,
  onClick,
  onDelete,
  tourId,
}: {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  badge?: number;
  onClick?: () => void;
  onDelete?: () => void;
  tourId?: string;
}) => (
  <div className="group/item relative flex items-center" data-tour-id={tourId}>
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
        isActive
          ? "bg-tag text-tag-fg"
          : "text-fg-muted hover:bg-surface-hover hover:text-fg"
      }`}
    >
      <span className="shrink-0 text-base">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
            onDelete
              ? `${isActive ? "text-tag-fg" : "text-fg-subtle"} group-hover/item:opacity-0 group-focus-within/item:opacity-0`
              : "bg-accent-soft text-accent-soft-fg"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
    {onDelete && (
      <button
        type="button"
        onClick={onDelete}
        title={`Delete ${label}`}
        aria-label={`Delete ${label}`}
        className="absolute right-2 rounded-lg p-1.5 text-fg-subtle opacity-0 transition-opacity hover:text-danger focus-visible:opacity-100 group-hover/item:opacity-100 group-focus-within/item:opacity-100 cursor-pointer"
      >
        <LuTrash2 size={13} />
      </button>
    )}
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="px-3 pb-1.5 pt-6 text-[13px] font-medium text-fg-subtle">
    {children}
  </p>
);

export const Sidebar = ({
  activeFilter = "all",
  onFilterChange,
  inboxCount = 0,
  savedCount,
  collections = [],
  tags = [],
  isLoading = false,
  activeCollectionId = null,
  activeTag = null,
  onSelectCollection,
  onSelectTag,
  onCreateCollection,
  onDeleteCollection,
  isHidden = false,
  onToggleHidden,
}: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdding, setIsAdding] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [showAllTags, setShowAllTags] = useState(false);

  const handleClick = (filter: ContentFilter) => {
    if (location.pathname !== "/dashboard") navigate("/dashboard");
    onFilterChange?.(filter);
  };

  const submitNewCollection = () => {
    const name = draftName.trim();
    if (name) onCreateCollection?.(name);
    setDraftName("");
    setIsAdding(false);
  };

  const visibleTags = showAllTags ? tags : tags.slice(0, 6);

  return (
    <>
    {/* Outside the panel, so it holds its place (and keyboard focus) while the
        panel slides away behind it. */}
    <button
      type="button"
      onClick={onToggleHidden}
      aria-expanded={!isHidden}
      aria-controls="library-sidebar"
      aria-label={isHidden ? "Show sidebar" : "Hide sidebar"}
      title={isHidden ? "Show sidebar" : "Hide sidebar"}
      className={`db-logo-toggle ${isHidden ? "db-logo-toggle-hidden" : ""}`}
    >
      <img src={LOGO} alt="" />
      <LuArrowLeft size={20} strokeWidth={2.5} aria-hidden />
    </button>

    <aside
      id="library-sidebar"
      inert={isHidden}
      className={`fixed inset-y-3 left-3 flex w-[244px] flex-col rounded-[26px] border border-line bg-card shadow-soft transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none ${
        isHidden ? "-translate-x-[calc(100%+24px)] opacity-0" : ""
      }`}
    >
      <button
        type="button"
        data-tour-id="sidebar-home"
        className="ml-[60px] flex h-9 items-center self-start mt-5 mb-4 rounded-lg text-left cursor-pointer"
        onClick={() => handleClick("all")}
      >
        <span className="font-display text-[19px] font-semibold tracking-[-0.03em] text-fg">
          Brain Expo
        </span>
      </button>

      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        <nav className="flex flex-col gap-0.5">
          <NavItem
            tourId="sidebar-all"
            icon={<LuLayers />}
            label="All"
            isActive={activeFilter === "all" && !activeCollectionId && !activeTag}
            onClick={() => handleClick("all")}
          />
          <NavItem
            tourId="sidebar-inbox"
            icon={<LuInbox />}
            label="Inbox"
            badge={inboxCount}
            isActive={activeFilter === "inbox"}
            onClick={() => handleClick("inbox")}
          />
        </nav>

        <SectionLabel>Collections</SectionLabel>
        <div className="flex flex-col gap-0.5" data-tour-id="sidebar-collections">
          {isLoading && collections.length === 0 && <CollectionsSkeleton />}

          {collections.map((collection) => (
            <NavItem
              key={collection._id}
              icon={<LuFolder />}
              label={collection.name}
              badge={collection.count}
              isActive={activeCollectionId === collection._id}
              onClick={() =>
                onSelectCollection?.(
                  activeCollectionId === collection._id ? null : collection._id,
                )
              }
              onDelete={() => onDeleteCollection?.(collection._id)}
            />
          ))}

          {isAdding ? (
            <input
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={submitNewCollection}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitNewCollection();
                if (e.key === "Escape") {
                  setDraftName("");
                  setIsAdding(false);
                }
              }}
              placeholder="Collection name"
              aria-label="New collection name"
              className="rounded-xl border border-line bg-card px-3 py-2 text-sm text-fg placeholder:text-fg-subtle outline-none focus:border-accent"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg cursor-pointer"
            >
              <span className="shrink-0 text-base">
                <LuPlus />
              </span>
              <span>New collection</span>
            </button>
          )}
        </div>

        <SectionLabel>Tags</SectionLabel>
        <div className="flex flex-wrap gap-1.5 px-3" data-tour-id="sidebar-tags">
          {isLoading && tags.length === 0 ? (
            <TagsSkeleton />
          ) : tags.length === 0 ? (
            <p className="text-xs text-fg-subtle">No tags yet</p>
          ) : (
            <>
              {visibleTags.map((tag) => (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() =>
                    onSelectTag?.(activeTag === tag.name ? null : tag.name)
                  }
                  title={`${tag.count} ${tag.count === 1 ? "note" : "notes"}`}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeTag === tag.name
                      ? "border-transparent bg-tag text-tag-fg"
                      : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
                  }`}
                >
                  {tag.name}
                </button>
              ))}
              {tags.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllTags(!showAllTags)}
                  className="px-1 py-1 text-xs text-fg-subtle underline-offset-2 hover:underline cursor-pointer"
                >
                  {showAllTags ? "show less" : "see all"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div data-tour-id="sidebar-account">
        <AccountMenu savedCount={savedCount} />
      </div>
    </aside>
    </>
  );
};
