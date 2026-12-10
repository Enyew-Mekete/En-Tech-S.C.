import { useRef, useState } from "react";
import { Upload, Image as ImageIcon, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { resolveAssetUrl } from "../context/SiteDataContext";

interface ImageInputFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  required?: boolean;
}

export default function ImageInputField({
  label,
  value,
  onChange,
  placeholder = "/assets/image/services_web.jpg",
  required = false,
}: ImageInputFieldProps) {
  const { authFetch } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<{ ok: boolean; text: string } | null>(null);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!allowed.includes(file.type.toLowerCase())) {
      setUploadNote({ ok: false, text: "Only PNG, JPG, WEBP, or GIF images are supported." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadNote({ ok: false, text: "Image must be smaller than 5 MB." });
      return;
    }

    setUploading(true);
    setUploadNote(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read selected file"));
        reader.readAsDataURL(file);
      });

      const res = await authFetch("/api/admin/upload-image", {
        method: "POST",
        body: JSON.stringify({
          filename: file.name,
          dataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadNote({ ok: false, text: data.error || "Upload failed." });
        return;
      }
      onChange(data.url);
      setUploadNote({ ok: true, text: `Saved to database (${Math.round((data.sizeBytes || file.size) / 1024)} KB)` });
    } catch {
      setUploadNote({ ok: false, text: "Failed uploading image." });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-bold">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            <img
              src={resolveAssetUrl(value)}
              alt={label}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}
        </div>

        <input
          type="text"
          required={required}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setUploadNote(null);
          }}
          className="flex-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0C4D69]/20 focus:border-[#0C4D69]"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0])}
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="px-3.5 py-2 rounded-xl border border-[#0C4D69]/30 bg-[#0C4D69]/5 hover:bg-[#0C4D69]/10 text-[#0C4D69] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploading ? "Uploading..." : "Upload Image"}</span>
        </button>
      </div>

      {uploadNote && (
        <div
          className={`flex items-center gap-1.5 text-[11px] font-semibold ${
            uploadNote.ok ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {uploadNote.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          <span>{uploadNote.text}</span>
        </div>
      )}
    </div>
  );
}
