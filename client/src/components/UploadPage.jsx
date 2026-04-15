import { useEffect, useState } from 'react';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/documents');
      const data = await response.json();
      setDocuments(data);
    } catch (err) {
      setError('Gagal memuat daftar dokumen.');
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async () => {
    setError('');
    setMessage('');
    if (!file) {
      setError('Pilih file PDF terlebih dahulu.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setLoading(true);
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Upload gagal.');
      } else {
        setMessage(`File ${data.document.originalName} berhasil diunggah dan ringkasan AI sedang diproses.`);
        setFile(null);
        setTimeout(() => fetchDocuments(), 1000);
      }
    } catch (err) {
      setError('Tidak dapat terhubung ke backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setMessage('');
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Hapus dokumen gagal.');
      } else {
        setMessage('Dokumen berhasil dihapus.');
        fetchDocuments();
      }
    } catch (err) {
      setError('Tidak dapat terhubung ke backend.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-900">Upload PDF</h2>
        <p className="mt-2 text-sm text-slate-600">Unggah dokumen PDF untuk diindeks. Ringkasan AI akan dibuat otomatis saat upload selesai.</p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <label className="flex w-full cursor-pointer items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-slate-600 transition hover:border-slate-400 sm:w-auto">
            <input type="file" accept="application/pdf" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            {file ? file.name : 'Pilih file PDF'}
          </label>
          <button
            onClick={handleUpload}
            disabled={loading}
            className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:bg-slate-400"
          >
            {loading ? 'Mengunggah & Membuat Ringkasan...' : 'Unggah'}
          </button>
        </div>

        {message && <p className="mt-4 text-sm text-emerald-600">{message}</p>}
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-900">Daftar Dokumen</h2>
        <p className="mt-2 text-sm text-slate-600">Semua dokumen yang sudah Anda upload dengan ringkasan AI mereka.</p>

        <div className="mt-6 space-y-4">
          {documents.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-600">
              Belum ada dokumen yang diunggah.
            </div>
          )}

          {documents.map((doc) => (
            <div key={doc.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="text-base font-semibold text-slate-900">{doc.originalName}</p>
                <p className="text-sm text-slate-600">Diunggah: {new Date(doc.createdAt).toLocaleString('id-ID')}</p>
              </div>

              {doc.summary && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">📋 Ringkasan AI:</p>
                  <p className="mt-2 text-sm text-slate-700">{doc.summary}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <a
                  href={`/api/download/${doc.id}`}
                  className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                  Download
                </a>
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="rounded-2xl border border-red-300 bg-white px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
