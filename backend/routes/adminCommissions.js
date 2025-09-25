const express = require('express');
const router = express.Router();
const AdminCommission = require('../models/AdminCommission');
const Booking = require('../models/Booking');
const { auth, adminAuth } = require('../middleware/auth');

// Create commission record when booking is confirmed
router.post('/create', auth, async (req, res) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate('parkingSpot', 'owner')
      .populate('user');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if commission record already exists
    const existingCommission = await AdminCommission.findOne({ booking: bookingId });
    if (existingCommission) {
      return res.status(400).json({ message: 'Commission record already exists for this booking' });
    }

    const commissionData = {
      booking: bookingId,
      parkingSpot: booking.parkingSpot._id,
      owner: booking.parkingSpot.owner,
      bookingAmount: booking.pricing.totalAmount,
      commissionRate: 0.15
    };

    const commission = new AdminCommission(commissionData);
    await commission.save();

    res.status(201).json({
      message: 'Commission record created successfully',
      commission
    });

  } catch (error) {
    console.error('Error creating commission record:', error);
    res.status(500).json({ message: 'Server error while creating commission record', error: error.message });
  }
});

// Get all commissions with filters
router.get('/list', adminAuth, async (req, res) => {
  try {
    const {
      status,
      ownerId,
      startDate,
      endDate,
      financialMonth,
      financialYear,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (status) query.status = status;
    if (ownerId) query.owner = ownerId;
    if (financialMonth) query.financialMonth = financialMonth;
    if (financialYear) query.financialYear = parseInt(financialYear);

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const commissions = await AdminCommission.find(query)
      .populate('booking', 'bookingId startDate endDate')
      .populate('parkingSpot', 'title address')
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AdminCommission.countDocuments(query);

    res.json({
      commissions,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Error fetching commissions:', error);
    res.status(500).json({ message: 'Server error while fetching commissions', error: error.message });
  }
});

// Get commission details by ID
router.get('/:id', adminAuth, async (req, res) => {
  try {
    const commission = await AdminCommission.findById(req.params.id)
      .populate('booking', 'bookingId startDate endDate vehicle payment')
      .populate('parkingSpot', 'title address images')
      .populate('owner', 'name email phone');

    if (!commission) {
      return res.status(404).json({ message: 'Commission record not found' });
    }

    res.json({ commission });

  } catch (error) {
    console.error('Error fetching commission details:', error);
    res.status(500).json({ message: 'Server error while fetching commission details', error: error.message });
  }
});

// Mark commission as collected
router.put('/:id/collect', adminAuth, async (req, res) => {
  try {
    const { collectionMethod = 'manual', paymentReference = '', notes = '' } = req.body;

    const commission = await AdminCommission.findById(req.params.id);
    if (!commission) {
      return res.status(404).json({ message: 'Commission record not found' });
    }

    if (commission.status === 'collected') {
      return res.status(400).json({ message: 'Commission already collected' });
    }

    await commission.markAsCollected(collectionMethod, paymentReference, notes);

    res.json({
      message: 'Commission marked as collected successfully',
      commission
    });

  } catch (error) {
    console.error('Error collecting commission:', error);
    res.status(500).json({ message: 'Server error while collecting commission', error: error.message });
  }
});

// Raise dispute
router.put('/:id/dispute', auth, async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: 'Dispute reason is required' });
    }

    const commission = await AdminCommission.findById(req.params.id)
      .populate('owner', '_id');

    if (!commission) {
      return res.status(404).json({ message: 'Commission record not found' });
    }

    // Check if user is the owner or admin
    if (commission.owner._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to raise dispute for this commission' });
    }

    await commission.raiseDispute(reason);

    res.json({
      message: 'Dispute raised successfully',
      commission
    });

  } catch (error) {
    console.error('Error raising dispute:', error);
    res.status(500).json({ message: 'Server error while raising dispute', error: error.message });
  }
});

// Get monthly commission report
router.get('/reports/monthly/:year/:month', adminAuth, async (req, res) => {
  try {
    const { year, month } = req.params;

    const report = await AdminCommission.getMonthlyReport(parseInt(year), parseInt(month));

    const summary = {
      totalCommissions: 0,
      totalBookingAmount: 0,
      statusBreakdown: {
        pending: { count: 0, amount: 0 },
        collected: { count: 0, amount: 0 },
        disputed: { count: 0, amount: 0 },
        waived: { count: 0, amount: 0 }
      }
    };

    report.forEach(item => {
      summary.totalCommissions += item.totalCommission;
      summary.totalBookingAmount += item.totalBookingAmount;
      summary.statusBreakdown[item._id] = {
        count: item.count,
        amount: item.totalCommission
      };
    });

    res.json({
      period: `${year}-${String(month).padStart(2, '0')}`,
      summary,
      details: report
    });

  } catch (error) {
    console.error('Error generating monthly report:', error);
    res.status(500).json({ message: 'Server error while generating report', error: error.message });
  }
});

// Get owner commissions
router.get('/owner/:ownerId', auth, async (req, res) => {
  try {
    const { ownerId } = req.params;
    const { startDate, endDate } = req.query;

    // Check if user is the owner or admin
    if (req.user.id !== ownerId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view these commissions' });
    }

    const commissions = await AdminCommission.getOwnerCommissions(ownerId, startDate, endDate);

    res.json({ commissions });

  } catch (error) {
    console.error('Error fetching owner commissions:', error);
    res.status(500).json({ message: 'Server error while fetching owner commissions', error: error.message });
  }
});

// Get dashboard summary
router.get('/dashboard/summary', adminAuth, async (req, res) => {
  try {
    const pendingCommissions = await AdminCommission.getTotalPendingCommission();

    const thisMonth = new Date();
    const monthlyData = await AdminCommission.getMonthlyReport(
      thisMonth.getFullYear(),
      thisMonth.getMonth() + 1
    );

    const overdueCommissions = await AdminCommission.find({
      status: 'pending',
      createdAt: { $lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    }).countDocuments();

    const disputedCommissions = await AdminCommission.find({
      status: 'disputed'
    }).countDocuments();

    const summary = {
      pending: {
        count: pendingCommissions[0]?.count || 0,
        amount: pendingCommissions[0]?.totalPending || 0
      },
      thisMonth: {
        collected: monthlyData.find(m => m._id === 'collected')?.totalCommission || 0,
        pending: monthlyData.find(m => m._id === 'pending')?.totalCommission || 0
      },
      overdue: overdueCommissions,
      disputed: disputedCommissions
    };

    res.json({ summary });

  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({ message: 'Server error while fetching dashboard summary', error: error.message });
  }
});

module.exports = router;