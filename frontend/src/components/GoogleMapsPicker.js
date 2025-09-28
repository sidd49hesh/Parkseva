import React, { useState, useEffect, useRef } from 'react';
import { loadGoogleMaps, getCurrentLocation, reverseGeocode } from '../utils/googleMaps';

const GoogleMapsPicker = ({
  initialLocation = null,
  onLocationSelect,
  height = '400px',
  className = '',
  disabled = false,
  showSearchBox = true,
  zoom = 15
}) => {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const searchBoxRef = useRef(null);
  const [map, setMap] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);
  const [address, setAddress] = useState('');
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    initializeMap();
  }, []);

  useEffect(() => {
    if (initialLocation && map) {
      updateMapLocation(initialLocation.latitude, initialLocation.longitude);
    }
  }, [initialLocation, map]);

  const initializeMap = async () => {
    try {
      setError(null);
      await loadGoogleMaps();

      const defaultCenter = initialLocation
        ? { lat: initialLocation.latitude, lng: initialLocation.longitude }
        : { lat: 19.9975, lng: 73.7898 }; // Nashik center

      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: defaultCenter,
        zoom: zoom,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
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

      // Add click listener if not disabled
      if (!disabled) {
        mapInstance.addListener('click', (event) => {
          const lat = event.latLng.lat();
          const lng = event.latLng.lng();
          updateMapLocation(lat, lng);
          handleLocationChange(lat, lng);
        });
      }

      // Initialize marker
      if (initialLocation) {
        updateMapLocation(initialLocation.latitude, initialLocation.longitude);
      }

      // Initialize search box
      if (showSearchBox && !disabled) {
        setupSearchBox(mapInstance);
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      setError('Failed to load Google Maps. Please check your API key configuration.');
      setIsLoading(false);
    }
  };

  const setupSearchBox = (mapInstance) => {
    if (!searchBoxRef.current) return;

    const searchBox = new window.google.maps.places.SearchBox(searchBoxRef.current);
    mapInstance.controls[window.google.maps.ControlPosition.TOP_LEFT].push(searchBoxRef.current);

    // Bias SearchBox results towards current map's viewport
    mapInstance.addListener('bounds_changed', () => {
      searchBox.setBounds(mapInstance.getBounds());
    });

    searchBox.addListener('places_changed', () => {
      const places = searchBox.getPlaces();
      if (places.length === 0) return;

      const place = places[0];
      if (!place.geometry || !place.geometry.location) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      // Update map view
      mapInstance.setCenter({ lat, lng });
      mapInstance.setZoom(17);

      // Update marker and location
      updateMapLocation(lat, lng);
      handleLocationChange(lat, lng, place.formatted_address);
    });
  };

  const updateMapLocation = (lat, lng) => {
    if (!map) return;

    // Remove existing marker
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    // Create new marker
    const marker = new window.google.maps.Marker({
      position: { lat, lng },
      map: map,
      draggable: !disabled,
      animation: window.google.maps.Animation.DROP,
      icon: {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTQiIGZpbGw9IiMyQzVBQTAiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xMCAxMEgxOEMxOS42NTY5IDEwIDIxIDExLjM0MzEgMjEgMTNWMTVDMjEgMTYuNjU2OSAxOS42NTY5IDE4IDE4IDE4SDE0VjIySDE2VjI0SDEwVjEwWk0xMiAxMlYxNkgxOEMxOC41NTIzIDE2IDE5IDE1LjU1MjMgMTkgMTVWMTNDMTkgMTIuNDQ3NyAxOC41NTIzIDEyIDE4IDEySDEyWiIgZmlsbD0iI0ZGRkZGRiIvPgo8L3N2Zz4K',
        scaledSize: new window.google.maps.Size(32, 32),
        anchor: new window.google.maps.Point(16, 32)
      }
    });

    // Add drag listener for marker
    if (!disabled) {
      marker.addListener('dragend', (event) => {
        const lat = event.latLng.lat();
        const lng = event.latLng.lng();
        handleLocationChange(lat, lng);
      });
    }

    markerRef.current = marker;
    setSelectedLocation({ latitude: lat, longitude: lng });
  };

  const handleLocationChange = async (lat, lng, providedAddress = null) => {
    setIsLoadingLocation(true);

    try {
      let addressText = providedAddress;

      if (!addressText) {
        const geocodeResult = await reverseGeocode(lat, lng);
        addressText = geocodeResult.formatted_address;
      }

      setAddress(addressText);
      setSelectedLocation({ latitude: lat, longitude: lng });

      if (onLocationSelect) {
        onLocationSelect({
          latitude: lat,
          longitude: lng,
          address: addressText
        });
      }
    } catch (error) {
      console.error('Error getting address:', error);
      setAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);

      if (onLocationSelect) {
        onLocationSelect({
          latitude: lat,
          longitude: lng,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`
        });
      }
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const handleGetCurrentLocation = async () => {
    try {
      setIsLoadingLocation(true);
      const location = await getCurrentLocation();

      if (map) {
        map.setCenter({ lat: location.latitude, lng: location.longitude });
        map.setZoom(17);
      }

      updateMapLocation(location.latitude, location.longitude);
      await handleLocationChange(location.latitude, location.longitude);
    } catch (error) {
      console.error('Error getting current location:', error);
      alert('Unable to get your current location. Please ensure location permissions are enabled.');
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const clearLocation = () => {
    if (markerRef.current) {
      markerRef.current.setMap(null);
      markerRef.current = null;
    }
    setSelectedLocation(null);
    setAddress('');
    setSearchQuery('');

    if (onLocationSelect) {
      onLocationSelect(null);
    }
  };

  if (error) {
    return (
      <div className={`${className}`} style={{ height }}>
        <div className="h-full flex items-center justify-center bg-gray-100 rounded-lg border-2 border-dashed border-gray-300">
          <div className="text-center p-6">
            <div className="text-red-500 mb-2">⚠️</div>
            <p className="text-gray-600 text-sm mb-3">{error}</p>
            <p className="text-xs text-gray-500">
              Please add your Google Maps API key to the .env file
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Instructions */}
      <div style={{
        background: '#f0f8ff',
        border: '1px solid #b6d7ff',
        borderRadius: '8px',
        padding: '16px'
      }}>
        <h4 style={{
          fontWeight: '600',
          color: '#1e40af',
          marginBottom: '8px',
          fontSize: '14px'
        }}>
          📍 Set Your Parking Spot Location
        </h4>
        <p style={{
          fontSize: '13px',
          color: '#1e40af',
          margin: 0,
          lineHeight: '1.5'
        }}>
          {disabled
            ? 'View the selected parking spot location on the map below.'
            : 'Search for a location, click on the map, or use your current location to mark where your parking spot is located.'
          }
        </p>
      </div>

      {/* Controls */}
      {!disabled && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={isLoadingLocation}
            style={{
              background: isLoadingLocation ? '#9ca3af' : '#16a34a',
              color: 'white',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '6px',
              cursor: isLoadingLocation ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'background-color 0.2s'
            }}
          >
            {isLoadingLocation ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid transparent',
                  borderTop: '2px solid white',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                Getting Location...
              </>
            ) : (
              <>
                📍 Use My Location
              </>
            )}
          </button>

          {selectedLocation && (
            <button
              type="button"
              onClick={clearLocation}
              style={{
                background: '#6b7280',
                color: 'white',
                border: 'none',
                padding: '10px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '500',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              🗑️ Clear Location
            </button>
          )}
        </div>
      )}

      {/* Search Box */}
      {showSearchBox && !disabled && (
        <div style={{ position: 'relative' }}>
          <input
            ref={searchBoxRef}
            type="text"
            placeholder="Search for a location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px',
              outline: 'none',
              boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
            }}
          />
        </div>
      )}

      {/* Map Container */}
      <div style={{
        height,
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid #d1d5db',
        position: 'relative'
      }}>
        {isLoading && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: '#f9fafb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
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
                Loading Google Maps...
              </p>
            </div>
          </div>
        )}

        <div
          ref={mapRef}
          style={{
            width: '100%',
            height: '100%',
            background: '#f3f4f6'
          }}
        />
      </div>

      {/* Selected Location Display */}
      {selectedLocation && (
        <div style={{
          background: '#f9fafb',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '16px'
        }}>
          <h5 style={{
            fontWeight: '500',
            color: '#111827',
            marginBottom: '12px',
            fontSize: '14px'
          }}>
            Selected Location
          </h5>

          <div style={{ fontSize: '13px', lineHeight: '1.6' }}>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ fontWeight: '500', color: '#374151' }}>Coordinates:</span>
              <span style={{
                marginLeft: '8px',
                fontFamily: 'monospace',
                color: '#6b7280',
                fontSize: '12px'
              }}>
                {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
              </span>
            </div>

            <div>
              <span style={{ fontWeight: '500', color: '#374151' }}>Address:</span>
              {isLoadingLocation ? (
                <div style={{
                  marginLeft: '8px',
                  display: 'inline-flex',
                  alignItems: 'center'
                }}>
                  <div style={{
                    width: '12px',
                    height: '12px',
                    border: '1px solid transparent',
                    borderTop: '1px solid #6b7280',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  <span style={{ marginLeft: '8px', color: '#9ca3af' }}>
                    Getting address...
                  </span>
                </div>
              ) : (
                <div style={{ marginTop: '4px' }}>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    readOnly={disabled}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '4px',
                      fontSize: '12px',
                      background: disabled ? '#f3f4f6' : 'white',
                      color: '#374151'
                    }}
                    placeholder="Address will appear here..."
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Help Text */}
      {!selectedLocation && !disabled && !isLoading && (
        <div style={{
          textAlign: 'center',
          color: '#9ca3af',
          padding: '32px 16px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>📍</div>
          <p style={{ fontSize: '13px', margin: 0 }}>
            Search above or click anywhere on the map to set your parking spot location
          </p>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default GoogleMapsPicker;