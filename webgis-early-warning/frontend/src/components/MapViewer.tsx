'use client'
import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface MapViewerProps {
  showLandslides: boolean
  showWildfires: boolean
}

export default function MapViewer({ showLandslides, showWildfires }: MapViewerProps) {
  const mapRef = useRef<maplibregl.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          'osm': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap',
          }
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }]
      },
      center: [106.0, 16.5], // Toàn Việt Nam
      zoom: 6,
    })

    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }))

    map.on('load', () => {
      // ─── LANDSLIDES ───────────────────────────────────────
      map.addSource('landslides', {
        type: 'vector',
        tiles: [`${API_BASE}/tiles/landslides/{z}/{x}/{y}`],
        minzoom: 4,
        maxzoom: 18,
      })

      // Fill mờ
      map.addLayer({
        id: 'landslides-fill',
        type: 'fill',
        source: 'landslides',
        'source-layer': 'landslides',
        layout: { visibility: showLandslides ? 'visible' : 'none' },
        paint: {
          'fill-color': [
            'match', ['get', 'severity_level'],
            'low',      '#00cc66',
            'medium',   '#ffc107',
            'high',     '#ff6b35',
            'critical', '#dc3545',
            '#888888'
          ],
          'fill-opacity': 0.25,
        },
      })

      // Đường viền
      map.addLayer({
        id: 'landslides-outline',
        type: 'line',
        source: 'landslides',
        'source-layer': 'landslides',
        layout: { visibility: showLandslides ? 'visible' : 'none' },
        paint: {
          'line-color': [
            'match', ['get', 'severity_level'],
            'low',      '#00cc66',
            'medium',   '#ffc107',
            'high',     '#ff6b35',
            'critical', '#dc3545',
            '#888888'
          ],
          'line-width': 2,
          'line-opacity': 0.9,
        },
      })

      // ─── WILDFIRES ────────────────────────────────────────
      map.addSource('wildfires', {
        type: 'vector',
        tiles: [`${API_BASE}/tiles/wildfires/{z}/{x}/{y}`],
        minzoom: 4,
        maxzoom: 18,
      })

      map.addLayer({
        id: 'wildfires-fill',
        type: 'fill',
        source: 'wildfires',
        'source-layer': 'wildfires',
        layout: { visibility: showWildfires ? 'visible' : 'none' },
        paint: {
          'fill-color': [
            'match', ['get', 'severity_level'],
            'low',      '#00cc66',
            'medium',   '#ffc107',
            'high',     '#ff6b35',
            'critical', '#dc3545',
            '#888888'
          ],
          'fill-opacity': 0.25,
        },
      })

      map.addLayer({
        id: 'wildfires-outline',
        type: 'line',
        source: 'wildfires',
        'source-layer': 'wildfires',
        layout: { visibility: showWildfires ? 'visible' : 'none' },
        paint: {
          'line-color': [
            'match', ['get', 'severity_level'],
            'low',      '#00cc66',
            'medium',   '#ffc107',
            'high',     '#ff6b35',
            'critical', '#dc3545',
            '#888888'
          ],
          'line-width': 2,
          'line-opacity': 0.9,
          'line-dasharray': [3, 2],
        },
      })

      // ─── POPUPS ───────────────────────────────────────────
      const COLORS: Record<string, string> = {
        low: '#00cc66', medium: '#ffc107', high: '#ff6b35', critical: '#dc3545'
      }

      map.on('click', 'landslides-fill', (e) => {
        const p = e.features?.[0]?.properties
        if (!p) return
        const c = COLORS[p.severity_level] || '#888'
        new maplibregl.Popup({ maxWidth: '240px' })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div style="font-family:Inter,sans-serif;padding:8px">
              <div style="font-weight:700;color:#ff6b35;margin-bottom:6px">🏔 Sạt lở đất</div>
              <div style="color:#ccc;font-size:12px">Vùng: <b style="color:#fff">${p.region_code}</b></div>
              <div style="color:#ccc;font-size:12px">Risk: <b style="color:#fff">${Number(p.risk_score).toFixed(1)}/100</b></div>
              <span style="display:inline-block;margin-top:5px;padding:2px 8px;border-radius:4px;
                background:${c};color:#000;font-size:11px;font-weight:700">
                ${(p.severity_level as string).toUpperCase()}
              </span>
              <div style="color:#555;font-size:10px;margin-top:6px;border-top:1px solid #333;padding-top:4px">
                📡 ${p.source || 'GEE'}
              </div>
            </div>
          `)
          .addTo(map)
      })

      map.on('click', 'wildfires-fill', (e) => {
        const p = e.features?.[0]?.properties
        if (!p) return
        const c = COLORS[p.severity_level] || '#888'
        new maplibregl.Popup({ maxWidth: '240px' })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div style="font-family:Inter,sans-serif;padding:8px">
              <div style="font-weight:700;color:#ff3b3b;margin-bottom:6px">🔥 Cháy rừng</div>
              <div style="color:#ccc;font-size:12px">Vùng: <b style="color:#fff">${p.region_code}</b></div>
              <div style="color:#ccc;font-size:12px">Risk: <b style="color:#fff">${Number(p.risk_score).toFixed(1)}/100</b></div>
              <span style="display:inline-block;margin-top:5px;padding:2px 8px;border-radius:4px;
                background:${c};color:#000;font-size:11px;font-weight:700">
                ${(p.severity_level as string).toUpperCase()}
              </span>
              <div style="color:#555;font-size:10px;margin-top:6px;border-top:1px solid #333;padding-top:4px">
                📡 ${p.source || 'GEE'}
              </div>
            </div>
          `)
          .addTo(map)
      })

      const allLayers = ['landslides-fill', 'landslides-outline', 'wildfires-fill', 'wildfires-outline']
      allLayers.forEach(id => {
        map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', id, () => { map.getCanvas().style.cursor = '' })
      })
    })

    mapRef.current = map
    return () => map.remove()
  }, [])

  // Toggle layer visibility
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const vis = (v: boolean) => v ? 'visible' : 'none'
    ;['landslides-fill', 'landslides-outline'].forEach(id => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis(showLandslides))
    })
    ;['wildfires-fill', 'wildfires-outline'].forEach(id => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis(showWildfires))
    })
  }, [showLandslides, showWildfires])

  return <div ref={containerRef} className="map-container" />
}
