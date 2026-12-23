import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Printer,
  Download,
  PenTool,
  Eraser,
  FileSpreadsheet,
  Save,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import ExcelJS from "exceljs";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import SignatureModal, { ApprovalBadgeRenderer } from "./SignatureModal";

const DEFAULT_ENG_NAMES = {
  admin: "",
  supervisor: "Erwin Setiawan",
  chief: "Yuda Pamungkas",
  managerHrd: "Widya Januar Kurniawan",
  presidentDirector: "Mr. KANG BYOUNGHA",
};

const WA_RECIPIENTS = [
  { name: "Erwin Setiawan", role: "SUPERVISOR", phone: "6282310488207" },
  { name: "Yuda Pamungkas", role: "CHIEF", phone: "6282270189045" },
  { name: "Widya Januar Kurniawan", role: "MANAGER HRD", phone: "628993852929" },
];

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

const MISSING_LABEL_MAP = {
  "TTD Elektronik Request By (Peminta)": "Request By (Peminta)",
  "Nama SUPERVISOR Engineering": "Nama Supervisor (Engineering)",
  "Nama CHIEF Engineering": "Nama Chief (Engineering)",
  "TTD Elektronik SUPERVISOR Engineering": "TTD Supervisor (Engineering)",
  "TTD Elektronik CHIEF Engineering": "TTD Chief (Engineering)",
};

const SLOT_LABELS = {
  req_by: "Request By (Peminta)",
  req_spv: "Supervisor (Peminta)",
  req_chief: "Chief (Peminta)",
  req_mgr: "Manager (Peminta)",
  req_gm: "GM (Peminta)",
  eng_admin: "Admin (Engineering)",
  eng_spv: "Supervisor (Engineering)",
  eng_chief: "Chief (Engineering)",
  eng_hrd: "Manager HRD (Engineering)",
  eng_presdir: "President Director",
  vendor_sec: "Section Head (Vendor)",
  vendor_proj: "Project Section Head (Vendor)",
  vendor_pic: "Vendor",
};

