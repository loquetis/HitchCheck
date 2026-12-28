import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { Capacitor } from '@capacitor/core'
import { Gauge } from '../components/Gauge'
import { captureNativePhoto, photoFromFile } from '../native/camera'
import { computeSquat, defaultMarkers } from '../physics/squat'
import { useStore } from '../state/store'
import type { PhotoRecord, Point, SquatMarkers } from '../types'

type MarkerKey = 'frontArch' | 'rearArch' | 'frontWheel' | 'rearWheel' | 'ground'

const MARKER_COLORS: Record<MarkerKey, string> = {
  frontArch: '#3ec6c0',
  rearArch: '#f0b429',
  frontWheel: '#7aa2ff',
  rearWheel: '#ef5b5b',
  ground: '#ffffff',
}

export function SquatPage() {
  const { data, setData } = useStore()
  const [which, setWhich] = useState<'baseline' | 'loaded'>('baseline')
  const photo = which === 'baseline' ? data.photos.baseline : data.photos.loaded
  const markers = which === 'baseline' ? data.squat.baseline : data.squat.loaded

  const result = useMemo(() => {
    if (!data.photos.baseline || !data.photos.loaded || !data.squat.baseline || !data.squat.loaded) return null
    return computeSquat(data.squat.baseline, data.squat.loaded, data.squat.calibration)
  }, [data.photos, data.squat])

  const savePhoto = async (record: PhotoRecord) => {
    setData((prev) => ({
      ...prev,
      photos: { ...prev.photos, [which]: record },
      squat: {
        ...prev.squat,
        [which]: null,
      },
    }))
  }

  const pick = async (source: 'camera' | 'gallery') => {
    if (Capacitor.isNativePlatform()) {
      const record = await captureNativePhoto(source)
      if (record) await savePhoto(record)
      return
    }
    const input = document.getElementById(source === 'camera' ? 'cam-input' : 'gal-input') as HTMLInputElement | null
    input?.click()
  }

  return (
    <div className="stack">
      <div className="panel">
        <h2>Photo squat checker</h2>
        <p className="muted">
          Snap an unhitched baseline, then a hitched photo from the same side. Drag the markers onto the wheel arches,
          wheel centers, and ground line.
        </p>
        <div className="row">
          <button className={`btn ${which === 'baseline' ? 'primary' : ''}`} onClick={() => setWhich('baseline')}>
            Baseline photo
          </button>
          <button className={`btn ${which === 'loaded' ? 'primary' : ''}`} onClick={() => setWhich('loaded')}>
            Hitched photo
          </button>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn primary" onClick={() => void pick('camera')}>
            Take photo
          </button>
          <button className="btn" onClick={() => void pick('gallery')}>
            Choose from gallery
          </button>
        </div>
        <input
          id="cam-input"
          className="hidden-input"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void photoFromFile(file).then(savePhoto)
            e.target.value = ''
          }}
        />
        <input
          id="gal-input"
          className="hidden-input"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void photoFromFile(file).then(savePhoto)
            e.target.value = ''
          }}
        />
      </div>

      {photo ? (
        <PhotoStage
          photo={photo}
          markers={markers}
          onChange={(next) =>
            setData((prev) => ({
              ...prev,
              squat: { ...prev.squat, [which]: next },
            }))
          }
        />
      ) : (
        <div className="panel muted">No {which} photo yet. Use the rear camera in the driveway if you can.</div>
      )}

      <div className="panel">
        <h2>Calibration</h2>
        <div className="form-grid">
          <label className="field">
            Tire diameter (in)
            <input
              type="number"
              value={data.squat.calibration.tireDiameterIn}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  squat: {
                    ...prev.squat,
                    calibration: { ...prev.squat.calibration, tireDiameterIn: Number(e.target.value) },
                  },
                }))
              }
            />
          </label>
          <label className="field">
            Tire diameter (px)
            <input
              type="number"
              value={data.squat.calibration.tireDiameterPx}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  squat: {
                    ...prev.squat,
                    calibration: { ...prev.squat.calibration, tireDiameterPx: Number(e.target.value) },
                  },
                }))
              }
            />
          </label>
          <label className="field">
            Wheel-arch height (in)
            <input
              type="number"
              value={data.squat.calibration.archHeightIn}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  squat: {
                    ...prev.squat,
                    calibration: { ...prev.squat.calibration, archHeightIn: Number(e.target.value) },
                  },
                }))
              }
            />
          </label>
        </div>
        <p className="muted">Use tire diameter in pixels from the baseline photo, or the known arch-to-ground height.</p>
      </div>

      {result ? (
        <div className="stack">
          <div className="gauges">
            <Gauge
              label="Rear squat"
              value={`${result.rearSquatIn.toFixed(2)} in`}
              sub={`${result.rearSquatPct.toFixed(1)}% of baseline gap`}
              status={result.rearStatus}
              fillPct={Math.min(100, Math.abs(result.rearSquatIn) * 30)}
            />
            <Gauge
              label="Front nose lift"
              value={`${result.frontLiftIn.toFixed(2)} in`}
              sub={`${result.frontLiftPct.toFixed(1)}% of baseline gap`}
              status={result.frontStatus}
              fillPct={Math.min(100, Math.abs(result.frontLiftIn) * 40)}
            />
          </div>
          <div className="panel">
            {result.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </div>
      ) : (
        <div className="panel muted">Load both photos and place markers to compute squat.</div>
      )}
    </div>
  )
}

