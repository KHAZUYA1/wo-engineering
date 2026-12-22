import React, { useEffect, useState } from "react";
import {
  X,
  Upload,
  Trash2,
  Image as ImageIcon,
  Plus,
  User,
  Users,
  Wrench,
  FileText,
  Package,
  Building2,
} from "lucide-react";

export async function compressImageToDataUrl(
  file,
  { maxWidth = 1200, maxHeight = 1200, quality = 0.75 } = {},
) {
  if (!file || !file.type?.startsWith("image/")) {
    throw new Error("File yang dipilih harus berupa gambar.");
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar."));
      el.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function estimateDataUrlSizeKb(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return 0;
  const base64Part = dataUrl.split(",")[1] || "";
  const bytes = Math.round((base64Part.length * 3) / 4);
  return Math.max(1, Math.round(bytes / 1024));
}

const ALLOWED_DEPARTMENTS = [
  "Engineering",
  "HRDGA",
  "QA",
  "QC",
  "PPIC",
  "Acounting",
  "Procurement",
  "Development",
  "HSE",
  "Produksi",
  "Cutting",
  "Finishing",
  "Mekanik",
];

const DEPT_ALIAS_MAP = {
  engineering: "Engineering",
  hrdga: "HRDGA",
  hrd: "HRDGA",
  "hrd/ga": "HRDGA",
  qa: "QA",
  qc: "QC",
  ppic: "PPIC",
  acounting: "Acounting",
  accounting: "Acounting",
  procurement: "Procurement",
  po: "Procurement",
  development: "Development",
  hse: "HSE",
  produksi: "Produksi",
  cutting: "Cutting",
  finishing: "Finishing",
  mekanik: "Mekanik",
};

function normalizeDeptName(rawDept) {
  const key = String(rawDept || "")
    .trim()
    .toLowerCase();
  if (DEPT_ALIAS_MAP[key]) return DEPT_ALIAS_MAP[key];
  const exact = ALLOWED_DEPARTMENTS.find((d) => d.toLowerCase() === key);
  return exact || "Engineering";
}

const DEFAULT_CATEGORIES = [
  "Mechanical",
  "Electrical",
  "Panel & Control",
  "Genset & Power Supply",
  "Compressor & Pneumatic",
  "Hydrant & Fire Protection",
  "Water Pump & Plumbing",
  "HVAC & Air Conditioning",
  "Building & Civil",
  "Facility & Infrastructure",
  "IT & Networking",
  "CCTV & Security",
  "Tools & Equipment",
  "Furniture & Perlengkapan",
  "Fabrication & Modification",
  "Installation & Relocation",
  "Repair & Troubleshooting",
  "Material & Sparepart Request",
  "General Maintenance",
  "Other Requests",
];

function formatCurrentDateTime() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
}

const emptyForm = {
  // 1. Identitas Pemohon & Request
  requesterName: "",
  requesterNip: "",
  department: "Produksi",
  section: "",
  lineLocation: "",
  requestDate: "",
  category: "Mechanical",
  jobType: "Repair",
  executorType: "Team Engineer",

  // 2. Departement yang meminta (Divisi Head)
  reqSupervisor: "",
  reqChief: "",
  reqManager: "",
  reqGm: "",

  // 3. Departement yang mengerjakan & Penerima
  receiverName: "",
  receivedDate: "",
  receivedTime: "",
  engAdmin: "",
  engSupervisor: "",
  engChief: "",
  engManagerHrd: "",

  // 4. Uraian Pekerjaan & Foto / Layout
  description: "",
  layoutNote: "",
  photoDataUrl: "",

  // 5. Log Man Power & Material
  manPowerLogs: [],
  materialLogs: [],

  // 6. Blok Apabila Dikerjakan Oleh Team Vendor
  vendorSectionHead: "",
  vendorProjectHead: "",
  vendorName: "",
};

export default function TicketFormModal({
  initialTicket = null,
  settings = null,
  onSave,
  onClose,
}) {
  const departments = ALLOWED_DEPARTMENTS;

  const categories =
    Array.isArray(settings?.categories) && settings.categories.length > 0
      ? settings.categories
      : DEFAULT_CATEGORIES;

  const defaultEngSpv = settings?.defaultEngSupervisor || "Erwin Setiawan";
  const defaultEngChief = settings?.defaultEngChief || "Yuda Pamungkas";
  const defaultEngHrd = settings?.defaultEngManagerHrd || "Widya Januar Kurniawan";

  const [formData, setFormData] = useState({
    ...emptyForm,
    department: "Produksi",
    category: categories[0] || "Mechanical",
    requestDate: formatCurrentDateTime(),
    engSupervisor: defaultEngSpv,
    engChief: defaultEngChief,
    engManagerHrd: defaultEngHrd,
  });
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    if (initialTicket) {
      setFormData({
        ...emptyForm,
        ...initialTicket,
        department: normalizeDeptName(initialTicket.department || "Produksi"),
        category: initialTicket.category || categories[0] || "Mechanical",
        requestDate: initialTicket.requestDate || formatCurrentDateTime(),
        engSupervisor: initialTicket.engSupervisor || defaultEngSpv,
        engChief: initialTicket.engChief || defaultEngChief,
        engManagerHrd: initialTicket.engManagerHrd || defaultEngHrd,
        manPowerLogs: Array.isArray(initialTicket.manPowerLogs)
          ? initialTicket.manPowerLogs
          : [],
        materialLogs: Array.isArray(initialTicket.materialLogs)
          ? initialTicket.materialLogs
          : [],
      });
    } else {
      setFormData({
        ...emptyForm,
        department: "Produksi",
        category: categories[0] || "Mechanical",
        requestDate: formatCurrentDateTime(),
        engSupervisor: defaultEngSpv,
        engChief: defaultEngChief,
        engManagerHrd: defaultEngHrd,
      });
    }
  }, [initialTicket, defaultEngSpv, defaultEngChief, defaultEngHrd, categories]);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.75,
      });

      setFormData((prev) => ({
        ...prev,
        photoDataUrl: compressedDataUrl,
      }));
    } catch (err) {
      console.error("Gagal mengompresi gambar:", err);
      alert(err?.message || "Gagal memproses gambar.");
    } finally {
      setIsCompressing(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, photoDataUrl: "" }));
  };

  const addManPowerRow = () => {
    setFormData((prev) => ({
      ...prev,
      manPowerLogs: [
        ...prev.manPowerLogs,
        {
          name: "",
          nip: "",
          date: formatCurrentDateTime(),
          startTime: "",
          endTime: "",
          total: "",
          sign: "",
        },
      ],
    }));
  };

  const updateManPowerRow = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.manPowerLogs];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, manPowerLogs: updated };
    });
  };

  const removeManPowerRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      manPowerLogs: prev.manPowerLogs.filter((_, i) => i !== index),
    }));
  };

  const addMaterialRow = () => {
    setFormData((prev) => ({
      ...prev,
      materialLogs: [
        ...prev.materialLogs,
        {
          name: "",
          qty: "",
          unit: "Pcs",
          description: "",
          remark: "",
          whSign: "",
        },
      ],
    }));
  };

  const updateMaterialRow = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.materialLogs];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, materialLogs: updated };
    });
  };

  const removeMaterialRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      materialLogs: prev.materialLogs.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isCompressing) return;
    onSave?.({
      ...formData,
      department: normalizeDeptName(formData.department),
      signatures: initialTicket?.signatures,
      requestDate: formData.requestDate || formatCurrentDateTime(),
    });
  };

  const photoSizeKb = estimateDataUrlSizeKb(formData.photoDataUrl);
  const isEditingExisting = Boolean(initialTicket?.id);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs overflow-y-auto flex items-start justify-center p-2 sm:p-5">
      <div className="my-auto bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-white/10">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
              SURAT PERMINTAAN PEKERJAAN / 작업 의뢰서
            </div>
            <h3 className="text-sm sm:text-base font-bold">
              {isEditingExisting
                ? `Edit Form Work Order — ${initialTicket.id}`
                : "Buat Form Work Order Baru"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 space-y-4 text-xs max-h-[84vh] overflow-y-auto"
        >
          {/* 1. IDENTITAS PEMOHON & JENIS PEKERJAAN */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
            <div className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <User className="w-4 h-4 text-teal-700" />
              1. Identitas Pemohon & Jenis Pekerjaan
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Name / 성명 (Yang Meminta) *
                </label>
                <input
                  type="text"
                  value={formData.requesterName}
                  onChange={(e) =>
                    handleFieldChange("requesterName", e.target.value)
                  }
                  placeholder="Nama lengkap pemohon"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  NIP / 사번
                </label>
                <input
                  type="text"
                  value={formData.requesterNip}
                  onChange={(e) =>
                    handleFieldChange("requesterNip", e.target.value)
                  }
                  placeholder="Nomor Induk Pegawai"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Request Date / 신청일
                </label>
                <input
                  type="text"
                  value={formData.requestDate}
                  onChange={(e) =>
                    handleFieldChange("requestDate", e.target.value)
                  }
                  placeholder="DD-MM-YYYY"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Departement / 부서 (13 Dept Resmi)
                </label>
                <select
                  value={normalizeDeptName(formData.department)}
                  onChange={(e) =>
                    handleFieldChange("department", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Section과 / 섹션
                </label>
                <input
                  type="text"
                  value={formData.section}
                  onChange={(e) => handleFieldChange("section", e.target.value)}
                  placeholder="Contoh: Sewing Line A / Cutting"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Lokasi / Line / Area Mesin
                </label>
                <input
                  type="text"
                  value={formData.lineLocation}
                  onChange={(e) =>
                    handleFieldChange("lineLocation", e.target.value)
                  }
                  placeholder="Contoh: Gedung B / Panel Utama"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kategori Pekerjaan
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    handleFieldChange("category", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Jenis Pekerjaan / 작업 유형
                </label>
                <select
                  value={formData.jobType}
                  onChange={(e) => handleFieldChange("jobType", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Repair">Repair / 수리</option>
                  <option value="Service">Service / 서비스 / 점검</option>
                  <option value="Remove & Install">
                    Remove & Install / 제거 및 설치
                  </option>
                  <option value="Trouble">Trouble / 장애 / 문제</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pelaksana
                </label>
                <select
                  value={formData.executorType}
                  onChange={(e) =>
                    handleFieldChange("executorType", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Team Engineer">Team Engineer</option>
                  <option value="Vendor">Vendor</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. DEPARTEMENT YANG MEMINTA (DIVISI HEAD) */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-emerald-200 pb-2">
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-700" />
                2. Departement yang meminta / 요청 부서 (Divisi Head)
              </div>
              <span className="text-[11px] text-emerald-800">
                Request By otomatis mengikuti Name pemohon di atas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  SUPERVISOR
                </label>
                <input
                  type="text"
                  value={formData.reqSupervisor}
                  onChange={(e) =>
                    handleFieldChange("reqSupervisor", e.target.value)
                  }
                  placeholder="Nama Supervisor"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  CHIEF
                </label>
                <input
                  type="text"
                  value={formData.reqChief}
                  onChange={(e) => handleFieldChange("reqChief", e.target.value)}
                  placeholder="Nama Chief"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  MANAGER
                </label>
                <input
                  type="text"
                  value={formData.reqManager}
                  onChange={(e) =>
                    handleFieldChange("reqManager", e.target.value)
                  }
                  placeholder="Nama Manager"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  GM
                </label>
                <input
                  type="text"
                  value={formData.reqGm}
                  onChange={(e) => handleFieldChange("reqGm", e.target.value)}
                  placeholder="Nama GM"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          {/* 3. DEPARTEMENT YANG MENGERJAKAN & PENERIMA */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-sky-200 pb-2">
              <div className="font-bold text-sky-950 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-sky-700" />
                3. Departement yang mengerjakan / 작업 부서 & Penerima
              </div>
              <span className="text-[11px] text-sky-800">
                President Director (
                {settings?.presidentDirectorName || "Mr. KANG BYOUNGHA"})
                otomatis terisi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Penerima / 수신자
                </label>
                <input
                  type="text"
                  value={formData.receiverName}
                  onChange={(e) =>
                    handleFieldChange("receiverName", e.target.value)
                  }
                  placeholder="Nama PIC / Penerima WO"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tanggal Terima / 접수일
                </label>
                <input
                  type="text"
                  value={formData.receivedDate}
                  onChange={(e) =>
                    handleFieldChange("receivedDate", e.target.value)
                  }
                  placeholder="DD-MM-YYYY"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Jam Terima / 시간
                </label>
                <input
                  type="text"
                  value={formData.receivedTime}
                  onChange={(e) =>
                    handleFieldChange("receivedTime", e.target.value)
                  }
                  placeholder="HH:MM"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Admin
                </label>
                <input
                  type="text"
                  value={formData.engAdmin}
                  onChange={(e) => handleFieldChange("engAdmin", e.target.value)}
                  placeholder="Nama Admin"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  SUPERVISOR
                </label>
                <input
                  type="text"
                  value={formData.engSupervisor}
                  onChange={(e) =>
                    handleFieldChange("engSupervisor", e.target.value)
                  }
                  placeholder="Nama Supervisor"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  CHIEF
                </label>
                <input
                  type="text"
                  value={formData.engChief}
                  onChange={(e) => handleFieldChange("engChief", e.target.value)}
                  placeholder="Nama Chief"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  MANAGER HRD
                </label>
                <input
                  type="text"
                  value={formData.engManagerHrd}
                  onChange={(e) =>
                    handleFieldChange("engManagerHrd", e.target.value)
                  }
                  placeholder="Nama Manager HRD"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          {/* 4. URAIAN PEKERJAAN & FOTO / LAYOUT */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <FileText className="w-4 h-4 text-teal-700" />
              4. Uraian Pekerjaan & Foto / Layout
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Uraian Pekerjaan / 작업 내용 설명 *
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
                placeholder="Jelaskan detail pekerjaan atau perbaikan..."
                required
              />
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-teal-700" />
                    Description / Photo / Layout (Auto-Compress)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Otomatis diperkecil (maks. 1200px) & dikompresi JPEG agar
                    hemat kuota.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {isCompressing ? "Mengompresi..." : "Pilih Gambar"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      disabled={isCompressing}
                      className="hidden"
                    />
                  </label>

                  {formData.photoDataUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              {formData.photoDataUrl ? (
                <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-slate-200">
                  <img
                    src={formData.photoDataUrl}
                    alt="Preview Lampiran"
                    className="h-16 w-24 object-contain rounded border border-slate-100 bg-slate-50"
                  />
                  <div className="text-[11px] text-slate-600">
                    <div className="font-semibold text-emerald-700">
                      Gambar siap (sudah terkompresi)
                    </div>
                    <div>Estimasi ukuran: ~{photoSizeKb} KB</div>
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={formData.layoutNote}
                  onChange={(e) =>
                    handleFieldChange("layoutNote", e.target.value)
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                  placeholder="Catatan layout / lokasi (opsional jika tidak ada foto)"
                />
              )}
            </div>
          </div>

          {/* 5A. MAN POWER TEAM ENGINEER */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-teal-700" />
                5A. Man Power Team Engineer / 엔지니어 투입 인원 (Opsional)
              </div>
              <button
                type="button"
                onClick={addManPowerRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Personil
              </button>
            </div>

            {formData.manPowerLogs.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Belum ada baris Man Power. Klik "Tambah Personil" jika
                ingin langsung mengisi.
              </p>
            ) : (
              <div className="space-y-2">
                {formData.manPowerLogs.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-8 gap-1.5 bg-white p-2 rounded-lg border border-slate-200 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Nama"
                      value={row.name || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "name", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="NIP"
                      value={row.nip || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "nip", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Tanggal"
                      value={row.date || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "date", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Mulai"
                      value={row.startTime || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "startTime", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Selesai"
                      value={row.endTime || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "endTime", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Total Jam"
                      value={row.total || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "total", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Paraf"
                      value={row.sign || ""}
                      onChange={(e) =>
                        updateManPowerRow(idx, "sign", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => removeManPowerRow(idx)}
                      className="p-1.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 justify-self-end cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5B. MATERIAL YANG TERPAKAI */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-700" />
                5B. Material yang terpakai / 사용 자재 · 소모품 (Opsional)
              </div>
              <button
                type="button"
                onClick={addMaterialRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Material
              </button>
            </div>

            {formData.materialLogs.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Belum ada baris Material. Klik "Tambah Material" jika
                ada pemakaian sparepart/material.
              </p>
            ) : (
              <div className="space-y-2">
                {formData.materialLogs.map((mat, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-7 gap-1.5 bg-white p-2 rounded-lg border border-slate-200 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Material"
                      value={mat.name || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "name", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Qty"
                      value={mat.qty || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "qty", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Unit"
                      value={mat.unit || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "unit", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={mat.description || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "description", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Remark"
                      value={mat.remark || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "remark", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Paraf WH"
                      value={mat.whSign || ""}
                      onChange={(e) =>
                        updateMaterialRow(idx, "whSign", e.target.value)
                      }
                      className="px-2 py-1.5 rounded border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => removeMaterialRow(idx)}
                      className="p-1.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 justify-self-end cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6. DIISI APABILA DIKERJAKAN OLEH TEAM VENDOR */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-3">
            <div className="font-bold text-amber-950 flex items-center gap-1.5 border-b border-amber-200 pb-2">
              <Building2 className="w-4 h-4 text-amber-700" />
              6. Diisi Apabila Dikerjakan Oleh Team Vendor / 외부 업체(벤더)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Section Head
                </label>
                <input
                  type="text"
                  value={formData.vendorSectionHead}
                  onChange={(e) =>
                    handleFieldChange("vendorSectionHead", e.target.value)
                  }
                  placeholder="Nama Section Head"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Project Section head
                </label>
                <input
                  type="text"
                  value={formData.vendorProjectHead}
                  onChange={(e) =>
                    handleFieldChange("vendorProjectHead", e.target.value)
                  }
                  placeholder="Nama Project Section Head"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Vendor
                </label>
                <input
                  type="text"
                  value={formData.vendorName}
                  onChange={(e) =>
                    handleFieldChange("vendorName", e.target.value)
                  }
                  placeholder="Nama Perusahaan / PIC Vendor"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 sticky bottom-0 bg-white py-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isCompressing}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white font-semibold cursor-pointer"
            >
              {isCompressing ? "Menunggu Kompresi..." : "Simpan Form"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
