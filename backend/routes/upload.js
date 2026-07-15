/**
 * Route d'upload d'images (POST /api/upload).
 */
import multer from 'multer'
import { authMiddleware } from '../middleware/auth.js'
import { UPLOAD_MAX_MB } from '../config.js'

export function mountUpload(app, upload) {
  app.post(
    '/api/upload',
    authMiddleware,
    (req, res, next) => {
      upload.single('image')(req, res, (err) => {
        if (!err) return next()
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            error: `Fichier trop volumineux (maximum ${UPLOAD_MAX_MB} Mo). Réduisez la taille ou augmentez UPLOAD_MAX_MB dans backend/.env.`,
          })
        }
        // Erreur du fileFilter (type non autorisé) : message explicite
        if (!(err instanceof multer.MulterError) && err?.message) {
          return res.status(400).json({ error: err.message })
        }
        console.error('[upload]', err)
        return res.status(400).json({ error: "Envoi du fichier impossible." })
      })
    },
    (req, res) => {
      if (!req.file) return res.status(400).json({ error: 'Aucun fichier' })
      const url = `/upload/${req.file.filename}`
      res.json({ url })
    },
  )
}
