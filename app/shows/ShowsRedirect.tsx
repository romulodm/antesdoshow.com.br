"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/lib/constants";

/** /shows?gasto=PE → /?aba=gastos&gasto=PE, keeping whatever the old link had in its query string. */
export function ShowsRedirect() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("aba", "gastos");
    window.location.replace(`${BASE_PATH}/?${params.toString()}`);
  }, []);
  return null;
}
