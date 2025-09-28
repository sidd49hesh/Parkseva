import React, { useState, useEffect } from 'react';
import { CalendarIcon, ClockIcon, MapPinIcon, CurrencyRupeeIcon } from '@heroicons/react/24/outline';
import MapView from './MapView';
import OwnerInfo from './OwnerInfo';
import NavigateButton from './NavigateButton';

const BookingDetailsWithMap = ({ booking, parkingSpot, owner }) => {
  const [userLocation, setUserLocation] = useState(null);
  const [activeTab, setActiveTab] = useState('details');

  useEffect(() => {
    // Try to get user's current location for better directions
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.log('Could not get user location:', error);
        }
      );
    }
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!booking || !parkingSpot) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading booking details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Booking Details</h1>
                <p className="text-sm text-gray-600 mt-1">Booking ID: {booking.bookingId}</p>
              </div>
              <div className="flex items-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm mt-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'details'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Booking Details
              </button>
              <button
                onClick={() => setActiveTab('location')}
                className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'location'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Location & Navigation
              </button>
              <button
                onClick={() => setActiveTab('contact')}
                className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'contact'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Contact Owner
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'details' && (
              <div className="space-y-6">
                {/* Parking Spot Info */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Parking Spot</h2>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-medium text-gray-900">{parkingSpot.title}</h3>
                    <p className="text-gray-600 mt-1">{parkingSpot.description}</p>
                    <div className="mt-3 flex items-center text-sm text-gray-500">
                      <MapPinIcon className="w-4 h-4 mr-1" />
                      {parkingSpot.location.address}, {parkingSpot.location.city}
                    </div>
                  </div>
                </div>

                {/* Photo Gallery */}
                {parkingSpot.images && parkingSpot.images.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Photos</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {parkingSpot.images.map((image, index) => (
                        <div
                          key={image._id || index}
                          className="relative aspect-video bg-gray-200 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-transform duration-200 cursor-pointer"
                          onClick={() => window.open(image.url, '_blank')}
                        >
                          <img
                            src={image.url}
                            alt={`Parking spot photo ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `
                                <div class="flex items-center justify-center h-full bg-gray-100">
                                  <span class="text-gray-400">Image not available</span>
                                </div>
                              `;
                            }}
                          />
                          {image.isMain && (
                            <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                              Main Photo
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-all duration-200 flex items-center justify-center">
                            <svg className="w-6 h-6 text-white opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                            </svg>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      Click on any image to view full size • {parkingSpot.images.length} photo{parkingSpot.images.length !== 1 ? 's' : ''} total
                    </p>
                  </div>
                )}

                {/* Booking Timeline */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Booking Timeline</h2>
                  <div className="space-y-4">
                    <div className="flex items-center">
                      <CalendarIcon className="w-5 h-5 text-green-500 mr-3" />
                      <div>
                        <p className="font-medium text-gray-900">Check-in</p>
                        <p className="text-sm text-gray-600">
                          {formatDate(booking.startDate)} at {formatTime(booking.startDate)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <CalendarIcon className="w-5 h-5 text-red-500 mr-3" />
                      <div>
                        <p className="font-medium text-gray-900">Check-out</p>
                        <p className="text-sm text-gray-600">
                          {formatDate(booking.endDate)} at {formatTime(booking.endDate)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <ClockIcon className="w-5 h-5 text-blue-500 mr-3" />
                      <div>
                        <p className="font-medium text-gray-900">Duration</p>
                        <p className="text-sm text-gray-600">
                          {booking.duration.hours} hours
                          {booking.duration.days > 0 && ` (${booking.duration.days} days)`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vehicle Information */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h2>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle Type</p>
                        <p className="mt-1 text-gray-900 capitalize">{booking.vehicle.type}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Vehicle Number</p>
                        <p className="mt-1 text-gray-900 font-mono">{booking.vehicle.number}</p>
                      </div>
                      {booking.vehicle.make && (
                        <div>
                          <p className="text-sm font-medium text-gray-500">Make & Model</p>
                          <p className="mt-1 text-gray-900">{booking.vehicle.make} {booking.vehicle.model}</p>
                        </div>
                      )}
                      {booking.vehicle.color && (
                        <div>
                          <p className="text-sm font-medium text-gray-500">Color</p>
                          <p className="mt-1 text-gray-900 capitalize">{booking.vehicle.color}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payment Information */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Information</h2>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-gray-600">Base Amount</span>
                      <span className="flex items-center font-medium">
                        <CurrencyRupeeIcon className="w-4 h-4" />
                        {booking.pricing.baseAmount}
                      </span>
                    </div>
                    {booking.pricing.taxes > 0 && (
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-600">Taxes & Fees</span>
                        <span className="flex items-center font-medium">
                          <CurrencyRupeeIcon className="w-4 h-4" />
                          {booking.pricing.taxes}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                      <span className="font-medium text-gray-900">Total Amount</span>
                      <span className="flex items-center font-bold text-lg">
                        <CurrencyRupeeIcon className="w-5 h-5" />
                        {booking.pricing.totalAmount}
                      </span>
                    </div>
                    <div className="mt-3 text-sm text-gray-600">
                      Payment Status: <span className="font-medium capitalize">{booking.payment.status}</span>
                    </div>
                  </div>
                </div>

                {/* Special Instructions */}
                {booking.specialInstructions && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Special Instructions</h2>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-gray-700">{booking.specialInstructions}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'location' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Location & Navigation</h2>
                  <NavigateButton
                    latitude={parkingSpot.location?.coordinates?.latitude}
                    longitude={parkingSpot.location?.coordinates?.longitude}
                    label={parkingSpot.title}
                    size="medium"
                  />
                </div>
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">
                    <strong>Address:</strong> {parkingSpot.location?.address}, {parkingSpot.location?.city}
                  </p>
                  {parkingSpot.location?.coordinates && (
                    <p className="text-xs text-gray-500 font-mono">
                      Coordinates: {parkingSpot.location.coordinates.latitude?.toFixed(6)}, {parkingSpot.location.coordinates.longitude?.toFixed(6)}
                    </p>
                  )}
                </div>
                <MapView
                  parkingSpot={parkingSpot}
                  userLocation={userLocation}
                  height="500px"
                />
              </div>
            )}

            {activeTab === 'contact' && owner && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Owner Contact Information</h2>
                <OwnerInfo owner={owner} parkingSpot={parkingSpot} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Buttons (Fixed at bottom on mobile) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 sm:relative sm:bg-transparent sm:border-t-0 sm:p-0 sm:mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              onClick={() => setActiveTab('location')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <MapPinIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Navigate</span>
            </button>

            <button
              onClick={() => setActiveTab('contact')}
              className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="hidden sm:inline">Contact</span>
            </button>

            {owner && owner.phone && (
              <button
                onClick={() => window.open(`tel:${owner.phone}`, '_self')}
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span className="hidden sm:inline">Call Now</span>
              </button>
            )}

            {booking.status === 'confirmed' && (
              <button
                onClick={() => {
                  // You can add QR code functionality here or navigate to check-in
                  alert('Check-in feature coming soon!');
                }}
                className="bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                <span className="hidden sm:inline">Check-in</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetailsWithMap;