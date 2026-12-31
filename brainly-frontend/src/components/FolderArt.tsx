import type { CSSProperties } from "react";
import { DocumentIcon } from "../icons/documentIcon";
import { LinkedinIcon } from "../icons/linkedinIcon";
import { PodcastIcon } from "../icons/podcastIcon";
import { TwitterIcon } from "../icons/twitterIcon";
import { VideoIcon } from "../icons/videoIcon";
import { getContentType, getYoutubeThumbnail } from "../lib/notes";
import type { ContentType } from "../lib/notes";

const ICONS: Record<ContentType, React.ReactElement> = {
  video: <VideoIcon size="lg" />,
  tweet: <TwitterIcon size="lg" />,
  linkedin: <LinkedinIcon size="lg" />,
  podcast: <PodcastIcon size="lg" />,
  document: <DocumentIcon size="lg" />,
};

/** Fan angles, front card first, for one, two or three cards. */
const ANGLES = [[4], [9, -9], [2, -15, 18]];

interface FolderArtProps {
  /** Newest first. Only the first three are drawn. */
  items?: { _id: string; content?: string }[];
  scale?: number;
}

/**
 * The Brain Expo folder, holding the reader's own latest saves. Cards are keyed
 * by note, so a new save mounts a new card and that card drops into the pocket.
 */
export const FolderArt = ({ items = [], scale = 1 }: FolderArtProps) => {
  const cards = items.slice(0, 3);
  const angles = ANGLES[cards.length - 1] ?? [];

  // Drawn twice, as on the landing page: sharp above the pocket, and blurred
  // behind its glass. backdrop-filter would leak past the clipped corners.
  const fan = cards.map((item, i) => {
    const type = getContentType(item.content);
    const thumbnail =
      type === "video" ? getYoutubeThumbnail(item.content) : null;
    return (
      <div
        key={item._id}
        className="db-folder-slot"
        style={
          {
            "--angle": `${angles[i]}deg`,
            "--drop-delay": `${(cards.length - 1 - i) * 0.08}s`,
            zIndex: cards.length - i,
          } as CSSProperties
        }
      >
        <div className={`db-folder-card db-folder-${type}`}>
          {thumbnail ? (
            <img src={thumbnail} alt="" />
          ) : (
            <span>{ICONS[type]}</span>
          )}
        </div>
      </div>
    );
  });

  return (
    <div
      aria-hidden
      className="db-folder"
      style={{ "--folder-scale": scale } as CSSProperties}
    >
      <div className="db-folder-art">
        <div className="db-folder-back" />
        {fan}
        <div className="db-folder-pocket" style={{ zIndex: 4 }}>
          <div className="db-folder-blur">{fan}</div>
          <div className="db-folder-tint" />
        </div>
        <svg
          className="db-folder-edge"
          style={{ zIndex: 5 }}
          width="280"
          height="150"
          viewBox="0 0 280 150"
          fill="none"
        >
          <path
            d="M1 119V23Q1 1 23 1H89C101 1 107 4.5 114 13C121 21.5 127 26 139 26H257Q279 26 279 48V119"
            stroke="#fff"
            strokeOpacity=".8"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  );
};
