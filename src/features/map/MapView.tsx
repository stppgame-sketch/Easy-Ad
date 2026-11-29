import { useEffect, useRef, useState } from 'react';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { env } from '../../lib/env';
import type { LatLng } from '../../types/map';
import styles from './MapView.module.css';

// 무료 지도 서버(OpenFreeMap). 이용 한도와 API 키가 없습니다.
const DEFAULT_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const SEOUL: LatLng = { lat: 37.5665, lng: 126.978 };

interface MapViewProps {
  mode: 'pick' | 'view'; // pick: 눌러서 위치 지정, view: 보기 전용
  value: LatLng | null; // 핀 위치
  myLocation?: LatLng | null; // 내 현재 위치(파란 점)
  onChange?: (next: LatLng) => void;
}

type Status = 'loading' | 'ready' | 'error';
type MapLibreLib = (typeof import('./maplibreLoader'))['default'];

export default function MapView({ mode, value, myLocation = null, onChange }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<MapLibreLib | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const dotRef = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const lastEmitted = useRef<LatLng | null>(null);
  const initialValue = useRef(value);
  const [status, setStatus] = useState<Status>('loading');
  const [errorText, setErrorText] = useState('');
  const [warning, setWarning] = useState('');

  const lat = value?.lat;
  const lng = value?.lng;
  const dotLat = myLocation?.lat;
  const dotLng = myLocation?.lng;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // 1) 지도 만들기 (라이브러리는 이때 처음 내려받습니다)
  useEffect(() => {
    let disposed = false;

    (async () => {
      try {
        const lib = (await import('./maplibreLoader')).default;
        if (disposed || !containerRef.current) return;
        libRef.current = lib;

        const start = initialValue.current ?? SEOUL;
        const map = new lib.Map({
          container: containerRef.current,
          style: env.mapStyleUrl ?? DEFAULT_STYLE_URL,
          center: [start.lng, start.lat],
          zoom: initialValue.current ? 16 : 12,
          attributionControl: { compact: true },
          dragRotate: false,
          // 보기 전용 지도는 페이지 스크롤과 겹치지 않게 Ctrl(⌘)+스크롤로 확대·축소합니다.
          cooperativeGestures: mode === 'view',
          locale: {
            'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + 스크롤로 지도를 확대·축소해요',
            'CooperativeGesturesHandler.MacHelpText': '⌘ + 스크롤로 지도를 확대·축소해요',
            'CooperativeGesturesHandler.MobileHelpText': '두 손가락으로 지도를 움직여요',
          },
        });
        map.touchZoomRotate.disableRotation();
        // 마우스 휠 확대·축소는 기본으로 켜져 있고, 오른쪽 위에 +/- 버튼도 둡니다.
        map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');

        if (mode === 'pick') {
          map.on('click', (event) => {
            const next = { lat: event.lngLat.lat, lng: event.lngLat.lng };
            lastEmitted.current = next;
            onChangeRef.current?.(next);
          });
        }

        // 지도 서버에서 일부를 못 받았을 때 화면 구석에 알려 줍니다. (원인 확인용)
        map.on('error', (event) => {
          const text = event.error?.message ?? '';
          if (text && !disposed) setWarning(text.slice(0, 120));
        });

        mapRef.current = map;
        setStatus('ready');
      } catch (error) {
        console.error('지도를 만들지 못했어요', error);
        if (!disposed) {
          setErrorText(error instanceof Error ? error.message : String(error));
          setStatus('error');
        }
      }
    })();

    return () => {
      disposed = true;
      markerRef.current?.remove();
      dotRef.current?.remove();
      markerRef.current = null;
      dotRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [mode]);

  // 2) 핀 위치 반영
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (status !== 'ready' || !map || !lib) return;

    if (lat === undefined || lng === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const marker = new lib.Marker({ color: '#1F6FEB', draggable: mode === 'pick' })
        .setLngLat([lng, lat])
        .addTo(map);
      if (mode === 'pick') {
        marker.on('dragend', () => {
          const point = marker.getLngLat();
          const next = { lat: point.lat, lng: point.lng };
          lastEmitted.current = next;
          onChangeRef.current?.(next);
        });
      }
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([lng, lat]);
    }

    // 지도를 직접 눌러서 바뀐 위치가 아니라면(검색, 내 위치) 그곳으로 부드럽게 이동합니다.
    const fromMap =
      lastEmitted.current?.lat === lat && lastEmitted.current?.lng === lng;
    if (!fromMap) {
      map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 16), duration: 600 });
    }
  }, [lat, lng, status, mode]);

  // 3) 내 현재 위치(파란 점) 반영
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (status !== 'ready' || !map || !lib) return;

    if (dotLat === undefined || dotLng === undefined) {
      dotRef.current?.remove();
      dotRef.current = null;
      return;
    }
    if (!dotRef.current) {
      const element = document.createElement('div');
      element.className = styles.myDot;
      element.setAttribute('aria-label', '내 현재 위치');
      dotRef.current = new lib.Marker({ element }).setLngLat([dotLng, dotLat]).addTo(map);
    } else {
      dotRef.current.setLngLat([dotLng, dotLat]);
    }
  }, [dotLat, dotLng, status]);

  return (
    <div className={styles.wrap}>
      <div ref={containerRef} className={styles.map} role="application" aria-label="지도" />
      {status === 'loading' && <p className={styles.overlay}>지도를 불러오는 중…</p>}
      {status === 'error' && (
        <p className={styles.overlay}>
          지도를 불러오지 못했어요. 아래 버튼으로 다른 지도 앱에서 확인해 주세요.
          {errorText && <small className={styles.reason}>원인: {errorText}</small>}
        </p>
      )}
      {warning && status === 'ready' && <p className={styles.warning}>{warning}</p>}
    </div>
  );
}
