import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete Icon.Default.prototype._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom parking spot icon
const parkingIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTUiIGZpbGw9IiMwRjcyRkYiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xMCAxMEgxOEMxOS42NTY5IDEwIDIxIDExLjM0MzEgMjEgMTNWMTVDMjEgMTYuNjU2OSAxOS42NTY5IDE4IDE4IDE4SDE0VjIySDE2VjI0SDEwVjEwWk0xMiAxMlYxNkgxOEMxOC41NTIzIDE2IDE5IDE1LjU1MjMgMTkgMTVWMTNDMTkgMTIuNDQ3NyAxOC41NTIzIDEyIDE4IDEySDEyWiIgZmlsbD0iI0ZGRkZGRiIvPgo8L3N2Zz4K',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

// Component to handle map clicks
function LocationMarker({ position, setPosition, onLocationSelect }) {
  useMapEvents({
    click(e) {
      const newPosition = [e.latlng.lat, e.latlng.lng];
      setPosition(newPosition);
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return position ? (
    <Marker position={position} icon={parkingIcon} />
  ) : null;
}

const LocationPicker = ({
  initialLocation = null,
  onLocationSelect,
  height = '400px',
  className = '',
  showAddressInput = true,
  disabled = false
}) => {
  const [position, setPosition] = useState(initialLocation);
  const [map, setMap] = useState(null);
  const [address, setAddress] = useState('');
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [currentLocationLoading, setCurrentLocationLoading] = useState(false);

  // Default center - Delhi, India
  const defaultCenter = [28.6139, 77.2090];
  const mapCenter = position || initialLocation || defaultCenter;

  useEffect(() => {
    if (initialLocation) {
      setPosition(initialLocation);
    }
  }, [initialLocation]);

  // Reverse geocoding to get address from coordinates
  const getAddressFromCoordinates = async (lat, lng) => {
    setIsLoadingAddress(true);
    try {
      // Using OpenStreetMap Nominatim for reverse geocoding (free)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();

      if (data.display_name) {
        setAddress(data.display_name);
        return data.display_name;
      }
    } catch (error) {
      console.error('Error getting address:', error);
    }
    setIsLoadingAddress(false);
  };

  const handleLocationSelect = async (lat, lng) => {
    const address = await getAddressFromCoordinates(lat, lng);
    onLocationSelect({
      latitude: lat,
      longitude: lng,
      address: address || `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    });
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      setCurrentLocationLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const newPosition = [lat, lng];

          setPosition(newPosition);
          if (map) {
            map.setView(newPosition, 16);
          }

          handleLocationSelect(lat, lng);
          setCurrentLocationLoading(false);
        },
        (error) => {
          console.error('Error getting current location:', error);
          alert('Unable to get your current location. Please click on the map to set location.');
          setCurrentLocationLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">📍 Set Your Parking Spot Location</h4>
        <p className="text-sm text-blue-700">
          Click on the map to mark the exact location of your parking spot, or use the button below to use your current location.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={getCurrentLocation}
          disabled={disabled || currentLocationLoading}
          className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {currentLocationLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Getting Location...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Use My Location
            </>
          )}
        </button>

        {position && (
          <button
            type="button"
            onClick={() => {
              setPosition(null);
              setAddress('');
              onLocationSelect(null);
            }}
            disabled={disabled}
            className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear Location
          </button>
        )}
      </div>

      {/* Map Container */}
      <div className="relative rounded-lg overflow-hidden shadow-lg border border-gray-200" style={{ height }}>
        <MapContainer
          center={mapCenter}
          zoom={position ? 16 : 12}
          style={{ height: '100%', width: '100%' }}
          whenCreated={setMap}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {!disabled && (
            <LocationMarker
              position={position}
              setPosition={setPosition}
              onLocationSelect={handleLocationSelect}
            />
          )}

          {/* Show marker even if disabled */}
          {disabled && position && (
            <Marker position={position} icon={parkingIcon} />
          )}
        </MapContainer>

        {/* Overlay message when disabled */}
        {disabled && (
          <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center">
            <div className="bg-white rounded-lg p-4 shadow-lg">
              <p className="text-gray-600">Map is in view-only mode</p>
            </div>
          </div>
        )}
      </div>

      {/* Selected Location Display */}
      {position && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h5 className="font-medium text-gray-900 mb-2">Selected Location</h5>
          <div className="space-y-2 text-sm">
            <div>
              <span className="font-medium text-gray-700">Coordinates:</span>
              <span className="ml-2 font-mono text-gray-600">
                {position[0].toFixed(6)}, {position[1].toFixed(6)}
              </span>
            </div>

            {showAddressInput && (
              <div>
                <span className="font-medium text-gray-700">Address:</span>
                {isLoadingAddress ? (
                  <div className="ml-2 inline-flex items-center">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-600"></div>
                    <span className="ml-2 text-gray-500">Getting address...</span>
                  </div>
                ) : (
                  <div className="mt-1">
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      disabled={disabled}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                      placeholder="Enter address or description"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Help Text */}
      {!position && !disabled && (
        <div className="text-center text-gray-500 py-8">
          <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <p className="text-sm">Click anywhere on the map to set your parking spot location</p>
        </div>
      )}
    </div>
  );
};

export default LocationPicker;