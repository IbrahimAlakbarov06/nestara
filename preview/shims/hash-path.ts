// Maps app paths <-> plain hash names so the single-file preview can route
// inside sandboxed iframes (only "#name" hashes are allowed there).
//   "/"                        <-> ""  (start view)
//   "/explore"                 <-> "#explore"
//   "/profile/aylin-karimova"  <-> "#profile-aylin-karimova"
export function pathToHash(path: string) {
  const clean = path.split("?")[0].replace(/\/+$/, "");
  if (!clean || clean === "/") return "#home";
  return "#" + clean.replace(/^\//, "").replace(/\//g, "-");
}

export function hashToPath(hash: string) {
  const h = hash.replace(/^#/, "");
  if (!h || h === "home") return "/";
  if (h.startsWith("profile-")) return "/profile/" + h.slice("profile-".length);
  return "/" + h;
}
