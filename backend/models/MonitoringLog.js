const mongoose = require('mongoose');

const monitoringLogSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['up', 'down'],
      required: true,
      index: true
    },
    httpStatusCode: {
      type: Number,
      default: null
    },
    responseTime: {
      type: Number,
      default: null
    },
    errorMessage: {
      type: String,
      default: ''
    },
    isDemo: {
      type: Boolean,
      default: false
    },
    checkedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    versionKey: false
  }
);

monitoringLogSchema.index({ serviceId: 1, checkedAt: -1 });
monitoringLogSchema.index({ checkedAt: -1, status: 1 });

module.exports = mongoose.model('MonitoringLog', monitoringLogSchema);
