const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [150, 'Title must not exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [2000, 'Description must not exceed 2000 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
      maxlength: [200, 'Venue must not exceed 200 characters'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'Total seats must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Total seats must be an integer',
      },
    },
    bookedSeats: {
      type: Number,
      default: 0,
      min: [0, 'Booked seats cannot be negative'],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Booked seats must be an integer',
        },
        {
          validator: function checkCapacity(value) {
            return value <= this.totalSeats;
          },
          message: 'Booked seats cannot exceed total seats',
        },
      ],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

eventSchema.virtual('availableSeats').get(function getAvailableSeats() {
  return Math.max(0, this.totalSeats - this.bookedSeats);
});

eventSchema.virtual('isPast').get(function getIsPast() {
  return this.date ? this.date.getTime() <= Date.now() : false;
});

eventSchema.index({ date: 1 });
eventSchema.index({ title: 1, date: 1 });

module.exports = mongoose.model('Event', eventSchema);
