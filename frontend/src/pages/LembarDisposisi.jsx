import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft, Check } from "lucide-react";

const KEMENAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/f/f2/Lambang_Kementerian_Agama.svg";

export default function LembarDisposisi() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try { const { data } = await api.get(`/disposisi/${id}/full`); setData(data); }
      catch { navigate("/disposisi"); }
    })();
  }, [id, navigate]);

  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-500">Memuat…</div>;

  const { disposisi: d, surat: s, bidang } = data;
  const selected = new Set(d.bidang_ids || []);
  const bidangList = bidang.filter((b) => b.tipe === "bidang");
  const timList = bidang.filter((b) => b.tipe === "tim");
  const letters = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];

  return (
    <div className="min-h-screen bg-slate-100 py-6">
      <div className="max-w-[900px] mx-auto px-4 no-print mb-4 flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/disposisi")} data-testid="btn-back">
          <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
        </Button>
        <Button className="bg-kemenag hover:bg-kemenag-dark" data-testid="btn-print" onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" /> Cetak Lembar Disposisi
        </Button>
      </div>

      <div className="max-w-[900px] mx-auto bg-white shadow-md print-page" style={{ padding: "28px 36px" }}>
        {/* Kop Surat */}
        <div className="flex items-center gap-4 pb-3 border-b-4 border-black">
          <img src={KEMENAG_LOGO} alt="Kemenag" className="h-20 w-20" />
          <div className="flex-1 text-center">
            <div className="text-sm font-bold tracking-wide">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
            <div className="text-lg font-bold">KANTOR WILAYAH PROVINSI MALUKU</div>
            <div className="text-xs">Jl. Sudirman Hative Kecil Ambon</div>
            <div className="text-xs italic">website: maluku.kemenag.go.id</div>
          </div>
        </div>

        {/* Title */}
        <div className="text-center my-4 border border-black py-1.5">
          <div className="font-bold tracking-widest text-sm">LEMBAR DISPOSISI</div>
        </div>

        {/* Metadata Table */}
        <table className="w-full border-collapse text-xs">
          <tbody>
            <tr>
              <td className="border border-black p-1.5 w-[130px] font-semibold">Indeks Berkas</td>
              <td className="border border-black p-1.5">: {s?.indeks_berkas || "-"}</td>
              <td className="border border-black p-1.5 w-[180px]">Kode : {s?.kode_klasifikasi || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Tanggal Surat</td>
              <td className="border border-black p-1.5" colSpan={2}>: {s?.tanggal_surat || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Nomor Surat</td>
              <td className="border border-black p-1.5" colSpan={2}>: {s?.nomor_surat || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Asal Surat</td>
              <td className="border border-black p-1.5" colSpan={2}>: {s?.asal_surat || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Isi Ringkas</td>
              <td className="border border-black p-1.5" colSpan={2}>: {s?.isi_ringkas || s?.perihal || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Diterima Tanggal</td>
              <td className="border border-black p-1.5">: {s?.tanggal_diterima?.slice(0, 10) || "-"}</td>
              <td className="border border-black p-1.5">No. Agenda : {s?.no_agenda || "-"}</td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 font-semibold">Tanggal Penyelesaian</td>
              <td className="border border-black p-1.5" colSpan={2}>: {d.tanggal_penyelesaian || "-"}</td>
            </tr>
          </tbody>
        </table>

        {/* Isi Disposisi + Diteruskan */}
        <table className="w-full border-collapse text-xs mt-0">
          <tbody>
            <tr>
              <td className="border border-black p-2 align-top w-1/2" style={{ height: "260px" }}>
                <div className="font-semibold mb-2">Isi Disposisi :</div>
                <div className="whitespace-pre-wrap">{d.isi_disposisi}</div>
                {d.catatan && <div className="mt-3 text-slate-700 italic">Catatan: {d.catatan}</div>}
              </td>
              <td className="border border-black p-2 align-top w-1/2">
                <div className="font-semibold mb-2">Diteruskan Kepada :</div>
                <ol className="space-y-1 pl-2">
                  {bidangList.map((b, i) => (
                    <li key={b.id} className="flex items-start gap-2">
                      <span className="w-4">{i + 1}.</span>
                      <span className={selected.has(b.id) ? "font-bold" : ""}>{b.nama}</span>
                      {selected.has(b.id) && <Check className="w-3.5 h-3.5 text-black print:inline" />}
                    </li>
                  ))}
                  <li className="pl-0 mt-1"><span className="font-semibold">{bidangList.length + 1}. Sekretariat :</span></li>
                  <ol className="pl-6 space-y-1">
                    {timList.map((b, i) => (
                      <li key={b.id} className="flex items-start gap-2">
                        <span className="w-5">{letters[i]}.</span>
                        <span className={selected.has(b.id) ? "font-bold" : ""}>{b.nama}</span>
                        {selected.has(b.id) && <Check className="w-3.5 h-3.5 text-black print:inline" />}
                      </li>
                    ))}
                  </ol>
                </ol>
              </td>
            </tr>
            <tr>
              <td className="border border-black p-2" colSpan={2}>
                <div className="flex items-center gap-8">
                  <div className="font-semibold">paraf pengantar :</div>
                  <div className="flex-1 border-b border-black/40" style={{ minHeight: 22 }}></div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6 text-right text-xs">
          <div>Didisposisi oleh: <span className="font-semibold">{d.created_by_name}</span></div>
          <div>Tanggal: {d.created_at?.slice(0, 10)}</div>
        </div>
      </div>
    </div>
  );
}
