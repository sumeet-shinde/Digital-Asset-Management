import { useEffect, useState } from 'react'
import './App.css'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024

function App() {
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedItem, setSelectedItem] = useState(null)
  const [mediaItems, setMediaItems] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [toast, setToast] = useState({ message: '', type: '' })
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('date-newest')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(3)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [mediaToDelete, setMediaToDelete] = useState(null)

  const showToast = (message, type) => {
    setToast({ message, type })
  }

  useEffect(() => {
    if (!toast.message) return undefined
    const timer = setTimeout(() => {
      setToast({ message: '', type: '' })
    }, 3000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchMedia = async () => {
    try {
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(pageSize),
        type: activeFilter,
        search: debouncedSearchTerm,
        sortBy,
      })

      const response = await fetch(`${BACKEND_URL}/api/media?${query.toString()}`)
      if (!response.ok) {
        throw new Error('Failed to fetch media')
      }

      const data = await response.json()
      setMediaItems(data.items || [])
      setTotalPages(data.pagination?.totalPages || 1)
      setTotalItems(data.pagination?.totalItems || 0)
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  useEffect(() => {
    fetchMedia()
  }, [currentPage, activeFilter, debouncedSearchTerm, sortBy])

  useEffect(() => {
    setCurrentPage(1)
  }, [activeFilter, searchTerm, sortBy])

  const handleUpload = async (event) => {
    event.preventDefault()
    if (!selectedFile) {
      showToast('Please choose a photo or video first.', 'error')
      return
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      showToast('File size should be under 100 MB.', 'error')
      return
    }

    const formData = new FormData()
    formData.append('media', selectedFile)

    try {
      setIsUploading(true)
      setUploadProgress(0)

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${BACKEND_URL}/api/media/upload`)

        xhr.upload.onprogress = (progressEvent) => {
          if (progressEvent.lengthComputable) {
            const percent = Math.round((progressEvent.loaded / progressEvent.total) * 100)
            setUploadProgress(percent)
          }
        }

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve()
            return
          }
          reject(new Error('Upload failed'))
        }

        xhr.onerror = () => {
          reject(new Error('Upload failed'))
        }

        xhr.send(formData)
      })

      setSelectedFile(null)
      showToast('Upload successful', 'success')
      setCurrentPage(1)
      fetchMedia()
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  const getMediaUrl = (item) => `${BACKEND_URL}/uploads/${item.filename}`
  const getDownloadUrl = (item) => `${BACKEND_URL}/api/media/download/${item._id}`
  const isImage = (type) => type.startsWith('image/')
  const isVideo = (type) => type.startsWith('video/')
  const isPdf = (type) => type === 'application/pdf'

  const handleDeleteMedia = async () => {
    if (!mediaToDelete) return

    try {
      const response = await fetch(`${BACKEND_URL}/api/media/${mediaToDelete._id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete media')
      }

      showToast('Media deleted successfully', 'success')
      setMediaToDelete(null)

      if (mediaItems.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1)
      } else {
        fetchMedia()
      }
    } catch (error) {
      showToast(error.message, 'error')
      setMediaToDelete(null)
    }
  }

  return (
    <main className="gallery-page">
      <header className="gallery-header">
        <h1>Photo & Video Gallery</h1>
        <p>Upload and manage photos/videos from your local machine.</p>
      </header>

      <form className="upload-form" onSubmit={handleUpload}>
        <input
          id="media-file-input"
          className="file-input-hidden"
          type="file"
          accept="image/*,video/*,application/pdf"
          onChange={(event) => {
            const file = event.target.files?.[0] || null
            if (file && file.size > MAX_FILE_SIZE_BYTES) {
              showToast('File should be under 100 MB', 'error')
              setSelectedFile(null)
              event.target.value = ''
              return
            }
            setSelectedFile(file)
          }}
        />
        <label htmlFor="media-file-input" className="file-picker-button">
          Choose file
        </label>
        <span className="file-name">{selectedFile ? selectedFile.name : 'No file chosen'}</span>
        <button type="submit" disabled={isUploading || !selectedFile}>
          {isUploading ? 'Uploading...' : 'Upload media'}
        </button>
      </form>

      <section className="gallery-toolbar" aria-label="Media filters">
        <button
          type="button"
          className={activeFilter === 'all' ? 'active' : ''}
          onClick={() => setActiveFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={activeFilter === 'photo' ? 'active' : ''}
          onClick={() => setActiveFilter('photo')}
        >
          Photos
        </button>
        <button
          type="button"
          className={activeFilter === 'video' ? 'active' : ''}
          onClick={() => setActiveFilter('video')}
        >
          Videos
        </button>
        <button
          type="button"
          className={activeFilter === 'pdf' ? 'active' : ''}
          onClick={() => setActiveFilter('pdf')}
        >
          PDFs
        </button>
      </section>

      <section className="advanced-controls" aria-label="Search and sort">
        <input
          type="text"
          placeholder="Search by file name..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
          <option value="date-newest">Date: Newest first</option>
          <option value="date-oldest">Date: Oldest first</option>
          <option value="name-az">Name: A to Z</option>
          <option value="name-za">Name: Z to A</option>
          <option value="size-largest">Size: Largest first</option>
          <option value="size-smallest">Size: Smallest first</option>
        </select>
      </section>

      <section className="gallery-grid" aria-label="Media gallery">
        {mediaItems.length === 0 && <p className="empty-state">No media found. Upload one.</p>}

        {mediaItems.map((item) => (
          <article
            key={item._id}
            className="media-card"
            role="button"
            tabIndex={0}
            onClick={() => setSelectedItem(item)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                setSelectedItem(item)
              }
            }}
          >
            <div className="media-preview">
              {isImage(item.type) ? (
                <img src={getMediaUrl(item)} alt={item.filename} loading="lazy" />
              ) : isVideo(item.type) ? (
                <video src={getMediaUrl(item)} muted />
              ) : (
                <div className="pdf-preview">
                  <span className="pdf-icon">PDF</span>
                </div>
              )}
              {isVideo(item.type) && <span className="media-badge">Video</span>}
              {isPdf(item.type) && <span className="media-badge">PDF</span>}
            </div>
            <div className="media-meta">
              <h2>{item.filename}</h2>
              <p>{(item.size / 1024 / 1024).toFixed(2)} MB</p>
              <div className="media-actions">
                <a
                  href={getDownloadUrl(item)}
                  className="download-link"
                  onClick={(event) => event.stopPropagation()}
                >
                  Download
                </a>
                <button
                  type="button"
                  className="delete-button"
                  aria-label="Delete media"
                  onClick={(event) => {
                    event.stopPropagation()
                    setMediaToDelete(item)
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-2 6h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9z" />
                  </svg>
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="pagination" aria-label="Pagination">
        <button
          type="button"
          onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
          disabled={currentPage === 1}
        >
          Prev
        </button>

        <button type="button" className="active">
          {currentPage}
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
      </section>

      <p className="pagination-summary">
        Page {currentPage} of {totalPages} ({totalItems} total items)
      </p>

      {selectedItem && (
        <section className="preview-modal" aria-modal="true" role="dialog">
          <div className="preview-content">
            <button
              type="button"
              className="close-button"
              onClick={() => setSelectedItem(null)}
              aria-label="Close preview"
            >
              x
            </button>
            <h3>{selectedItem.filename}</h3>
            {isImage(selectedItem.type) ? (
              <img
                src={getMediaUrl(selectedItem)}
                alt={selectedItem.filename}
                className="preview-media"
              />
            ) : isVideo(selectedItem.type) ? (
              <video src={getMediaUrl(selectedItem)} controls autoPlay className="preview-media">
                <track kind="captions" />
              </video>
            ) : (
              <iframe
                src={`${getMediaUrl(selectedItem)}#toolbar=1&navpanes=1&scrollbar=1`}
                title={selectedItem.filename}
                className="preview-pdf"
              />
            )}
          </div>
        </section>
      )}

      {mediaToDelete && (
        <section className="confirm-modal" aria-modal="true" role="dialog">
          <div className="confirm-content">
            <h3>Do you want to delete this media file?</h3>
            <div className="confirm-actions">
              <button type="button" className="confirm-yes" onClick={handleDeleteMedia}>
                Yes
              </button>
              <button type="button" className="confirm-no" onClick={() => setMediaToDelete(null)}>
                No
              </button>
            </div>
          </div>
        </section>
      )}

      {isUploading && (
        <section className="upload-progress-modal" aria-modal="true" role="dialog">
          <div className="upload-progress-content">
            <h3>Uploading media...</h3>
            <div className="upload-progress-track">
              <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
            <p className="upload-progress-text">{uploadProgress}%</p>
          </div>
        </section>
      )}

      {toast.message && (
        <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
          {toast.message}
        </div>
      )}
    </main>
  )
}

export default App
