import { Loader } from '@googlemaps/js-api-loader';

const API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

if (!API_KEY || API_KEY === 'your_google_maps_api_key_here') {
  console.warn('⚠️ Google Maps API key not configured. Please add REACT_APP_GOOGLE_MAPS_API_KEY to your .env file');
}

// Initialize Google Maps loader
const loader = new Loader({
  apiKey: API_KEY,
  version: 'weekly',
  libraries: ['places', 'geometry']
});

let googleMapsLoaded = false;
let googleMapsPromise = null;

export const loadGoogleMaps = () => {
  if (googleMapsLoaded) {
    return Promise.resolve(window.google);
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = loader.load().then(() => {
    googleMapsLoaded = true;
    return window.google;
  }).catch((error) => {
    console.error('Failed to load Google Maps:', error);
    googleMapsPromise = null;
    throw error;
  });

  return googleMapsPromise;
};

// Utility functions
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
  if (!window.google || !window.google.maps) {
    // Fallback to Haversine formula
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  const from = new window.google.maps.LatLng(lat1, lng1);
  const to = new window.google.maps.LatLng(lat2, lng2);
  return window.google.maps.geometry.spherical.computeDistanceBetween(from, to) / 1000; // Convert to km
};

export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
};

export const openInGoogleMaps = (latitude, longitude, label = '') => {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${encodeURIComponent(label)}`;
  window.open(url, '_blank');
};

export const reverseGeocode = async (latitude, longitude) => {
  try {
    await loadGoogleMaps();
    const geocoder = new window.google.maps.Geocoder();

    return new Promise((resolve, reject) => {
      geocoder.geocode(
        { location: { lat: latitude, lng: longitude } },
        (results, status) => {
          if (status === 'OK' && results[0]) {
            resolve({
              formatted_address: results[0].formatted_address,
              address_components: results[0].address_components
            });
          } else {
            reject(new Error('Geocoding failed: ' + status));
          }
        }
      );
    });
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    throw error;
  }
};

export const searchPlaces = async (query, location = null) => {
  try {
    await loadGoogleMaps();
    const service = new window.google.maps.places.PlacesService(document.createElement('div'));

    const request = {
      query: query,
      fields: ['place_id', 'name', 'geometry', 'formatted_address']
    };

    if (location) {
      request.location = new window.google.maps.LatLng(location.lat, location.lng);
      request.radius = 50000; // 50km radius
    }

    return new Promise((resolve, reject) => {
      service.textSearch(request, (results, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
          resolve(results);
        } else {
          reject(new Error('Places search failed: ' + status));
        }
      });
    });
  } catch (error) {
    console.error('Places search error:', error);
    throw error;
  }
};