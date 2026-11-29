"use client";

import { useState } from "react";
import { axiosInstance } from "@/lib/axios";
import { useToast } from "@/components/ui/Toast";

export function AcceptabilityExportButton() {
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const download = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get("/admin/dashboard/acceptability.xlsx", { responseType: "blob" });
      const blob = new Blob([response.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `acceptability_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast({ type: "error", title: "Ekspor gagal", description: "Data Acceptability belum dapat diunduh. Coba lagi." });
    } finally {
      setLoading(false);
    }
  };

  return <button type="button" onClick={download} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
    <span className="material-symbols-outlined text-lg">download</span>
    {loading ? "Menyiapkan Excel..." : "Ekspor Acceptability Excel"}
  </button>;
}
