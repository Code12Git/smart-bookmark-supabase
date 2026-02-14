// lib/client-actions/bookmark-actions.ts
import { getAllBookmarks as serverGetAllBookmarks, createBookmark as serverCreateBookmark, deleteBookmark as serverDeleteBookmark, editBookmark as serverEditBookmark } from '@/app/actions/bookmark';
import { bookmarkCreate, bookmarkUpdate } from '@/types/bookmarkTypes';
import toast from 'react-hot-toast';

export async function createBookmark(data: bookmarkCreate) {
  const loadingToast = toast.loading("Creating bookmark...");
  
  try {
    // Call server action
    const res = await serverCreateBookmark(data);
    
    // Dismiss loading toast
    toast.dismiss(loadingToast);
    
    // Handle response
    if (res.success) {
      toast.success(res.message || "Bookmark created successfully!");
      return { success: true, data: res.data };
    } else {
      switch (res.statusCode) {
        case 409:
          toast.error("This URL is already bookmarked!");
            return;
        case 400:
          toast.error( (res.error || "Invalid data"));
          return;
          case 500:
          toast.error("Server error. Please try again later.");
          return;
          default:
          toast.error(res.error || "Something went wrong");
      }
      
      throw new Error(res.error || "Failed to create bookmark");
    }
    
  } catch (err) {
    toast.dismiss(loadingToast);
    console.error("Create bookmark error:", err);
    
    if (err instanceof Error && !err.message.includes("Failed to create")) {
      toast.error("Something went wrong. Please try again.");
    }
    
    throw err;
  }
}

export async function getBookmarkData() {
    try {
      const res = await serverGetAllBookmarks();
  
      if (res.success) {
        return { success: true, data: res.data || [], isEmpty: !res.data || res.data.length === 0 };
      } else {
        const errorMessage =
          res.statusCode === 401
            ? "Please sign in to view your bookmarks."
            : res.statusCode === 500
              ? "Failed to load bookmarks. Please refresh the page."
              : res.error || "Failed to load bookmarks";

        toast.error(errorMessage);

        return { success: false, error: res.error, data: [] };
      }
  
    } catch (err) {
      console.error("Get bookmarks error:", err);
      toast.error("Failed to load bookmarks");
      
      return { success: false, error: "Failed to load bookmarks", data: [] };
    }
}


export async function editBookmark(id: string, data: bookmarkUpdate) {
  const loadingToast = toast.loading("Updating bookmark...");

  try {
    const res = await serverEditBookmark(id, data);
    toast.dismiss(loadingToast);

    if (res.success) {
      toast.success(res.message || "Bookmark updated successfully!");
      return { success: true, data: res.data };
    } else {
      switch (res.statusCode) {
        case 409:
          toast.error("This URL is already bookmarked!");
          return { success: false };
        case 404:
          toast.error("Bookmark not found.");
          return { success: false };
        case 400:
          toast.error(res.error || "Invalid data");
          return { success: false };
        case 500:
          toast.error("Server error. Please try again later.");
          return { success: false };
        default:
          toast.error(res.error || "Something went wrong");
      }
      return { success: false };
    }
  } catch (err) {
    toast.dismiss(loadingToast);
    console.error("Edit bookmark error:", err);
    if (err instanceof Error) {
      toast.error("Something went wrong. Please try again.");
    }
    return { success: false };
  }
}

export async function deleteBookmark(id: string) {
    const loadingToast = toast.loading("Deleting bookmark..."); 
    
    try {
      const res = await serverDeleteBookmark(id);
      toast.dismiss(loadingToast);
      
       if (res.success) {
        toast.success(res.message || "Bookmark deleted successfully!");
        return { success: true };
      } else {
        toast.error(res.error || "Failed to delete bookmark");
        throw new Error(res.error || "Failed to delete bookmark");
      }
      
    } catch (err) {
      toast.dismiss(loadingToast);
      console.error("Delete bookmark error:", err);  
      if (err instanceof Error && !err.message.includes("Failed to delete")) {
        toast.error("Something went wrong. Please try again.");
      }
      return { success: false, error: "Failed to delete bookmarks", data: [] };
    }
}
