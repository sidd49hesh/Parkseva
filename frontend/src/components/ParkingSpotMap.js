import React, { useState, useEffect, useRef } from 'react';
import { loadGoogleMaps, getCurrentLocation, calculateDistance, openInGoogleMaps } from '../utils/googleMaps';

const ParkingSpotMap = ({
  spots = [],
  onSpotSelect = null,
  selectedSpotId = null,
  userLocation = null,
  height = '500px',
  showUserLocation = true,
  className = ''
}) => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [markers, setMarkers] = useState([]);
  const [userMarker, setUserMarker] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [infoWindow, setInfoWindow] = useState(null);

  useEffect(() => {
    initializeMap();
  }, []);

  useEffect(() => {
    if (map && spots.length > 0) {
      updateSpotMarkers();
    }
  }, [map, spots, selectedSpotId]);

  useEffect(() => {
    if (map && showUserLocation) {
      updateUserLocation();
    }
  }, [map, userLocation, showUserLocation]);

  const initializeMap = async () => {
    try {
      setError(null);
      await loadGoogleMaps();

      // Default center - Nashik, India
      const defaultCenter = { lat: 19.9975, lng: 73.7898 };

      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: defaultCenter,
        zoom: 13,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels.text.stroke',
            stylers: [{ color: '#ffffff' }]
          },
          {
            featureType: 'poi',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#746855' }]
          }
        ]
      });

      setMap(mapInstance);

      // Initialize info window
      const infoWindowInstance = new window.google.maps.InfoWindow();
      setInfoWindow(infoWindowInstance);

      setIsLoading(false);
    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      setError('Failed to load Google Maps. Please check your API key configuration.');
      setIsLoading(false);
    }
  };

  const updateUserLocation = async () => {
    if (!map) return;

    // Remove existing user marker
    if (userMarker) {
      userMarker.setMap(null);
    }

    let location = userLocation;

    // Get current location if not provided
    if (!location && showUserLocation) {
      try {
        location = await getCurrentLocation();
      } catch (error) {
        console.log('Could not get user location:', error.message);
        return;
      }
    }

    if (location) {
      const marker = new window.google.maps.Marker({
        position: { lat: location.latitude, lng: location.longitude },
        map: map,
        title: 'Your Location',
        icon: {
          url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiMzQjgyRjYiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjMiIGZpbGw9IiNGRkZGRkYiLz4KPC9zdmc+',
          scaledSize: new window.google.maps.Size(24, 24),
          anchor: new window.google.maps.Point(12, 12)
        },
        zIndex: 1000
      });

      setUserMarker(marker);

      // Center map on user location if it's the first time
      if (!userLocation) {
        map.setCenter({ lat: location.latitude, lng: location.longitude });
        map.setZoom(14);
      }
    }
  };

  const updateSpotMarkers = () => {
    if (!map || !infoWindow) return;

    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    setMarkers([]);

    const newMarkers = spots.map((spot, index) => {
      const position = {
        lat: spot.location?.coordinates?.latitude || 0,
        lng: spot.location?.coordinates?.longitude || 0
      };

      const isSelected = selectedSpotId && spot._id === selectedSpotId;
      const distance = userLocation
        ? calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            position.lat,
            position.lng
          )
        : null;

      const marker = new window.google.maps.Marker({
        position: position,
        map: map,
        title: spot.title,
        icon: {
          url: isSelected
            ? 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzgiIGhlaWdodD0iMzgiIHZpZXdCb3g9IjAgMCAzOCAzOCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTkiIGN5PSIxOSIgcj0iMTciIGZpbGw9IiNGRjU3MjIiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xMiAxMkgyMkMyMy42NTY5IDEyIDI1IDEzLjM0MzEgMjUgMTVWMTdDMjUgMTguNjU2OSAyMy42NTY5IDIwIDIyIDIwSDE2VjI2SDE4VjI4SDEyVjEyWk0xNCAxNFYxOEgyMkMyMi41NTIzIDE4IDIzIDE3LjU1MjMgMjMgMTdWMTVDMjMgMTQuNDQ3NyAyMi41NTIzIDE0IDIyIDE0SDE0WiIgZmlsbD0iI0ZGRkZGRiIvPgo8L3N2Zz4K'
            : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTQiIGZpbGw9IiMyQzVBQTAiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xMCAxMEgxOEMxOS42NTY5IDEwIDIxIDExLjM0MzEgMjEgMTNWMTVDMjEgMTYuNjU2OSAxOS42NTY5IDE4IDE4IDE4SDE0VjIySDE2VjI0SDEwVjEwWk0xMiAxMlYxNkgxOEMxOC41NTIzIDE2IDE5IDE1LjU1MjMgMTkgMTVWMTNDMTkgMTIuNDQ3NyAxOC41NTIzIDEyIDE4IDEySDEyWiIgZmlsbD0iI0ZGRkZGRiIvPgo8L3N2Zz4K',
          scaledSize: isSelected
            ? new window.google.maps.Size(38, 38)
            : new window.google.maps.Size(32, 32),
          anchor: isSelected
            ? new window.google.maps.Point(19, 38)
            : new window.google.maps.Point(16, 32)
        },
        zIndex: isSelected ? 100 : 50
      });

      // Create info window content
      const infoContent = createInfoWindowContent(spot, distance);

      marker.addListener('click', () => {
        infoWindow.setContent(infoContent);
        infoWindow.open(map, marker);

        if (onSpotSelect) {
          onSpotSelect(spot);
        }
      });

      // Auto-open info window for selected spot
      if (isSelected) {
        setTimeout(() => {
          infoWindow.setContent(infoContent);
          infoWindow.open(map, marker);
        }, 100);
      }

      return marker;
    });

    setMarkers(newMarkers);

    // Fit map to show all markers
    if (newMarkers.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();

      newMarkers.forEach(marker => {
        bounds.extend(marker.getPosition());
      });

      // Include user location in bounds
      if (userMarker) {
        bounds.extend(userMarker.getPosition());
      }

      map.fitBounds(bounds);

      // Ensure minimum zoom level
      const listener = window.google.maps.event.addListener(map, 'idle', () => {
        if (map.getZoom() > 16) map.setZoom(16);
        window.google.maps.event.removeListener(listener);
      });
    }
  };

  const createInfoWindowContent = (spot, distance) => {
    const mainImage = spot.images && spot.images.length > 0
      ? spot.images.find(img => img.isMain) || spot.images[0]
      : null;

    const features = [];
    if (spot.amenities?.security?.cctv) features.push('📹 CCTV');
    if (spot.amenities?.security?.securityGuard) features.push('👮 Security');
    if (spot.amenities?.convenience?.covered) features.push('🏠 Covered');
    if (spot.amenities?.convenience?.evCharging) features.push('🔌 EV Charging');

    return `
      <div style="max-width: 300px; font-family: Arial, sans-serif;">
        ${mainImage ? `
          <img
            src="${mainImage.url}"
            alt="${spot.title}"
            style="width: 100%; height: 150px; object-fit: cover; border-radius: 8px; margin-bottom: 12px;"
          />
        ` : ''}

        <h3 style="margin: 0 0 8px 0; color: #1f2937; font-size: 16px; font-weight: 600;">
          ${spot.title}
        </h3>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="color: #059669; font-weight: 600; font-size: 14px;">
            ₹${spot.pricing?.hourly || 0}/hour
          </span>
          ${distance ? `
            <span style="color: #6b7280; font-size: 12px;">
              📍 ${distance.toFixed(1)} km away
            </span>
          ` : ''}
        </div>

        <div style="color: #6b7280; font-size: 12px; margin-bottom: 8px;">
          📍 ${spot.location?.address || 'Address not available'}
        </div>

        ${features.length > 0 ? `
          <div style="margin-bottom: 12px;">
            ${features.map(feature => `
              <span style="
                background: #f3f4f6;
                color: #374151;
                padding: 2px 6px;
                border-radius: 4px;
                font-size: 11px;
                margin-right: 4px;
                display: inline-block;
                margin-bottom: 2px;
              ">${feature}</span>
            `).join('')}
          </div>
        ` : ''}

        <div style="display: flex; gap: 8px; margin-top: 12px;">
          <button
            onclick="window.viewSpotDetails('${spot._id}')"
            style="
              flex: 1;
              background: #2563eb;
              color: white;
              border: none;
              padding: 8px 12px;
              border-radius: 4px;
              font-size: 12px;
              cursor: pointer;
              font-weight: 500;
            "
          >
            View Details
          </button>
          <button
            onclick="window.navigateToSpot(${spot.location?.coordinates?.latitude || 0}, ${spot.location?.coordinates?.longitude || 0})"
            style="
              flex: 1;
              background: #16a34a;
              color: white;
              border: none;
              padding: 8px 12px;
              border-radius: 4px;
              font-size: 12px;
              cursor: pointer;
              font-weight: 500;
            "
          >
            Navigate
          </button>
        </div>
      </div>
    `;
  };

  // Global functions for info window buttons
  useEffect(() => {
    window.viewSpotDetails = (spotId) => {
      if (onSpotSelect) {
        const spot = spots.find(s => s._id === spotId);
        if (spot) {
          onSpotSelect(spot);
        }
      }
    };

    window.navigateToSpot = (lat, lng) => {
      openInGoogleMaps(lat, lng, 'Parking Spot');
    };

    return () => {
      delete window.viewSpotDetails;
      delete window.navigateToSpot;
    };
  }, [spots, onSpotSelect]);

  if (error) {
    return (
      <div className={`${className}`} style={{ height }}>
        <div style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f3f4f6',
          borderRadius: '8px',
          border: '2px dashed #d1d5db'
        }}>
          <div style={{ textAlign: 'center', padding: '24px' }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>⚠️</div>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '12px' }}>
              {error}
            </p>
            <p style={{ fontSize: '12px', color: '#9ca3af' }}>
              Please add your Google Maps API key to the .env file
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`} style={{ position: 'relative' }}>
      {isLoading && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(249, 250, 251, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
          borderRadius: '8px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '32px',
              height: '32px',
              border: '3px solid #e5e7eb',
              borderTop: '3px solid #2563eb',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 12px'
            }}></div>
            <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
              Loading map...
            </p>
          </div>
        </div>
      )}

      <div
        ref={mapRef}
        style={{
          width: '100%',
          height,
          borderRadius: '8px',
          border: '1px solid #d1d5db'
        }}
      />

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ParkingSpotMap;