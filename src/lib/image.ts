/** Image URLs are templates: "{w}" stands for a rendition width. */
export const IMAGE_WIDTHS = [480, 960, 1600];
/** Bumped when the starter pictures are made again, because browsers keep /media files for a month. */
const MEDIA_VERSION = "?v=2";
export const src = (url: string, width = 960) => url.replace("{w}", String(width)) + (url.startsWith("/media/") ? MEDIA_VERSION : "");
export const srcSet = (url: string) => (url.includes("{w}") ? IMAGE_WIDTHS.map((w) => `${src(url, w)} ${w}w`).join(", ") : undefined);
/** Only our own paths and https images may be saved from the admin. */
export const SAFE_IMAGE = /^(\/(?!\/)[\w\-./{}]*|https:\/\/[\w\-./{}:%]+)$/;
