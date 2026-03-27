import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react'
import { Button } from '../ui/button'
import { Mic, MicOff, PhoneOff, Loader2, Monitor, MonitorOff, Video, VideoOff } from 'lucide-react'
import { toast } from 'sonner'
import { getWebSocketUrl } from '@/lib/wsUrl'
import { getImageFullUrl } from '@/services/upload'
import type { Channel } from '@/types'

interface Participant {
  userId: number
  username: string
  avatar?: string
}

interface VoiceCallViewProps {
  channel: Channel
  token: string | null
  apiBase: string
  currentUserId?: number
  currentUsername?: string
  currentUserAvatar?: string
  /** Appelé quand la liste des participants change (pour afficher le compteur dans la sidebar) */
  onParticipantsCountChange?: (channelId: number, count: number) => void
}

const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }]

export function VoiceCallView({ channel, token, apiBase, currentUserId, currentUsername, currentUserAvatar, onParticipantsCountChange }: VoiceCallViewProps) {
  const [participants, setParticipants] = useState<Participant[]>([])
  const [joined, setJoined] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [muted, setMuted] = useState(false)
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [screenSharing, setScreenSharing] = useState(false)
  const [remoteVideoActive, setRemoteVideoActive] = useState(false)
  const [remoteAvatarFallback, setRemoteAvatarFallback] = useState('')
  const [localPfpLoadFailed, setLocalPfpLoadFailed] = useState(false)
  const [remotePfpLoadFailed, setRemotePfpLoadFailed] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const remoteStreamRef = useRef<MediaStream | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const peersRef = useRef<Map<number, RTCPeerConnection>>(new Map())
  const onParticipantsCountChangeRef = useRef(onParticipantsCountChange)
  onParticipantsCountChangeRef.current = onParticipantsCountChange

  const wsUrl = getWebSocketUrl(apiBase)
  const apiPrefix = apiBase.endsWith('/api') ? apiBase : `${apiBase}/api`
  const canUseCalls = Boolean(wsUrl && token)

  const sendSignal = useCallback((targetUserId: number, payload: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'signal', targetUserId, payload }))
    }
  }, [])

  /** Vidéo réellement visible : track live, pas coupée (côté distant : souvent muted quand l’autre désactive la caméra). */
  const streamHasActiveVideo = useCallback((ms: MediaStream | null) => {
    if (!ms) return false
    return ms.getVideoTracks().some(
      (t) => t.readyState === 'live' && t.enabled && !t.muted,
    )
  }, [])

  const bindRemoteStreamVideoState = useCallback(
    (ms: MediaStream) => {
      const update = () => setRemoteVideoActive(streamHasActiveVideo(ms))
      update()
      ms.getVideoTracks().forEach((t) => {
        t.onmute = update
        t.onunmute = update
        t.onended = update
      })
    },
    [streamHasActiveVideo],
  )

  const leaveCall = useCallback(() => {
    peersRef.current.forEach((pc) => { pc.close() })
    peersRef.current.clear()
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'leave' }))
      wsRef.current.close()
      wsRef.current = null
    }
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    setJoined(false)
    setParticipants([])
    setScreenSharing(false)
    setRemoteVideoActive(false)
  }, [channel.id])

  const joinCall = useCallback(async () => {
    if (!canUseCalls) {
      toast.error('Connexion impossible. Vérifiez le backend et votre connexion.')
      return
    }
    setConnecting(true)
    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token }))
      }

      ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'auth_ok') {
            ws.send(JSON.stringify({ type: 'join', channelId: channel.id }))
          } else if (data.type === 'joined') {
            setJoined(true)
            setConnecting(false)
            toast.success("Vous êtes dans l'appel")
          } else if (data.type === 'participants') {
            const list = data.participants || []
            setParticipants(list)
            onParticipantsCountChangeRef.current?.(channel.id, list.length)
            if (currentUserId == null) return
            const stream = localStreamRef.current
            for (const p of list) {
              if (p.userId === currentUserId || peersRef.current.has(p.userId)) continue
              if (!stream) continue
              const pc = new RTCPeerConnection({ iceServers })
              peersRef.current.set(p.userId, pc)
              stream.getTracks().forEach((track) => pc.addTrack(track, stream))
              pc.ontrack = (e) => {
                const ms = e.streams[0]
                remoteStreamRef.current = ms
                if (remoteVideoRef.current) remoteVideoRef.current.srcObject = ms
                bindRemoteStreamVideoState(ms)
              }
              pc.onicecandidate = (e) => {
                if (e.candidate) sendSignal(p.userId, { type: 'ice', candidate: e.candidate.toJSON?.() ?? e.candidate })
              }
              const offer = await pc.createOffer()
              await pc.setLocalDescription(offer)
              sendSignal(p.userId, { type: 'offer', sdp: offer })
            }
          } else if (data.type === 'error') {
            toast.error(data.error || 'Erreur')
            setConnecting(false)
          } else if (data.type === 'signal' && data.fromUserId != null && data.payload) {
            const { fromUserId, payload } = data
            let pc = peersRef.current.get(fromUserId)
            if (payload.type === 'offer') {
              if (!pc) {
                pc = new RTCPeerConnection({ iceServers })
                peersRef.current.set(fromUserId, pc)
                const stream = localStreamRef.current
                if (stream) stream.getTracks().forEach((track) => pc!.addTrack(track, stream))
                pc.ontrack = (e) => {
                  const ms = e.streams[0]
                  remoteStreamRef.current = ms
                  if (remoteVideoRef.current) remoteVideoRef.current.srcObject = ms
                  bindRemoteStreamVideoState(ms)
                }
                pc.onicecandidate = (e) => {
                  if (e.candidate) sendSignal(fromUserId, { type: 'ice', candidate: e.candidate.toJSON?.() ?? e.candidate })
                }
              }
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
              const answer = await pc.createAnswer()
              await pc.setLocalDescription(answer)
              sendSignal(fromUserId, { type: 'answer', sdp: answer })
            } else if (payload.type === 'answer' && pc) {
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
            } else if (payload.type === 'ice' && payload.candidate && pc) {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate))
            }
          }
        } catch (_) {}
      }

      ws.onerror = () => {
        toast.error('Erreur WebSocket')
        setConnecting(false)
      }
      ws.onclose = () => {
        leaveCall()
        setConnecting(false)
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur de connexion')
      setConnecting(false)
    }
  }, [canUseCalls, channel.id, token, wsUrl, leaveCall, sendSignal, currentUserId, bindRemoteStreamVideoState])

  // Demander micro + caméra quand on rejoint (phase 5.2 : vidéo optionnelle)
  useEffect(() => {
    if (!joined) return
    let stream: MediaStream | null = null
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
        localStreamRef.current = stream
        if (localVideoRef.current) localVideoRef.current.srcObject = stream
        if (stream.getVideoTracks().length === 0) setVideoEnabled(false)
      } catch (e) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          localStreamRef.current = stream
          if (localVideoRef.current) localVideoRef.current.srcObject = stream
          setVideoEnabled(false)
        } catch (e2) {
          toast.error('Accès micro refusé')
        }
      }
    })()
    return () => {
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [joined])

  useEffect(() => {
    return () => { leaveCall() }
  }, [leaveCall])

  const remotePeer = useMemo(
    () => participants.find((p) => currentUserId == null || p.userId !== currentUserId) ?? null,
    [participants, currentUserId],
  )

  useEffect(() => {
    setLocalPfpLoadFailed(false)
  }, [currentUserAvatar])

  useEffect(() => {
    setRemotePfpLoadFailed(false)
    setRemoteAvatarFallback('')
  }, [remotePeer?.avatar, remotePeer?.username])

  useEffect(() => {
    if (!remotePeer?.username || !token || !apiPrefix) return
    if ((remotePeer.avatar ?? '').trim()) return
    let cancelled = false
    fetch(`${apiPrefix}/profile/${encodeURIComponent(remotePeer.username)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { avatar?: string; avatar_url?: string } | null) => {
        if (cancelled || !data) return
        setRemoteAvatarFallback((data.avatar ?? data.avatar_url ?? '').trim())
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [remotePeer?.username, remotePeer?.avatar, token, apiPrefix])

  const localAvatarRaw = (currentUserAvatar ?? '').trim()
  const remoteAvatarRaw = (remotePeer?.avatar ?? '').trim() || remoteAvatarFallback
  const localProfileUrl = localAvatarRaw ? getImageFullUrl(localAvatarRaw) : ''
  const remoteProfileUrl = remoteAvatarRaw ? getImageFullUrl(remoteAvatarRaw) : ''
  const showLocalPfpImage = Boolean(localProfileUrl && !localPfpLoadFailed)
  const showRemotePfpImage = Boolean(remoteProfileUrl && !remotePfpLoadFailed)
  const useExpandedVideoView = screenSharing || videoEnabled || remoteVideoActive
  const localShowsVideoTile = (videoEnabled && !screenSharing) || screenSharing
  const remoteShowsVideoTile = remoteVideoActive

  /** Après bascule grille / ronde ou réactivation caméra, le <video> peut être remonté sans srcObject. */
  useLayoutEffect(() => {
    if (!joined) return
    const el = localVideoRef.current
    const stream = localStreamRef.current
    if (!el) return
    if (screenSharing && screenStreamRef.current) {
      el.srcObject = screenStreamRef.current
    } else if (stream) {
      el.srcObject = stream
    }
    void el.play().catch(() => {})
  }, [joined, videoEnabled, screenSharing, useExpandedVideoView, remotePeer])

  useLayoutEffect(() => {
    if (!joined) return
    const el = remoteVideoRef.current
    const ms = remoteStreamRef.current
    if (!el || !ms) return
    el.srcObject = ms
    void el.play().catch(() => {})
  }, [joined, useExpandedVideoView, remotePeer, remoteVideoActive])

  const toggleMute = () => {
    const nextMuted = !muted
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !nextMuted })
    setMuted(nextMuted)
  }

  const toggleCamera = async () => {
    const stream = localStreamRef.current
    const videoTracks = stream?.getVideoTracks() ?? []
    if (videoEnabled) {
      videoTracks.forEach((t) => { t.enabled = false })
      setVideoEnabled(false)
      return
    }
    if (videoTracks.length > 0) {
      videoTracks.forEach((t) => { t.enabled = true })
      setVideoEnabled(true)
      return
    }
    try {
      const videoStream = await navigator.mediaDevices.getUserMedia({ video: true })
      const videoTrack = videoStream.getVideoTracks()[0]
      if (!videoTrack || !stream) return
      stream.addTrack(videoTrack)
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
      peersRef.current.forEach((pc) => {
        pc.addTrack(videoTrack, stream)
      })
      setVideoEnabled(true)
    } catch (e) {
      toast.error('Impossible d\'activer la caméra')
    }
  }

  const toggleScreenShare = async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
      setScreenSharing(false)
      const stream = localStreamRef.current
      if (stream && localVideoRef.current) localVideoRef.current.srcObject = stream
      peersRef.current.forEach((pc) => {
        const senders = pc.getSenders().filter((s) => s.track?.kind === 'video')
        const videoTrack = localStreamRef.current?.getVideoTracks()[0]
        senders.forEach((s) => { if (videoTrack) s.replaceTrack(videoTrack) })
      })
      return
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      screenStreamRef.current = screenStream
      screenStream.getVideoTracks()[0].onended = () => toggleScreenShare()
      if (localVideoRef.current) localVideoRef.current.srcObject = screenStream
      const videoTrack = screenStream.getVideoTracks()[0]
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
        if (sender) sender.replaceTrack(videoTrack)
      })
      setScreenSharing(true)
    } catch (e) {
      toast.error('Partage d\'écran annulé ou refusé')
    }
  }

  if (!canUseCalls) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-card p-8">
        <p className="font-medium">Salon vocal : {channel.name}</p>
        <p className="text-sm mt-2">Configurez VITE_API_URL et connectez-vous pour utiliser les appels.</p>
      </main>
    )
  }

  if (!joined && !connecting) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-card p-8">
        <p className="font-medium">Salon vocal : {channel.name}</p>
        <p className="text-sm mt-2 mb-6">Rejoignez l&apos;appel pour parler avec les autres participants.</p>
        <Button onClick={joinCall} className="gap-2">
          <Mic className="size-4" />
          Rejoindre l&apos;appel
        </Button>
      </main>
    )
  }

  if (connecting) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-card p-8">
        <Loader2 className="size-10 animate-spin mb-4" />
        <p>Connexion à l&apos;appel...</p>
      </main>
    )
  }

  return (
    <main className="flex-1 flex flex-col bg-card p-4 min-h-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold">En appel — {channel.name}</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant={muted ? 'destructive' : 'outline'} size="sm" onClick={toggleMute} className="gap-1">
            {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            {muted ? 'Micro' : 'Micro'}
          </Button>
          <Button variant={!videoEnabled ? 'destructive' : 'outline'} size="sm" onClick={toggleCamera} className="gap-1" title={videoEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}>
            {videoEnabled ? <Video className="size-4" /> : <VideoOff className="size-4" />}
            {videoEnabled ? 'Caméra' : 'Caméra'}
          </Button>
          <Button variant={screenSharing ? 'default' : 'outline'} size="sm" onClick={toggleScreenShare} className="gap-1">
            {screenSharing ? <MonitorOff className="size-4" /> : <Monitor className="size-4" />}
            {screenSharing ? 'Arrêter partage' : 'Partager l\'écran'}
          </Button>
          <Button variant="destructive" size="sm" onClick={leaveCall} className="gap-1">
            <PhoneOff className="size-4" />
            Raccrocher
          </Button>
        </div>
      </div>
      {useExpandedVideoView ? (
        <div
          className={`grid grid-cols-1 gap-4 flex-1 min-h-0 items-stretch ${remotePeer ? 'md:grid-cols-2' : ''}`}
        >
          {/* Local */}
          {localShowsVideoTile ? (
            <div className="flex flex-col min-h-0 h-full rounded-lg overflow-hidden border border-border bg-muted shadow-sm">
              <p className="text-xs font-medium px-3 py-2 border-b border-border bg-background shrink-0">
                Vous {currentUsername ? `(${currentUsername})` : ''}
              </p>
              <div className="relative flex-1 min-h-[200px] bg-black">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute inset-0 h-full w-full object-contain bg-black"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-6 min-h-[180px]">
              <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden bg-zinc-800 shadow-md">
                {showLocalPfpImage ? (
                  <img src={localProfileUrl} alt="" className="h-full w-full object-cover" onError={() => setLocalPfpLoadFailed(true)} />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-white/90">
                    {(currentUsername?.trim() || '?').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <p className="text-sm font-medium text-center">{currentUsername ?? 'Vous'}</p>
              <p className="text-xs text-muted-foreground">Caméra désactivée</p>
            </div>
          )}

          {/* Distant : cadre uniquement si vidéo active */}
          {remotePeer ? (
            remoteShowsVideoTile ? (
              <div className="flex flex-col min-h-0 h-full rounded-lg overflow-hidden border border-border bg-muted shadow-sm">
                <p className="text-xs font-medium px-3 py-2 border-b border-border bg-background shrink-0">{remotePeer.username}</p>
                <div className="relative flex-1 min-h-[200px] bg-black">
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full object-contain bg-black"
                  />
                </div>
              </div>
            ) : (
              <div className="relative flex flex-col items-center justify-center gap-3 py-6 min-h-[180px]">
                {/* Garde le flux WebRTC pour l’audio (pas de tuile vidéo) */}
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="absolute left-0 top-0 w-px h-px opacity-0 pointer-events-none overflow-hidden"
                  aria-hidden
                />
                <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden bg-zinc-800 shadow-md">
                  {showRemotePfpImage ? (
                    <img src={remoteProfileUrl} alt="" className="h-full w-full object-cover" onError={() => setRemotePfpLoadFailed(true)} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-white/90">
                      {(remotePeer.username?.trim() || '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <p className="text-sm font-medium text-center">{remotePeer.username}</p>
                <p className="text-xs text-muted-foreground">Caméra désactivée</p>
              </div>
            )
          ) : null}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center min-h-0 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-12 sm:gap-16 md:gap-24">
            <div className="flex flex-col items-center gap-3">
              <div
                className={`relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-black overflow-hidden shadow-lg ${
                  videoEnabled ? 'border-2 border-border ring-1 ring-white/10' : ''
                }`}
              >
                <video ref={localVideoRef} autoPlay muted playsInline className="absolute inset-0 h-full w-full object-cover" />
                {!videoEnabled && (
                  showLocalPfpImage ? (
                    <img src={localProfileUrl} alt="" className="absolute inset-0 z-10 h-full w-full object-cover" onError={() => setLocalPfpLoadFailed(true)} />
                  ) : (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-800 text-4xl sm:text-5xl font-bold text-white/90">
                      {(currentUsername?.trim() || '?').charAt(0).toUpperCase()}
                    </div>
                  )
                )}
              </div>
              <p className="text-sm font-medium text-center text-foreground max-w-[220px] truncate">
                {currentUsername ?? 'Vous'}
              </p>
            </div>
            {remotePeer ? (
              <div className="flex flex-col items-center gap-3">
                <div
                  className={`relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-black overflow-hidden shadow-lg ${
                    remoteVideoActive ? 'border-2 border-border ring-1 ring-white/10' : ''
                  }`}
                >
                  <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 h-full w-full object-cover" />
                  {!remoteVideoActive && (
                    showRemotePfpImage ? (
                      <img src={remoteProfileUrl} alt="" className="absolute inset-0 z-10 h-full w-full object-cover" onError={() => setRemotePfpLoadFailed(true)} />
                    ) : (
                      <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-800 text-4xl sm:text-5xl font-bold text-white/90">
                        {(remotePeer.username?.trim() || '?').charAt(0).toUpperCase()}
                      </div>
                    )
                  )}
                </div>
                <p className="text-sm font-medium text-center text-foreground max-w-[220px] truncate">
                  {remotePeer.username}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </main>
  )
}
