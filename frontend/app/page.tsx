
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Cloud, LayoutDashboard, Database, GraduationCap,
  Users, BookOpen, ClipboardList, Archive, Folder,
  FileText, Upload, RefreshCw, ArrowLeft, Home,
  CheckCircle, AlertCircle, X, FileSpreadsheet,
  FileImage, Trash2, Download, Eye, Plus, FolderPlus,
} from 'lucide-react';

const API = 'https://cloudspace-backend.vercel.app/api';

type StorageFile = {
  name: string;
  id: string | null;
  metadata: {
    size?: number;
    mimetype?: string;
  } | null;
};

const BUCKETS = [
  'bucket-akademik',
  'bucket-dosen',
  'bucket-materi',
  'bucket-administrasi',
  'bucket-arsip',
];

const descriptions: Record<string, string> = {
  'bucket-akademik': 'Penyimpanan data mahasiswa',
  'bucket-dosen': 'Penyimpanan data dosen',
  'bucket-materi': 'Penyimpanan materi perkuliahan',
  'bucket-administrasi': 'Dokumen administrasi',
  'bucket-arsip': 'Penyimpanan arsip akademik',
};

export default function HomePage() {
  const [buckets, setBuckets] = useState<any[]>([]);
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [selected, setSelected] = useState('');
  const [activePage, setActivePage] = useState('dashboard');
  const [currentPath, setCurrentPath] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [folderName, setFolderName] = useState('');
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [deleting, setDeleting] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function request(url: string, options?: RequestInit) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Permintaan gagal');
    }

    return data;
  }

  async function loadBuckets() {
    try {
      setLoading(true);
      const data = await request(`${API}/buckets`);
      setBuckets(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadFiles(bucket: string, path = '') {
    setSelected(bucket);
    setActivePage('buckets');
    setCurrentPath(path);
    setSearch('');
    setError('');
    setMessage('');
    setShowFolderForm(false);
    setLoading(true);

    try {
      const data = await request(
        `${API}/buckets/${encodeURIComponent(bucket)}/files?path=${encodeURIComponent(path)}`
      );
      setFiles(data);
    } catch (e: any) {
      setError(e.message);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }

  function backToDashboard() {
    setSelected('');
    setCurrentPath('');
    setFiles([]);
    setActivePage('dashboard');
    setError('');
    setMessage('');
  }

  function showAllBuckets() {
    setSelected('');
    setCurrentPath('');
    setFiles([]);
    setActivePage('buckets');
    setError('');
    setMessage('');
    loadBuckets();
  }

  function openFolder(name: string) {
    const path = currentPath
      ? `${currentPath}/${name}`
      : name;
    loadFiles(selected, path);
  }

  function goBackFolder() {
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    loadFiles(selected, parts.join('/'));
  }

  async function createFolder() {
    const name = folderName.trim();

    if (!name) {
      setError('Nama folder wajib diisi');
      return;
    }

    try {
      setError('');
      setMessage('');

      await request(`${API}/buckets/${encodeURIComponent(selected)}/folders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: currentPath,
          folderName: name,
        }),
      });

      setFolderName('');
      setShowFolderForm(false);
      await loadFiles(selected, currentPath);
      setMessage('Folder berhasil dibuat');
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function uploadFile(file: File) {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
    ];

    if (!allowed.includes(file.type)) {
      setError('Format file tidak diizinkan');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran maksimal file adalah 5 MB');
      return;
    }

    const form = new FormData();
    form.append('file', file);
    form.append('path', currentPath);

    try {
      setUploading(true);
      setError('');
      setMessage('');

      await request(`${API}/buckets/${encodeURIComponent(selected)}/upload`, {
        method: 'POST',
        body: form,
      });

      await loadFiles(selected, currentPath);
      setMessage('Dokumen berhasil diupload');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function getDocumentUrl(fileName: string, download = false) {
    const params = new URLSearchParams({
      path: currentPath,
      fileName,
      download: String(download),
    });

    return request(
      `${API}/buckets/${encodeURIComponent(selected)}/file-url?${params}`
    );
  }

  async function previewFile(fileName: string) {
    try {
      setError('');
      const result = await getDocumentUrl(fileName);

      const ext = fileName.split('.').pop()?.toLowerCase();

      if (!['pdf', 'jpg', 'jpeg'].includes(ext || '')) {
        setError('Preview tersedia untuk PDF dan gambar JPG/JPEG.');
        return;
      }

      setPreviewName(fileName);
      setPreviewUrl(result.signedUrl);
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function downloadFile(fileName: string) {
    try {
      setError('');
      const result = await getDocumentUrl(fileName, true);
      window.open(result.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deleteFile(fileName: string) {
    if (!window.confirm(`Hapus dokumen ${fileName}?`)) return;

    try {
      setDeleting(fileName);
      setError('');
      await request(
        `${API}/buckets/${encodeURIComponent(selected)}/files?${new URLSearchParams({
          path: currentPath,
          fileName,
        })}`,
        { method: 'DELETE' }
      );

      await loadFiles(selected, currentPath);
      setMessage('Dokumen berhasil dihapus');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeleting('');
    }
  }

  useEffect(() => {
    loadBuckets();
  }, []);

  const folders = files.filter(
    (f) => f.id === null && f.metadata === null
  );

  const documents = files.filter(
    (f) => f.id !== null || f.metadata !== null
  );

  const filteredFolders = folders.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredDocuments = documents.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  function bucketIcon(name: string) {
    const props = { size: 24, strokeWidth: 1.8 };
    switch (name) {
      case 'bucket-akademik': return <GraduationCap {...props} />;
      case 'bucket-dosen': return <Users {...props} />;
      case 'bucket-materi': return <BookOpen {...props} />;
      case 'bucket-administrasi': return <ClipboardList {...props} />;
      case 'bucket-arsip': return <Archive {...props} />;
      default: return <Database {...props} />;
    }
  }

  function fileIcon(name: string) {
    const ext = name.split('.').pop()?.toLowerCase();
    if (ext === 'xlsx') return <FileSpreadsheet size={23} color="#16865d" />;
    if (ext === 'jpg' || ext === 'jpeg') return <FileImage size={23} color="#548d79" />;
    return <FileText size={23} color="#4D8FCB" />;
  }

  function formatSize(size?: number) {
    if (size === undefined) return '-';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon"><Cloud size={27} /></span>
          <span>CloudSpace</span>
        </div>

        <p className="menu-label">MENU UTAMA</p>

        <button
          className={`menu ${activePage === 'dashboard' && !selected ? 'active' : ''}`}
          onClick={backToDashboard}
        >
          <LayoutDashboard size={19} /> Dashboard
        </button>

        <button
          className={`menu ${activePage === 'buckets' || !!selected ? 'active' : ''}`}
          onClick={showAllBuckets}
        >
          <Database size={19} /> Semua Bucket
        </button>

        <div className="sidebar-bottom">
          <p className="menu-label">STATUS SISTEM</p>
          <div className="system-status">
            <span className="online-dot"></span>
            Sistem terhubung
          </div>
          <small>CloudSpace v1.0</small>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <h2>
              {selected
                ? 'Manajemen Dokumen'
                : activePage === 'buckets'
                  ? 'Semua Bucket'
                  : 'Dashboard'}
            </h2>
            <p>Kelola penyimpanan dokumen akademik Anda.</p>
          </div>
          <div className="admin">
            <span className="avatar">A</span>
            <span>Administrator</span>
          </div>
        </header>

        {!selected && activePage === 'dashboard' && (
          <>
            <section className="welcome">
              <div>
                <span className="welcome-tag">CLOUD STORAGE SYSTEM</span>
                <h1>Selamat Datang!</h1>
                <p>Kelola, simpan, dan temukan dokumen akademik dengan mudah dalam satu sistem.</p>
              </div>
              <div className="cloud-art"><Cloud size={75} strokeWidth={1.2} /></div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <Database />
                <div><p>Total Bucket</p><h2>{buckets.length}</h2></div>
              </div>
              <div className="stat-card">
                <FileText />
                <div><p>Bucket Terpilih</p><h2>{selected ? 1 : 0}</h2></div>
              </div>
              <div className="stat-card">
                <Folder />
                <div><p>Status Penyimpanan</p><h2>Private</h2></div>
              </div>
            </section>
          </>
        )}

        {!selected && (
          <>
            <section className="section-heading">
              <div>
                <h2>Pilih Bucket</h2>
                <p>Pilih bucket untuk melihat folder dan dokumen.</p>
              </div>
              <button className="refresh" onClick={loadBuckets} disabled={loading}>
                <RefreshCw size={15} /> Refresh
              </button>
            </section>

            {error && <div className="error"><AlertCircle size={17} />{error}</div>}

            {loading ? (
              <p className="empty">Memuat bucket...</p>
            ) : (
              <section className="bucket-grid">
                {buckets.map((bucket) => (
                  <button
                    key={bucket.id || bucket.name}
                    className="bucket-card"
                    onClick={() => loadFiles(bucket.name)}
                  >
                    <div className="bucket-top">
                      <span className="bucket-icon">{bucketIcon(bucket.name)}</span>
                      <span className="private-label">PRIVATE</span>
                    </div>
                    <h3>{bucket.name.replace('bucket-', 'Bucket ')}</h3>
                    <p>{descriptions[bucket.name]}</p>
                    <div className="bucket-footer">
                      <span>Bucket Storage</span><span>→</span>
                    </div>
                  </button>
                ))}
              </section>
            )}
          </>
        )}

        {selected && (
          <section className="file-section">
            <div className="section-heading">
              <div>
                <h2>{selected}</h2>
                <p>Kelola folder dan dokumen penyimpanan.</p>
              </div>
              <button className="refresh" onClick={() => loadFiles(selected, currentPath)}>
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            <div className="navigation">
              <button className="refresh" onClick={backToDashboard}><Home size={15} /> Dashboard</button>
              <button className="refresh" onClick={showAllBuckets}><Database size={15} /> Semua Bucket</button>
              <button className="refresh" onClick={goBackFolder} disabled={!currentPath}><ArrowLeft size={15} /> Kembali</button>
            </div>

            <div className="breadcrumb">
              <Folder size={16} /> {selected}
              {currentPath && ` / ${currentPath}`}
            </div>

            {error && <div className="error"><AlertCircle size={17} />{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
            {message && <div className="success-message"><CheckCircle size={17}/>{message}<button onClick={() => setMessage('')}><X size={15}/></button></div>}

            <div style={{display:'flex',gap:9,flexWrap:'wrap',marginBottom:12}}>
              <button
                className="refresh"
                onClick={() => setShowFolderForm(!showFolderForm)}
              >
                <FolderPlus size={16}/> Buat Folder
              </button>

              <button
                className="refresh"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                <Upload size={16}/> {uploading ? 'Mengupload...' : 'Upload Dokumen'}
              </button>

              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                }}
              />
            </div>

            {showFolderForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createFolder();
                }}
                style={{
                  background:'#fff',
                  border:'1px solid #8BB9E2',
                  borderRadius:10,
                  padding:15,
                  marginBottom:14,
                }}
              >
                <strong style={{display:'block',marginBottom:9,color:'#294B70'}}>
                  Buat Folder Baru
                </strong>
                <input
                  className="search-input"
                  placeholder="Masukkan nama folder..."
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  maxLength={100}
                  required
                />
                <p style={{fontSize:10,color:'#8494A7',marginBottom:10}}>
                  Lokasi: {selected}{currentPath ? ` / ${currentPath}` : ' (folder utama)'}
                </p>
                <div style={{display:'flex',gap:8}}>
                  <button className="refresh" type="submit"><Plus size={15}/> Simpan Folder</button>
                  <button className="refresh" type="button" onClick={() => setShowFolderForm(false)}>Batal</button>
                </div>
              </form>
            )}

            <input
              className="search-input"
              placeholder="Cari folder atau dokumen..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {loading ? (
              <p className="empty">Memuat data...</p>
            ) : (
              <div className="file-list">
                {filteredFolders.map((folder) => (
                  <button
                    key={folder.name}
                    className="folder-item"
                    onClick={() => openFolder(folder.name)}
                  >
                    <span className="folder-icon"><Folder size={23}/></span>
                    <div>
                      <strong>{folder.name.replaceAll('_',' ')}</strong>
                      <small>Folder penyimpanan</small>
                    </div>
                    <span className="folder-arrow">Buka →</span>
                  </button>
                ))}

                {filteredDocuments.map((file) => (
                  <div className="file-item" key={file.name}>
                    <span>{fileIcon(file.name)}</span>
                    <div>
                      <strong>{file.name}</strong>
                      <small>
                        {file.metadata?.mimetype || 'Dokumen'} · {formatSize(file.metadata?.size)}
                      </small>
                    </div>
                    <button className="refresh" title="Preview" onClick={() => previewFile(file.name)}>
                      <Eye size={16}/>
                    </button>
                    <button className="refresh" title="Download" onClick={() => downloadFile(file.name)}>
                      <Download size={16}/>
                    </button>
                    <button
                      className="refresh"
                      title="Hapus"
                      disabled={deleting === file.name}
                      onClick={() => deleteFile(file.name)}
                    >
                      {deleting === file.name ? <RefreshCw size={16}/> : <Trash2 size={16}/>}
                    </button>
                  </div>
                ))}

                {!filteredFolders.length && !filteredDocuments.length && (
                  <p className="empty">Belum ada folder atau dokumen.</p>
                )}
              </div>
            )}
          </section>
        )}

        {previewUrl && (
          <div
            style={{
              position:'fixed',
              inset:0,
              zIndex:1000,
              background:'rgba(20,35,55,.75)',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              padding:20,
            }}
            onClick={() => setPreviewUrl('')}
          >
            <div
              style={{
                width:'min(900px,100%)',
                height:'85vh',
                background:'#fff',
                borderRadius:12,
                overflow:'hidden',
                display:'flex',
                flexDirection:'column',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{
                padding:12,
                display:'flex',
                alignItems:'center',
                justifyContent:'space-between',
                borderBottom:'1px solid #e5edf5',
              }}>
                <strong>{previewName}</strong>
                <button className="refresh" onClick={() => setPreviewUrl('')}>
                  <X size={17}/> Tutup
                </button>
              </div>
              <iframe
                src={previewUrl}
                title={previewName}
                style={{width:'100%',height:'100%',border:0}}
              />
            </div>
          </div>
        )}

        <footer>CloudSpace © 2026 | Sistem Pengelolaan Dokumen</footer>
      </section>
    </main>
  );
}
