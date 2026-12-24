import { useCallback } from "react";
import { useSearchParams } from "react-router";

export function useListParams() {
  const [params, setParams] = useSearchParams();
  const pageNumber = Number(params.get("page"));
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  const size = Number(params.get("pageSize"));
  const pageSize = [5, 10, 25, 50].includes(size) ? size : 10;
  const search = params.get("search") ?? "";

  const change = useCallback((key: string, value: string | number, replace = false) => {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (value === "" || (key === "page" && value === 1)) next.delete(key);
    else next.set(key, String(value));
    setParams(next, { replace });
  }, [params, setParams]);

  return { params, page, pageSize, search, change };
}