function getStorageKey(ticketId) {
  return `wo_preview_state_${String(ticketId || "default").replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

function loadSavedPreviewState(ticketId) {
  try {
    const raw = localStorage.getItem(getStorageKey(ticketId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function savePreviewState(ticketId, payload) {
  try {
    localStorage.setItem(getStorageKey(ticketId), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function computeSignaturesHash(sigs = {}) {
  const keys = Object.keys(sigs || {}).sort();
  return keys
    .filter((k) => Boolean(sigs[k]))
    .map((k) => `${k}:${(sigs[k] || "").length}`)
    .join("|");
}

function TickBox({ checked }) {
  return (
    <span
      aria-hidden="true"
      className="wo-tickbox inline-flex items-center justify-center w-3.5 h-3.5 border border-black bg-white align-middle shrink-0"
      style={{ lineHeight: 0 }}
    >
      {checked ? (
        <svg
          viewBox="0 0 12 12"
          className="w-2.5 h-2.5 text-black block"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="2.2 6.4 4.8 9 9.8 3.2" />
        </svg>
      ) : null}
    </span>
  );
}

function SignatureSlot({
  slotKey,
  slotLabel,
  esignEnabled,
  signatureData,
  approvalMeta,
  onOpenModal,
  onClearSignature,
  className = "h-12",
}) {
  return (
    <div
      data-sig-key={slotKey}
      onClick={() => {
        if (esignEnabled) onOpenModal(slotKey, slotLabel);
      }}
      title={
        esignEnabled
          ? `Klik untuk membuka Signature Studio (${slotLabel})`
          : undefined
      }
      className={`relative w-full ${className} select-none flex items-center justify-center overflow-hidden ${
        esignEnabled
          ? "cursor-pointer bg-sky-50/40 hover:bg-teal-50/70 transition-colors"
          : ""
      }`}
    >
      {approvalMeta ? (
        <ApprovalBadgeRenderer approval={approvalMeta} compact />
      ) : signatureData ? (
        <img
          src={signatureData}
          alt={`TTD ${slotLabel}`}
          className="w-full h-full object-contain pointer-events-none"
        />
      ) : esignEnabled ? (
        <span className="no-print text-[9px] font-medium text-teal-700/80 px-1 text-center leading-tight">
          + Klik TTD / Stempel
        </span>
      ) : null}

      {esignEnabled && (signatureData || approvalMeta) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClearSignature(slotKey);
          }}
          className="no-print absolute top-0.5 right-0.5 px-1.5 py-0.5 text-[8.5px] rounded bg-white/95 hover:bg-rose-50 text-rose-700 border border-slate-300 cursor-pointer shadow-xs"
          title="Hapus TTD ini"
        >
          Hapus
        </button>
      )}
    </div>
  );
}

function addBase64ImageToExcel(
  wb,
  ws,
  dataUrl,
  col,
  row,
  boxWidthPx,
  boxHeightPx,
  offsetXRatio = 0.2,
  offsetYRatio = 0.12,
) {
  if (
    !dataUrl ||
    typeof dataUrl !== "string" ||
    !dataUrl.startsWith("data:image/")
  ) {
    return;
  }
  const match = dataUrl.match(
    /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i,
  );
  if (!match) return;

  const ext =
    match[1].toLowerCase() === "jpg" ? "jpeg" : match[1].toLowerCase();
  const imageId = wb.addImage({
    base64: match[2],
    extension: ext === "webp" ? "png" : ext,
  });

  ws.addImage(imageId, {
    tl: { col: col - 1 + offsetXRatio, row: row - 1 + offsetYRatio },
    ext: {
      width: Math.max(24, boxWidthPx),
      height: Math.max(18, boxHeightPx),
    },
    editAs: "oneCell",
  });
}

export default function FormPreviewModal({
  ticket,
  settings,
  onClose,
  onSaveSignatures,
}) {
  const [esignEnabled, setEsignEnabled] = useState(false);
  const [signatures, setSignatures] = useState({});
  const [approvalMetas, setApprovalMetas] = useState({});
  const [activeSigModal, setActiveSigModal] = useState(null);
  const [savedSigHash, setSavedSigHash] = useState("");
  const [engNames, setEngNames] = useState({ ...DEFAULT_ENG_NAMES });
  const [saveStatus, setSaveStatus] = useState("");
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [isClosingWithWa, setIsClosingWithWa] = useState(false);
  const [printPreviewUrl, setPrintPreviewUrl] = useState("");
  const [signedBy, setSignedBy] = useState("");
  const printAreaRef = useRef(null);

  const defaultEngSpv =
    settings?.defaultEngSupervisor || DEFAULT_ENG_NAMES.supervisor;
  const defaultEngChief = settings?.defaultEngChief || DEFAULT_ENG_NAMES.chief;
  const defaultEngHrd =
    settings?.defaultEngManagerHrd || DEFAULT_ENG_NAMES.managerHrd;
  const defaultPresDir =
    settings?.presidentDirectorName || DEFAULT_ENG_NAMES.presidentDirector;

  useEffect(() => {
    if (!ticket?.id) return;
    setPrintPreviewUrl("");
    setSaveStatus("");

    const saved = loadSavedPreviewState(ticket.id);
    const mergedSignatures = {
      ...(ticket?.signatures || {}),
      ...(saved?.signatures || {}),
    };
    const mergedMetas = {
      ...(ticket?.approvalMetas || {}),
      ...(saved?.approvalMetas || {}),
    };

    setSignatures(mergedSignatures);
    setApprovalMetas(mergedMetas);
    setSavedSigHash(
      computeSignaturesHash(saved?.signatures || ticket?.signatures || {}),
    );

    setEngNames({
      admin:
        saved?.engNames?.admin ?? ticket?.engAdmin ?? DEFAULT_ENG_NAMES.admin,
      supervisor:
        saved?.engNames?.supervisor ?? ticket?.engSupervisor ?? defaultEngSpv,
      chief: saved?.engNames?.chief ?? ticket?.engChief ?? defaultEngChief,
      managerHrd:
        saved?.engNames?.managerHrd ?? ticket?.engManagerHrd ?? defaultEngHrd,
      presidentDirector:
        saved?.engNames?.presidentDirector ??
        ticket?.engPresidentDirector ??
        defaultPresDir,
    });

    setSignedBy(
      saved?.signedBy ??
        ticket?.divisionHeadSignedBy ??
        ticket?.reqGm ??
        ticket?.reqManager ??
        ticket?.reqChief ??
        ticket?.reqSupervisor ??
        "",
    );
  }, [ticket?.id, defaultEngSpv, defaultEngChief, defaultEngHrd, defaultPresDir]);

  useEffect(() => {
    return () => {
      document.body.classList.remove("wo-is-printing");
    };
  }, []);

  if (!ticket) return null;

  const docNumber = settings?.docNumber || "FM-IT-SOP-01-01";
  const companyName = settings?.companyName || "PT SINO INDAH JAYA";
  const issueDate = settings?.docIssueDate || "01 Desember 2025";
  const revision = settings?.docRevision || "01";
  const pageLabel = settings?.docPage || "1 dari 1";
  const cleanDepartment = normalizeDeptName(ticket.department);

  const verifyAndPersist = (
    nextSignatures = signatures,
    nextMetas = approvalMetas,
    nextEngNames = engNames,
    nextSignedBy = signedBy,
  ) => {
    const payload = {
      signatures: nextSignatures,
      approvalMetas: nextMetas,
      engNames: nextEngNames,
      signedBy: nextSignedBy,
      updatedAt: new Date().toISOString(),
    };
    const ok = savePreviewState(ticket.id, payload);
    const reloaded = loadSavedPreviewState(ticket.id);
    const nextHash = computeSignaturesHash(nextSignatures);
    const reloadedHash = computeSignaturesHash(reloaded?.signatures || {});

    if (ok && nextHash !== "" && reloadedHash === nextHash) {
      setSavedSigHash(reloadedHash);
      if (typeof onSaveSignatures === "function") {
        onSaveSignatures(ticket.id, payload);
      }
      return true;
    }
    return false;
  };

  const handleSaveButtonClick = () => {
    const ok = verifyAndPersist(signatures, approvalMetas, engNames, signedBy);
    setSaveStatus(ok ? "saved" : "error");
    setTimeout(() => setSaveStatus(""), 2500);
  };

  const handleApplyFromModal = (modalPayload) => {
    const { slotKey, imageData } = modalPayload;
    const nextSignatures = { ...signatures };
    nextSignatures[slotKey] =
      imageData && imageData.startsWith("data:image/")
        ? imageData
        : `stamp:${modalPayload.stampId || "OK"}:${modalPayload.hash || Date.now()}`;

    const nextMetas = {
      ...approvalMetas,
      [slotKey]: modalPayload,
    };

    setSignatures(nextSignatures);
    setApprovalMetas(nextMetas);

    const payload = {
      signatures: nextSignatures,
      approvalMetas: nextMetas,
      engNames,
      signedBy,
      updatedAt: new Date().toISOString(),
    };

    const ok = savePreviewState(ticket.id, payload);
    const reloaded = loadSavedPreviewState(ticket.id);
    const nextHash = computeSignaturesHash(nextSignatures);
    const reloadedHash = computeSignaturesHash(reloaded?.signatures || {});

    if (ok && nextHash !== "" && reloadedHash === nextHash) {
      setSavedSigHash(reloadedHash);
    } else {
      setSavedSigHash("");
    }
    if (typeof onSaveSignatures === "function") {
      onSaveSignatures(ticket.id, payload);
    }
  };

  const handleClearSignature = (slotKey) => {
    const nextSignatures = { ...signatures };
    delete nextSignatures[slotKey];
    const nextMetas = { ...approvalMetas };
    delete nextMetas[slotKey];

    setSignatures(nextSignatures);
    setApprovalMetas(nextMetas);

    const payload = {
      signatures: nextSignatures,
      approvalMetas: nextMetas,
      engNames,
      signedBy,
      updatedAt: new Date().toISOString(),
    };
    savePreviewState(ticket.id, payload);
    const nextHash = computeSignaturesHash(nextSignatures);
    setSavedSigHash(nextHash);
    if (typeof onSaveSignatures === "function") {
      onSaveSignatures(ticket.id, payload);
    }
  };

  const handleEngNameChange = (field, value) => {
    setEngNames((prev) => {
      const next = { ...prev, [field]: value };
      savePreviewState(ticket.id, {
        signatures,
        approvalMetas,
        engNames: next,
        signedBy,
        updatedAt: new Date().toISOString(),
      });
      return next;
    });
  };

  const handleSignedByChange = (value) => {
    setSignedBy(value);
    savePreviewState(ticket.id, {
      signatures,
      approvalMetas,
      engNames,
      signedBy: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const clearAllSignatures = () => {
    setSignatures({});
    setApprovalMetas({});
    setSavedSigHash("");
    const payload = {
      signatures: {},
      approvalMetas: {},
      engNames,
      signedBy,
      updatedAt: new Date().toISOString(),
    };
    savePreviewState(ticket.id, payload);
    if (typeof onSaveSignatures === "function") {
      onSaveSignatures(ticket.id, payload);
    }
  };

  const missingReqSignatures = [
    !signatures.req_by && "TTD Elektronik Request By (Peminta)",
  ].filter(Boolean);

  const missingEngNames = [
    !engNames.supervisor?.trim() && "Nama SUPERVISOR Engineering",
    !engNames.chief?.trim() && "Nama CHIEF Engineering",
  ].filter(Boolean);

  const missingEngSignatures = [
    !signatures.eng_spv && "TTD Elektronik SUPERVISOR Engineering",
    !signatures.eng_chief && "TTD Elektronik CHIEF Engineering",
  ].filter(Boolean);

  const missingRequirements = [
    ...missingReqSignatures,
    ...missingEngNames,
    ...missingEngSignatures,
  ];

  const currentSigHash = computeSignaturesHash(signatures);
  const isSignaturesSaved =
    currentSigHash !== "" &&
    savedSigHash !== "" &&
    savedSigHash === currentSigHash;

  const canPrint = missingRequirements.length === 0 && isSignaturesSaved;

  const formattedMissing = missingRequirements.map(
    (item) => MISSING_LABEL_MAP[item] || item,
  );

  const showApprovalBlockedAlert = (actionLabel = "dicetak") => {
    const lines = [];
    if (!isSignaturesSaved) {
      lines.push(
        "- TTD elektronik belum tersimpan (klik 'Simpan TTD' dan pastikan status Tersimpan).",
      );
    }
    if (formattedMissing.length > 0) {
      lines.push(`- Belum lengkap: ${formattedMissing.join(", ")}`);
    }

    alert(
      `Dokumen Work Order belum dapat ${actionLabel}.\n\n` +
        `${lines.join("\n")}\n\n` +
        `1. Peminta: wajib TTD elektronik Request By (SUPERVISOR–GM boleh manual).\n` +
        `2. Team Engineering: wajib melengkapi nama dan TTD elektronik sampai Chief (Manager HRD & President Director opsional / manual).`,
    );
  };

  const buildWhatsappReminderMessage = () => {
    const requester =
      approvalMetas?.req_by?.signerName || ticket.requesterName || "-";
    const section = ticket.section || ticket.lineLocation || "-";
    const jobType = ticket.jobType || "Repair";
    const desc = (ticket.description || "-").trim();
    const note = (signedBy || "").trim();

    return [
      `*Notifikasi Request Work Order (${companyName})*`,
      `No. Form: *${ticket.id || "-"}* (${docNumber})`,
      `Peminta: *${requester}*`,
      `Divisi / Dept: *${cleanDepartment}*`,
      `Section / Lokasi: ${section}`,
      `Jenis Pekerjaan: ${jobType}`,
      `Permintaan: ${desc}`,
      note ? `Catatan: ${note}` : null,
      `Mohon konfirmasi & TTD/review form WO tersebut.`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const sendWhatsappNotifications = async (message) => {
    const webhookUrl = (
      settings?.whatsappWebhookUrl ||
      localStorage.getItem("wo_wa_webhook_url") ||
      import.meta.env?.VITE_WA_WEBHOOK_URL ||
      ""
    ).trim();

    const payload = {
      action: "send_wo_whatsapp_reminder",
      ticketId: ticket.id || "",
      docNumber,
      requesterName:
        approvalMetas?.req_by?.signerName || ticket.requesterName || "",
      department: cleanDepartment,
      section: ticket.section || ticket.lineLocation || "",
      jobType: ticket.jobType || "Repair",
      description: ticket.description || "",
      recipients: WA_RECIPIENTS,
      message,
    };

    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return { sentViaWebhook: true };
    }

    const first = WA_RECIPIENTS[0];
    if (first?.phone) {
      const waUrl = `https://wa.me/${first.phone}?text=${encodeURIComponent(message)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    return { sentViaWebhook: false };
  };

  const handleCloseAndNotify = async () => {
    if (isClosingWithWa) return;
    const hasAnySigned =
      Object.keys(signatures || {}).length > 0 ||
      Object.keys(approvalMetas || {}).length > 0;

    if (!hasAnySigned) {
      onClose?.();
      return;
    }

    const confirmed = window.confirm(
      `Konfirmasi TTD selesai untuk ${ticket.id} dan kirim notifikasi WhatsApp ke Erwin, Yuda, dan Widya Januar?`,
    );
    if (!confirmed) {
      onClose?.();
      return;
    }

    setIsClosingWithWa(true);
    try {
      verifyAndPersist(signatures, approvalMetas, engNames, signedBy);
      const message = buildWhatsappReminderMessage();
      await sendWhatsappNotifications(message);
    } catch (err) {
      console.error("Gagal mengirim notifikasi WhatsApp:", err);
    } finally {
      setIsClosingWithWa(false);
      onClose?.();
    }
  };

  const manPowerRows = Array.from({ length: 5 }, (_, idx) => {
    const item = Array.isArray(ticket.manPowerLogs)
      ? ticket.manPowerLogs[idx]
      : null;
    return (
      item || {
        name: "",
        nip: "",
        date: "",
        startTime: "",
        endTime: "",
        total: "",
        sign: "",
      }
    );
  });

  const materialRows = Array.from({ length: 6 }, (_, idx) => {
    const item = Array.isArray(ticket.materialLogs)
      ? ticket.materialLogs[idx]
      : null;
    return (
      item || {
        name: "",
        qty: "",
        unit: "",
        description: "",
        remark: "",
        whSign: "",
      }
    );
  });

  const renderSheetCanvas = async (sheetEl, activeSignatures = signatures) => {
    await new Promise((r) => setTimeout(r, 140));

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const colorCtx = document.createElement("canvas").getContext("2d");
    const colorFnRegex =
      /(?:oklab|oklch|color-mix|lab|lch)\(\s*[^()]*(?:\([^()]*\)[^()]*)*\)/gi;

    const replaceModernColors = (cssText, fallback = "rgb(0, 0, 0)") => {
      if (typeof cssText !== "string") return cssText;
      return cssText.replace(colorFnRegex, (match) => {
        try {
          colorCtx.fillStyle = fallback;
          colorCtx.fillStyle = match;
          const res = colorCtx.fillStyle;
          return colorFnRegex.test(res) ? fallback : res;
        } catch {
          return fallback;
        }
      });
    };

    const canvas = await html2canvas(sheetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      ignoreElements: (el) => el.classList?.contains("no-print"),
      onclone: (clonedDoc) => {
        clonedDoc.querySelectorAll("style").forEach((styleTag) => {
          if (styleTag.textContent) {
            styleTag.textContent = replaceModernColors(
              styleTag.textContent,
              "rgb(0, 0, 0)",
            );
          }
        });

        clonedDoc
          .querySelectorAll("link[rel='stylesheet']")
          .forEach((linkTag) => {
            try {
              const sheet = Array.from(document.styleSheets).find(
                (s) =>
                  s.href &&
                  linkTag.href &&
                  s.href.includes(linkTag.getAttribute("href")),
              );
              if (sheet && sheet.cssRules) {
                const rulesText = Array.from(sheet.cssRules)
                  .map((rule) =>
                    replaceModernColors(rule.cssText, "rgb(0, 0, 0)"),
                  )
                  .join("\n");
                const cleanStyle = clonedDoc.createElement("style");
                cleanStyle.textContent = rulesText;
                linkTag.replaceWith(cleanStyle);
              }
            } catch {
              // Abaikan stylesheet lintas origin
            }
          });

        clonedDoc.querySelectorAll("[style]").forEach((el) => {
          const rawStyle = el.getAttribute("style");
          if (rawStyle) {
            el.setAttribute(
              "style",
              replaceModernColors(rawStyle, "rgb(0, 0, 0)"),
            );
          }
        });

        clonedDoc.querySelectorAll("[data-sig-key]").forEach((slotEl) => {
          const key = slotEl.getAttribute("data-sig-key");
          const dataUrl = activeSignatures?.[key];
          if (
            !approvalMetas?.[key] &&
            dataUrl &&
            dataUrl.startsWith("data:image/")
          ) {
            slotEl.innerHTML = "";
            const img = clonedDoc.createElement("img");
            img.src = dataUrl;
            img.alt = `TTD ${key}`;
            img.style.width = "100%";
            img.style.height = "100%";
            img.style.objectFit = "contain";
            img.style.display = "block";
            slotEl.appendChild(img);
          }
        });

        clonedDoc.querySelectorAll(".wo-name-input").forEach((inputEl) => {
          const span = clonedDoc.createElement("span");
          span.textContent = inputEl.value || "";
          span.style.display = "block";
          span.style.textAlign = "center";
          span.style.fontSize = "9px";
          span.style.fontWeight =
            inputEl.dataset.bold === "true" ? "600" : "500";
          inputEl.replaceWith(span);
        });

        const clonedSheet = clonedDoc.querySelector(".wo-sheet");
        if (clonedSheet) {
          clonedSheet.classList.remove("leading-tight");
          clonedSheet.style.width = "794px";
          clonedSheet.style.minWidth = "794px";
          clonedSheet.style.maxWidth = "794px";
          clonedSheet.style.margin = "0 auto";
          clonedSheet.style.backgroundColor = "#ffffff";
          clonedSheet.style.color = "#000000";
          clonedSheet.style.lineHeight = "1.35";

          clonedSheet.querySelectorAll("[class*='emerald']").forEach((hdr) => {
            hdr.style.backgroundColor = "#d1fae5";
            if (hdr.tagName === "TH" || hdr.tagName === "TD") {
              hdr.style.color = "#000000";
            }
          });

          clonedSheet.querySelectorAll("[class*='bg-slate']").forEach((hdr) => {
            hdr.style.backgroundColor = "#f1f5f9";
            if (hdr.tagName === "TH" || hdr.tagName === "TD") {
              hdr.style.color = "#000000";
            }
          });
        }
      },
    });

    return canvas;
  };

  const handleDownloadExcel = async () => {
    setIsExportingExcel(true);
    try {
      const saved = loadSavedPreviewState(ticket.id) || {};
      const activeSignatures = {
        ...(ticket?.signatures || {}),
        ...(saved?.signatures || {}),
        ...signatures,
      };
      const activeMetas = {
        ...(ticket?.approvalMetas || {}),
        ...(saved?.approvalMetas || {}),
        ...approvalMetas,
      };
      const activeEngNames = {
        admin: engNames.admin ?? saved?.engNames?.admin ?? ticket?.engAdmin ?? "",
        supervisor:
          engNames.supervisor ??
          saved?.engNames?.supervisor ??
          ticket?.engSupervisor ??
          defaultEngSpv,
        chief:
          engNames.chief ??
          saved?.engNames?.chief ??
          ticket?.engChief ??
          defaultEngChief,
        managerHrd:
          engNames.managerHrd ??
          saved?.engNames?.managerHrd ??
          ticket?.engManagerHrd ??
          defaultEngHrd,
        presidentDirector:
          engNames.presidentDirector ??
          saved?.engNames?.presidentDirector ??
          ticket?.engPresidentDirector ??
          defaultPresDir,
      };
      const activeNote =
        signedBy ?? saved?.signedBy ?? ticket?.divisionHeadSignedBy ?? "";

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Work Order", {
        views: [{ showGridLines: true }],
        pageSetup: {
          paperSize: 9,
          orientation: "portrait",
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 1,
          margins: {
            left: 0.25,
            right: 0.25,
            top: 0.25,
            bottom: 0.25,
            header: 0.1,
            footer: 0.1,
          },
        },
      });

      ws.columns = [
        { width: 12 },
        { width: 20 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 18 },
        { width: 20 },
      ];

      const thinBorder = {
        top: { style: "thin", color: { argb: "FF000000" } },
        left: { style: "thin", color: { argb: "FF000000" } },
        bottom: { style: "thin", color: { argb: "FF000000" } },
        right: { style: "thin", color: { argb: "FF000000" } },
      };

      const softGreenFill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFD1FAE5" },
      };

      const softSlateFill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1F5F9" },
      };

      const styleRange = (r1, c1, r2, c2, opts = {}) => {
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const cell = ws.getCell(r, c);
            cell.border = thinBorder;
            cell.font = {
              name: "Arial",
              size: opts.fontSize || 9.5,
              bold: Boolean(opts.bold),
              color: { argb: "FF000000" },
            };
            cell.alignment = {
              vertical: opts.vertical || "middle",
              horizontal: opts.horizontal || "left",
              wrapText: opts.wrapText !== false,
            };
            if (opts.fill) {
              cell.fill = opts.fill;
            }
          }
        }
      };

      const hasCustomLogo =
        settings?.brandSymbol === "custom" && settings?.customLogoDataUrl;

      ws.mergeCells("A1:B3");
      ws.getCell("A1").value = hasCustomLogo ? `\n\n${companyName}` : companyName;
      styleRange(1, 1, 3, 2, {
        bold: true,
        fontSize: 10,
        horizontal: "center",
        vertical: hasCustomLogo ? "bottom" : "middle",
      });
      if (hasCustomLogo) {
        addBase64ImageToExcel(
          wb,
          ws,
          settings.customLogoDataUrl,
          1,
          1,
          100,
          30,
          0.35,
          0.1,
        );
      }

      ws.mergeCells("C1:F1");
      ws.getCell("C1").value = "FORMULIR/양식";
      styleRange(1, 3, 1, 6, { bold: true, fontSize: 10, horizontal: "center" });

      ws.getCell("G1").value = "No. Dokumen";
      ws.getCell("H1").value = `: ${docNumber}`;
      styleRange(1, 7, 1, 8, { bold: true, fontSize: 9 });

      ws.mergeCells("C2:F3");
      ws.getCell("C2").value = "SURAT PERMINTAAN PEKERJAAN/작업 의뢰서";
      styleRange(2, 3, 3, 6, {
        bold: true,
        fontSize: 11,
        horizontal: "center",
        vertical: "middle",
      });

      ws.getCell("G2").value = "Tanggal Terbit";
      ws.getCell("H2").value = `: ${issueDate}`;
      styleRange(2, 7, 2, 8, { fontSize: 9 });

      ws.getCell("G3").value = "No. Revisi";
      ws.getCell("H3").value = `: ${revision}`;
      styleRange(3, 7, 3, 8, { fontSize: 9 });

      ws.mergeCells("A4:B4");
      ws.getCell("A4").value = `No. Form: ${ticket.id || ""}`;
      styleRange(4, 1, 4, 2, { bold: true, fontSize: 9 });

      ws.mergeCells("C4:F4");
      ws.getCell("C4").value =
        `Kategori: ${ticket.category || ""} · Lokasi: ${ticket.lineLocation || "-"}`;
      styleRange(4, 3, 4, 6, { fontSize: 9, horizontal: "right" });

      ws.getCell("G4").value = "Halaman";
      ws.getCell("H4").value = `: ${pageLabel}`;
      styleRange(4, 7, 4, 8, { fontSize: 9 });

      ws.getRow(1).height = 19;
      ws.getRow(2).height = 19;
      ws.getRow(3).height = 19;
      ws.getRow(4).height = 20;

      let r = 5;
      const identities = [
        ["Name/성명", ticket.requesterName || ""],
        ["NIP/사번", ticket.requesterNip || ""],
        ["Departement/부서", cleanDepartment],
        ["Section과 / 섹션", ticket.section || ticket.lineLocation || ""],
        ["Request Date/신청일", ticket.requestDate || ticket.createdAt || ""],
      ];

      const jobTypes = [
        { label: "Repair/수리", key: "Repair" },
        { label: "Remove & Install/제거 및 설치", key: "Remove & Install" },
        { label: "Service/서비스 / 점검", key: "Service" },
        { label: "Trouble/장애 / 문제", key: "Trouble" },
      ];

      ws.mergeCells(r, 5, r, 8);
      ws.getCell(r, 5).value = "Jenis Pekerjaan/작업 유형";
      styleRange(r, 5, r, 8, {
        bold: true,
        horizontal: "center",
        fill: softSlateFill,
      });

      for (let i = 0; i < identities.length; i++) {
        const curRow = r + i;
        ws.mergeCells(curRow, 1, curRow, 2);
        ws.getCell(curRow, 1).value = identities[i][0];
        ws.mergeCells(curRow, 3, curRow, 4);
        ws.getCell(curRow, 3).value = `: ${identities[i][1]}`;
        styleRange(curRow, 1, curRow, 4, {
          bold: i === 2,
          fontSize: 9,
          vertical: "middle",
        });

        if (i < jobTypes.length) {
          const jtRow = curRow + 1;
          const checked = ticket.jobType === jobTypes[i].key ? "✓" : "";
          ws.getCell(jtRow, 5).value = checked;
          ws.mergeCells(jtRow, 6, jtRow, 8);
          ws.getCell(jtRow, 6).value = jobTypes[i].label;
          styleRange(jtRow, 5, jtRow, 8, { fontSize: 9 });
          ws.getCell(jtRow, 5).alignment = {
            vertical: "middle",
            horizontal: "center",
          };
          ws.getCell(jtRow, 5).font = { name: "Arial", size: 9, bold: true };
        }
        ws.getRow(curRow).height = 18;
      }
      ws.getRow(r + identities.length).height = 18;

      r = r + identities.length + 1;
      ws.mergeCells(r, 1, r, 8);
      ws.getCell(r, 1).value = "Departement yang meminta :/요청 부서 :";
      ws.getCell(r, 1).font = { name: "Arial", size: 9, bold: true };
      ws.getRow(r).height = 16;

      r += 1;
      const reqHeaders = [
        "Request By/요청자",
        "SUPERVISOR",
        "CHIEF",
        "MANAGER",
        "GM",
      ];
      const reqNames = [
        activeMetas.req_by?.signerName || ticket.requesterName || "",
        activeMetas.req_spv?.signerName || ticket.reqSupervisor || "",
        activeMetas.req_chief?.signerName || ticket.reqChief || "",
        activeMetas.req_mgr?.signerName || ticket.reqManager || "",
        activeMetas.req_gm?.signerName || ticket.reqGm || "",
      ];
      const reqSigKeys = ["req_by", "req_spv", "req_chief", "req_mgr", "req_gm"];
      const spans8 = [
        [1, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 8],
      ];

      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        ws.getCell(r, s).value = reqHeaders[idx];
        styleRange(r, s, r, e, {
          bold: true,
          fontSize: 9,
          horizontal: "center",
          fill: softGreenFill,
        });
      });
      ws.getRow(r).height = 20;

      r += 1;
      const reqSigRow = r;
      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        styleRange(r, s, r, e, { horizontal: "center" });
        const sig = activeSignatures[reqSigKeys[idx]];
        if (sig && sig.startsWith("data:image/")) {
          addBase64ImageToExcel(wb, ws, sig, s, reqSigRow, 100, 38);
        } else if (activeMetas[reqSigKeys[idx]]) {
          ws.getCell(r, s).value =
            `APPROVED (${activeMetas[reqSigKeys[idx]].stampId || "E-SIGN"})`;
        }
      });
      ws.getRow(r).height = 38;

      r += 1;
      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        ws.getCell(r, s).value = reqNames[idx];
        styleRange(r, s, r, e, { horizontal: "center", fontSize: 9 });
      });
      ws.getRow(r).height = 17;

      r += 1;
      ws.mergeCells(r, 1, r, 8);
      ws.getCell(r, 1).value = "Departement yang mengerjalan : /작업 부서 :";
      ws.getCell(r, 1).font = { name: "Arial", size: 9, bold: true };
      ws.getRow(r).height = 16;

      r += 1;
      const engHeaders = [
        "Admin",
        "SUPERVISOR",
        "CHIEF",
        "MANAGER HRD",
        "PRESIDENT DIRECTOR",
      ];
      const engNameValues = [
        activeEngNames.admin,
        activeEngNames.supervisor,
        activeEngNames.chief,
        activeEngNames.managerHrd,
        activeEngNames.presidentDirector,
      ];
      const engSigKeys = [
        "eng_admin",
        "eng_spv",
        "eng_chief",
        "eng_hrd",
        "eng_presdir",
      ];

      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        ws.getCell(r, s).value = engHeaders[idx];
        styleRange(r, s, r, e, {
          bold: true,
          fontSize: 9,
          horizontal: "center",
          fill: softGreenFill,
        });
      });
      ws.getRow(r).height = 20;

      r += 1;
      const engSigRow = r;
      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        styleRange(r, s, r, e, { horizontal: "center" });
        const sig = activeSignatures[engSigKeys[idx]];
        if (sig && sig.startsWith("data:image/")) {
          addBase64ImageToExcel(wb, ws, sig, s, engSigRow, 100, 38);
        } else if (activeMetas[engSigKeys[idx]]) {
          ws.getCell(r, s).value =
            `APPROVED (${activeMetas[engSigKeys[idx]].stampId || "E-SIGN"})`;
        }
      });
      ws.getRow(r).height = 38;

      r += 1;
      spans8.forEach(([s, e], idx) => {
        if (s !== e) ws.mergeCells(r, s, r, e);
        ws.getCell(r, s).value = engNameValues[idx];
        styleRange(r, s, r, e, {
          horizontal: "center",
          fontSize: 9,
          bold: idx === 4,
        });
      });
      ws.getRow(r).height = 17;

      r += 1;
      ws.mergeCells(r, 1, r, 4);
      ws.getCell(r, 1).value = "Description/Photo/Layout/설명 / 사진 / 배치도";
      styleRange(r, 1, r, 4, {
        bold: true,
        fontSize: 9,
        horizontal: "center",
        fill: softSlateFill,
      });

      ws.mergeCells(r, 5, r, 8);
      ws.getCell(r, 5).value = "Uraian Pekerjaan & Penerima";
      styleRange(r, 5, r, 8, {
        bold: true,
        fontSize: 9,
        horizontal: "center",
        fill: softSlateFill,
      });
      ws.getRow(r).height = 18;

      r += 1;
      const detailRow = r;
      ws.mergeCells(detailRow, 1, detailRow, 4);
      ws.getCell(detailRow, 1).value = ticket.photoDataUrl
        ? ""
        : ticket.layoutNote || "";
      styleRange(detailRow, 1, detailRow, 4, { fontSize: 9, vertical: "top" });
      if (ticket.photoDataUrl) {
        addBase64ImageToExcel(
          wb,
          ws,
          ticket.photoDataUrl,
          1,
          detailRow,
          200,
          52,
        );
      }

      const execText =
        ticket.executorType === "Team Engineer"
          ? "[✓] Team Engineer   [ ] Vendor"
          : ticket.executorType === "Vendor"
            ? "[ ] Team Engineer   [✓] Vendor"
            : "[ ] Team Engineer   [ ] Vendor";
      const descText = [
        ticket.description || "",
        `Status: ${ticket.status || "-"} | Prioritas: ${ticket.priority || "-"}`,
        `Penerima: ${ticket.receiverName || ticket.assignedPic || "-"} | Tgl/Jam: ${ticket.receivedDate || "-"} ${ticket.receivedTime || ""}`,
        `Pelaksana: ${execText}`,
        activeNote ? `Catatan: ${activeNote}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      ws.mergeCells(detailRow, 5, detailRow, 8);
      ws.getCell(detailRow, 5).value = descText;
      styleRange(detailRow, 5, detailRow, 8, { fontSize: 9, vertical: "top" });
      ws.getRow(detailRow).height = 64;

      r += 1;
      ws.mergeCells(r, 1, r, 8);
      ws.getCell(r, 1).value = "Man Power Team Engineer / 엔지니어 투입 인원";
      styleRange(r, 1, r, 8, {
        bold: true,
        fontSize: 9,
        horizontal: "center",
        fill: softSlateFill,
      });
      ws.getRow(r).height = 18;

      r += 1;
      const mpHeaders = [
        "No",
        "Nama / 성명",
        "NIP / 사번",
        "Tanggal / 일자",
        "Mulai",
        "Selesai",
        "Total Jam",
        "Paraf / 서명",
      ];
      mpHeaders.forEach((h, idx) => {
        ws.getCell(r, idx + 1).value = h;
      });
      styleRange(r, 1, r, 8, { bold: true, fontSize: 9, horizontal: "center" });
      ws.getRow(r).height = 18;

      manPowerRows.forEach((row, idx) => {
        r += 1;
        const vals = [
          idx + 1,
          row.name || "",
          row.nip || "",
          row.date || "",
          row.startTime || "",
          row.endTime || "",
          row.total || "",
          row.sign || "",
        ];
        vals.forEach((v, cIdx) => {
          ws.getCell(r, cIdx + 1).value = v;
        });
        styleRange(r, 1, r, 8, { fontSize: 9 });
        [1, 5, 6, 7, 8].forEach((colIdx) => {
          ws.getCell(r, colIdx).alignment = {
            vertical: "middle",
            horizontal: "center",
          };
        });
        ws.getRow(r).height = 16;
      });

      r += 1;
      ws.mergeCells(r, 1, r, 8);
      ws.getCell(r, 1).value = "Material yang terpakai/사용 자재 / 소모품";
      styleRange(r, 1, r, 8, {
        bold: true,
        fontSize: 9,
        horizontal: "center",
        fill: softSlateFill,
      });
      ws.getRow(r).height = 18;

      r += 1;
      ws.getCell(r, 1).value = "No/번호";
      ws.getCell(r, 2).value = "Material/자재명";
      ws.getCell(r, 3).value = "Qty/수량";
      ws.getCell(r, 4).value = "Unit/단위";
      ws.mergeCells(r, 5, r, 6);
      ws.getCell(r, 5).value = "Description/설명";
      ws.getCell(r, 7).value = "Remark/비고";
      ws.getCell(r, 8).value = "Paraf Warehouse/창고 확인 서명";
      styleRange(r, 1, r, 8, {
        bold: true,
        fontSize: 8.5,
        horizontal: "center",
      });
      ws.getRow(r).height = 20;

      materialRows.forEach((mat, idx) => {
        r += 1;
        ws.getCell(r, 1).value = idx + 1;
        ws.getCell(r, 2).value = mat.name || "";
        ws.getCell(r, 3).value = mat.qty || "";
        ws.getCell(r, 4).value = mat.unit || "";
        ws.mergeCells(r, 5, r, 6);
        ws.getCell(r, 5).value = mat.description || "";
        ws.getCell(r, 7).value = mat.remark || "";
        ws.getCell(r, 8).value = mat.whSign || "";

        styleRange(r, 1, r, 8, { fontSize: 9 });
        [1, 3, 4, 8].forEach((colIdx) => {
          ws.getCell(r, colIdx).alignment = {
            vertical: "middle",
            horizontal: "center",
          };
        });
        ws.getRow(r).height = 16;
      });

      r += 1;
      ws.mergeCells(r, 1, r, 8);
      ws.getCell(r, 1).value =
        "Diisi Apabila Dikerjakan Oleh Team Vendor/외부 업체(벤더)가 작업한 경우 작성";
      styleRange(r, 1, r, 8, {
        bold: true,
        fontSize: 9,
        horizontal: "center",
        fill: softGreenFill,
      });
      ws.getRow(r).height = 18;

      r += 1;
      const vendorSigRow = r;
      const vendorSpans = [
        { s: 1, e: 2, key: "vendor_sec" },
        { s: 3, e: 5, key: "vendor_proj" },
        { s: 6, e: 8, key: "vendor_pic" },
      ];
      vendorSpans.forEach(({ s, e, key }) => {
        ws.mergeCells(r, s, r, e);
        styleRange(r, s, r, e, { horizontal: "center" });
        const sig = activeSignatures[key];
        if (sig && sig.startsWith("data:image/")) {
          addBase64ImageToExcel(wb, ws, sig, s, vendorSigRow, 120, 40);
        } else if (activeMetas[key]) {
          ws.getCell(r, s).value =
            `APPROVED (${activeMetas[key].stampId || "E-SIGN"})`;
        }
      });
      ws.getRow(r).height = 42;

      r += 1;
      const vendorLabels = [
        `Section Head${ticket.vendorSectionHead ? ` (${ticket.vendorSectionHead})` : ""}`,
        `Project Section head${ticket.vendorProjectHead ? ` (${ticket.vendorProjectHead})` : ""}`,
        `Vendor${ticket.vendorName ? ` (${ticket.vendorName})` : ""}`,
      ];
      vendorSpans.forEach(({ s, e }, idx) => {
        ws.mergeCells(r, s, r, e);
        ws.getCell(r, s).value = vendorLabels[idx];
        styleRange(r, s, r, e, { bold: true, fontSize: 9, horizontal: "center" });
      });
      ws.getRow(r).height = 17;

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeId = String(ticket.id || "WO").replace(/[^a-zA-Z0-9_-]/g, "_");
      a.href = url;
      a.download = `WO_${safeId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleDownloadPdfDirect = async () => {
    const saved = loadSavedPreviewState(ticket.id);
    const persistedHash = computeSignaturesHash(saved?.signatures || {});
    const isActuallySaved =
      currentSigHash !== "" &&
      savedSigHash !== "" &&
      savedSigHash === currentSigHash &&
      persistedHash === currentSigHash;

    if (missingRequirements.length > 0 || !isActuallySaved) {
      showApprovalBlockedAlert("diunduh sebagai PDF");
      return;
    }

    const sheetEl = printAreaRef.current;
    if (!sheetEl) return;

    const latestSignatures = {
      ...(saved?.signatures || {}),
      ...signatures,
    };

    setIsExportingPdf(true);
    try {
      const canvas = await renderSheetCanvas(sheetEl, latestSignatures);
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 4;
      const maxWidth = pageWidth - margin * 2;
      const maxHeight = pageHeight - margin * 2;

      let renderWidth = maxWidth;
      let renderHeight = (canvas.height * renderWidth) / canvas.width;

      if (renderHeight > maxHeight) {
        renderHeight = maxHeight;
        renderWidth = (canvas.width * renderHeight) / canvas.height;
      }

      const offsetX = Math.max(margin, (pageWidth - renderWidth) / 2);
      const offsetY = Math.max(margin, (pageHeight - renderHeight) / 2);

      pdf.addImage(
        imgData,
        "PNG",
        offsetX,
        offsetY,
        renderWidth,
        renderHeight,
        undefined,
        "FAST",
      );

      const safeId = String(ticket.id || "WO").replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`WO_${safeId}.pdf`);
    } catch (err) {
      console.error("Gagal export PDF:", err);
      alert(`Gagal membuat PDF: ${err?.message || "Unknown error"}`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrintDirect = async () => {
    const saved = loadSavedPreviewState(ticket.id);
    const persistedHash = computeSignaturesHash(saved?.signatures || {});
    const isActuallySaved =
      currentSigHash !== "" &&
      savedSigHash !== "" &&
      savedSigHash === currentSigHash &&
      persistedHash === currentSigHash;

    if (missingRequirements.length > 0 || !isActuallySaved) {
      showApprovalBlockedAlert("dicetak");
      return;
    }

    const sheetEl = printAreaRef.current;
    if (!sheetEl) {
      window.print();
      return;
    }

    const latestSignatures = {
      ...(saved?.signatures || {}),
      ...signatures,
    };

    setIsPreparingPrint(true);
    try {
      const canvas = await renderSheetCanvas(sheetEl, latestSignatures);
      const imgUrl = canvas.toDataURL("image/png");
      setPrintPreviewUrl(imgUrl);

      const imgEl = new Image();
      imgEl.src = imgUrl;
      if (imgEl.decode) {
        await imgEl.decode().catch(() => {});
      }

      document.body.classList.add("wo-is-printing");

      const cleanup = () => {
        document.body.classList.remove("wo-is-printing");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);

      await new Promise((r) => setTimeout(r, 140));
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const printFrame = document.createElement("iframe");
          printFrame.style.position = "fixed";
          printFrame.style.right = "0";
          printFrame.style.bottom = "0";
          printFrame.style.width = "0";
          printFrame.style.height = "0";
          printFrame.style.border = "0";
          document.body.appendChild(printFrame);

          const doc = printFrame.contentWindow?.document;
          if (doc && printFrame.contentWindow) {
            doc.open();
            doc.write(`
              <!doctype html>
              <html>
                <head>
                  <title>Work Order ${ticket.id || ""}</title>
                  <style>
                    @page { size: A4 portrait; margin: 5mm; }
                    html, body {
                      margin: 0;
                      padding: 0;
                      width: 100%;
                      height: 100%;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      background: #ffffff;
                    }
                    img {
                      max-width: 196mm;
                      max-height: 276mm;
                      width: auto;
                      height: auto;
                      object-fit: contain;
                    }
                  </style>
                </head>
                <body><img src="${imgUrl}" alt="Work Order" /></body>
              </html>
            `);
            doc.close();
            printFrame.contentWindow.focus();
            printFrame.contentWindow.print();
            setTimeout(() => {
              printFrame.remove();
              cleanup();
              setIsPreparingPrint(false);
            }, 1200);
          } else {
            window.print();
            setTimeout(() => {
              cleanup();
              setIsPreparingPrint(false);
            }, 1000);
          }
        });
      });
    } catch (err) {
      console.error("Gagal menyiapkan print:", err);
      document.body.classList.remove("wo-is-printing");
      setIsPreparingPrint(false);
      window.print();
    }
  };

  const hasAnySignature = Object.keys(signatures).length > 0;

  return (
    <div className="wo-modal-backdrop fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs overflow-y-auto flex items-start justify-center p-2 sm:p-5">
      <style>{`
        #wo-print-snapshot {
          display: none;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-sizing: border-box !important;
          }
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            min-width: 0 !important;
            max-width: 210mm !important;
            height: 297mm !important;
            overflow: hidden !important;
          }
          body.wo-is-printing #root,
          body.wo-is-printing > *:not(#wo-print-snapshot) {
            display: none !important;
          }
          body.wo-is-printing #wo-print-snapshot {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            z-index: 2147483647 !important;
            overflow: hidden !important;
          }
          body.wo-is-printing #wo-print-snapshot img {
            display: block !important;
            opacity: 1 !important;
            width: auto !important;
            height: auto !important;
            max-width: 196mm !important;
            max-height: 276mm !important;
            object-fit: contain !important;
            margin: 0 auto !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {printPreviewUrl &&
        createPortal(
          <div id="wo-print-snapshot">
            <img
              src={printPreviewUrl}
              alt={`Print Work Order ${ticket.id || ""}`}
            />
          </div>,
          document.body,
        )}

      <SignatureModal
        isOpen={Boolean(activeSigModal)}
        onClose={() => setActiveSigModal(null)}
        docNumber={ticket.id || "WO-DRAFT"}
        slotKey={activeSigModal?.key || ""}
        slotLabel={activeSigModal?.label || ""}
        initialApproval={
          activeSigModal ? approvalMetas[activeSigModal.key] : null
        }
        onApply={handleApplyFromModal}
      />

      <div className="wo-modal-card m-auto bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="no-print bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-teal-500/20 text-teal-200 border border-teal-400/30">
                {docNumber}
              </span>
              <h3 className="text-sm sm:text-base font-bold">
                Preview & Cetak Work Order — {ticket.id}
              </h3>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Kop standar IATF dengan format Work Order simpel, TTD peminta &
              pengerja, serta blok Vendor.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setEsignEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border transition ${
                esignEnabled
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : "bg-white/10 hover:bg-white/20 text-teal-200 border-white/15"
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              {esignEnabled ? "Mode TTD Elektronik: Aktif" : "TTD Elektronik"}
            </button>

            <button
              type="button"
              onClick={handleSaveButtonClick}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              {saveStatus === "saved" ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tersimpan
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Simpan TTD
                </>
              )}
            </button>

            {hasAnySignature && (
              <button
                type="button"
                onClick={clearAllSignatures}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                Reset TTD
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={isExportingExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {isExportingExcel ? "Membuat Excel..." : "Excel (.xlsx)"}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdfDirect}
              disabled={isExportingPdf}
              title={
                canPrint
                  ? "Download PDF"
                  : !isSignaturesSaved
                    ? "Simpan TTD elektronik terlebih dahulu"
                    : `Belum lengkap: ${formattedMissing.join(", ")}`
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-60 ${
                canPrint
                  ? "bg-teal-600 hover:bg-teal-500"
                  : "bg-slate-600 hover:bg-slate-500"
              }`}
            >
              <Download className="w-4 h-4" />
              {isExportingPdf ? "Membuat PDF..." : "Download PDF"}
            </button>

            <button
              type="button"
              onClick={handlePrintDirect}
              disabled={isPreparingPrint || isExportingPdf}
              title={
                canPrint
                  ? "Siap di-print"
                  : !isSignaturesSaved
                    ? "Simpan TTD elektronik terlebih dahulu"
                    : `Belum lengkap: ${formattedMissing.join(", ")}`
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-60 ${
                canPrint
                  ? "bg-sky-600 hover:bg-sky-500"
                  : "bg-slate-600 hover:bg-slate-500"
              }`}
            >
              <Printer className="w-4 h-4" />
              {isPreparingPrint ? "Menyiapkan Print..." : "Print Form"}
            </button>

            <button
              type="button"
              onClick={handleCloseAndNotify}
              disabled={isClosingWithWa}
              title="Konfirmasi selesai TTD & kirim notifikasi WhatsApp"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-60 text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="no-print bg-teal-50/70 border-b border-teal-200 px-4 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-col gap-1">
            <span className="text-teal-950 font-medium">
              {esignEnabled
                ? "Klik kotak TTD mana saja untuk membuka Signature Studio (coret, drag-drop gambar, stempel departemen, QR, atau pilih dari bar samping)."
                : "Mode TTD Manual aktif: kotak TTD tersimpan tetap ditampilkan (aktifkan TTD Elektronik untuk mengisi/mengubah)."}
            </span>
            {!canPrint ? (
              <span className="inline-flex items-start gap-1.5 text-amber-950 font-medium leading-snug">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  <strong>Cetak & PDF dikunci.</strong>{" "}
                  {!isSignaturesSaved ? (
                    <>
                      Simpan TTD elektronik terlebih dahulu (klik{" "}
                      <strong>Simpan TTD</strong>).{" "}
                    </>
                  ) : null}
                  {formattedMissing.length > 0 ? (
                    <>
                      Lengkapi TTD elektronik Peminta (<strong>Request By</strong>;
                      SUPERVISOR–GM boleh manual) dan informasikan{" "}
                      <strong>Team Engineering</strong> agar melengkapi data
                      & TTD s/d <strong>Chief</strong>.{" "}
                      <span className="font-semibold">
                        Belum lengkap: {formattedMissing.join(", ")}.
                      </span>{" "}
                    </>
                  ) : null}
                  <em>(Manager HRD & President Director boleh manual.)</em>
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                TTD tersimpan & persetujuan lengkap — dokumen siap dicetak
                atau diunduh sebagai PDF.
              </span>
            )}
          </div>
          <input
            type="text"
            value={signedBy}
            onChange={(e) => handleSignedByChange(e.target.value)}
            className="px-3 py-1 rounded-lg border border-teal-300 bg-white text-slate-800 text-xs w-full sm:w-72"
            placeholder="Catatan tambahan (opsional)"
          />
        </div>

        <div className="wo-sheet-scroll p-3 sm:p-6 overflow-x-auto bg-slate-100/70">
          <div
            ref={printAreaRef}
            className="wo-sheet min-w-[780px] mx-auto bg-white text-black border-2 border-black p-3 text-[10px] leading-snug"
          >
            <table className="w-full border-collapse border border-black mb-2">
              <tbody>
                <tr>
                  <td
                    rowSpan={3}
                    className="border border-black px-2 py-1 text-center align-middle w-[22%]"
                  >
                    {settings?.brandSymbol === "custom" &&
                    settings?.customLogoDataUrl ? (
                      <img
                        src={settings.customLogoDataUrl}
                        alt={companyName}
                        className="max-h-10 mx-auto object-contain mb-0.5"
                      />
                    ) : null}
                    <div className="text-[10px] font-bold">{companyName}</div>
                  </td>
                  <td className="border border-black px-2 py-1 font-bold text-center text-xs w-[48%]">
                    FORMULIR/양식
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-semibold w-[14%]">
                    No. Dokumen
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-bold w-[16%]">
                    : {docNumber}
                  </td>
                </tr>
                <tr>
                  <td
                    rowSpan={2}
                    className="border border-black px-2 py-1 font-bold text-center text-xs sm:text-sm align-middle"
                  >
                    SURAT PERMINTAAN PEKERJAAN/작업 의뢰서
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-semibold">
                    Tanggal Terbit
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px]">
                    : {issueDate}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-semibold">
                    No. Revisi
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px]">
                    : {revision}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-mono font-bold">
                    No. Form: {ticket.id}
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] text-right pr-3">
                    Kategori: <strong>{ticket.category}</strong> · Lokasi:{" "}
                    <strong>{ticket.lineLocation || "-"}</strong>
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px] font-semibold">
                    Halaman
                  </td>
                  <td className="border border-black px-2 py-0.5 text-[9.5px]">
                    : {pageLabel}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-black mb-2 text-[9.5px]">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold w-[18%]">
                    Name/성명
                  </td>
                  <td className="border border-black px-2 py-1 w-[32%]">
                    : {ticket.requesterName || ""}
                  </td>
                  <td
                    colSpan={2}
                    className="border border-black bg-slate-100 px-2 py-1 font-bold text-center"
                  >
                    Jenis Pekerjaan/작업 유형
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    NIP/사번
                  </td>
                  <td className="border border-black px-2 py-1">
                    : {ticket.requesterNip || ""}
                  </td>
                  <td className="border border-black px-2 py-1 w-[25%]">
                    <span className="inline-flex items-center align-middle">
                      <TickBox checked={ticket.jobType === "Repair"} />
                      <span className="ml-1.5">Repair/수리</span>
                    </span>
                  </td>
                  <td className="border border-black px-2 py-1 w-[25%]">
                    <span className="inline-flex items-center align-middle">
                      <TickBox checked={ticket.jobType === "Service"} />
                      <span className="ml-1.5">Service/서비스 / 점검</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Departement/부서
                  </td>
                  <td className="border border-black px-2 py-1 font-semibold">
                    : {cleanDepartment}
                  </td>
                  <td className="border border-black px-2 py-1">
                    <span className="inline-flex items-center align-middle">
                      <TickBox checked={ticket.jobType === "Remove & Install"} />
                      <span className="ml-1.5">
                        Remove & Install/제거 및 설치
                      </span>
                    </span>
                  </td>
                  <td className="border border-black px-2 py-1">
                    <span className="inline-flex items-center align-middle">
                      <TickBox checked={ticket.jobType === "Trouble"} />
                      <span className="ml-1.5">Trouble/장애 / 문제</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Section과 / 섹션
                  </td>
                  <td className="border border-black px-2 py-1">
                    : {ticket.section || ticket.lineLocation || ""}
                  </td>
                  <td
                    colSpan={2}
                    className="border border-black bg-slate-100 px-2 py-1 font-semibold"
                  >
                    <span className="mr-3 align-middle">Pelaksana:</span>
                    <span className="mr-3 inline-flex items-center align-middle">
                      <TickBox checked={ticket.executorType === "Team Engineer"} />
                      <span className="ml-1.5">Team Engineer</span>
                    </span>
                    <span className="inline-flex items-center align-middle">
                      <TickBox checked={ticket.executorType === "Vendor"} />
                      <span className="ml-1.5">Vendor</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Request Date/신청일
                  </td>
                  <td className="border border-black px-2 py-1">
                    : {ticket.requestDate || ticket.createdAt || ""}
                  </td>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Penerima / 수신자
                  </td>
                  <td className="border border-black px-2 py-1">
                    : {ticket.receiverName || ticket.assignedPic || ""}
                    {ticket.receivedDate ? ` (${ticket.receivedDate})` : ""}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="text-[9.5px] font-semibold mb-1">
              Departement yang meminta :/요청 부서 :
            </div>
            <table className="w-full border-collapse border border-black mb-2 text-[9.5px]">
              <thead>
                <tr className="bg-emerald-100/80">
                  <th className="border border-black px-1 py-1 w-[20%]">
                    Request By/요청자 *
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    SUPERVISOR
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    CHIEF
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    MANAGER
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    GM
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  {[
                    "req_by",
                    "req_spv",
                    "req_chief",
                    "req_mgr",
                    "req_gm",
                  ].map((key) => (
                    <td key={key} className="border border-black p-0.5">
                      <SignatureSlot
                        slotKey={key}
                        slotLabel={SLOT_LABELS[key]}
                        esignEnabled={esignEnabled}
                        signatureData={signatures[key]}
                        approvalMeta={approvalMetas[key]}
                        onOpenModal={(k, lbl) =>
                          setActiveSigModal({ key: k, label: lbl })
                        }
                        onClearSignature={handleClearSignature}
                        className="h-14"
                      />
                    </td>
                  ))}
                </tr>
                <tr className="h-5 text-[9px] font-medium text-center">
                  <td className="border border-black px-1 py-0.5">
                    {ticket.requesterName || ""}
                  </td>
                  <td className="border border-black px-1 py-0.5">
                    {ticket.reqSupervisor || ""}
                  </td>
                  <td className="border border-black px-1 py-0.5">
                    {ticket.reqChief || ""}
                  </td>
                  <td className="border border-black px-1 py-0.5">
                    {ticket.reqManager || ""}
                  </td>
                  <td className="border border-black px-1 py-0.5">
                    {ticket.reqGm || ""}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="text-[9.5px] font-semibold mb-1">
              Departement yang mengerjalan : /작업 부서 :
            </div>
            <table className="w-full border-collapse border border-black mb-2 text-[9.5px]">
              <thead>
                <tr className="bg-emerald-100/80">
                  <th className="border border-black px-1 py-1 w-[18%]">
                    Admin
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    SUPERVISOR *
                  </th>
                  <th className="border border-black px-1 py-1 w-[20%]">
                    CHIEF *
                  </th>
                  <th className="border border-black px-1 py-1 w-[21%]">
                    MANAGER HRD
                  </th>
                  <th className="border border-black px-1 py-1 w-[21%]">
                    PRESIDENT DIRECTOR
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  {[
                    "eng_admin",
                    "eng_spv",
                    "eng_chief",
                    "eng_hrd",
                    "eng_presdir",
                  ].map((key) => (
                    <td key={key} className="border border-black p-0.5">
                      <SignatureSlot
                        slotKey={key}
                        slotLabel={SLOT_LABELS[key]}
                        esignEnabled={esignEnabled}
                        signatureData={signatures[key]}
                        approvalMeta={approvalMetas[key]}
                        onOpenModal={(k, lbl) =>
                          setActiveSigModal({ key: k, label: lbl })
                        }
                        onClearSignature={handleClearSignature}
                        className="h-14"
                      />
                    </td>
                  ))}
                </tr>
                <tr className="h-6 text-[9px] font-medium text-center">
                  <td className="border border-black p-0.5">
                    <input
                      type="text"
                      value={engNames.admin}
                      onChange={(e) =>
                        handleEngNameChange("admin", e.target.value)
                      }
                      placeholder="Nama Admin"
                      className="wo-name-input w-full text-center text-[9px] font-medium bg-transparent focus:bg-sky-50 focus:outline-none px-1 py-0.5"
                    />
                  </td>
                  <td className="border border-black p-0.5">
                    <input
                      type="text"
                      value={engNames.supervisor}
                      onChange={(e) =>
                        handleEngNameChange("supervisor", e.target.value)
                      }
                      className="wo-name-input w-full text-center text-[9px] font-medium bg-transparent focus:bg-sky-50 focus:outline-none px-1 py-0.5"
                    />
                  </td>
                  <td className="border border-black p-0.5">
                    <input
                      type="text"
                      value={engNames.chief}
                      onChange={(e) =>
                        handleEngNameChange("chief", e.target.value)
                      }
                      className="wo-name-input w-full text-center text-[9px] font-medium bg-transparent focus:bg-sky-50 focus:outline-none px-1 py-0.5"
                    />
                  </td>
                  <td className="border border-black p-0.5">
                    <input
                      type="text"
                      value={engNames.managerHrd}
                      onChange={(e) =>
                        handleEngNameChange("managerHrd", e.target.value)
                      }
                      className="wo-name-input w-full text-center text-[9px] font-medium bg-transparent focus:bg-sky-50 focus:outline-none px-1 py-0.5"
                    />
                  </td>
                  <td className="border border-black p-0.5">
                    <input
                      type="text"
                      data-bold="true"
                      value={engNames.presidentDirector}
                      onChange={(e) =>
                        handleEngNameChange("presidentDirector", e.target.value)
                      }
                      className="wo-name-input w-full text-center text-[9px] font-semibold bg-transparent focus:bg-sky-50 focus:outline-none px-1 py-0.5"
                    />
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-black mb-2 text-[9.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black px-2 py-1 w-[45%]">
                    Description/Photo/Layout/설명 / 사진 / 배치도
                  </th>
                  <th className="border border-black px-2 py-1 w-[55%]">
                    Uraian Pekerjaan/작업 내용 설명
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="h-20 align-top">
                  <td className="border border-black p-1.5">
                    {ticket.photoDataUrl ? (
                      <img
                        src={ticket.photoDataUrl}
                        alt="Lampiran Foto / Layout"
                        className="max-h-16 mx-auto object-contain"
                      />
                    ) : (
                      <div className="text-slate-700">
                        {ticket.layoutNote || ""}
                      </div>
                    )}
                  </td>
                  <td className="border border-black p-1.5 whitespace-pre-wrap">
                    {ticket.description || ""}
                    {signedBy ? (
                      <div className="text-[9px] text-slate-700 mt-1">
                        Catatan: {signedBy}
                      </div>
                    ) : null}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-black mb-2 text-[9px]">
              <thead>
                <tr className="bg-slate-100">
                  <th
                    colSpan={8}
                    className="border border-black px-2 py-1 font-bold text-center text-[9.5px]"
                  >
                    Man Power Team Engineer / 엔지니어 투입 인원
                  </th>
                </tr>
                <tr>
                  <th className="border border-black px-1 py-0.5 w-[5%]">No</th>
                  <th className="border border-black px-1 py-0.5 w-[22%]">
                    Nama / 성명
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[13%]">
                    NIP / 사번
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[14%]">
                    Tanggal / 일자
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[10%]">
                    Mulai
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[10%]">
                    Selesai
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[11%]">
                    Total Jam
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[15%]">
                    Paraf / 서명
                  </th>
                </tr>
              </thead>
              <tbody>
                {manPowerRows.map((row, idx) => (
                  <tr key={idx} className="h-5">
                    <td className="border border-black px-1 py-0.5 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {row.name || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {row.nip || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {row.date || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {row.startTime || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {row.endTime || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {row.total || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {row.sign || ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className="w-full border-collapse border border-black mb-2 text-[9px]">
              <thead>
                <tr className="bg-slate-100">
                  <th
                    colSpan={7}
                    className="border border-black px-2 py-1 font-bold text-center text-[9.5px]"
                  >
                    Material yang terpakai/사용 자재 / 소모품
                  </th>
                </tr>
                <tr>
                  <th className="border border-black px-1 py-0.5 w-[7%]">
                    No/번호
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[20%]">
                    Material/자재명
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[9%]">
                    Qty/수량
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[9%]">
                    Unit/단위
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[24%]">
                    Description/설명
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[17%]">
                    Remark/비고
                  </th>
                  <th className="border border-black px-1 py-0.5 w-[14%]">
                    Paraf Warehouse/창고 확인 서명
                  </th>
                </tr>
              </thead>
              <tbody>
                {materialRows.map((mat, idx) => (
                  <tr key={idx} className="h-5">
                    <td className="border border-black px-1 py-0.5 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {mat.name || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {mat.qty || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {mat.unit || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {mat.description || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5">
                      {mat.remark || ""}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {mat.whSign || ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className="w-full border-collapse border border-black text-[9.5px]">
              <tbody>
                <tr className="bg-emerald-100/80">
                  <td
                    colSpan={3}
                    className="border border-black px-2 py-1 font-bold text-center text-[9.5px]"
                  >
                    Diisi Apabila Dikerjakan Oleh Team Vendor/외부 업체(벤더)가
                    작업한 경우 작성
                  </td>
                </tr>
                <tr>
                  {[
                    { key: "vendor_sec", w: "w-[33.33%]" },
                    { key: "vendor_proj", w: "w-[33.33%]" },
                    { key: "vendor_pic", w: "w-[33.34%]" },
                  ].map((item) => (
                    <td
                      key={item.key}
                      className={`border border-black p-0.5 ${item.w}`}
                    >
                      <SignatureSlot
                        slotKey={item.key}
                        slotLabel={SLOT_LABELS[item.key]}
                        esignEnabled={esignEnabled}
                        signatureData={signatures[item.key]}
                        approvalMeta={approvalMetas[item.key]}
                        onOpenModal={(k, lbl) =>
                          setActiveSigModal({ key: k, label: lbl })
                        }
                        onClearSignature={handleClearSignature}
                        className="h-16"
                      />
                    </td>
                  ))}
                </tr>
                <tr className="text-[9.5px] font-semibold text-center">
                  <td className="border border-black px-2 py-0.5">
                    Section Head
                    {ticket.vendorSectionHead
                      ? ` (${ticket.vendorSectionHead})`
                      : ""}
                  </td>
                  <td className="border border-black px-2 py-0.5">
                    Project Section head
                    {ticket.vendorProjectHead
                      ? ` (${ticket.vendorProjectHead})`
                      : ""}
                  </td>
                  <td className="border border-black px-2 py-0.5">
                    Vendor
                    {ticket.vendorName ? ` (${ticket.vendorName})` : ""}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
