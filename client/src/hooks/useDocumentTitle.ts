import { useEffect } from "react";

const APP_NAME = "Tools";

export function useDocumentTitle(pageTitle: string) {
  useEffect(() => {
    document.title = `${pageTitle} · ${APP_NAME}`;
    return () => {
      document.title = APP_NAME;
    };
  }, [pageTitle]);
}
