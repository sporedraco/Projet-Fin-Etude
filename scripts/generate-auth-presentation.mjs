/**
 * Génère Docs/Authentification-SauccisApp.pptx (les 3 modes d'authentification).
 * Usage : node scripts/generate-auth-presentation.mjs
 */
import pptxgen from 'pptxgenjs'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outPath = path.join(__dirname, '..', 'Docs', 'Authentification-SauccisApp.pptx')

const pptx = new pptxgen()
pptx.layout = 'LAYOUT_16x9'
pptx.author = 'SauccisApp'
pptx.title = 'Les 3 authentifications'

function addTitleSlide(title, subtitle) {
  const s = pptx.addSlide()
  s.addText(title, { x: 0.5, y: 1.8, w: 9, fontSize: 36, bold: true, color: '2563EB' })
  if (subtitle) s.addText(subtitle, { x: 0.5, y: 3, w: 9, fontSize: 18, color: '666666' })
}

function addBulletSlide(title, lines) {
  const s = pptx.addSlide()
  s.addText(title, { x: 0.5, y: 0.4, w: 9, fontSize: 28, bold: true, color: '1e293b' })
  s.addText(lines.join('\n'), { x: 0.5, y: 1.2, w: 9, fontSize: 18, bullet: true, color: '334155' })
}

addTitleSlide('Les 3 modes d’authentification', 'SauccisApp — e-mail, 2FA e-mail, téléphone (SMS)')

addBulletSlide('Plan', [
  '1. E-mail + mot de passe (classique, 1 étape si 2FA désactivée)',
  '2. Double authentification par e-mail (mot de passe + code e-mail)',
  '3. Connexion par numéro de téléphone (SMS + code)',
  'Les modes 2 et 3 partagent POST /api/login/verify (sessionId + code)',
])

addBulletSlide('1 — E-mail + mot de passe', [
  'Formulaire : e-mail + mot de passe → POST /api/login',
  'Si USE_EMAIL_2FA=false : réponse immédiate token + user (JWT)',
  'Si USE_EMAIL_2FA=true : pas de JWT tout de suite → voir diapo suivante (2FA)',
])

addBulletSlide('2 — Double authentification (2FA) e-mail', [
  'Après bon mot de passe : code à 6 chiffres envoyé par e-mail (SMTP) ou log serveur',
  'Réponse : twoFactorRequired + sessionId (sans JWT)',
  'Utilisateur saisit le code → POST /api/login/verify',
  'Succès : token + user — Désactivation : USE_EMAIL_2FA=false dans backend/.env',
])

addBulletSlide('3 — Connexion par téléphone (SMS)', [
  'Prérequis : numéro enregistré sur le compte (inscription ou profil)',
  'POST /api/auth/phone/request avec le numéro → code par SMS (Twilio) ou logs',
  'Même écran code 6 chiffres que la 2FA e-mail',
  'POST /api/login/verify → JWT — Config : Twilio dans .env (voir Docs/AUTH_PHONE.md)',
])

addBulletSlide('Synthèse', [
  'Classique (sans 2FA) : une route POST /login',
  '2FA e-mail : /login puis /login/verify',
  'Téléphone : /auth/phone/request puis /login/verify',
  'Sécurité : bcrypt, OTP limité dans le temps, tentatives max',
])

addTitleSlide('Documentation', 'Docs/GUIDE_TROIS_AUTHENTIFICATIONS.md — AUTH_2FA.md — AUTH_PHONE.md')

await pptx.writeFile({ fileName: outPath })
console.log('Créé :', outPath)
