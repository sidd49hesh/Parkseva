import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete Icon.Default.prototype._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom icons
const parkingIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJMMTMuMDkgOC4yNkwyMCA5TDEzLjA5IDE1Ljc0TDEyIDIyTDEwLjkxIDE1Ljc0TDQgOUwxMC45MSA4LjI2TDEyIDJaIiBmaWxsPSIjMEY3MkZGIi8+Cjwvc3ZnPgo=',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

const userIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiNGRjAwMDAiLz4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMyIgZmlsbD0iI0ZGRkZGRiIvPgo8L3N2Zz4K',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

const MapView = ({
  parkingSpot,
  userLocation = null,
  showDirections = true,
  height = '400px',
  className = ''
}) => {
  const [map, setMap] = useState(null);
  const [directions, setDirections] = useState(null);

  // Handle different location data structures
  const getLocationCoordinates = () => {
    if (!parkingSpot?.location) {
      console.error('No location data found in parking spot');
      return [0, 0]; // Default fallback
    }

    // Try different possible data structures
    if (parkingSpot.location.coordinates) {
      if (parkingSpot.location.coordinates.latitude && parkingSpot.location.coordinates.longitude) {
        return [parkingSpot.location.coordinates.latitude, parkingSpot.location.coordinates.longitude];
      }
      if (Array.isArray(parkingSpot.location.coordinates) && parkingSpot.location.coordinates.length === 2) {
        return [parkingSpot.location.coordinates[1], parkingSpot.location.coordinates[0]]; // GeoJSON is [lng, lat]
      }
    }

    // Fallback to direct latitude/longitude on location object
    if (parkingSpot.location.latitude && parkingSpot.location.longitude) {
      return [parkingSpot.location.latitude, parkingSpot.location.longitude];
    }

    console.error('Could not parse location coordinates:', parkingSpot.location);
    return [28.6139, 77.2090]; // Default to Delhi coordinates
  };

  const parkingLocation = getLocationCoordinates();

  const handleDirections = () => {
    if (userLocation) {
      // Open Google Maps with directions
      const origin = `${userLocation[0]},${userLocation[1]}`;
      const destination = `${parkingLocation[0]},${parkingLocation[1]}`;
      const url = `https://www.google.com/maps/dir/${origin}/${destination}`;
      window.open(url, '_blank');
    } else {
      // Open Google Maps with parking spot location
      const destination = `${parkingLocation[0]},${parkingLocation[1]}`;
      const url = `https://www.google.com/maps/place/${destination}`;
      window.open(url, '_blank');
    }
  };

  const handleGetUserLocation = () => {
    if (navigator.geolocation) {
      // Show loading state
      const loadingMessage = 'Getting your location...';

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;

          // Open directions with user's current location
          const origin = `${userLat},${userLng}`;
          const destination = `${parkingLocation[0]},${parkingLocation[1]}`;
          const url = `https://www.google.com/maps/dir/${origin}/${destination}`;
          window.open(url, '_blank');

          // Optional: Show coordinates in a more user-friendly way
          console.log(`Your location: ${userLat.toFixed(6)}, ${userLng.toFixed(6)}`);
          console.log(`Destination: ${parkingLocation[0].toFixed(6)}, ${parkingLocation[1].toFixed(6)}`);
        },
        (error) => {
          console.error('Error getting user location:', error);
          let errorMessage = 'Unable to get your current location. ';

          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Please allow location access and try again.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out.';
              break;
            default:
              errorMessage += 'An unknown error occurred.';
              break;
          }

          alert(errorMessage + ' Opening parking spot location instead.');
          handleDirections();
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      alert('Geolocation is not supported by this browser. Opening parking spot location instead.');
      handleDirections();
    }
  };

  // Add validation for parking spot data
  if (!parkingSpot || !parkingSpot.location) {
    return (
      <div className={`relative ${className}`}>
        <div className="rounded-lg bg-gray-100 p-8 text-center" style={{ height }}>
          <p className="text-gray-600">Map data not available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Map Container */}
      <div className="relative rounded-lg overflow-hidden shadow-lg" style={{ height }}>
        <MapContainer
          center={parkingLocation}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          whenCreated={setMap}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Parking Spot Marker */}
          <Marker position={parkingLocation} icon={parkingIcon}>
            <Popup>
              <div className="text-center p-2">
                <h3 className="font-semibold text-lg">{parkingSpot.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{parkingSpot.location.address}</p>
                <p className="text-sm text-gray-600">
                  {parkingSpot.location.city}, {parkingSpot.location.state}
                </p>
                {parkingSpot.location.landmark && (
                  <p className="text-sm text-blue-600 mt-1">
                    <strong>Landmark:</strong> {parkingSpot.location.landmark}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>

          {/* User Location Marker (if available) */}
          {userLocation && (
            <Marker position={userLocation} icon={userIcon}>
              <Popup>
                <div className="text-center p-2">
                  <h3 className="font-semibold">Your Location</h3>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Overlay Controls */}
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
          <button
            onClick={handleGetUserLocation}
            className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg shadow-lg transition-colors"
            title="Get Directions"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          </button>

          <button
            onClick={() => map?.setView(parkingLocation, 17)}
            className="bg-gray-600 hover:bg-gray-700 text-white p-2 rounded-lg shadow-lg transition-colors"
            title="Center on Parking Spot"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      {showDirections && (
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleGetUserLocation}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            Get Directions
          </button>

          <button
            onClick={() => {
              const destination = `${parkingLocation[0]},${parkingLocation[1]}`;
              const url = `https://www.google.com/maps/place/${destination}`;
              window.open(url, '_blank');
            }}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Open in Maps
          </button>
        </div>
      )}

      {/* Location Details */}
      <div className="mt-4 bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-2">Location Details</h4>
        <div className="space-y-2 text-sm text-gray-600">
          <p><strong>Address:</strong> {parkingSpot.location.address}</p>
          <p><strong>City:</strong> {parkingSpot.location.city}, {parkingSpot.location.state}</p>
          <p><strong>Pincode:</strong> {parkingSpot.location.pincode}</p>

          {/* Coordinates Display */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-blue-900">📍 Coordinates</p>
                <p className="text-blue-700 font-mono text-xs">
                  {parkingLocation[0].toFixed(6)}, {parkingLocation[1].toFixed(6)}
                </p>
              </div>
              <button
                onClick={() => {
                  // Copy coordinates to clipboard
                  navigator.clipboard.writeText(`${parkingLocation[0]}, ${parkingLocation[1]}`);
                  alert('Coordinates copied to clipboard!');
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs transition-colors"
              >
                Copy
              </button>
            </div>
            <button
              onClick={() => {
                const coords = `${parkingLocation[0]},${parkingLocation[1]}`;
                const url = `https://www.google.com/maps/place/${coords}/@${coords},15z`;
                window.open(url, '_blank');
              }}
              className="mt-2 w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Open Coordinates in Google Maps
            </button>
          </div>

          {parkingSpot.location.landmark && (
            <p><strong>Landmark:</strong> {parkingSpot.location.landmark}</p>
          )}
          {parkingSpot.location.instructions && (
            <div>
              <strong>Special Instructions:</strong>
              <p className="mt-1 text-gray-700">{parkingSpot.location.instructions}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapView;