import { useState } from 'react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    setError('');
    if (!query.trim()) {
      setError('Masukkan kata kunci pencarian.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/search?query=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Gagal mencari dokumen.');
      } else {
        setResults(data);
      }
    } catch (err) {
      setError('Tidak dapat terhubung ke backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-900">Cari Dokumen</h2>
        <p className="mt-2 text-sm text-slate-600">Masukkan topik atau kata kunci dari isi PDF untuk menemukan dokumen yang relevan. Ringkasan AI sudah tersedia untuk setiap dokumen.</p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyPress={(event) => event.key === 'Enter' && handleSearch()}
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 sm:flex-1"
            placeholder="Contoh: kucing, laut, obat, bosan"
          />
          <button
            onClick={handleSearch}
            className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            {loading ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>

      <div className="space-y-4">
        {results.length === 0 && !loading && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
            Ketik kata kunci dan klik Cari untuk melihat hasil.
          </div>
        )}

        {results.map((item) => (
          <div key={item.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/50">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">{item.originalName}</h3>
                <p className="mt-2 text-slate-600">{item.snippet}</p>
              </div>

              {item.summary && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">📋 Ringkasan AI:</p>
                  <p className="mt-2 text-sm text-slate-700">{item.summary}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <a
                  href={`/api/download/${item.id}`}
                  className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                  Download
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
