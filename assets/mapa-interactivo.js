// Visor local: el relieve y las capas de Juncal se sirven con la maqueta.
(() => {
  const section = document.querySelector('.park-map');
  const canvas = section?.querySelector('[data-atlas-canvas]');
  if (!canvas) return;

  const assets = new URL('.', document.currentScript.src);
  const legend = section.querySelector('[data-atlas-legend]');
  const status = section.querySelector('[data-atlas-status]');
  const locations = legend.querySelector('[data-atlas-places]');
  const detail = legend.querySelector('[data-atlas-detail]');
  const checkboxes = [...legend.querySelectorAll('[data-atlas-layer]')];
  const viewSwitch = section.querySelector('[data-atlas-switch]');
  const extent = [
    [-70.2685546875, -32.805744732906874],
    [-69.9609375, -32.805744732906874],
    [-69.9609375, -33.100745405144245],
    [-70.2685546875, -33.100745405144245]
  ];
  const initialBounds = [[-70.150, -33.018], [-70.031, -32.886]];
  const layerGroups = {
    senderos: ['trail-casing', 'trail'],
    agua: ['water'],
    vegas: ['wetlands', 'wetland-outline'],
    glaciar: ['glacier', 'glacier-outline']
  };
  let map;
  let ready = false;

  function layer(id, kind, type, paint, layout = {}) {
    return { id, source: 'juncal', type, filter: ['==', ['get', 'clase'], kind], paint, layout };
  }

  function loadAsset(element) {
    return new Promise((resolve, reject) => {
      element.onload = resolve;
      element.onerror = reject;
      document.head.append(element);
    });
  }

  function restoreOriginal() {
    clearTimeout(timeout);
    map?.remove();
    canvas.closest('.atlas-frame').classList.remove('atlas-ready');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.inert = true;
    legend.hidden = true;
    viewSwitch.hidden = true;
    for (const item of section.querySelectorAll('[data-atlas-fallback]')) item.hidden = false;
    status.textContent = 'Mapa interactivo no disponible. Puedes ampliar el mapa original.';
  }

  function showPlace(place, button, marker) {
    for (const current of locations.querySelectorAll('button')) current.setAttribute('aria-pressed', String(current === button));
    for (const current of canvas.querySelectorAll('.atlas-pin')) current.classList.toggle('is-active', current === marker);
    detail.textContent = place.properties.nombre + '. ' + place.properties.descripcion;
    detail.hidden = false;
    const options = { center: place.geometry.coordinates, zoom: Math.max(map.getZoom(), 13.6) };
    matchMedia('(prefers-reduced-motion: reduce)').matches ? map.jumpTo(options) : map.easeTo({ ...options, duration: 650 });
  }

  function addPlaces(places) {
    for (const [index, place] of places.entries()) {
      const { nombre, grupo, leyenda } = place.properties;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = String(index + 1);
      button.className = 'atlas-place atlas-place--' + grupo;
      button.setAttribute('aria-pressed', 'false');
      const title = document.createElement('strong');
      title.textContent = nombre;
      const type = document.createElement('span');
      type.textContent = leyenda;
      button.append(title, type);
      locations.append(button);

      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'atlas-pin atlas-pin--' + grupo;
      const shortLabel = document.createElement('span');
      shortLabel.className = 'atlas-pin-number';
      shortLabel.textContent = String(index + 1);
      shortLabel.setAttribute('aria-hidden', 'true');
      const fullLabel = document.createElement('span');
      fullLabel.className = 'atlas-pin-name';
      fullLabel.textContent = nombre;
      marker.append(shortLabel, fullLabel);
      marker.setAttribute('aria-label', 'Ver ' + nombre);
      new maplibregl.Marker({ element: marker, anchor: 'bottom' }).setLngLat(place.geometry.coordinates).addTo(map);
      const select = () => showPlace(place, button, marker);
      button.addEventListener('click', select);
      marker.addEventListener('click', select);
    }
  }

  function fillMap(data) {
    const viewport = canvas.closest('.atlas-frame');
    map = new maplibregl.Map({
      container: canvas,
      bounds: initialBounds,
      fitBoundsOptions: { padding: { top: 45, bottom: 44, left: 30, right: 30 }, maxZoom: 13.3 },
      maxBounds: [extent[3], extent[1]],
      maxZoom: 15.5,
      attributionControl: false,
      cooperativeGestures: true,
      dragRotate: false,
      touchPitch: false,
      locale: {
        'NavigationControl.ZoomIn': 'Acercar',
        'NavigationControl.ZoomOut': 'Alejar',
        'NavigationControl.ResetBearing': 'Orientar al norte'
      },
      style: {
        version: 8,
        sources: {
          relieve: { type: 'image', url: new URL('relieve-juncal.webp', assets).href, coordinates: extent },
          juncal: { type: 'geojson', data }
        },
        layers: [
          { id: 'background', type: 'background', paint: { 'background-color': '#d5cbb5' } },
          { id: 'terrain', type: 'raster', source: 'relieve', paint: { 'raster-fade-duration': 0 } },
          layer('glacier', 'glaciar', 'fill', { 'fill-color': '#c4e3eb', 'fill-opacity': .73 }),
          layer('glacier-outline', 'glaciar', 'line', { 'line-color': '#6c96a6', 'line-opacity': .85, 'line-width': 1.5 }),
          layer('wetlands', 'vega', 'fill', { 'fill-color': '#82a675', 'fill-opacity': .7 }),
          layer('wetland-outline', 'vega', 'line', { 'line-color': '#416846', 'line-width': 1.4 }),
          layer('water', 'agua', 'line', { 'line-color': '#3b7484', 'line-opacity': .85, 'line-width': 2 }),
          layer('trail-casing', 'sendero', 'line', { 'line-color': '#fff4da', 'line-opacity': .9, 'line-width': 4.6 }, { 'line-join': 'round', 'line-cap': 'round' }),
          layer('trail', 'sendero', 'line', { 'line-color': '#94492d', 'line-width': 2.2, 'line-dasharray': [2, 1.5] }, { 'line-join': 'round' })
        ]
      }
    });

    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
    map.on('error', () => { if (!ready) restoreOriginal(); });
    map.once('load', () => {
      clearTimeout(timeout);
      ready = true;
      addPlaces(data.features.filter(item => item.properties.clase === 'lugar'));
      legend.querySelector('[data-atlas-reset]').addEventListener('click', () => {
        for (const button of locations.querySelectorAll('button')) button.setAttribute('aria-pressed', 'false');
        canvas.querySelector('.atlas-pin.is-active')?.classList.remove('is-active');
        detail.hidden = true;
        map.fitBounds(initialBounds, { padding: { top: 45, bottom: 44, left: 30, right: 30 }, maxZoom: 13.3, duration: 0 });
      });
      for (const checkbox of checkboxes) {
        checkbox.addEventListener('change', () => {
          for (const id of layerGroups[checkbox.dataset.atlasLayer]) {
            map.setLayoutProperty(id, 'visibility', checkbox.checked ? 'visible' : 'none');
          }
        });
      }
      function setView(interactive) {
        viewport.classList.toggle('atlas-ready', interactive);
        viewport.classList.toggle('atlas-original-view', !interactive);
        canvas.setAttribute('aria-hidden', String(!interactive));
        canvas.inert = !interactive;
        for (const item of section.querySelectorAll('[data-atlas-fallback]')) item.hidden = interactive;
        legend.hidden = !interactive;
        for (const button of viewSwitch.querySelectorAll('button')) {
          button.setAttribute('aria-pressed', String((button.dataset.atlasView === 'interactive') === interactive));
        }
        if (interactive) map.resize();
      }
      for (const button of viewSwitch.querySelectorAll('button')) {
        button.addEventListener('click', () => setView(button.dataset.atlasView === 'interactive'));
      }
      viewSwitch.hidden = false;
      setView(true);
      map.getCanvas().setAttribute('aria-label', 'Mapa interactivo del valle del Juncal');
      status.textContent = 'Mapa interactivo disponible. La leyenda está debajo del visor.';
    });
  }

  let timeout;
  async function start() {
    status.textContent = 'Cargando mapa interactivo.';
    timeout = setTimeout(restoreOriginal, 18000);
    const script = Object.assign(document.createElement('script'), { src: new URL('maplibre/maplibre-gl.js', assets).href });
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('maplibre/maplibre-gl.css', assets).href });
    try {
      const [data] = await Promise.all([
        fetch(new URL('cartografia-juncal.geojson', assets)).then(response => {
          if (!response.ok) throw new Error('Sin capas cartográficas');
          return response.json();
        }),
        loadAsset(css),
        loadAsset(script)
      ]);
      if (status.textContent !== 'Cargando mapa interactivo.') return;
      fillMap(data);
    } catch {
      restoreOriginal();
    }
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    }, { rootMargin: '320px' });
    observer.observe(canvas.closest('.atlas-frame'));
  } else start();
})();
