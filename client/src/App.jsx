import { useState } from 'react';
import SearchPage from './components/SearchPage';
import UploadPage from './components/UploadPage';

function App() {
  const [activeTab, setActiveTab] = useState('search');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Docu-Search</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Cari, baca, dan ringkas PDF Anda dengan AI</h1>
            <p className="mt-3 max-w-2xl text-slate-600">Upload dokumen, cari berdasarkan konten, dan hasilkan ringkasan AI menggunakan Ollama.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className={`rounded-full px-5 py-2 text-sm font-medium transition ${activeTab === 'search' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`} onClick={() => setActiveTab('search')}>
              Cari Dokumen
            </button>
            <button className={`rounded-full px-5 py-2 text-sm font-medium transition ${activeTab === 'upload' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`} onClick={() => setActiveTab('upload')}>
              Upload PDF
            </button>
          </div>
        </header>

        {activeTab === 'search' ? <SearchPage /> : <UploadPage />}
      </div>
    </div>
  );
}

export default App;
