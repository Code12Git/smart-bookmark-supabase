"use client";

import { Bookmark, bookmarkCreate } from "@/types/bookmarkTypes";
import { ChangeEvent, MouseEvent, useEffect, useRef, useState } from "react";
import type { Session } from "next-auth";
import toast from "react-hot-toast";
import { createBookmark, deleteBookmark, editBookmark, getBookmarkData } from "@/helpers/bookmarkApiClient";
import { supabase } from "@/lib/supabase";

type Props = { session: Session };

export default function BookmarksUI({ session }: Props) {
  const userId = (session?.user as { id?: string })?.id;
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [editFormData, setEditFormData] = useState({ title: "", url: "" });
  const [bookmarkData, setBookmarkData] = useState<bookmarkCreate>({
    url: "",
    title: "",
  });
  const [bookmarkRecords, setBookmarkRecords] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const BOOKMARKS_SYNC_CHANNEL = "bookmarks-sync";

  const fetchBookmarkData = async () => {
    setLoading(true);
    setError(false);
    const res = await getBookmarkData();
    if (res.success) {
      setBookmarkRecords(res.data || []);
    } else {
      setError(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBookmarkData();
  }, []);

  useEffect(() => {
    const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(BOOKMARKS_SYNC_CHANNEL) : null;
    if (!bc) return;
    const onMessage = () => fetchBookmarkData();
    bc.addEventListener("message", onMessage);
    return () => {
      bc.removeEventListener("message", onMessage);
      bc.close();
    };
  }, []);

  useEffect(() => {
    if (!userId) return;

    const filter = `user_id=eq.${userId}`;

    const channel = supabase
      .channel(`bookmarks:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bookmarks",
          filter,
        },
        (payload: { new: Bookmark }) => {
          setBookmarkRecords((prev) => [payload.new, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookmarks",
          filter,
        },
        (payload: { new: Bookmark }) => {
          const updated = payload.new;
          setBookmarkRecords((prev) =>
            prev.map((b) => (b.id === updated.id ? updated : b))
          );
          setEditingBookmark((current) =>
            current?.id === updated.id ? updated : current
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "bookmarks",
        },
        (payload: { old: { id?: string } }) => {
          const id = payload.old?.id;
          if (id) {
            setBookmarkRecords((prev) => prev.filter((b) => b.id !== id));
            setEditingBookmark((current) => (current?.id === id ? null : current));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [userId]);

  const inputChangeHandler = (e: ChangeEvent<HTMLInputElement>) => {  
    const {name,value} = e.target
    setBookmarkData((prev)=>({...prev,[name]:value}))
  }

  const submitHandler = async (e:MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    const {title,url} = bookmarkData
    if(!title||!url){
      toast.error("Title and url is required!")
      return;
    }
    try {
      const res = await createBookmark({ ...bookmarkData, user_id: userId });
      if (res?.success) {
        setBookmarkData({ title: "", url: "" });
        setShowAddModal(false);
        const newOne = Array.isArray(res.data) && res.data.length ? res.data[0] : null;
        if (newOne) {
          setBookmarkRecords((prev) => [newOne as Bookmark, ...prev]);
        }
        if (typeof BroadcastChannel !== "undefined") {
          new BroadcastChannel(BOOKMARKS_SYNC_CHANNEL).postMessage("refresh");
        }
        return;
      }
    } catch (err) {
      console.log("Err",err)
      throw err;
    }
  }

  const deleteHandler = async (id: string) => {
    try {
      const res = await deleteBookmark(id);
      if (res?.success) {
        setBookmarkRecords((prev) => prev.filter((b) => b.id !== id));
        setEditingBookmark((current) => (current?.id === id ? null : current));
        if (typeof BroadcastChannel !== "undefined") {
          new BroadcastChannel(BOOKMARKS_SYNC_CHANNEL).postMessage("refresh");
        }
      }
    } catch (err) {
      throw err;
    }
  };

  const openEditModal = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setEditFormData({ title: bookmark.title || "", url: bookmark.url || "" });
    setShowEditModal(true);
  };

  const editInputChangeHandler = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const editSubmitHandler = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!editingBookmark) return;
    const { title, url } = editFormData;
    if (!title?.trim() || !url?.trim()) {
      toast.error("Title and URL are required!");
      return;
    }
    try {
      const res = await editBookmark(editingBookmark.id, { title: title.trim(), url: url.trim() });
      if (res?.success) {
        const updated = res.data;
        if (updated) {
          setBookmarkRecords((prev) =>
            prev.map((b) => (b.id === editingBookmark.id ? { ...b, ...updated } : b))
          );
        }
        setShowEditModal(false);
        setEditingBookmark(null);
        setEditFormData({ title: "", url: "" });
        if (typeof BroadcastChannel !== "undefined") {
          new BroadcastChannel(BOOKMARKS_SYNC_CHANNEL).postMessage("refresh");
        }
      }
    } catch (err) {
      throw err;
    }
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingBookmark(null);
    setEditFormData({ title: "", url: "" });
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">Loading bookmarks...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">Failed to load bookmarks</p>
          <button
            onClick={() => fetchBookmarkData()}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-zinc-800 dark:text-zinc-100">
            My Bookmarks
          </h1>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900"
          >
            Add bookmark
          </button>
        </header>

        <ul className="space-y-3">
          {bookmarkRecords?.length ? (
            bookmarkRecords.map((b) => (
              <li
                key={b.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {b.title || "Untitled"}
                    </h2>
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block truncate text-sm text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      {b.url}
                    </a>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={()=>deleteHandler(b.id)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-zinc-700 dark:text-red-400 dark:hover:bg-red-950"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
              <p className="text-zinc-600 dark:text-zinc-400">No records found</p>
            </div>
          )}
        </ul>

        {/* Add bookmark modal */}
        {showAddModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowAddModal(false)}
            onKeyDown={(e) => e.key === "Escape" && setShowAddModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-bookmark-title"
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-800"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="add-bookmark-title" className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Add bookmark
              </h2>
              <form className="mt-4 space-y-4">
                <div>
                  <label htmlFor="add-url" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    URL
                  </label>
                  <input
                    id="add-url"
                    name="url"
                    value={bookmarkData?.url}
                    type="url"
                    onChange={inputChangeHandler}
                    required
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="add-title" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Title
                  </label>
                  <input
                    id="add-title"
                    type="text"
                    name="title"
                    value={bookmarkData?.title}
                    onChange={inputChangeHandler}
                    required
                    placeholder="title"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                  />
                </div>
               
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitHandler}
                    type="button"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit bookmark modal */}
        {showEditModal && editingBookmark && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={closeEditModal}
            onKeyDown={(e) => e.key === "Escape" && closeEditModal()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-bookmark-title"
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-800"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="edit-bookmark-title" className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Edit bookmark
              </h2>
              <form className="mt-4 space-y-4">
                <div>
                  <label htmlFor="edit-url" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    URL
                  </label>
                  <input
                    id="edit-url"
                    name="url"
                    type="url"
                    value={editFormData.url}
                    onChange={editInputChangeHandler}
                    required
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="edit-title" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Title
                  </label>
                  <input
                    id="edit-title"
                    name="title"
                    type="text"
                    value={editFormData.title}
                    onChange={editInputChangeHandler}
                    required
                    placeholder="Title"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={editSubmitHandler}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

       
      </div>
    </div>
  );
}