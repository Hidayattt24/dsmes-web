"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { usePatients } from "../hooks/usePatients";
import { PatientStatistics } from "./PatientStatistics";
import { PatientTable } from "./PatientTable";
import { Select } from "@/components/ui/Select";
import { MedicalGuideInfoModal } from "@/components/common/MedicalGuideInfoModal";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { useToast } from "@/components/ui/Toast";
import { patientService } from "@/services/patientService";
import type { Patient } from "@/types/patient";

const complianceOptions = [
  { value: "Semua", label: "Semua Kepatuhan" },
  { value: "Patuh", label: "Patuh (≥70%)" },
  { value: "Kurang Patuh", label: "Kurang Patuh (40-69%)" },
  { value: "Tidak Patuh", label: "Tidak Patuh (<40%)" },
] as const;

const genderOptions = [
  { value: "Semua", label: "Semua Jenis Kelamin" },
  { value: "Laki-laki", label: "Laki-laki" },
  { value: "Perempuan", label: "Perempuan" },
] as const;

export function PatientListFeature() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { showToast } = useToast();
  const {
    patients,
    stats,
    isLoading,
    searchQuery,
    complianceFilter,
    genderFilter,
    currentPage,
    totalCount,
    totalPages,
    startItem,
    endItem,
    setSearchQuery,
    setComplianceFilter,
    setGenderFilter,
    setCurrentPage,
    refetch,
  } = usePatients();

  const handleDeletePatient = async () => {
    if (!patientToDelete || deletingId) return;
    const patient = patientToDelete;
    setDeletingId(patient.id);
    try {
      await patientService.deletePatient(patient.id);
      setPatientToDelete(null);
      showToast({ type: "success", title: "Pasien dihapus", description: `${patient.name} tidak lagi muncul di daftar dan ekspor berikutnya.` });
      if (currentPage > 1 && patients.length === 1) {
        setCurrentPage(currentPage - 1);
      } else {
        void refetch();
      }
    } catch {
      showToast({ type: "error", title: "Gagal menghapus pasien", description: "Data pasien tetap tersedia. Silakan coba lagi." });
    } finally {
      setDeletingId(null);
    }
  };

  // Create page numbers to display
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        "[data-page-section]",
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.06,
          ease: "power2.out",
        },
      );
    },
    { scope: pageRef },
  );

  return (
    <div ref={pageRef} className="space-y-8 max-w-[1600px] mx-auto w-full font-[family-name:var(--font-poppins)]">
      {/* Title Header */}
      <div data-page-section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1A202C] tracking-tight">
            Data Pasien
          </h2>
          <p className="text-sm text-[#718096] mt-1">
            Kelola data pasien terdaftar dan pantau status kesehatannya
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsGuideOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-bold text-[#3B67FC] shadow-sm transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">menu_book</span>
          <span>Panduan Standar</span>
        </button>
      </div>

      <MedicalGuideInfoModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      <ConfirmationModal
        open={patientToDelete !== null}
        title="Hapus pasien?"
        description={`Pasien ${patientToDelete?.name ?? "ini"} akan hilang dari daftar dan tidak dihitung dalam ekspor Feasibility berikutnya. Data historis tetap tersimpan.`}
        variant="danger"
        confirmText="Hapus Pasien"
        cancelText="Batal"
        loading={deletingId !== null}
        onConfirm={handleDeletePatient}
        onCancel={() => setPatientToDelete(null)}
      />

      {/* Patient Statistics Bento Grid */}
      <div data-page-section><PatientStatistics stats={stats} /></div>

      {/* Filter and Search Action bar */}
      <div data-page-section className="premium-card relative z-20 p-5 flex flex-col md:flex-row gap-4 items-center w-full">
        {/* Search */}
        <div className="flex-1 w-full relative">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#718096] select-none text-xl">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pasien, dokter, atau puskesmas..."
            className="w-full bg-[#F4F6F8]/60 border border-[#E2E8F0] rounded-xl py-3 pl-11 pr-4 text-sm focus:border-[#3B67FC] focus:ring-1 focus:ring-[#3B67FC] outline-none transition-all font-medium text-[#1A202C] placeholder:text-[#718096] h-12 font-[family-name:var(--font-poppins)]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-center w-full md:w-auto">
          {/* Compliance Filter */}
          <div className="w-full sm:w-44 md:w-48">
            <Select
              value={complianceFilter}
              onChange={setComplianceFilter}
              options={complianceOptions}
              placeholder="Status Kepatuhan"
            />
          </div>

          {/* Gender Filter */}
          <div className="w-full sm:w-48 md:w-52">
            <Select
              value={genderFilter}
              onChange={setGenderFilter}
              options={genderOptions}
              placeholder="Jenis Kelamin"
            />
          </div>
        </div>
      </div>

      {/* Patients Data Grid Card */}
      <div data-page-section className="premium-card overflow-hidden">
        <PatientTable patients={patients} loading={isLoading} onDeleteClick={setPatientToDelete} deletingId={deletingId} />

        {/* Pagination bar */}
        {!isLoading && totalCount > 0 && (
          <div className="px-8 py-6 border-t border-[#E2E8F0]/50 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#718096] font-medium font-[family-name:var(--font-poppins)]">
              Menampilkan{" "}
              <span className="text-[#1A202C] font-bold">
                {startItem}-{endItem}
              </span>{" "}
              dari{" "}
              <span className="text-[#1A202C] font-bold">
                {totalCount.toLocaleString("id-ID")}
              </span>{" "}
              pasien
            </p>

            <div className="flex items-center gap-1.5">
              {/* Previous page */}
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="w-9 h-9 flex items-center justify-center border border-[#E2E8F0] rounded-lg hover:bg-[#F4F6F8] transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-lg">
                  chevron_left
                </span>
              </button>

              {/* Page numbers */}
              {pageNumbers.map((num) => (
                <button
                  key={num}
                  onClick={() => setCurrentPage(num)}
                  className={[
                    "w-9 h-9 flex items-center justify-center rounded-lg text-xs font-bold transition-all",
                    currentPage === num
                      ? "bg-[#3B67FC] text-white shadow-sm shadow-[#3B67FC]/20"
                      : "hover:bg-[#F4F6F8] text-[#718096] font-semibold",
                  ].join(" ")}
                >
                  {num}
                </button>
              ))}

              {/* Next page */}
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="w-9 h-9 flex items-center justify-center border border-[#E2E8F0] rounded-lg hover:bg-[#F4F6F8] transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-lg">
                  chevron_right
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