function PhotoStage({
  photo,
  markers,
  onChange,
}: {
  photo: PhotoRecord
  markers: SquatMarkers | null
  onChange: (markers: SquatMarkers) => void
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  const drag = useRef<MarkerKey | null>(null)

  const toImagePoint = (event: PointerEvent<HTMLDivElement>): Point | null => {
    const img = imgRef.current
    if (!img) return null
    const rect = img.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * img.naturalWidth
    const y = ((event.clientY - rect.top) / rect.height) * img.naturalHeight
    return { x, y }
  }

  const markerStyle = (point: Point) => {
    const img = imgRef.current
    if (!img || !img.naturalWidth) return { left: '0%', top: '0%' }
    return {
      left: `${(point.x / img.naturalWidth) * 100}%`,
      top: `${(point.y / img.naturalHeight) * 100}%`,
    }
  }

  return (
    <div
      className="photo-stage"
      onPointerMove={(event) => {
        if (!drag.current) return
        const point = toImagePoint(event)
        if (!point) return
        if (!markers) return
        if (drag.current === 'ground') onChange({ ...markers, groundY: point.y })
        else onChange({ ...markers, [drag.current]: point })
      }}
      onPointerUp={() => {
        drag.current = null
      }}
    >
      <img
        ref={imgRef}
        src={photo.dataUrl}
        alt={photo.name}
        onLoad={(e) => {
          const img = e.currentTarget
          if (!markers) onChange(defaultMarkers(img.naturalWidth, img.naturalHeight))
        }}
      />
      {markers
        ? (
            [
              ['frontArch', markers.frontArch],
              ['rearArch', markers.rearArch],
              ['frontWheel', markers.frontWheel],
              ['rearWheel', markers.rearWheel],
            ] as Array<[MarkerKey, Point]>
          ).map(([key, point]) => (
            <button
              key={key}
              className="marker"
              style={{ ...markerStyle(point), background: MARKER_COLORS[key] }}
              onPointerDown={(event) => {
                event.preventDefault()
                drag.current = key
              }}
              aria-label={key}
            />
          ))
        : null}
      {markers ? (
        <button
          className="ground-line"
          style={{ top: `${imgRef.current ? (markers.groundY / imgRef.current.naturalHeight) * 100 : 82}%` }}
          onPointerDown={(event) => {
            event.preventDefault()
            drag.current = 'ground'
          }}
        />
      ) : null}
    </div>
  )
}
