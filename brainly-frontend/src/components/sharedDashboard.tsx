import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Card } from "./card";
import { API_URL } from "../config";
import { FolderArt } from "./FolderArt";
import { LOGO } from "./landing/assets";
import { Loader } from "../icons/loader";
import {type Note} from "./dashboard";
import { getContentType } from "../lib/notes";

export const SharedDashboard = () => {
  const { hash } = useParams<{ hash: string }>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSharedContent = async () => {
      try {
        const response = await axios.get(`${API_URL}/notes/api/share/${hash}`, {
          withCredentials: true,
        });
        setNotes(response.data.content || []);
      } catch (err: unknown) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError("This shared brain link is invalid or has been removed.");
        } else {
          setError("Something went wrong. Please try again later.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSharedContent();
  }, [hash]);

  if (loading) {
    return (
      <Loader />
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg">
        <div className="flex flex-col items-center text-center gap-4 max-w-md mx-auto p-8">
          <FolderArt scale={0.62} />
          <h1 className="mt-2 font-display text-3xl font-medium tracking-[-0.045em] text-fg">This link isn’t working</h1>
          <p className="text-fg-muted">{error}</p>
          <a
            href="/"
            className="btn-indigo inline-block px-5 py-3"
          >
            Go to Brain Expo
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="db-app min-h-screen bg-bg">
      <div className="mx-auto max-w-[1400px] p-3 pb-12">
        <header className="db-panel mb-5">
          <div className="db-flutes" aria-hidden />
          <div className="relative flex min-h-[212px] items-end justify-between gap-10 p-5 md:p-8">
            <div className="flex min-w-0 flex-1 flex-col self-stretch">
              <a href="/" className="flex items-center gap-2.5 self-start">
                <img src={LOGO} alt="" className="h-9 w-9" />
                <span className="font-display text-[19px] font-semibold tracking-[-0.03em]">
                  Brain Expo
                </span>
              </a>
              <h1 className="mt-auto pt-8 font-display text-[34px] font-medium leading-[1.1] tracking-[-0.045em] md:text-[46px]">
                Shared Brain
              </h1>
              <p className="db-sub mt-1 text-[15px]">
                {notes.length} {notes.length === 1 ? "item" : "items"}
              </p>
            </div>
            {notes.length > 0 && (
              <div className="-mb-14 -mt-4 mr-2 hidden shrink-0 md:block">
                <FolderArt items={notes} scale={0.9} />
              </div>
            )}
          </div>
        </header>

        {notes.length === 0 ? (
          <div className="flex flex-col items-center rounded-[26px] border border-line bg-card px-6 pb-14 pt-10 text-center">
            <FolderArt scale={0.62} />
            <p className="mt-6 font-display text-2xl font-medium tracking-[-0.035em] text-fg">
              No content shared yet
            </p>
            <p className="mt-1.5 text-[15px] text-fg-muted">This brain is empty.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {notes.map((note) => (
              <Card
                key={note._id}
                title={note.title}
                type={getContentType(note.content)}
                content={note.content}
                tags={note.tags ?? []}
                createdAt={note.createdAt}
                addedDate={new Date(note.createdAt).toLocaleDateString()}
                readOnly
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
