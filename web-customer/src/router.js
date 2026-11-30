import { useEffect, useState } from "react";

// Router tối giản bằng hash (#/duong-dan) để không cần thêm thư viện và chạy được với mọi máy chủ tĩnh
const read = () => window.location.hash.replace(/^#/, "") || "/";

export function useRoute() {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const on = () => {
      setPath(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return path;
}

export const navigate = (to) => {
  window.location.hash = to;
};

/** match('/don-hang/:id', '/don-hang/abc') -> { id: 'abc' } */
export function match(pattern, path) {
  const p = pattern.split("/"), a = path.split("?")[0].split("/");
  if (p.length !== a.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(":")) params[p[i].slice(1)] = decodeURIComponent(a[i]);
    else if (p[i] !== a[i]) return null;
  }
  return params;
}
