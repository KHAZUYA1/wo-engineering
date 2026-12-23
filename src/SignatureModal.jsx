import React, { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "wo_sij_signature_library_v1";

const DEPT_STAMPS = [
  {
    id: "Engineering",
    label: "Engineering",
    symbol: "GEAR",
    color: "#0f766e",
    bg: "#f0fdfa",
  },
  {
    id: "HRDGA",
    label: "HRDGA",
    symbol: "SHIELD",
    color: "#1d4ed8",
    bg: "#eff6ff",
  },
  {
    id: "QA",
    label: "QA",
    symbol: "CHECK",
    color: "#047857",
    bg: "#ecfdf5",
  },
  {
    id: "QC",
    label: "QC",
    symbol: "CHECK",
    color: "#0d9488",
    bg: "#f0fdfa",
  },
  {
    id: "PPIC",
    label: "PPIC",
    symbol: "CROWN",
    color: "#4338ca",
    bg: "#eef2ff",
  },
  {
    id: "Acounting",
    label: "Acounting",
    symbol: "SHIELD",
    color: "#334155",
    bg: "#f8fafc",
  },
  {
    id: "Procurement",
    label: "Procurement",
    symbol: "GEAR",
    color: "#0369a1",
    bg: "#f0f9ff",
  },
  {
    id: "Development",
    label: "Development",
    symbol: "BOLT",
    color: "#7c3aed",
    bg: "#f5f3ff",
  },
  {
    id: "HSE",
    label: "HSE",
    symbol: "SHIELD",
    color: "#b91c1c",
    bg: "#fef2f2",
  },
  {
    id: "Produksi",
    label: "Produksi",
    symbol: "BOLT",
    color: "#b45309",
    bg: "#fffbeb",
  },
  {
    id: "Cutting",
    label: "Cutting",
    symbol: "GEAR",
    color: "#0f766e",
    bg: "#f0fdfa",
  },
  {
    id: "Finishing",
    label: "Finishing",
    symbol: "CHECK",
    color: "#15803d",
    bg: "#f0fdf4",
  },
  {
    id: "Mekanik",
    label: "Mekanik",
    symbol: "GEAR",
    color: "#1e293b",
    bg: "#f1f5f9",
  },
];

const STAMP_ALIAS_MAP = {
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

function resolveStampId(rawStampId) {
  const key = String(rawStampId || "")
    .trim()
    .toLowerCase();
  if (STAMP_ALIAS_MAP[key]) return STAMP_ALIAS_MAP[key];
  const matched = DEPT_STAMPS.find((s) => s.id.toLowerCase() === key);
  return matched ? matched.id : "Engineering";
}

const DEFAULT_PROFILES = [
  {
    id: "preset-erwin",
    name: "Erwin Setiawan",
    role: "SUPERVISOR",
    dept: "Engineering",
    mode: "hybrid",
    imageData: "",
    stampId: "Engineering",
    updatedAt: "Preset",
  },
  {
    id: "preset-yuda",
    name: "Yuda Pamungkas",
    role: "CHIEF",
    dept: "Engineering",
    mode: "hybrid",
    imageData: "",
    stampId: "Engineering",
    updatedAt: "Preset",
  },
  {
    id: "preset-widya",
    name: "Widya Januar Kurniawan",
    role: "MANAGER HRD",
    dept: "HRDGA",
    mode: "hybrid",
    imageData: "",
    stampId: "HRDGA",
    updatedAt: "Preset",
  },
];

function computeSimpleHash(input = "") {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return (h1 >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

function DeptSymbolSvg({ symbol, color, size = 18 }) {
  if (symbol === "GEAR") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  }
  if (symbol === "SHIELD") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  if (symbol === "BOLT") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
      >
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    );
  }
  if (symbol === "CROWN") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
      >
        <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.2"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function VerificationMatrixSvg({ payload, size = 46 }) {
  const seed = computeSimpleHash(payload);
  const grid = 11;
  const cells = [];

  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      const isFinder =
        (r < 3 && c < 3) ||
        (r < 3 && c >= grid - 3) ||
        (r >= grid - 3 && c < 3);
      let active = false;
      if (isFinder) {
        const border =
          r === 0 ||
          r === 2 ||
          r === grid - 1 ||
          r === grid - 3 ||
          c === 0 ||
          c === 2 ||
          c === grid - 1 ||
          c === grid - 3;
        const center =
          (r === 1 || r === grid - 2) && (c === 1 || c === grid - 2);
        active = border || center;
      } else {
        const code = seed.charCodeAt((r * grid + c) % seed.length);
        active = (code + r * 7 + c * 13) % 3 === 0;
      }
      if (active) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width="1"
            height="1"
            fill="#0f172a"
          />,
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="rounded border border-slate-300 bg-white p-0.5 shrink-0"
      aria-label="Verification Matrix"
    >
      {cells}
    </svg>
  );
}

