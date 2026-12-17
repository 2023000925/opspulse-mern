const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [100, 'Service name cannot exceed 100 characters']
    },
    url: {
      type: String,
      required: [true, 'Service URL is required'],
      trim: true,
      maxlength: [2048, 'URL cannot exceed 2048 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    monitoringInterval: {
      type: Number,
      default: 60,
      min: [15, 'Monitoring interval must be at least 15 seconds'],
      max: [86400, 'Monitoring interval cannot exceed 86400 seconds']
    },
    expectedStatus: {
      type: Number,
      default: 200,
      min: [100, 'Expected HTTP status must be between 100 and 599'],
      max: [599, 'Expected HTTP status must be between 100 and 599']
    },
    currentStatus: {
      type: String,
      enum: ['operational', 'degraded', 'down', 'unknown'],
      default: 'unknown',
      index: true
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0
    },
    lastCheckedAt: {
      type: Date,
      default: null,
      index: true
    },
    lastResponseTime: {
      type: Number,
      default: null
    },
    lastStatusCode: {
      type: Number,
      default: null
    },
    lastError: {
      type: String,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    versionKey: false
  }
);

serviceSchema.index({ owner: 1, createdAt: -1 });
serviceSchema.index({ isActive: 1, lastCheckedAt: 1 });

module.exports = mongoose.model('Service', serviceSchema);
