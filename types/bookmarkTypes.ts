export interface bookmarkCreate {
  url: string;
  title: string;
  user_id?: string;
}

export interface bookmarkUpdate {
  title: string;
  url: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  user_id: string;
  created_at?: string;
  updated_at?:string
}