export function ApprovalBadgeRenderer({ approval, compact = false }) {
  if (!approval) return null;
  const resolvedStampId = resolveStampId(approval.stampId);
  const stamp =
    DEPT_STAMPS.find((s) => s.id === resolvedStampId) || DEPT_STAMPS[0];
  const mode = approval.mode || "hybrid";
  const hash =
    approval.hash ||
    computeSimpleHash(
      `${approval.docId || ""}|${approval.slotKey || ""}|${approval.signerName || ""}`,
    );

  return (
    <div
      className={`w-full h-full flex items-center justify-between gap-1 ${
        compact ? "px-1 py-0.5" : "px-2 py-1"
      } select-none`}
    >
      <div className="flex flex-col justify-center min-w-0 flex-1">
        {(mode === "draw" || mode === "upload" || mode === "hybrid") &&
        approval.imageData ? (
          <img
            src={approval.imageData}
            alt={`TTD ${approval.signerName || approval.slotLabel}`}
            className={`${compact ? "max-h-8" : "max-h-14"} w-auto object-contain mx-auto`}
          />
        ) : null}

        {(mode === "stamp" || (mode === "hybrid" && !approval.imageData)) && (
          <div
            className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 mx-auto"
            style={{
              borderColor: stamp.color,
              backgroundColor: stamp.bg,
              color: stamp.color,
            }}
          >
            <DeptSymbolSvg
              symbol={stamp.symbol}
              color={stamp.color}
              size={compact ? 12 : 18}
            />
            <div className="leading-tight text-left">
              <div className="text-[7.5px] font-extrabold tracking-wide uppercase">
                ACC • {stamp.label}
              </div>
              {approval.timestamp ? (
                <div className="text-[6.5px] opacity-80">
                  {approval.timestamp}
                </div>
              ) : null}
            </div>
          </div>
        )}

        <div className="mt-0.5 text-[7.5px] leading-tight text-slate-700 truncate text-center">
          <span className="font-semibold">
            {approval.signerName || "Approved"}
          </span>
          {!compact && approval.timestamp ? (
            <span className="text-slate-500"> • {approval.timestamp}</span>
          ) : null}
        </div>
      </div>

      {(mode === "qr" || mode === "hybrid") && (
        <div className="flex flex-col items-center shrink-0">
          <VerificationMatrixSvg
            payload={`${approval.docId || "WO"}|${approval.slotKey || ""}|${hash}`}
            size={compact ? 28 : 46}
          />
          <span className="text-[6.5px] font-mono text-slate-500">
            #{hash.slice(0, 6)}
          </span>
        </div>
      )}
    </div>
  );
}

