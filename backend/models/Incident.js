const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: [200, 'Incident title cannot exceed 200 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Incident description cannot exceed 2000 characters'],
      default: ''
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    severity: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'High',
      index: true
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Resolved'],
      default: 'Open',
      index: true
    },
    errorDetails: {
      type: String,
      default: ''
    },
    failureCount: {
      type: Number,
      default: 1,
      min: 1
    },
    isDemo: {
      type: Boolean,
      default: false
    },
    detectedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

incidentSchema.virtual('durationMs').get(function getDurationMs() {
  const end = this.resolvedAt ? this.resolvedAt.getTime() : Date.now();
  return Math.max(0, end - this.detectedAt.getTime());
});

incidentSchema.index({ serviceId: 1, status: 1 });
incidentSchema.index({ ownerId: 1, detectedAt: -1 });
incidentSchema.index({ status: 1, severity: 1, detectedAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
