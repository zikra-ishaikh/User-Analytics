const mongoose = require('mongoose');

const clickDataSchema = new mongoose.Schema({
  clientX: Number,
  clientY: Number,
  pageX: Number,
  pageY: Number,
  windowWidth: Number,
  windowHeight: Number,
  elementTagName: String,
  elementId: String,
  elementClass: String,
  elementText: String
}, { _id: false });

const eventSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  eventType: {
    type: String,
    enum: ['page_view', 'click'],
    required: true
  },
  url: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  clickData: clickDataSchema
}, {
  timestamps: true // adds createdAt and updatedAt fields
});

module.exports = mongoose.model('Event', eventSchema);
