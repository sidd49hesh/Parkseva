import React, { useState } from 'react';
import LocationPicker from './LocationPicker';

const LocationPickerTest = () => {
  const [selectedLocation, setSelectedLocation] = useState(null);

  const handleLocationSelect = (locationData) => {
    setSelectedLocation(locationData);
    console.log('Location selected:', locationData);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Location Picker Test</h1>

      <div className="mb-6">
        <LocationPicker
          onLocationSelect={handleLocationSelect}
          height="500px"
        />
      </div>

      {selectedLocation && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-semibold text-green-900 mb-2">Selected Location:</h3>
          <div className="space-y-1 text-sm">
            <p><strong>Latitude:</strong> {selectedLocation.latitude}</p>
            <p><strong>Longitude:</strong> {selectedLocation.longitude}</p>
            <p><strong>Address:</strong> {selectedLocation.address}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationPickerTest;