const express = require('express');
const router = express.Router();
const ParkingSpot = require('../models/ParkingSpot');
const { protect } = require('../middleware/auth');
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer for QR code image upload
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'parkseva/qr-codes',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 300, height: 300, crop: 'limit' }
    ]
  }
});

const upload = multer({ storage: storage });

// @desc    Get payment details for all owner's parking spots
// @route   GET /api/owner/payments
// @access  Private (Owner)
router.get('/', protect, async (req, res) => {
  try {
    const parkingSpots = await ParkingSpot.find({ owner: req.user.id })
      .select('title paymentDetails images')
      .sort({ title: 1 });

    const paymentDetails = parkingSpots.map(spot => ({
      parkingSpotId: spot._id,
      title: spot.title,
      paymentDetails: spot.paymentDetails || {
        phonepeNumber: '',
        upiId: '',
        qrCodeImage: null,
        preferredMethod: 'phonepe',
        merchantName: ''
      }
    }));

    res.json({
      success: true,
      data: paymentDetails
    });

  } catch (error) {
    console.error('Error fetching payment details:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payment details'
    });
  }
});

// @desc    Update payment details for a parking spot
// @route   PUT /api/owner/payments/:spotId
// @access  Private (Owner)
router.put('/:spotId', protect, upload.single('qrCodeImage'), async (req, res) => {
  try {
    const { spotId } = req.params;
    const { phonepeNumber, upiId, preferredMethod, merchantName } = req.body;

    // Find the parking spot and verify ownership
    const parkingSpot = await ParkingSpot.findOne({
      _id: spotId,
      owner: req.user.id
    });

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found or you do not own this spot'
      });
    }

    // Prepare payment details update
    const paymentDetails = {
      phonepeNumber: phonepeNumber || '',
      upiId: upiId || '',
      preferredMethod: preferredMethod || 'phonepe',
      merchantName: merchantName || `${parkingSpot.title} Owner`
    };

    // Handle QR code image upload
    if (req.file) {
      // Delete old QR code image if exists
      if (parkingSpot.paymentDetails?.qrCodeImage?.publicId) {
        try {
          await cloudinary.uploader.destroy(parkingSpot.paymentDetails.qrCodeImage.publicId);
        } catch (deleteError) {
          console.error('Error deleting old QR code:', deleteError);
        }
      }

      paymentDetails.qrCodeImage = {
        url: req.file.path,
        publicId: req.file.filename
      };
    } else if (parkingSpot.paymentDetails?.qrCodeImage) {
      // Keep existing QR code if no new one is uploaded
      paymentDetails.qrCodeImage = parkingSpot.paymentDetails.qrCodeImage;
    }

    // Update the parking spot
    const updatedSpot = await ParkingSpot.findByIdAndUpdate(
      spotId,
      { $set: { paymentDetails } },
      { new: true }
    ).select('title paymentDetails');

    res.json({
      success: true,
      message: 'Payment details updated successfully',
      data: {
        parkingSpotId: updatedSpot._id,
        title: updatedSpot.title,
        paymentDetails: updatedSpot.paymentDetails
      }
    });

  } catch (error) {
    console.error('Error updating payment details:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating payment details'
    });
  }
});

// @desc    Delete QR code image for a parking spot
// @route   DELETE /api/owner/payments/:spotId/qr-code
// @access  Private (Owner)
router.delete('/:spotId/qr-code', protect, async (req, res) => {
  try {
    const { spotId } = req.params;

    // Find the parking spot and verify ownership
    const parkingSpot = await ParkingSpot.findOne({
      _id: spotId,
      owner: req.user.id
    });

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found or you do not own this spot'
      });
    }

    // Delete QR code from Cloudinary if exists
    if (parkingSpot.paymentDetails?.qrCodeImage?.publicId) {
      try {
        await cloudinary.uploader.destroy(parkingSpot.paymentDetails.qrCodeImage.publicId);
      } catch (deleteError) {
        console.error('Error deleting QR code from Cloudinary:', deleteError);
      }
    }

    // Remove QR code from database
    await ParkingSpot.findByIdAndUpdate(
      spotId,
      { $unset: { 'paymentDetails.qrCodeImage': 1 } },
      { new: true }
    );

    res.json({
      success: true,
      message: 'QR code deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting QR code:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting QR code'
    });
  }
});

module.exports = router;