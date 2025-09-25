// Simple working cancellation endpoint - use this to replace the complex one temporarily

// Replace the DELETE route in bookings.js with this simplified version:

router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'User cancelled', category = 'user_request' } = req.body;

    console.log('🗑️ Simple cancellation request:', { id, reason, category });

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check permissions
    const isUser = booking.user.toString() === req.user.id;
    const isOwner = booking.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isUser && !isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this booking'
      });
    }

    // Check if can be cancelled (admin can override)
    if (!isAdmin && !booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'This booking cannot be cancelled (too close to start time)'
      });
    }

    // Calculate simple refund (using old method temporarily)
    const now = new Date();
    const timeDiff = booking.startDate.getTime() - now.getTime();
    const hoursDiff = timeDiff / (1000 * 3600);

    let refundAmount = 0;
    if (hoursDiff > 24) {
      refundAmount = booking.pricing.totalAmount; // Full refund
    } else if (hoursDiff > 4) {
      refundAmount = booking.pricing.totalAmount * 0.5; // 50% refund
    } else {
      refundAmount = 0; // No refund
    }

    // Update booking
    booking.status = 'cancelled';
    booking.cancellation = {
      reason: reason,
      category: category,
      cancelledBy: isAdmin ? 'admin' : (isOwner && !isUser ? 'owner' : 'user'),
      cancelledAt: new Date(),
      refundAmount: refundAmount,
      refundPolicy: refundAmount === booking.pricing.totalAmount ? 'full' :
                   refundAmount > 0 ? 'partial' : 'none',
      refundPercentage: Math.round((refundAmount / booking.pricing.totalAmount) * 100),
      processingFee: 0,
      refundStatus: refundAmount > 0 ? 'pending' : 'not_applicable'
    };

    await booking.save();

    console.log(`✅ Booking ${booking.bookingId} cancelled successfully`);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking: {
          bookingId: booking.bookingId,
          status: 'cancelled'
        },
        refund: {
          amount: refundAmount,
          policy: booking.cancellation.refundPolicy,
          percentage: booking.cancellation.refundPercentage,
          status: booking.cancellation.refundStatus
        }
      }
    });

  } catch (error) {
    console.error('❌ Cancellation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while cancelling booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});