export default function SignatureModal({
  isOpen,
  onClose,
  onApply,
  docNumber = "WO-DRAFT",
  slotKey = "requester",
  slotLabel = "Request By",
  initialApproval = null,
}) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const isDrawingRef = useRef(false);

  const [profiles, setProfiles] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PROFILES;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length
        ? parsed.map((p) => ({
            ...p,
            stampId: resolveStampId(p.stampId || p.dept),
            dept: resolveStampId(p.dept || p.stampId),
          }))
        : DEFAULT_PROFILES;
    } catch {
      return DEFAULT_PROFILES;
    }
  });

  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [signerName, setSignerName] = useState("");
  const [signerRole, setSignerRole] = useState(slotLabel);
  const [mode, setMode] = useState("hybrid");
  const [stampId, setStampId] = useState("Engineering");
  const [imageData, setImageData] = useState("");
  const [penColor, setPenColor] = useState("#0f172a");
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setSignerName(initialApproval?.signerName || "");
    setSignerRole(initialApproval?.signerRole || slotLabel);
    setMode(initialApproval?.mode || "hybrid");
    setStampId(resolveStampId(initialApproval?.stampId || initialApproval?.dept));
    setImageData(initialApproval?.imageData || "");
    setSelectedProfileId(initialApproval?.profileId || "");
  }, [isOpen, initialApproval, slotLabel]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (initialApproval?.imageData) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = initialApproval.imageData;
    }
  }, [isOpen, initialApproval]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // Abaikan jika storage penuh
    }
  }, [profiles]);

  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const pt = getCanvasCoords(e);
    isDrawingRef.current = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const pt = getCanvasCoords(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setImageData(canvas.toDataURL("image/png"));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setImageData("");
  };

  const handleFileImage = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setImageData(result);
      const canvas = canvasRef.current;
      if (canvas && result) {
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = result;
      }
      if (mode === "stamp" || mode === "qr") setMode("hybrid");
    };
    reader.readAsDataURL(file);
  };

  const handleSelectProfile = (profile) => {
    setSelectedProfileId(profile.id);
    setSignerName(profile.name);
    setSignerRole(profile.role || slotLabel);
    const resolved = resolveStampId(profile.stampId || profile.dept);
    setStampId(resolved);
    setMode(profile.mode || "hybrid");
    setImageData(profile.imageData || "");

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (profile.imageData) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = profile.imageData;
      }
    }
  };

  const handleDeleteProfile = (id, e) => {
    e.stopPropagation();
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    if (selectedProfileId === id) setSelectedProfileId("");
  };

  const handleConfirm = () => {
    const cleanName = signerName.trim() || slotLabel;
    const cleanStampId = resolveStampId(stampId);
    const now = new Date();
    const timestamp = now.toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const profileId =
      selectedProfileId ||
      `prof-${computeSimpleHash(`${cleanName}|${signerRole}`)}`;

    if (saveToLibrary) {
      const nextProfile = {
        id: profileId,
        name: cleanName,
        role: signerRole.trim() || slotLabel,
        dept: cleanStampId,
        stampId: cleanStampId,
        mode,
        imageData,
        updatedAt: timestamp,
      };
      setProfiles((prev) => {
        const exists = prev.some((p) => p.id === profileId);
        if (exists) {
          return prev.map((p) => (p.id === profileId ? nextProfile : p));
        }
        return [nextProfile, ...prev];
      });
    }

    const hash = computeSimpleHash(
      `${docNumber}|${slotKey}|${cleanName}|${timestamp}`,
    );
    const payload = {
      docId: docNumber,
      slotKey,
      slotLabel,
      profileId,
      signerName: cleanName,
      signerRole: signerRole.trim() || slotLabel,
      mode,
      stampId: cleanStampId,
      imageData,
      timestamp,
      hash,
      source: "e-signature-studio",
    };

    onApply?.(payload);
    onClose?.();
  };

  if (!isOpen) return null;

  const filteredProfiles = profiles.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.role || "").toLowerCase().includes(q) ||
      (p.dept || "").toLowerCase().includes(q)
    );
  });

  const activeStamp =
    DEPT_STAMPS.find((s) => s.id === resolveStampId(stampId)) || DEPT_STAMPS[0];
  const previewHash = computeSimpleHash(
    `${docNumber}|${slotKey}|${signerName || slotLabel}`,
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3 text-white">
          <div>
            <h3 className="text-sm sm:text-base font-bold">
              Signature Studio — {slotLabel}
            </h3>
            <p className="text-xs text-slate-300">
              Dokumen:{" "}
              <span className="font-semibold text-teal-300">{docNumber}</span>{" "}
              • Pilih profil tersimpan di bar samping atau buat kombinasi baru.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-12">
          {/* Sidebar Pustaka TTD */}
          <aside className="flex flex-col border-b border-slate-200 bg-slate-50 md:col-span-4 md:border-b-0 md:border-r">
            <div className="border-b border-slate-200 p-3">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Pustaka TTD Tersimpan
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / jabatan..."
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {filteredProfiles.map((prof) => {
                const isSelected = selectedProfileId === prof.id;
                const profStamp =
                  DEPT_STAMPS.find(
                    (s) => s.id === resolveStampId(prof.stampId || prof.dept),
                  ) || DEPT_STAMPS[0];
                return (
                  <div
                    key={prof.id}
                    onClick={() => handleSelectProfile(prof)}
                    className={`cursor-pointer rounded-xl border p-2.5 transition ${
                      isSelected
                        ? "border-teal-600 bg-teal-50/80 ring-1 ring-teal-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-800">
                          {prof.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {prof.role} • {profStamp.label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteProfile(prof.id, e)}
                        className="rounded px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        title="Hapus dari pustaka"
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="mt-2 flex h-11 items-center justify-between rounded-lg border border-dashed border-slate-200 bg-slate-50 px-2">
                      {prof.imageData ? (
                        <img
                          src={prof.imageData}
                          alt={prof.name}
                          className="max-h-9 w-auto object-contain"
                        />
                      ) : (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            color: profStamp.color,
                            backgroundColor: profStamp.bg,
                          }}
                        >
                          {profStamp.symbol} •{" "}
                          {(prof.mode || "hybrid").toUpperCase()}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold text-teal-700">
                        Pakai
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Studio Utama */}
          <div className="flex flex-col space-y-4 overflow-y-auto p-4 md:col-span-8">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Penyetuju
                </label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Contoh: Yuda Pamungkas"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jabatan / Slot
                </label>
                <input
                  type="text"
                  value={signerRole}
                  onChange={(e) => setSignerRole(e.target.value)}
                  placeholder="Contoh: CHIEF ENGINEERING"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
              {[
                { id: "hybrid", label: "Hybrid (TTD/Stempel + QR)" },
                { id: "draw", label: "Coret Tangan" },
                { id: "upload", label: "Upload / Drag Gambar" },
                { id: "stamp", label: "Stempel Departemen" },
                { id: "qr", label: "QR Verifikasi" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    mode === tab.id
                      ? "bg-white text-teal-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                handleFileImage(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl border-2 border-dashed p-3 transition ${
                isDraggingOver
                  ? "border-teal-600 bg-teal-50/50"
                  : "border-slate-300 bg-slate-50"
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Kanvas TTD Lega (atau seret file PNG/JPG ke sini)
                  </span>
                  <input
                    type="color"
                    value={penColor}
                    onChange={(e) => setPenColor(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border border-slate-300"
                    title="Warna tinta"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Pilih Gambar
                  </button>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    Bersihkan
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileImage(e.target.files?.[0])}
                  />
                </div>
              </div>

              <canvas
                ref={canvasRef}
                width={760}
                height={190}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                className="h-44 w-full touch-none rounded-lg border border-slate-200 bg-white cursor-crosshair"
              />
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700">
                Simbol / Stempel Departemen ({DEPT_STAMPS.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {DEPT_STAMPS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStampId(st.id)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      stampId === st.id
                        ? "border-teal-700 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <DeptSymbolSvg
                      symbol={st.symbol}
                      color={st.color}
                      size={15}
                    />
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Preview Hasil di Kotak Form ({activeStamp.label})
              </div>
              <div className="h-24 rounded-lg border border-slate-400 bg-white">
                <ApprovalBadgeRenderer
                  approval={{
                    docId: docNumber,
                    slotKey,
                    signerName: signerName || slotLabel,
                    mode,
                    stampId: activeStamp.id,
                    imageData,
                    timestamp: "Preview waktu",
                    hash: previewHash,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            Simpan ke Bar Samping (Pustaka TTD) untuk dipakai lagi
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded-lg bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
            >
              Terapkan ke Kotak Form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
