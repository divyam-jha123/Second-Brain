import { useState } from "react";
import { CrossIcon } from "../icons/crossicon";
import { Button } from "./button";
import { getContentType } from "../lib/notes";
import type { ContentType } from "../lib/notes";

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; link: string }) => void | Promise<void | string>;
}

export const CreateModal = ({ isOpen, onClose, onSubmit }: CreateModalProps) => {
    const [title, setTitle] = useState("");
    const [link, setLink] = useState("");
    const [error, setError] = useState("");

    if (!isOpen) return null;

    const handleSubmit = async () => {
        if (!title.trim()) {
            setError("Title is required");
            return;
        }
        if (!link.trim()) {
            setError("Link is required");
            return;
        }

        setError("");
        const message = await onSubmit({ title: title.trim(), link: link.trim() });
        if (message) {
            setError(message);
            return;
        }

        setTitle("");
        setLink("");
        onClose();
    };

    const handleClose = () => {
        setTitle("");
        setLink("");
        setError("");
        onClose();
    };

    return (
        <div
            className="fixed inset-0 bg-overlay backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn"
            onClick={handleClose}
        >
            {/* Modal */}
            <div
                className="bg-card rounded-[26px] shadow-float w-full max-w-md mx-4 overflow-hidden animate-scaleIn"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-6">
                    <h2 className="font-display text-2xl font-medium tracking-[-0.035em] text-fg">Save something new</h2>
                    <button
                        onClick={handleClose}
                        aria-label="Close"
                        className="p-1.5 text-fg-muted hover:bg-surface-hover rounded-[10px] transition cursor-pointer"
                    >
                        <CrossIcon />
                    </button>
                </div>

                <div className="px-6 py-5 space-y-4">

                    {error && (
                        <div className="bg-danger-soft text-danger px-4 py-2.5 rounded-xl text-sm" role="alert">
                            {error}
                        </div>
                    )}

                    {/* Title Input */}
                    <div>
                        <label htmlFor="save-title" className="block text-sm font-medium text-fg-muted mb-1.5">
                            Title
                        </label>
                        <input
                            id="save-title"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter title..."
                            className="w-full h-12 px-4 bg-surface text-fg placeholder:text-fg-subtle border border-line rounded-[14px] focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition"
                        />
                    </div>

                    {/* Link Input */}
                    <div>
                        <label htmlFor="save-link" className="block text-sm font-medium text-fg-muted mb-1.5">
                            Link
                        </label>
                        <input
                            id="save-link"
                            type="url"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            placeholder="https://example.com"
                            className="w-full h-12 px-4 bg-surface text-fg placeholder:text-fg-subtle border border-line rounded-[14px] focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition"
                        />
                    </div>

                    {/* Content Type Selection */}
                    <div>
                        <p className="text-sm font-medium text-fg-muted mb-2">
                            Detected type
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {(() => {
                                const detected = getContentType(link.trim() || undefined);
                                return TYPE_OPTIONS.map((option) => (
                                    <TypeButton
                                        key={option.type}
                                        label={option.label}
                                        active={detected === option.type}
                                    />
                                ));
                            })()}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 px-6 pb-6">
                    <Button
                        varient="primary"
                        size="md"
                        text="Save to library"
                        onClick={handleSubmit}
                    />
                </div>
            </div>
        </div>
    );
};

const TYPE_OPTIONS: { type: ContentType; label: string }[] = [
    { type: "tweet", label: "Twitter" },
    { type: "video", label: "YouTube" },
    { type: "linkedin", label: "LinkedIn" },
    { type: "podcast", label: "Podcast" },
    { type: "document", label: "Article" },
];

// Helper component for content type buttons
const TypeButton = ({ label, active }: { label: string; active: boolean }) => (
  <span
    className={`px-3 py-1 rounded-full text-[13px] font-medium ${
      active
        ? "bg-tag text-tag-fg"
        : "bg-surface text-fg-subtle"
    }`}
  >
    {label}
  </span>
);
