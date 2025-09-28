import React, { useState } from 'react';
import { PhoneIcon, EnvelopeIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline';

const OwnerInfo = ({ owner, parkingSpot }) => {
  const [showFullInfo, setShowFullInfo] = useState(false);

  if (!owner) {
    return null;
  }

  const contactInfo = owner.ownerDetails?.contactInfo;
  const preferredMethod = contactInfo?.preferredContactMethod || 'phone';

  const handleContact = (method) => {
    switch (method) {
      case 'phone':
        if (owner.phone) {
          window.open(`tel:${owner.phone}`, '_self');
        }
        break;
      case 'whatsapp':
        const whatsappNumber = contactInfo?.whatsapp || owner.phone;
        if (whatsappNumber) {
          const message = encodeURIComponent(
            `Hi, I'm interested in your parking spot: ${parkingSpot?.title || 'Parking Spot'}`
          );
          window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
        }
        break;
      case 'email':
        if (owner.email) {
          const subject = encodeURIComponent(`Inquiry about: ${parkingSpot?.title || 'Parking Spot'}`);
          const body = encodeURIComponent(
            `Hello ${owner.name},\n\nI'm interested in your parking spot and would like to get more information.\n\nThank you!`
          );
          window.open(`mailto:${owner.email}?subject=${subject}&body=${body}`, '_self');
        }
        break;
      default:
        break;
    }
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return '';
    // Format Indian phone number: +91 XXXXX XXXXX
    if (phone.length === 10) {
      return `+91 ${phone.substring(0, 5)} ${phone.substring(5)}`;
    }
    return phone;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Contact Owner</h3>
        <div className="flex items-center">
          {owner.ownerDetails?.isVerified && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Verified
            </span>
          )}
        </div>
      </div>

      {/* Owner Basic Info */}
      <div className="mb-6">
        <div className="flex items-center mb-3">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-4">
            {owner.avatar ? (
              <img src={owner.avatar} alt={owner.name} className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <span className="text-blue-600 font-semibold text-lg">
                {owner.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <h4 className="font-medium text-gray-900">{owner.name}</h4>
            {owner.ownerDetails?.businessName && (
              <p className="text-sm text-gray-600">{owner.ownerDetails.businessName}</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Contact Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {/* Phone */}
        {owner.phone && (
          <button
            onClick={() => handleContact('phone')}
            className={`flex items-center justify-center px-3 py-2 rounded-lg border transition-colors ${
              preferredMethod === 'phone'
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <PhoneIcon className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Call</span>
          </button>
        )}

        {/* WhatsApp */}
        {(contactInfo?.whatsapp || owner.phone) && (
          <button
            onClick={() => handleContact('whatsapp')}
            className={`flex items-center justify-center px-3 py-2 rounded-lg border transition-colors ${
              preferredMethod === 'whatsapp'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <ChatBubbleLeftIcon className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">WhatsApp</span>
          </button>
        )}

        {/* Email */}
        {owner.email && (
          <button
            onClick={() => handleContact('email')}
            className={`flex items-center justify-center px-3 py-2 rounded-lg border transition-colors ${
              preferredMethod === 'email'
                ? 'bg-purple-50 border-purple-200 text-purple-700'
                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <EnvelopeIcon className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Email</span>
          </button>
        )}
      </div>

      {/* Contact Details */}
      <div className="space-y-3 text-sm">
        {owner.phone && (
          <div className="flex items-center">
            <PhoneIcon className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-600">Primary:</span>
            <span className="ml-2 font-medium">{formatPhoneNumber(owner.phone)}</span>
          </div>
        )}

        {contactInfo?.alternatePhone && (
          <div className="flex items-center">
            <PhoneIcon className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-600">Alternate:</span>
            <span className="ml-2 font-medium">{formatPhoneNumber(contactInfo.alternatePhone)}</span>
          </div>
        )}

        {owner.email && (
          <div className="flex items-center">
            <EnvelopeIcon className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-600">Email:</span>
            <span className="ml-2 font-medium break-all">{owner.email}</span>
          </div>
        )}

        {contactInfo?.whatsapp && contactInfo.whatsapp !== owner.phone && (
          <div className="flex items-center">
            <ChatBubbleLeftIcon className="w-4 h-4 text-gray-400 mr-3" />
            <span className="text-gray-600">WhatsApp:</span>
            <span className="ml-2 font-medium">{formatPhoneNumber(contactInfo.whatsapp)}</span>
          </div>
        )}

        {contactInfo?.availabilityHours && (
          <div className="flex items-start">
            <svg className="w-4 h-4 text-gray-400 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <span className="text-gray-600">Available:</span>
              <span className="ml-2 font-medium">{contactInfo.availabilityHours}</span>
            </div>
          </div>
        )}

        {contactInfo?.emergencyContact && (
          <div className="flex items-center">
            <svg className="w-4 h-4 text-gray-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.96-.833-2.73 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span className="text-gray-600">Emergency:</span>
            <span className="ml-2 font-medium">{formatPhoneNumber(contactInfo.emergencyContact)}</span>
          </div>
        )}
      </div>

      {/* Expandable Additional Info */}
      {(contactInfo?.availabilityHours || contactInfo?.emergencyContact || parkingSpot?.instructions?.special) && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={() => setShowFullInfo(!showFullInfo)}
            className="flex items-center justify-between w-full text-left text-sm text-gray-600 hover:text-gray-800"
          >
            <span>Additional Information</span>
            <svg
              className={`w-4 h-4 transform transition-transform ${showFullInfo ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showFullInfo && (
            <div className="mt-3 space-y-3 text-sm">
              {parkingSpot?.instructions?.checkIn && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Check-in Instructions:</h5>
                  <p className="text-gray-600">{parkingSpot.instructions.checkIn}</p>
                </div>
              )}

              {parkingSpot?.instructions?.checkOut && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Check-out Instructions:</h5>
                  <p className="text-gray-600">{parkingSpot.instructions.checkOut}</p>
                </div>
              )}

              {parkingSpot?.instructions?.special && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Special Instructions:</h5>
                  <p className="text-gray-600">{parkingSpot.instructions.special}</p>
                </div>
              )}

              {parkingSpot?.instructions?.restrictions && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Restrictions:</h5>
                  <p className="text-gray-600">{parkingSpot.instructions.restrictions}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Preferred Contact Method Note */}
      {preferredMethod && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Preferred contact:</strong> {' '}
            {preferredMethod === 'phone' && 'Phone call'}
            {preferredMethod === 'whatsapp' && 'WhatsApp message'}
            {preferredMethod === 'email' && 'Email'}
          </p>
        </div>
      )}
    </div>
  );
};

export default OwnerInfo;