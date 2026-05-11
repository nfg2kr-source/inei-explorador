"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

type DepartmentInfo = {
  name: string;
  source?: string;
};

export function MapPanel() {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<DepartmentInfo | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;

    async function mount() {
      const maplibregl = await import("maplibre-gl");
      if (!mapRef.current || cancelled) return;
      map = new maplibregl.Map({
        container: mapRef.current,
        center: [-75.2, -9.2],
        zoom: 4.6,
        minZoom: 3.5,
        maxZoom: 9,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "OpenStreetMap contributors",
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm", paint: { "raster-opacity": 0.72 } }],
        },
      });
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right");
      map.on("load", async () => {
        if (!map) return;
        const response = await fetch(api.departmentsUrl());
        const geojson = await response.json();
        map.addSource("peru-adm1", { type: "geojson", data: geojson });
        map.addLayer({
          id: "peru-adm1-fill",
          type: "fill",
          source: "peru-adm1",
          paint: {
            "fill-color": "#0f766e",
            "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.44, 0.16],
          },
        });
        map.addLayer({
          id: "peru-adm1-line",
          type: "line",
          source: "peru-adm1",
          paint: { "line-color": "#12313f", "line-width": 1.1, "line-opacity": 0.75 },
        });
        let hoveredId: string | number | undefined;
        map.on("mousemove", "peru-adm1-fill", (event) => {
          if (!map || !event.features?.length) return;
          if (hoveredId !== undefined) map.setFeatureState({ source: "peru-adm1", id: hoveredId }, { hover: false });
          const feature = event.features[0];
          hoveredId = feature.id;
          if (hoveredId !== undefined) map.setFeatureState({ source: "peru-adm1", id: hoveredId }, { hover: true });
          const props = feature.properties || {};
          setHovered({
            name: String(props.shapeName || props.NAME_1 || props.name || "Departamento"),
            source: String(props.shapeISO || props.shapeGroup || "geoBoundaries"),
          });
        });
        map.on("mouseleave", "peru-adm1-fill", () => {
          if (!map) return;
          if (hoveredId !== undefined) map.setFeatureState({ source: "peru-adm1", id: hoveredId }, { hover: false });
          hoveredId = undefined;
          setHovered(null);
        });
        setReady(true);
      });
    }

    mount();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return (
    <section className="panel map-shell">
      <div className="section-heading">
        <div>
          <h2>Mapa territorial</h2>
          <p>Limites ADM1 reales de Peru listos para unir indicadores por departamento.</p>
        </div>
        <span className={`status-pill ${ready ? "ok" : ""}`}>{ready ? "capa activa" : "cargando"}</span>
      </div>
      <div className="map-grid">
        <div className="map-canvas" ref={mapRef} />
        <div className="map-detail">
          <span className="eyebrow">Lectura del mapa</span>
          <h3>{hovered?.name || "Pasa el cursor por un departamento"}</h3>
          <p>
            El motor ya puede recibir capas de indicadores curados. Los campos territoriales verificados en los datos
            indican donde es seguro agregar por UBIGEO, CCDD, CCPP o distrito.
          </p>
          <div className="mini-stack">
            <span>Fuente de geometria: geoBoundaries gbOpen PER ADM1</span>
            <span>Base cartografica: OpenStreetMap</span>
            <span>{hovered?.source ? `Codigo/fuente: ${hovered.source}` : "Sin departamento activo"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

