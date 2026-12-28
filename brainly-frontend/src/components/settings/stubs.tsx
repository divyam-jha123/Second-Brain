import {
  ComingSoon,
  SettingsHeader,
} from "./primitives";

/** Every stub can hand the reader to the announcements toggle. */
type StubProps = { onNotify?: () => void };

export const DataSettings = ({ onNotify }: StubProps) => (
  <>
    <SettingsHeader
      title="Data"
      description="Export everything you've saved, or take it elsewhere."
    />
    <ComingSoon
      summary="Your saves are yours. This section will let you get all of them out, in a format something else can read."
      planned={[
        "Export every save as JSON or CSV, tags and collections included",
        "Import from Pocket, Raindrop and browser bookmarks",
        "Download a one-off archive of everything",
      ]}
      onNotify={onNotify}
    />
  </>
);

